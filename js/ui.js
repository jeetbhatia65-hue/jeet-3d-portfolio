// Page UI: cursor, magnetic buttons, tilt cards, reveals, counters, nav, form, project panel.
import { CONFIG, PROJECTS, waLink, fmtLen } from './data.js?v=9';
import { bindVideoButtons } from './video.js?v=9';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

export function initUI() {
  // basics from config
  $('#yr').textContent = new Date().getFullYear();
  $('#co').textContent = CONFIG.company;
  const statSites = $('#stat-sites'); if (statSites) statSites.dataset.count = PROJECTS.length;
  const mail = $('#c-mail'); mail.href = 'mailto:' + CONFIG.email; $('#c-mail-text').textContent = CONFIG.email;
  // WhatsApp click-to-chat everywhere (.wa-link), number shown in .wa-num
  const hasWA = !!CONFIG.whatsapp;
  $$('.wa-link').forEach((a) => { if (hasWA) a.href = waLink(); else a.hidden = true; });
  $$('.wa-only').forEach((el) => { el.hidden = !hasWA; });
  $$('.wa-num').forEach((n) => { n.textContent = CONFIG.whatsappDisplay || '+' + CONFIG.whatsapp; });
  const openLink = (url) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
  $('#c-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(CONFIG.email); $('#c-copy span').textContent = 'Copied!'; }
    catch { $('#c-copy span').textContent = CONFIG.email; }
    setTimeout(() => { $('#c-copy span').textContent = 'Copy email'; }, 1800);
  });
  $('#c-form').addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, note = $('#form-note');
    const via = (e.submitter && e.submitter.dataset.via) || (hasWA ? 'wa' : 'mail');
    const name = f.name.value.trim(), email = f.email.value.trim(), msg = f.msg.value.trim();
    if (!name || !msg) { note.textContent = 'Please add your name and your idea.'; return; }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) { note.textContent = 'That email looks incomplete.'; return; }
    const who = email ? `${name} (${email})` : name;
    if (via === 'wa' && hasWA) {
      openLink(waLink(`Hi Jeet! I'm ${who}.\n\n${msg}\n\n(Sent from your 3D portfolio)`));
      note.textContent = `Opening WhatsApp… If nothing opens, message ${CONFIG.whatsappDisplay}.`;
    } else {
      location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('3D website enquiry from ' + name)}&body=${encodeURIComponent(`${msg}\n\n— ${who}`)}`;
      note.textContent = `Your email app should open now. If it doesn't, write to ${CONFIG.email}.`;
    }
  });

  // split hero words (hover jump)
  const h1 = $('.split');
  if (h1) {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t.trim()) { frag.append(t); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('hl')) walk(n);
      });
    };
    walk(h1);
    $$('.hl', h1).forEach((e) => e.classList.add('w'));
  }

  // nav
  const burger = $('#burger'), links = $('#links');
  burger.addEventListener('click', () => { const o = links.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  links.addEventListener('click', () => { links.classList.remove('open'); burger.setAttribute('aria-expanded', false); });
  let lastY = scrollY;
  const cueRow = $('#cue-row'), waFloat = $('#wa-float'), projPanel = $('#proj-panel');
  function onScroll() {
    const y = scrollY; $('#nav').classList.toggle('hide', y > lastY + 4 && y > 300 && !links.classList.contains('open')); if (Math.abs(y - lastY) > 4) lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('.progress span').style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    if (cueRow) cueRow.classList.toggle('gone', y > innerHeight * .12);
    if (waFloat && projPanel) {   // on phones, ride above the project panel instead of covering its arrows
      const r = projPanel.getBoundingClientRect(), stacked = innerWidth <= 860 && innerWidth < innerHeight;
      const lift = stacked && r.top < innerHeight && r.bottom > innerHeight - 110 ? Math.max(0, innerHeight - r.top - 6) : 0;
      waFloat.style.setProperty('--lift', lift + 'px');
    }
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  if (projPanel) new ResizeObserver(onScroll).observe(projPanel);   // panel height changes per project
  if (waFloat) {
    const cio = new IntersectionObserver((es) => es.forEach((e) => waFloat.classList.toggle('away', e.isIntersecting)), { threshold: .2 });
    cio.observe($('#contact'));
    if (fine) { setTimeout(() => waFloat.classList.add('peek'), 2600); setTimeout(() => waFloat.classList.remove('peek'), 7600); }
  }
  const secs = $$('main section[id]'); const navA = $$('.links a');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) navA.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => io.observe(s));

  // reveal + counters
  const rio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; const el = e.target; rio.unobserve(el);
    const d = [...el.parentElement.children].indexOf(el) * 90; setTimeout(() => el.classList.add('in'), d);
    $$('[data-count]', el).forEach(count);
  }), { threshold: .18 });
  $$('.reveal').forEach(el => rio.observe(el));
  function count(el) {
    const to = +el.dataset.count, suf = el.dataset.suffix || ''; const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  // ripple on buttons
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn'); if (!b) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), sp = document.createElement('span'); sp.className = 'ripple';
    sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`; b.append(sp); setTimeout(() => sp.remove(), 750);
  });

  if (fine) {
    document.body.classList.add('has-cursor');
    // cursor: the real pointer stays visible, so it is never slow; a light ring glides around it
    const ring = $('.cursor-ring'); let mx = -100, my = -100, rx = mx, ry = my, seen = false, running = false, lastF = 0;
    function step(now) {
      const dt = lastF ? Math.min(.1, (now - lastF) / 1000) : .016; lastF = now;
      const k = 1 - Math.exp(-dt * 38);                       // ~25 ms catch-up at any frame rate
      rx += (mx - rx) * k; ry += (my - ry) * k;
      if (Math.abs(mx - rx) < .3 && Math.abs(my - ry) < .3) { rx = mx; ry = my; }
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      if (rx !== mx || ry !== my) requestAnimationFrame(step); else { running = false; lastF = 0; }
    }
    // bubble trail: a small pool of reused dots, one every ~40px of movement
    const pool = Array.from({ length: 10 }, () => { const t = document.createElement('i'); t.className = 'trail'; document.body.append(t); return t; });
    let pi = 0, lx = 0, ly = 0, lastT = 0;
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX; my = e.clientY;
      if (!seen) { seen = true; rx = mx; ry = my; }
      if (!running) { running = true; requestAnimationFrame(step); }
      const now = performance.now();
      if (now - lastT > 70 && Math.hypot(mx - lx, my - ly) > 42) {
        lastT = now; lx = mx; ly = my;
        const t = pool[pi++ % pool.length], s = 5 + Math.random() * 7;
        t.getAnimations().forEach((a) => a.cancel());
        t.style.cssText = `width:${s}px;height:${s}px;left:${mx - s / 2}px;top:${my - s / 2}px`;
        t.animate([{ transform: 'translate(0,0) scale(1)', opacity: .8 }, { transform: `translate(${(Math.random() - .5) * 18}px,${-18 - Math.random() * 18}px) scale(.3)`, opacity: 0 }], { duration: 520, easing: 'ease-out' });
      }
    }, { passive: true });
    document.addEventListener('pointerover', (e) => { if (e.target.closest('a,button,input,textarea,.tilt,.stat,.chips span,.w')) ring.classList.add('hover'); });
    document.addEventListener('pointerout', (e) => { if (e.target.closest('a,button,input,textarea,.tilt,.stat,.chips span,.w')) ring.classList.remove('hover'); });
    document.addEventListener('pointerdown', () => ring.classList.add('down'));
    document.addEventListener('pointerup', () => ring.classList.remove('down'));

    // magnetic buttons
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); const x = (e.clientX - r.left - r.width / 2) * .22, y = (e.clientY - r.top - r.height / 2) * .3; b.style.transition = 'transform .12s ease-out,box-shadow .35s,background .3s'; b.style.transform = `translate(${x}px,${y - 4}px) scale(1.05)`; });
      b.addEventListener('pointerleave', () => { b.style.transition = ''; b.style.transform = ''; });
    });
    // tilt cards
    $$('.tilt').forEach((c) => {
      c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; c.style.transition = 'transform .12s ease-out,box-shadow .4s,background .3s'; c.style.transform = `perspective(800px) rotateY(${px * 12}deg) rotateX(${-py * 12}deg) translateY(-8px) scale(1.02)`; });
      c.addEventListener('pointerleave', () => { c.style.transition = 'box-shadow .4s,background .3s,transform .6s cubic-bezier(.22,1.4,.36,1),opacity .8s'; c.style.transform = ''; });
    });
  }

  // project panel
  const panel = $('#proj-panel'), dots = $('#pp-dots');
  bindVideoButtons(document);
  PROJECTS.forEach((p, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Project ' + (i + 1) + ': ' + p.title); b.dataset.i = i; dots.append(b); });
  let cur = -2;
  function setPanel(i) {
    if (i === cur) return; cur = i; panel.classList.add('swap');
    setTimeout(() => {
      const P = PROJECTS.length; const visit = $('#pp-visit'), vt = $('#pp-visit-t');
      if (i < 0) {
        $('#pp-kind').textContent = 'My 3D projects'; $('#pp-num').textContent = '★'; $('#pp-title').textContent = 'Flip through the book';
        $('#pp-blurb').textContent = 'Keep scrolling and the pages turn. Click a page to watch its video tour, or visit the live website.';
        $('#pp-tags').innerHTML = ''; visit.href = '#projects'; visit.removeAttribute('target'); vt.textContent = 'Scroll to start';
      } else if (i >= P) {
        $('#pp-kind').textContent = 'What\'s next?'; $('#pp-num').textContent = '♥'; $('#pp-title').textContent = 'Your project next?';
        $('#pp-blurb').textContent = hasWA ? 'A 3D website, a store, a launch page. Message me on WhatsApp and I\'ll make it feel alive.' : 'A 3D website, a store, a launch page — tell me the idea and I\'ll make it feel alive.';
        $('#pp-tags').innerHTML = '';
        if (hasWA) { visit.href = waLink(); visit.target = '_blank'; vt.textContent = 'WhatsApp me'; }
        else { visit.href = '#contact'; visit.removeAttribute('target'); vt.textContent = 'Start a project'; }
      } else {
        const p = PROJECTS[i];
        $('#pp-kind').textContent = p.kind; $('#pp-num').textContent = String(i + 1).padStart(2, '0'); $('#pp-title').textContent = p.title; $('#pp-blurb').textContent = p.blurb;
        $('#pp-tags').innerHTML = p.tags.map(t => `<span>${t}</span>`).join(''); visit.href = p.url; visit.target = '_blank'; vt.textContent = 'Visit live site';
      }
      const pv = $('#pp-video'), pr = i >= 0 && i < P ? PROJECTS[i] : null;
      if (pr && pr.reel) {
        pv.hidden = false; pv.dataset.video = String(i);
        $('#pp-video-img').style.backgroundImage = `url("${pr.poster}")`;
        $('#pp-video-img').classList.toggle('wide', !!pr.wide);
        $('#pp-video b').textContent = `Watch the ${(pr.videoLabel || 'video tour').toLowerCase()}`;
        $('#pp-video-len').textContent = pr.wide ? `${fmtLen(pr.secs)} · step by step, with captions` : `${fmtLen(pr.secs)} · see the website in action`;
      } else pv.hidden = true;
      $$('button', dots).forEach((b, k) => b.classList.toggle('on', k === i));
      panel.classList.remove('swap');
    }, 200);
  }
  setPanel(-1);

  return {
    setPanel,
    onDot(fn) { dots.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) fn(+b.dataset.i); }); },
    onPrevNext(fn) { $('#pp-prev').addEventListener('click', () => fn(-1)); $('#pp-next').addEventListener('click', () => fn(1)); },
    get panelIndex() { return cur; },
  };
}
