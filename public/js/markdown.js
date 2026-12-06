import { escapeHtml as e, safeUrl } from './core.js';

function plain(value) {
  return e(value.replace(/<\/?[a-z][^>]*>/gi, '')).replace(/\n/g, '<br>');
}
function inline(value, depth = 0) {
  const text = value.replace(/(?:<br\s*\/?>|&lt;br\s*\/?&gt;)/gi, '\n');
  if (depth > 3) return plain(text);
  const tokens =
    /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]\n]+\]\([^\s)]+\))/g;
  let result = '',
    previous = 0,
    match;
  while ((match = tokens.exec(text))) {
    result += plain(text.slice(previous, match.index).replace(/\*\*|__/g, ''));
    const token = match[0];
    if (token.startsWith('`')) result += '<code>' + e(token.slice(1, -1)) + '</code>';
    else if (token.startsWith('**') || token.startsWith('__'))
      result += '<strong>' + inline(token.slice(2, -2), depth + 1) + '</strong>';
    else if (token.startsWith('*') || token.startsWith('_'))
      result += '<em>' + inline(token.slice(1, -1), depth + 1) + '</em>';
    else {
      const parts = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const url = /^#\/[\w/-]*$/.test(parts[2]) ? parts[2] : safeUrl(parts[2]);
      result += url
        ? `<a href="${e(url)}" ${url.startsWith('https:') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${inline(parts[1], depth + 1)}</a>`
        : inline(parts[1], depth + 1);
    }
    previous = match.index + token.length;
  }
  return result + plain(text.slice(previous).replace(/\*\*|__/g, ''));
}
const cells = (line) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
const divider = (line) => cells(line).every((cell) => /^:?-{3,}:?$/.test(cell));

// Raw HTML is never admitted. Only fixed tags from this bounded Markdown grammar are emitted.
export function renderMarkdown(value) {
  const lines = String(value).slice(0, 4000).replace(/\r/g, '').split('\n');
  let result = '',
    paragraph = [],
    items = [],
    listType = '',
    code = null;
  const flush = () => {
    if (paragraph.length)
      result += '<p>' + paragraph.map((line) => inline(line)).join('<br>') + '</p>';
    if (items.length)
      result +=
        `<${listType}>` +
        items.map((item) => '<li>' + inline(item) + '</li>').join('') +
        `</${listType}>`;
    paragraph = [];
    items = [];
    listType = '';
  };
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (/^\s*```/.test(line)) {
      if (code !== null) {
        result += '<pre><code>' + e(code.join('\n')) + '</code></pre>';
        code = null;
      } else {
        flush();
        code = [];
      }
    } else if (code !== null) code.push(line);
    else if (line.includes('|') && lines[index + 1]?.includes('|') && divider(lines[index + 1])) {
      flush();
      const headers = cells(line);
      index++;
      while (lines[index + 1]?.includes('|') && lines[index + 1].trim()) {
        const row = cells(lines[++index]);
        result +=
          '<dl class="chat-table-row">' +
          row
            .map(
              (cell, column) =>
                '<dt>' + inline(headers[column] || 'Detail') + '</dt><dd>' + inline(cell) + '</dd>',
            )
            .join('') +
          '</dl>';
      }
    } else if (/^\s*#{1,6}\s+/.test(line)) {
      flush();
      result += '<h4>' + inline(line.replace(/^\s*#{1,6}\s+/, '')) + '</h4>';
    } else if (/^\s*(?:[-*+]\s+|\d+[.)]\s+)/.test(line)) {
      const type = /^\s*\d/.test(line) ? 'ol' : 'ul';
      if (paragraph.length || (listType && type !== listType)) flush();
      listType = type;
      items.push(line.replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, ''));
    } else if (!line.trim() || /^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) flush();
    else {
      if (items.length) flush();
      paragraph.push(line.replace(/^>\s?/, ''));
    }
  }
  if (code !== null) result += '<pre><code>' + e(code.join('\n')) + '</code></pre>';
  flush();
  return result;
}
