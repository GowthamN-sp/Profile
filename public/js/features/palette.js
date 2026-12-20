export function createPalette(data, openProject) {
  const dialog = document.querySelector('#command-palette');
  const search = dialog.querySelector('input');
  const list = dialog.querySelector('.palette-results');
  const entries = [
    ...[...document.querySelectorAll('nav a')].map((a) => ({
      label: a.textContent,
      subtitle: 'Section',
      hash: a.hash,
    })),
    ...data.projects.map((p, i) => ({ label: p.name, subtitle: p.tagline, project: i })),
  ];
  let origin;
  function draw() {
    const matches = entries.filter((x) =>
      (x.label + ' ' + x.subtitle).toLowerCase().includes(search.value.toLowerCase().trim()),
    );
    list.replaceChildren(
      ...matches.map((entry) => {
        const button = document.createElement('button');
        button.className = 'palette-option';
        const name = document.createElement('span');
        name.textContent = entry.label;
        const sub = document.createElement('small');
        sub.textContent = entry.subtitle;
        button.append(name, sub);
        button.onclick = () => {
          dialog.close();
          if (entry.hash) {
            location.hash = entry.hash;
            document.querySelector(entry.hash).scrollIntoView({
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
            });
          } else openProject(entry.project, document.querySelectorAll('.card')[entry.project]);
        };
        return button;
      }),
    );
    if (!matches.length) list.textContent = 'No matching sections or projects.';
  }
  function open() {
    if (
      document.querySelector('#project').open ||
      dialog.open ||
      document.querySelector('#app').inert
    )
      return;
    origin = document.activeElement;
    search.value = '';
    draw();
    dialog.showModal();
    search.focus();
  }
  document.querySelector('.command-trigger').onclick = open;
  dialog.querySelector('.palette-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => origin?.focus({ preventScroll: true }));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  search.addEventListener('input', draw);
  dialog.addEventListener('keydown', (event) => {
    const buttons = [...list.querySelectorAll('button')];
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const index = buttons.indexOf(document.activeElement);
      const next =
        index < 0
          ? delta > 0
            ? 0
            : buttons.length - 1
          : (index + delta + buttons.length) % buttons.length;
      buttons[next]?.focus();
    }
    if (event.key === 'Enter' && event.target === search) {
      event.preventDefault();
      buttons[0]?.click();
    }
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      dialog.open ? dialog.close() : open();
    }
  });
}
