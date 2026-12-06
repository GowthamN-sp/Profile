export function conversationHistory(messages) {
  const turns = [];
  for (let index = 0; index < messages.length - 1; index++) {
    const user = messages[index],
      assistant = messages[index + 1];
    if (
      user.role === 'user' &&
      assistant.role === 'assistant' &&
      !assistant.failed &&
      !assistant.streaming
    ) {
      turns.push(user, assistant);
      index++;
    }
  }
  return turns.slice(-8).map((message) => ({
    role: message.role,
    content: message.answer.slice(0, message.role === 'user' ? 600 : 1200),
  }));
}

export function portfolioRoute(value, profile) {
  if (typeof value !== 'string') return '';
  const routes = new Set([
    '#/',
    '#/resume',
    ...profile.navigation.map((item) => '#/' + item.path),
    ...profile.projects.map((project) => '#/projects/' + project.id),
  ]);
  return routes.has(value) ? value : '';
}
