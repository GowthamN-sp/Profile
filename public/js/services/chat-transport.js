import { readSSE } from '../utils/sse.js';

export async function requestAnswer(question, history, { signal, onMeta, onDelta }) {
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({ question, history }),
    signal,
  });
  if (!response.ok)
    throw Error(
      response.status === 429
        ? 'Too many requests. Try again in a minute.'
        : 'The AI service could not be reached.',
    );
  if (!response.headers.get('content-type')?.includes('text/event-stream')) {
    const value = await response.json();
    if (typeof value.answer !== 'string' || !value.answer.trim())
      throw Error('The service returned an empty answer.');
    onMeta?.(value);
    onDelta?.(value.answer.slice(0, 4000));
    return value;
  }
  let answer = '',
    metadata = {},
    completed = false;
  for await (const event of readSSE(response.body, signal)) {
    let value;
    try {
      value = JSON.parse(event.data);
    } catch {
      throw Error('The response stream was malformed.');
    }
    if (event.event === 'meta') {
      metadata = value;
      onMeta?.(value);
    } else if (event.event === 'delta' && typeof value.text === 'string') {
      const text = value.text.slice(0, 4000 - answer.length);
      answer += text;
      onDelta?.(text);
    } else if (event.event === 'done') {
      metadata = { ...metadata, ...value };
      completed = true;
      break;
    } else if (event.event === 'error')
      throw Error('The response was interrupted. Retry to request a new answer.');
  }
  if (!completed || !answer.trim()) throw Error('The response ended before completion.');
  return { ...metadata, answer };
}
