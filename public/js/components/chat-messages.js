import { html } from '../utils/html.js';
import { escapeHtml as e } from '../core.js';
import { icon } from '../icons.js';
import { renderMarkdown } from '../markdown.js';
import { portfolioRoute } from '../utils/conversation.js';

export function chatAction(name, label, image, extra = '') {
  return html`<button
    type="button"
    class="chat-icon"
    data-chat="${name}"
    aria-label="${label}"
    title="${label}"
    ${extra}
  >
    ${icon(image)}
  </button>`;
}
export function renderMessage(message, index, profile) {
  const assistant = message.role === 'assistant';
  const route = portfolioRoute(message.route, profile);
  const time = new Date(message.time);
  const actions =
    assistant && !message.streaming
      ? html`<div class="message-actions">
          ${chatAction('copy', 'Copy answer', 'copy', `data-index="${index}"`)}${chatAction('speak', 'Read answer aloud', 'sound', `data-index="${index}"`)}${message.failed ? chatAction('retry', 'Retry AI request', 'retry', `data-index="${index}"`) : ''}${route ? html`<a class="chat-related" data-chat="related" href="${e(route)}">Explore related work</a>` : ''}
        </div>`
      : '';
  return html`<article
    class="message ${message.role}"
    ${message.streaming ? 'data-streaming="true"' : ''}
    aria-label="${assistant ? 'Portfolio assistant' : 'You'}"
  >
    <div class="message-meta">
      <span
        >${assistant ? (message.source?.includes('AI-generated') ? 'AI-generated' : 'Profile answer') : 'You'}</span
      ><time datetime="${time.toISOString()}"
        >${e(time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</time
      >
    </div>
    <div class="message-content">
      ${assistant ? renderMarkdown(message.answer) : html`<p>${e(message.answer)}</p>`}
    </div>
    ${actions}${assistant ? html`<small class="message-source">${e(message.source || 'Profile data')}${message.interrupted ? ' · interrupted' : ''}</small>` : ''}
  </article>`;
}
