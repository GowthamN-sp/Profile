// All interactions here are local illustrative states, never application/API data.
export function bindDemoControls(id, gallery, host) {
  const descriptions = {
    devpilot: ['Simulate an incident', 'Recover service'],
    codelens: ['Ask sample question', 'Replay indexing'],
    savora: ['Add a sample item', 'Confirm sample order'],
    visioncontrol: ['Show pinch gesture', 'Return to drawing'],
    tinycache: ['Expire sample key', 'Reset sample cache'],
  };
  host.replaceChildren();
  const button = document.createElement('button');
  button.className = 'demo-action';
  const status = document.createElement('span');
  status.className = 'demo-status';
  status.setAttribute('role', 'status');
  status.textContent = 'Interactive simulation · no live data';
  let active = false;
  button.textContent = descriptions[id][0];
  button.onclick = () => {
    active = !active;
    button.textContent = descriptions[id][active ? 1 : 0];
    gallery.classList.toggle('demo-active', active);
    if (id === 'devpilot') {
      gallery.querySelector('.ok').textContent = active
        ? '● Incident detected'
        : '● All systems operational';
      gallery.querySelector('.stats > span:nth-child(2) b').textContent = active
        ? '842 ms'
        : '124 ms';
      gallery.querySelector('.stats > span:last-child b').textContent = active ? '1' : '0';
      gallery.querySelector('.toast').textContent = active
        ? '⚠ Sample API latency alert'
        : '✓ Sample API service recovered';
      status.textContent = active
        ? 'Sample incident recorded · notification queued'
        : 'Sample service recovered · release v1.4.2 checked';
    } else if (id === 'codelens') {
      const answer = gallery.querySelector('.bot');
      answer.getAnimations({ subtree: true }).forEach((animation) => {
        animation.cancel();
        animation.play();
      });
      gallery.querySelector('.uploaded').classList.toggle('indexing', active);
      status.textContent = active
        ? 'Sample answer retrieved with its document source'
        : 'Sample document uploaded · indexing ready';
    } else if (id === 'savora') {
      gallery.querySelector('.order > div').textContent = active
        ? '✓ Added to sample cart · 2 items'
        : '✓ Sample order confirmed';
      gallery.querySelector('.order').classList.toggle('confirmed', !active);
      status.textContent = active
        ? 'Sample cart updated · 2 items'
        : 'Illustrative order confirmed · no payment or order was placed';
    } else if (id === 'visioncontrol') {
      gallery.querySelector('.vision > div').textContent = active
        ? 'Pinch detected · cursor click simulated'
        : 'Index finger tracked · Air Canvas';
      status.textContent = active
        ? 'Simulated pinch click · camera remains off'
        : 'Drawing mode · camera remains off';
    } else if (id === 'tinycache') {
      gallery.querySelector('.query').textContent = active
        ? 'TTL: expired · 0 live keys'
        : 'TTL: 30s · 1 live key';
      gallery.querySelector('.received').textContent = active
        ? 'GET presence:42 → nil · MISS'
        : 'GET presence:42 → online · HIT';
      gallery.querySelector('.cache-activity').textContent = active
        ? 'Expired key removed'
        : 'Expiry timer running';
      status.textContent = active
        ? 'Sample key expired · cache miss'
        : 'Sample key restored · cache hit';
    }
  };
  host.append(button, status);
}
