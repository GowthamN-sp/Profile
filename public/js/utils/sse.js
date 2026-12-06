// Shared by the browser and server. Decode bytes before splitting SSE lines/events.
export async function* readSSE(body, signal) {
  if (!body?.getReader) throw Error('Streaming body unavailable');
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '',
    event = 'message',
    data = [];
  const cancel = () => reader.cancel().catch(() => {});
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    while (true) {
      if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
      const chunk = await reader.read();
      pending += decoder.decode(chunk.value, { stream: !chunk.done });
      if (pending.length > 65536) throw Error('Stream event too large');
      let newline;
      while ((newline = pending.indexOf('\n')) !== -1) {
        const line = pending.slice(0, newline).replace(/\r$/, '');
        pending = pending.slice(newline + 1);
        if (!line) {
          if (data.length) yield { event, data: data.join('\n') };
          event = 'message';
          data = [];
        } else if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
        if (data.join('').length > 65536) throw Error('Stream event too large');
      }
      if (chunk.done) {
        if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
        if (pending.startsWith('data:')) data.push(pending.slice(5).replace(/^ /, ''));
        if (data.length) yield { event, data: data.join('\n') };
        break;
      }
    }
  } finally {
    signal?.removeEventListener('abort', cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
