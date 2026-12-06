import { html } from './utils/html.js';
import { escapeHtml as e, localAnswer } from './core.js';
import { renderMarkdown } from './markdown.js';
import { chatAction, renderMessage } from './components/chat-messages.js';
import { conversationHistory, portfolioRoute } from './utils/conversation.js';
import { requestAnswer } from './services/chat-transport.js';
import { icon } from './icons.js';

const STORAGE = 'becoming-chat-v1';
const MAX_MESSAGES = 24;
const mobile = matchMedia('(max-width: 600px), (max-height: 500px) and (pointer: coarse)');
const validRoute = (value, profile) => Boolean(portfolioRoute(value, profile));

export function createChat(profile) {
  const host = document.querySelector('#assistant-widget');
  const cleanup = [];
  const listen = (target, type, callback, options) => {
    target.addEventListener(type, callback, options);
    cleanup.push(() => target.removeEventListener(type, callback, options));
  };
  let messages = [],
    busy = false,
    opened = false,
    controller,
    recognition,
    generation = 0;
  let draft = '',
    confirmClear = false,
    savedScroll = 0,
    scrollY = 0,
    locked = false;
  let activeRequest,
    renderFrame = 0;
  const $ = (id) => host.querySelector('#' + id);
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE));
    messages = (Array.isArray(saved?.messages) ? saved.messages : [])
      .slice(-MAX_MESSAGES)
      .filter((m) => ['user', 'assistant'].includes(m.role) && typeof m.answer === 'string')
      .map((m) => ({
        role: m.role,
        answer: m.answer.slice(0, 4000),
        source: typeof m.source === 'string' ? m.source.slice(0, 100) : '',
        route: validRoute(m.route, profile) ? m.route : '',
        time: Number.isFinite(m.time) && Math.abs(m.time) <= 8640000000000000 ? m.time : Date.now(),
        failed: m.failed === true || m.streaming === true,
        interrupted: m.interrupted === true || m.streaming === true,
        question: typeof m.question === 'string' ? m.question.slice(0, 600) : '',
      }));
    draft = typeof saved?.draft === 'string' ? saved.draft.slice(0, 600) : '';
  } catch {
    /* Session storage is optional. Memory still works. */
  }
  const action = chatAction;
  host.innerHTML = html` <button
      id="chat-launcher"
      aria-label="Ask Me AI"
      class="chat-launcher"
      type="button"
      aria-controls="chat-panel"
      aria-expanded="false"
      title="Ask about Gowtham’s education, experience and projects"
    >
      ${icon('sparkle')}<span>Ask Me AI</span>
    </button>
    <section
      id="chat-panel"
      class="chat-panel"
      role="dialog"
      aria-labelledby="chat-title"
      aria-describedby="chat-description"
      tabindex="-1"
      hidden
    >
      <header class="chat-header">
        <div class="chat-monogram">${icon('sparkle')}</div>
        <div class="chat-heading">
          <h2 id="chat-title">Ask Gowtham.</h2>
          <p id="chat-description">Personal portfolio assistant</p>
          <span id="chat-availability" class="sr-only"
            >Profile answers · AI checked on request</span
          >
        </div>
        <div class="chat-controls">
          ${action('clear', 'Clear conversation', 'trash')}${action('minimize', 'Minimize assistant', 'minimize')}${action('close', 'Close assistant', 'close')}
        </div>
      </header>
      <div id="chat-clear" class="chat-clear" hidden>
        <p>Clear this conversation and draft?</p>
        <button type="button" class="btn small" data-chat="confirm-clear">Clear conversation</button
        ><button type="button" class="btn small" data-chat="cancel-clear">Keep it</button>
      </div>
      <div
        id="chat-log"
        class="chat-log"
        role="region"
        aria-label="Conversation"
        tabindex="0"
      ></div>
      <div class="chat-bottom">
        <button id="chat-latest" class="btn small" type="button" data-chat="latest" hidden>
          ↓ Latest answer
        </button>
        <p id="chat-notice" class="chat-notice" role="status" aria-live="polite"></p>
        <form id="chat-form" class="chat-composer">
          <label class="sr-only" for="chat-input">Your question (600 characters maximum)</label
          ><textarea
            id="chat-input"
            rows="1"
            maxlength="600"
            placeholder="Ask me anything..."
            enterkeyhint="send"
            aria-describedby="chat-limit"
          ></textarea>
          <div class="composer-tools">
            ${action('voice', 'Dictate a question', 'mic')}<button
              type="submit"
              id="chat-send"
              class="chat-send"
              aria-label="Send question"
              title="Send question"
            >
              ${icon('send')}
            </button>
            <button
              type="button"
              id="chat-stop"
              class="chat-send"
              data-chat="stop"
              aria-label="Stop generation"
              title="Stop generation"
              hidden
            >
              ■
            </button>
          </div>
          <span id="chat-count" hidden>0 / 600</span
          ><span id="chat-limit" class="sr-only"
            >Maximum 600 characters. Enter sends; Shift+Enter inserts a new line.</span
          >
        </form>
        <p class="chat-privacy">
          AI can make mistakes. Questions and recent context may go to the AI provider. Saved in
          this tab.
        </p>
      </div>
    </section>
    <div
      id="chat-announcement"
      class="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    ></div>`;
  const panel = $('chat-panel'),
    log = $('chat-log'),
    input = $('chat-input'),
    launcher = $('chat-launcher');
  input.value = draft;
  function persist() {
    try {
      sessionStorage.setItem(
        STORAGE,
        JSON.stringify({ messages: messages.slice(-MAX_MESSAGES), draft: input.value }),
      );
    } catch {}
  }
  function notice(text) {
    $('chat-notice').textContent = text;
  }
  function announce(text) {
    $('chat-announcement').textContent = text;
  }
  function resizeInput() {
    input.style.height = '44px';
    if (!panel.hidden) input.style.height = Math.min(Math.max(input.scrollHeight, 44), 120) + 'px';
    $('chat-count').textContent = `${input.value.length} / 600`;
    $('chat-count').hidden = input.value.length < 480;
    $('chat-send').hidden = busy;
    $('chat-stop').hidden = !busy;
    $('chat-send').disabled = busy || !input.value.trim();
  }
  function suggestions() {
    const route = location.hash.split('/')[1];
    const custom = {
      education: 'What is your education?',
      career: 'What is your work experience?',
      projects:
        'Tell me about ' +
        (profile.projects.find((p) => location.hash.endsWith('/' + p.id))?.name || 'your projects'),
      skills: 'What technologies do you use?',
    }[route];
    return [...new Set([custom, ...profile.assistant.suggestions].filter(Boolean))].slice(0, 3);
  }
  function draw(forceBottom = false) {
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    const top = log.scrollTop;
    log.innerHTML = html`${
      messages.length
        ? ''
        : `<div class="chat-welcome"><div class="welcome-symbol">${icon('sparkle')}</div><div class="kicker">A conversation, a little context.</div><h3>Meet the mind<br>behind the work.</h3><p>I’m Gowtham’s portfolio assistant. Explore the education, decisions and projects behind his journey.</p><div class="chat-suggestions">${suggestions()
            .map(
              (q) =>
                html`<button type="button" data-chat="suggest" data-question="${e(q)}">
                  ${e(q)}
                </button>`,
            )
            .join(
              '',
            )}</div><p class="welcome-footnote">Grounded in published portfolio information.</p></div>`
    }
    ${messages.map((message, index) => renderMessage(message, index, profile)).join('')}
    ${busy && !messages.at(-1)?.streaming ? '<div class="chat-thinking" role="status" aria-label="Generating answer"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Thinking…</span></div>' : ''}`;
    if (forceBottom || nearBottom) log.scrollTop = log.scrollHeight;
    else log.scrollTop = top;
    log.setAttribute('aria-busy', String(busy));
    resizeInput();
    syncLatest();
  }
  function syncLatest() {
    $('chat-latest').hidden = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  }
  listen(log, 'scroll', syncLatest, { passive: true });
  function syncViewport() {
    const v = window.visualViewport;
    host.style.setProperty('--chat-viewport-height', `${v?.height || innerHeight}px`);
    host.style.setProperty('--chat-viewport-top', `${v?.offsetTop || 0}px`);
  }
  function syncMode() {
    const modal = opened && mobile.matches;
    panel.setAttribute('aria-modal', String(modal));
    launcher.inert = modal;
    launcher.style.visibility = modal ? 'hidden' : '';
    document.querySelector('#app').inert = modal;
    document.querySelector('.skip').inert = modal;
    if (modal && !locked) {
      scrollY = window.scrollY;
      document.body.style.top = `-${scrollY}px`;
      document.body.classList.add('chat-modal-open');
      locked = true;
    } else if (!modal && locked) {
      document.body.classList.remove('chat-modal-open');
      document.body.style.top = '';
      window.scrollTo({ top: scrollY, behavior: 'instant' });
      locked = false;
      let activeRequest,
        renderFrame = 0;
    }
    syncViewport();
  }
  function open() {
    if (opened) return;
    opened = true;
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    syncMode();
    resizeInput();
    if (!messages.length) draw();
    log.scrollTop = savedScroll;
    // Focus the panel, not the textarea: opening on mobile must not summon a keyboard.
    panel.focus({ preventScroll: true });
  }
  function close() {
    stopGeneration('close');
    savedScroll = log.scrollTop;
    opened = false;
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    confirmClear = false;
    $('chat-clear').hidden = true;
    recognition?.abort();
    window.speechSynthesis?.cancel();
    syncMode();
    persist();
    launcher.focus({ preventScroll: true });
  }
  function stopGeneration(reason = 'user') {
    if (!activeRequest) return;
    activeRequest.reason = reason;
    activeRequest.controller.abort(new DOMException('Stopped', 'AbortError'));
  }
  async function ask(question, retryIndex = null) {
    const q = String(question).trim();
    if (busy || !q) return;
    if (q.length > 600) {
      notice('Keep your question within 600 characters.');
      return;
    }
    open();
    const history = conversationHistory(
      retryIndex === null ? messages : messages.slice(0, retryIndex - 1),
    );
    messages.push({ role: 'user', answer: q, time: Date.now() });
    if (retryIndex === null) input.value = '';
    messages = messages.slice(-MAX_MESSAGES);
    busy = true;
    notice('');
    draw(true);
    persist();
    const run = { generation: ++generation, controller: new AbortController(), reason: '' };
    activeRequest = run;
    controller = run.controller;
    const timeout = setTimeout(() => {
      run.reason = 'timeout';
      run.controller.abort();
    }, 22000);
    let message,
      metadata = {},
      lastPersist = 0;
    const current = () => generation === run.generation;
    const update = () => {
      renderFrame = 0;
      if (!current() || !message) return;
      const target = log.querySelector('[data-streaming] .message-content');
      if (!target) return;
      const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
      const top = log.scrollTop;
      target.innerHTML = renderMarkdown(message.answer);
      log.scrollTop = nearBottom ? log.scrollHeight : top;
      syncLatest();
      if (Date.now() - lastPersist > 500) {
        persist();
        lastPersist = Date.now();
      }
    };
    function ensureMessage() {
      if (message) return;
      message = {
        role: 'assistant',
        answer: '',
        source: metadata.source || 'AI-generated · receiving response',
        route: portfolioRoute(metadata.route, profile),
        streaming: true,
        question: q,
        time: Date.now(),
      };
      messages.push(message);
      messages = messages.slice(-MAX_MESSAGES);
      draw();
    }
    try {
      const result = await requestAnswer(q, history, {
        signal: run.controller.signal,
        onMeta: (value) => {
          if (current()) {
            metadata = value;
            if (message) {
              message.source = value.source;
              message.route = portfolioRoute(value.route, profile);
            }
          }
        },
        onDelta: (text) => {
          if (!current()) return;
          ensureMessage();
          message.answer = (message.answer + text).slice(0, 4000);
          if (!renderFrame) renderFrame = requestAnimationFrame(update);
        },
      });
      if (!current()) return;
      ensureMessage();
      message.answer = result.answer;
      message.source = result.source;
      message.route = portfolioRoute(result.route, profile);
      message.failed = result.retryable === true;
    } catch (error) {
      if (!current()) return;
      const stopped = run.reason === 'user' || run.reason === 'close';
      if (message?.answer) {
        message.interrupted = true;
        message.failed = true;
        notice(
          stopped
            ? 'Generation stopped. The partial answer is preserved.'
            : 'The response was interrupted. Retry to request a new answer.',
        );
      } else {
        ensureMessage();
        const fallback = stopped
          ? {
              answer: 'Generation stopped before an answer arrived.',
              route: '',
              source: 'Stopped response',
            }
          : {
              ...localAnswer(q, profile, history),
              source: 'Local profile fallback · request unavailable',
            };
        Object.assign(message, fallback, { failed: true, interrupted: stopped });
        notice(
          stopped
            ? 'Generation stopped. You can retry.'
            : error.message + ' A local profile answer is shown.',
        );
      }
    } finally {
      clearTimeout(timeout);
      if (current()) {
        if (renderFrame) {
          cancelAnimationFrame(renderFrame);
          renderFrame = 0;
        }
        busy = false;
        activeRequest = null;
        if (message) message.streaming = false;
        $('chat-availability').textContent = message?.source || 'Profile answers available';
        draw();
        persist();
        if (message) announce('Portfolio assistant: ' + message.answer);
      }
    }
  }
  function voice() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      notice('Voice input is not supported here. You can type your question.');
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }
    // The browser manages microphone permission; disclose its speech service here.
    notice('Voice input uses your browser’s speech service. Review the transcript before sending.');
    recognition = new Speech();
    recognition.lang = 'en-IN';
    recognition.onresult = (event) => {
      input.value = (input.value + ' ' + event.results[0][0].transcript).trim().slice(0, 600);
      resizeInput();
      persist();
      notice('Review the transcription, then send.');
    };
    recognition.onerror = () =>
      notice('Microphone or speech service unavailable. You can type instead.');
    recognition.onend = () => {
      recognition = null;
      host.querySelector('[data-chat="voice"]')?.setAttribute('aria-pressed', 'false');
    };
    try {
      recognition.start();
      notice('Listening. Your browser may use a speech service.');
      host.querySelector('[data-chat="voice"]')?.setAttribute('aria-pressed', 'true');
    } catch {
      recognition = null;
      notice('Microphone could not be started.');
    }
  }
  listen(host, 'click', async (event) => {
    if (event.target.closest('#chat-launcher')) {
      opened ? close() : open();
      return;
    }
    const button = event.target.closest('[data-chat]');
    if (!button) return;
    const a = button.dataset.chat,
      index = Number(button.dataset.index),
      m = messages[index];
    if (a === 'stop') stopGeneration();
    else if (a === 'latest') {
      log.scrollTop = log.scrollHeight;
      syncLatest();
    } else if (a === 'close' || a === 'minimize') close();
    else if (a === 'suggest') ask(button.dataset.question);
    else if (a === 'related' && mobile.matches) close();
    else if (a === 'clear') {
      confirmClear = true;
      $('chat-clear').hidden = false;
      host.querySelector('[data-chat="cancel-clear"]').focus();
    } else if (a === 'cancel-clear') {
      confirmClear = false;
      $('chat-clear').hidden = true;
      host.querySelector('[data-chat="clear"]').focus();
    } else if (a === 'confirm-clear' && confirmClear) {
      generation++;
      stopGeneration('clear');
      activeRequest = null;
      if (renderFrame) {
        cancelAnimationFrame(renderFrame);
        renderFrame = 0;
      }
      controller?.abort('clear');
      recognition?.abort();
      window.speechSynthesis?.cancel();
      messages = [];
      busy = false;
      input.value = '';
      confirmClear = false;
      $('chat-clear').hidden = true;
      $('chat-availability').textContent = 'Profile answers · AI checked on request';
      notice('Conversation cleared.');
      draw(true);
      persist();
      panel.focus();
    } else if (a === 'retry' && m?.failed) ask(m.question, index);
    else if (a === 'copy' && m) {
      try {
        await navigator.clipboard.writeText(m.answer);
        notice('Answer copied.');
      } catch {
        notice('Copy unavailable. Select the answer text to copy it.');
      }
    } else if (a === 'speak' && m) {
      if (!('speechSynthesis' in window)) {
        notice('Read aloud is not supported here.');
        return;
      }
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(m.answer));
      notice('Reading answer aloud. Close or minimize to stop.');
    } else if (a === 'voice') voice();
  });
  listen($('chat-form'), 'submit', (event) => {
    event.preventDefault();
    ask(input.value);
  });
  listen(input, 'input', () => {
    resizeInput();
    persist();
  });
  listen(input, 'keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      ask(input.value);
    }
  });
  listen(host, 'keydown', (event) => {
    if (!opened) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab' && mobile.matches) {
      const focusable = [
        ...panel.querySelectorAll('button:not(:disabled),a[href],textarea,[tabindex="0"]'),
      ].filter((x) => !x.closest('[hidden]'));
      const first = focusable[0],
        last = focusable.at(-1);
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === panel)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || document.activeElement === panel)
      ) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  listen(mobile, 'change', syncMode);
  if (window.visualViewport) {
    listen(window.visualViewport, 'resize', syncViewport);
    listen(window.visualViewport, 'scroll', syncViewport);
  }
  listen(window, 'hashchange', () => {
    if (!messages.length) draw();
    syncMode();
  });
  draw();
  syncViewport();
  function destroy() {
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
    }
    generation++;
    stopGeneration('destroy');
    if (renderFrame) cancelAnimationFrame(renderFrame);
    close();
    cleanup.forEach((remove) => remove());
    host.replaceChildren();
  }
  return { open, close, ask, destroy };
}
