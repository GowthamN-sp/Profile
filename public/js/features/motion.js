export function initMotion() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.documentElement;
  const ambient = document.querySelector('.ambient');
  const particles = ambient.querySelector('.particles');
  particles.innerHTML = Array.from(
    { length: 14 },
    (_, i) =>
      `<i style="--left:${(i * 37 + 9) % 100}%;--top:${(i * 23 + 13) % 100}%;--delay:-${i * 2.7}s;--duration:${19 + (i % 6) * 2}s"></i>`,
  ).join('');
  let pointerFrame = 0;
  document.addEventListener(
    'pointermove',
    (event) => {
      if (reduce.matches || !fine.matches || pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        ambient.style.setProperty('--cursor-x', `${event.clientX}px`);
        ambient.style.setProperty('--cursor-y', `${event.clientY}px`);
        pointerFrame = 0;
      });
    },
    { passive: true },
  );

  const colors = {
    about: '#204e91',
    experience: '#4c3ca8',
    projects: '#5c399a',
    engineering: '#3c4082',
    skills: '#156380',
    activity: '#284285',
    education: '#4c3c80',
    contact: '#683793',
  };
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          ambient.style.setProperty('--section-light', colors[entry.target.id] || '#463091');
        }
    },
    { rootMargin: '-15% 0px -40% 0px' },
  );
  document
    .querySelectorAll('main section.part, .hero')
    .forEach((section) => sectionObserver.observe(section));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.remove('pending');
          revealObserver.unobserve(entry.target);
        }
    },
    { rootMargin: '0px 0px -15px 0px' },
  );
  document.querySelectorAll('.reveal').forEach((el) => {
    if (!reduce.matches) {
      el.classList.add('pending');
      revealObserver.observe(el);
    }
  });
  function clearPending() {
    if (reduce.matches)
      document.querySelectorAll('.pending').forEach((el) => el.classList.remove('pending'));
  }
  reduce.addEventListener('change', clearPending);

  const counters = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        counters.unobserve(target);
        if (reduce.matches) continue;
        const range = target.dataset.range?.split(',').map(Number);
        const end = Number(target.dataset.counter);
        const decimals = Number(target.dataset.decimals || 0);
        const start = performance.now();
        function tick(now) {
          const t = Math.min(1, (now - start) / 1100);
          const fraction = 1 - Math.pow(1 - t, 3);
          target.textContent = range
            ? range.map((n) => Math.round(n * fraction)).join('–') + (target.dataset.suffix || '')
            : (end * fraction).toFixed(decimals);
          if (t < 1 && !reduce.matches) requestAnimationFrame(tick);
          else
            target.textContent = range
              ? range.join('–') + (target.dataset.suffix || '')
              : end.toFixed(decimals);
        }
        requestAnimationFrame(tick);
      }
    },
    { threshold: 0.4 },
  );
  document.querySelectorAll('[data-counter], [data-range]').forEach((el) => counters.observe(el));

  document.addEventListener('portfolio:activity', (event) => {
    event.detail.querySelectorAll('[data-counter]').forEach((el) => counters.observe(el));
  });

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        entry.target.classList.toggle('offscreen', !entry.isIntersecting);
    },
    { rootMargin: '30px' },
  );
  document
    .querySelectorAll('.art, .card, #experience, #contact, #about, .activity-panel')
    .forEach((el) => visibilityObserver.observe(el));
  document.addEventListener('visibilitychange', () =>
    root.classList.toggle('page-hidden', document.hidden),
  );
  let scrollFrame = 0;
  function syncScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      if (!reduce.matches) {
        ambient.style.setProperty('--parallax', `${Math.min(180, scrollY * 0.025)}px`);
        const timeline = document.querySelector('.contributions');
        const rect = timeline.getBoundingClientRect();
        timeline.style.setProperty(
          '--timeline-progress',
          Math.min(1, Math.max(0, (innerHeight * 0.75 - rect.top) / rect.height)),
        );
      }
      scrollFrame = 0;
    });
  }
  addEventListener('scroll', syncScroll, { passive: true });
  syncScroll();
  for (const card of document.querySelectorAll('.card')) {
    card.addEventListener('pointermove', (event) => {
      if (reduce.matches || event.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--rx', `${((event.clientY - rect.top) / rect.height - 0.5) * -2}deg`);
      card.style.setProperty('--ry', `${((event.clientX - rect.left) / rect.width - 0.5) * 2}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  }
  for (const button of document.querySelectorAll('.intro .white, .contact .white')) {
    button.addEventListener('pointermove', (event) => {
      if (reduce.matches || event.pointerType !== 'mouse') return;
      const r = button.getBoundingClientRect();
      button.style.setProperty(
        '--magnetic-x',
        `${(event.clientX - r.left - r.width / 2) * 0.04}px`,
      );
      button.style.setProperty(
        '--magnetic-y',
        `${(event.clientY - r.top - r.height / 2) * 0.06}px`,
      );
    });
    button.addEventListener('pointerleave', () => {
      button.style.removeProperty('--magnetic-x');
      button.style.removeProperty('--magnetic-y');
    });
  }
}
