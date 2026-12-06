import { readSSE } from '../public/js/utils/sse.js';
import { createVisibleContentFilter } from '../public/js/utils/visible-content.js';

export async function streamAnswer(req, res, prepared, { timeoutMs = 16000 } = {}) {
  const controller = new AbortController();
  let disconnected = false,
    output = '',
    ended = false;
  const disconnect = () => {
    if (!res.writableEnded) {
      disconnected = true;
      controller.abort();
    }
  };
  req.on('aborted', disconnect);
  res.on('close', disconnect);
  const timer = setTimeout(() => controller.abort(new Error('Provider timeout')), timeoutMs);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.flushHeaders?.();

  async function emit(event, value) {
    if (disconnected || res.destroyed) throw Error('Client disconnected');
    if (!res.write(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`)) {
      await new Promise((resolve, reject) => {
        const cleanup = () => {
          res.off('drain', drained);
          res.off('close', closed);
          controller.signal.removeEventListener('abort', closed);
        };
        const drained = () => {
          cleanup();
          resolve();
        };
        const closed = () => {
          cleanup();
          reject(Error('Stream closed'));
        };
        res.once('drain', drained);
        res.once('close', closed);
        controller.signal.addEventListener('abort', closed, { once: true });
      });
    }
  }
  async function fallback(unavailable = false) {
    const metadata = {
      source: unavailable ? 'Profile fallback · AI unavailable' : prepared.fallback.source,
      route: prepared.fallback.route,
      retryable: unavailable,
      fallback: true,
    };
    await emit('meta', metadata);
    await emit('delta', { text: prepared.fallback.answer });
    await emit('done', metadata);
  }
  try {
    if (!prepared.useProvider) {
      await fallback();
      return;
    }
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        Authorization: 'Bearer ' + process.env.GROQ_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...prepared.request, stream: true }),
    });
    if (!upstream.ok) {
      await upstream.body?.cancel();
      throw Error('Provider unavailable');
    }
    const metadata = {
      source: 'AI-generated · verify against the profile',
      route: prepared.fallback.route,
      fallback: false,
    };
    await emit('meta', metadata);
    let malformed = 0;
    const visible = createVisibleContentFilter();
    for await (const event of readSSE(upstream.body, controller.signal)) {
      if (event.data === '[DONE]') {
        ended = true;
        break;
      }
      let value;
      try {
        value = JSON.parse(event.data);
      } catch {
        if (++malformed > 3) throw Error('Malformed provider stream');
        else continue;
      }
      if (value.error) throw Error('Provider interrupted');
      const choice = value.choices?.[0];
      // Ignore reasoning, tool calls, prompts, usage and provider diagnostic fields.
      const content = choice?.delta?.content;
      if (typeof content === 'string' && content) {
        const text = visible.push(content).slice(0, Math.max(0, 4000 - output.length));
        if (text) {
          output += text;
          await emit('delta', { text });
        }
        if (output.length >= 4000) {
          ended = true;
          break;
        }
      }
      if (choice?.finish_reason) ended = true;
    }
    if (!output.trim()) {
      await fallback(true);
      return;
    }
    if (!ended) throw Error('Incomplete provider stream');
    await emit('done', { ...metadata, retryable: false });
  } catch {
    if (disconnected || res.destroyed) return;
    if (!output) await fallback(true).catch(() => {});
    else
      await emit('error', {
        message: 'The response was interrupted. Retry to request a new answer.',
        interrupted: true,
        retryable: true,
      }).catch(() => {});
  } finally {
    clearTimeout(timer);
    controller.abort();
    req.off('aborted', disconnect);
    res.off('close', disconnect);
    if (!res.writableEnded && !res.destroyed) res.end();
  }
}
