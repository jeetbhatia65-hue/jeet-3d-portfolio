// Velvet Prism v3 – menu, 18+ notice, member-aware header, sign-up start form, click-token pass-through, 3D story.
const root = document.documentElement;
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* header + menu */
const header = document.querySelector('.site-header');
const onScroll = () => header && header.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();
const toggle = document.querySelector('.menu-toggle');
if (toggle) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('menu-open', open);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('menu-open')) { toggle.click(); toggle.focus(); } });
}

/* 18+ notice, remembered for this visit */
const bar = document.querySelector('.age-bar');
if (bar && store.get('vp-age') !== 'ok') {
  bar.hidden = false;
  const close = () => { bar.hidden = true; store.set('vp-age', 'ok'); };
  bar.querySelector('button').addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bar.hidden) close(); });
}

/* HilltopAds click token: carried in links and into the sign-up form, never stored in the browser */
const params = new URLSearchParams(location.search);
const keep = {};
['ctoken', 'zone', 'geo'].forEach((k) => { const v = params.get(k); if (v && /^[A-Za-z0-9_-]{1,128}$/.test(v)) keep[k] = v; });
if (Object.keys(keep).length) {
  document.querySelectorAll('a[href^="/"]').forEach((a) => {
    const u = new URL(a.getAttribute('href'), location.origin);
    Object.entries(keep).forEach(([k, v]) => u.searchParams.set(k, v));
    a.setAttribute('href', u.pathname + u.search + u.hash);
  });
}

/* header: logged-in members get a link to their area instead of "Sign up" */
const cta = document.querySelector('.cta-account');
if (cta && location.protocol !== 'file:') {
  fetch('/app/status.php', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null))
    .then((s) => {
      if (!s || !s.in) return;
      cta.textContent = cta.dataset.member;
      cta.setAttribute('href', cta.dataset.memberHref);
      const login = document.querySelector('.site-header .login');
      if (login) login.hidden = true;
    })
    .catch(() => {});
}

/* sign-up start forms: hand the click token to the registration page; in a static preview, explain instead */
document.querySelectorAll('form.signup').forEach((f) => {
  f.addEventListener('submit', (e) => {
    if (f.dataset.preview !== undefined) {
      e.preventDefault();
      let note = f.querySelector('.preview-note');
      if (!note) { note = document.createElement('p'); note.className = 'note wide preview-note'; note.setAttribute('role', 'status'); f.appendChild(note); }
      note.textContent = f.dataset.preview;
      return;
    }
    Object.entries(keep).forEach(([k, v]) => {
      if (k === 'geo' || f.querySelector(`input[name="${k}"]`)) return;
      const i = document.createElement('input');
      i.type = 'hidden'; i.name = k; i.value = v;
      f.appendChild(i);
    });
  });
});

/* goal cards pre-select the goal in the sign-up form, then the link scrolls there */
document.querySelectorAll('a[data-goal]').forEach((a) => {
  a.addEventListener('click', () => {
    const r = document.querySelector(`#anmelden input[name="goal"][value="${a.dataset.goal}"]`);
    if (r) r.checked = true;
  });
});

/* contact form */
const form = document.querySelector('form.contact-form');
if (form) {
  const t = form.querySelector('input[name="t"]');
  if (t) t.value = String(Date.now());
  const status = document.querySelector('.form-status');
  if (form.dataset.preview !== undefined) form.addEventListener('submit', (e) => { e.preventDefault(); if (status) { status.hidden = false; status.textContent = form.dataset.preview; } });
  if (status && (params.get('sent') || params.get('error'))) { status.hidden = false; status.textContent = params.get('sent') ? status.dataset.sent : status.dataset.error; }
}

/* 3D story: heart, rose, face */
const canvas = document.getElementById('vp-canvas');
function tierCount() {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  if ((coarse && Math.min(innerWidth, innerHeight) < 820) || mem <= 2 || cores <= 2) return 30000;
  if (innerWidth < 1100 || mem <= 4 || cores <= 4) return 50000;
  return 90000;
}
const layout = () => (innerWidth < 900 ? { scale: 0.4, x: 0, y: 0.5 } : { scale: 0.7, x: 0.42, y: 0 });
const cssColor = (name) => { const hex = getComputedStyle(root).getPropertyValue(name).trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); };

async function startStory(engineReadyAt) {
  const { createEngine } = await import('./particles/engine.js');
  const names = canvas.dataset.shapes.split(',');
  const engine = createEngine(canvas, { count: tierCount(), reduced, size: 1.9 });
  if (!engine) { root.classList.add('no-webgl'); return; }
  engine.setColors({ a: cssColor('--grain-a'), b: cssColor('--grain-b'), g: cssColor('--glint') });
  engine.setLayout(layout());
  addEventListener('resize', () => engine.setLayout(layout()));
  const chapters = [...document.querySelectorAll('.story [data-shape]')];
  let anchors = [], shown = null, ticking = false;
  const measure = () => { anchors = chapters.map((c) => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; }); };
  const update = () => {
    ticking = false;
    let i = 0;
    while (i < anchors.length - 2 && scrollY >= anchors[i + 1]) i++;
    const raw = Math.min(1, Math.max(0, (scrollY - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i])));
    const t = Math.min(1, Math.max(0, (raw - 0.3) / 0.4));
    const p = t * t * (3 - 2 * t), a = chapters[i].dataset.shape, b = chapters[i + 1].dataset.shape;
    if (reduced) {
      const now = p < 0.5 ? a : b;
      if (now !== shown) {
        const first = shown === null; shown = now;
        if (first) { engine.setTarget(a, b, p); return; }
        canvas.classList.add('is-fading');
        setTimeout(() => { engine.setTarget(a, b, p); engine.snap(); canvas.classList.remove('is-fading'); }, 220);
      }
      return;
    }
    engine.setTarget(a, b, p);
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  measure(); update();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); });
  addEventListener('load', () => { measure(); queue(); });
  // render only while the story is on screen
  new IntersectionObserver(([en]) => (en.isIntersecting ? engine.resume() : engine.pause())).observe(canvas.parentElement);
  const worker = new Worker(new URL('./particles/shapes.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => engine.addShape(e.data.name, { pos: e.data.pos, nrm: e.data.nrm });
  worker.postMessage({ names: [...new Set(names)], count: engine.count });
}
if (canvas) {
  // start when the story comes near, so the hero photo loads first
  const io = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    startStory().catch((err) => { console.warn(err); root.classList.add('no-webgl'); });
  }, { rootMargin: '600px 0px' });
  io.observe(canvas.parentElement);
}
