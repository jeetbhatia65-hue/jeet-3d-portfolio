// Video tours: a smooth pop-up player for the reels (portrait 9:16).
// openVideo(i) plays project i's reel; openVideo('showreel') / openVideo('tour') play the extra reels.
import { CONFIG, PROJECTS, waLink, fmtLen } from './data.js?v=9';

const $ = (s) => document.querySelector(s);
const ARROW = '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>';

let box, player, current = null, lastFocus = null, closeTimer = 0;
const listeners = new Set();

// every video, in the order "Next video" walks through them
function playlist() {
  const list = PROJECTS.map((p, i) => (p.reel ? i : null)).filter((i) => i !== null);
  return ['showreel', ...list, 'tour'].filter((k) => (typeof k === 'number' ? true : CONFIG[k] && CONFIG[k].reel));
}
function item(key) {
  if (typeof key === 'number') {
    const p = PROJECTS[key];
    return { ...p, label: `${String(key + 1).padStart(2, '0')} · ${p.kind}`, visit: p.url, visitText: 'Visit live site',
      wa: `Hi Jeet! I watched the ${p.title} video on your portfolio and I'd like a website like it. Can we talk?` };
  }
  const v = CONFIG[key];
  return { ...v, label: v.kind, visit: '#projects', visitText: 'See all projects',
    wa: "Hi Jeet! I watched your video and I'd like a 3D website. Can we talk?" };
}
export const hasVideo = (key) => (typeof key === 'number' ? !!(PROJECTS[key] && PROJECTS[key].reel) : !!(CONFIG[key] && CONFIG[key].reel));
export const onVideoToggle = (fn) => listeners.add(fn);
export const videoOpen = () => current !== null;

function build() {
  box = document.createElement('div');
  box.className = 'vmodal'; box.id = 'vmodal'; box.hidden = true;
  box.innerHTML = `
    <div class="vm-backdrop" data-close></div>
    <div class="vm-box" role="dialog" aria-modal="true" aria-labelledby="vm-title">
      <div class="vm-video">
        <video id="vm-player" playsinline controls preload="none" controlslist="nodownload"></video>
        <div class="vm-spin" aria-hidden="true"></div>
      </div>
      <div class="vm-info">
        <p class="tag" id="vm-kind"></p>
        <h3 id="vm-title"></h3>
        <p class="vm-blurb" id="vm-blurb"></p>
        <div class="vm-actions">
          <a class="btn btn-sky" id="vm-visit" target="_blank" rel="noopener"><span id="vm-visit-t">Visit live site</span>${ARROW}</a>
          ${CONFIG.whatsapp ? '<a class="btn btn-wa" id="vm-wa" target="_blank" rel="noopener"><svg class="wa-ico" aria-hidden="true"><use href="#i-chat"/></svg><span>Want one? WhatsApp me</span></a>' : ''}
        </div>
        <button class="vm-next" id="vm-next" type="button">Next video <span aria-hidden="true">›</span></button>
      </div>
      <button class="vm-close" id="vm-close" type="button" aria-label="Close video">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>`;
  document.body.append(box);
  player = $('#vm-player');
  box.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeVideo(); });
  $('#vm-close').addEventListener('click', closeVideo);
  $('#vm-next').addEventListener('click', () => {
    const list = playlist(), at = list.indexOf(current);
    load(list[(at + 1) % list.length], true);
  });
  $('#vm-visit').addEventListener('click', (e) => {
    if ($('#vm-visit').getAttribute('href') === '#projects') { e.preventDefault(); closeVideo(); document.getElementById('projects').scrollIntoView({ behavior: 'smooth' }); }
  });
  addEventListener('keydown', (e) => {
    if (current === null) return;
    if (e.key === 'Escape') { e.preventDefault(); closeVideo(); }
    if (e.key === 'Tab') {                       // keep keyboard focus inside the player
      const f = [...box.querySelectorAll('video,a[href],button')].filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  const ready = () => box.classList.add('ready');
  player.addEventListener('playing', ready);
  player.addEventListener('canplay', ready);
  player.addEventListener('waiting', () => box.classList.remove('ready'));
}

function load(key, autoplay) {
  current = key;
  const v = item(key);
  box.classList.remove('ready');
  $('#vm-kind').textContent = v.label;
  $('#vm-title').textContent = v.title;
  $('#vm-blurb').textContent = v.blurb;
  const visit = $('#vm-visit'); visit.href = v.visit; $('#vm-visit-t').textContent = v.visitText;
  if (v.visit.startsWith('#')) visit.removeAttribute('target'); else visit.target = '_blank';
  const wa = $('#vm-wa'); if (wa) wa.href = waLink(v.wa);
  box.classList.toggle('wide', !!v.wide);           // landscape videos get a wide player
  box.querySelector('.vm-video').style.backgroundImage = `url("${v.poster}")`;
  player.querySelectorAll('track').forEach((t) => t.remove());
  player.crossOrigin = 'anonymous';
  player.poster = v.poster;
  player.src = v.reel;
  if (v.vtt) {                                       // captions, shown from the start
    const tr = document.createElement('track');
    tr.kind = 'captions'; tr.label = 'English'; tr.srclang = 'en'; tr.src = v.vtt; tr.default = true;
    player.append(tr);
    tr.addEventListener('load', () => { if (tr.track) tr.track.mode = 'showing'; });
  }
  if (autoplay) {
    const p = player.play();
    if (p && p.catch) p.catch(() => { player.muted = true; player.play().catch(() => {}); });
  }
}

export function openVideo(key) {
  if (!hasVideo(key)) return false;
  if (!box) build();
  clearTimeout(closeTimer);
  lastFocus = document.activeElement;
  player.muted = false;
  box.hidden = false; box.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('vm-open');
  load(key, true);                                  // started inside the click, so it can play with sound
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('open')));
  setTimeout(() => $('#vm-close').focus({ preventScroll: true }), 60);
  listeners.forEach((fn) => fn(true));
  return true;
}

export function closeVideo() {
  if (current === null) return;
  current = null;
  box.classList.remove('open');
  player.pause();
  document.documentElement.classList.remove('vm-open');
  listeners.forEach((fn) => fn(false));
  closeTimer = setTimeout(() => {
    box.hidden = true; box.setAttribute('aria-hidden', 'true');
    player.removeAttribute('src'); player.load();    // stop downloading the video
  }, 320);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

// any element with data-video="3" (a project index) or data-video="showreel" / "tour" opens that video
export function bindVideoButtons(root = document) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-video]');
    if (!b) return;
    const k = b.dataset.video, key = /^\d+$/.test(k) ? +k : k;
    if (openVideo(key)) e.preventDefault();
  });
}
