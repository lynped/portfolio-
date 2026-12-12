(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const titles = '#hero h1, #hero h1>span, main h2+p, .kpi-counter, .glass-card h3, .glass-card h4, .glass-card h5';
  const surfaces = '.glass-card, .project-card, .project-card .bg-gradient-to-br, #hero .rounded-3xl.bg-white, #hero .aspect-square, .filter-btn, a.bg-blue-600, #hero a.bg-white, #contact .rounded-xl.bg-slate-50, header.glass-nav';
  const fields = new Map();
  const visible = new Set();
  const styled = new Set();
  let active = false, frame = 0, last = 0, touchEnd;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    schedule();
  }, { rootMargin: '160px' });

  function init() {
    for (const section of document.querySelectorAll('main > section, footer')) {
      const clip = document.createElement('div');
      clip.className = 'cursor-field';
      clip.setAttribute('aria-hidden', 'true');
      const light = document.createElement('i');
      clip.append(light);
      section.append(clip);
      fields.set(clip, light);
    }
    for (const el of document.querySelectorAll(titles + ', ' + surfaces)) observer.observe(el);
  }

  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(draw);
  }

  function clear(el) {
    el.classList.remove('ink-target', 'light-target');
    el.style.removeProperty('--gx');
    el.style.removeProperty('--gy');
    styled.delete(el);
  }

  function stop() {
    active = false;
    clearTimeout(touchEnd);
    cancelAnimationFrame(frame);
    frame = last = 0;
    for (const light of fields.values()) light.classList.remove('lit');
    for (const el of styled) clear(el);
  }

  function near(rect, margin) {
    return rect.width && rect.height && x > rect.left - margin && x < rect.right + margin &&
      y > rect.top - margin && y < rect.bottom + margin;
  }

  function draw(now) {
    frame = 0;
    const step = 1 - Math.exp(-Math.min(60, now - last || 16) / 44);
    last = now;
    x += (targetX - x) * step;
    y += (targetY - y) * step;
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > .32) schedule();
    else { x = targetX; y = targetY; last = 0; }

    // Read geometry before writing styles. Stop requesting frames once the light settles.
    const blend = Math.min(1, Math.max(0, .78 * x / innerWidth + .22 * y / innerHeight));
    const clips = Array.from(fields, ([el, light]) => [el.getBoundingClientRect(), light]);
    const nearby = new Map();
    for (const el of visible) {
      const rect = el.getBoundingClientRect();
      const isTitle = el.matches(titles);
      const margin = isTitle ? 270 : el.matches('.bg-blue-600, .filter-btn') ? 5 : 140;
      if (near(rect, margin)) nearby.set(el, [rect, isTitle]);
    }

    for (const [rect, light] of clips) {
      const show = near(rect, 520);
      light.classList.toggle('lit', Boolean(show));
      if (!show) continue;
      light.style.transform = 'translate3d(' + (x - rect.left).toFixed(1) + 'px,' + (y - rect.top).toFixed(1) + 'px,0) translate(-50%,-50%)';
      light.style.setProperty('--blue', 1 - .45 * blend);
      light.style.setProperty('--orange', .55 + .45 * blend);
    }
    for (const el of styled) if (!nearby.has(el)) clear(el);
    for (const [el, [rect, isTitle]] of nearby) {
      el.style.setProperty('--gx', (x - rect.left).toFixed(1) + 'px');
      el.style.setProperty('--gy', (y - rect.top).toFixed(1) + 'px');
      if (!styled.has(el)) {
        el.classList.add(isTitle ? 'ink-target' : 'light-target');
        styled.add(el);
      }
    }
  }

  function move(event) {
    if (!motion.matches || !event.isPrimary) return;
    if (!fields.size) init();
    clearTimeout(touchEnd);
    targetX = event.clientX;
    targetY = event.clientY;
    if (!active) { active = true; x = targetX; y = targetY; }
    schedule();
  }

  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerdown', move, { passive: true });
  window.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') touchEnd = setTimeout(stop, 850);
  }, { passive: true });
  window.addEventListener('pointercancel', stop);
  document.documentElement.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') stop();
  });
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  motion.addEventListener('change', stop);
})();
