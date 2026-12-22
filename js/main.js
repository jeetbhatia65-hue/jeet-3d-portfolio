import * as THREE from './vendor/three.module.js';
import { PROJECTS, CONFIG, waLink } from './data.js?v=9';
import { buildTextures } from './textures.js?v=9';
import { Book } from './book.js?v=9';
import { createMascot } from './mascot.js?v=9';
import { createProps } from './props.js?v=9';
import { initUI } from './ui.js?v=9';
import { openVideo, onVideoToggle } from './video.js?v=9';

const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const ui = initUI();
const loader = $('#loader');
const hideLoader = () => setTimeout(() => loader.classList.add('done'), 350);

(async function start() {
  const canvas = $('#gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.body.classList.add('no-webgl'); hideLoader(); return;
  }
  const small = Math.min(innerWidth, innerHeight) < 700;
  let pr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.5);   // lowered further below if frames get slow
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

  await Promise.race([
    Promise.all([document.fonts.load('800 40px Poppins'), document.fonts.load('700 30px Nunito')]),
    new Promise((r) => setTimeout(r, 1800)),
  ]).catch(() => {});

  const scene = new THREE.Scene();
  const bgc = document.createElement('canvas'); bgc.width = 2; bgc.height = 256;
  const bx = bgc.getContext('2d'), bg = bx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#4a97ff'); bg.addColorStop(.5, '#9ccfff'); bg.addColorStop(1, '#e8f4ff');
  bx.fillStyle = bg; bx.fillRect(0, 0, 2, 256);
  const bgt = new THREE.CanvasTexture(bgc); bgt.colorSpace = THREE.SRGBColorSpace; scene.background = bgt;

  scene.add(new THREE.HemisphereLight(0xeef6ff, 0xd9e8ff, 1.6));
  const sun = new THREE.DirectionalLight(0xf5f9ff, 2.3); sun.position.set(7, 14, 8);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, .1, 200);

  const tex = buildTextures();
  // the projects section grows with the number of book leaves, so each page turn keeps the same scroll length
  document.getElementById('projects').style.height = `calc(100svh * ${(1 + (tex.N - 1) * 1.08).toFixed(2)})`;
  const book = new Book(tex); scene.add(book.group);
  const props = createProps(); scene.add(props.group);
  const mascot = createMascot(); scene.add(mascot.group);
  const N = tex.N, P = PROJECTS.length;

  /* ---------- poses ---------- */
  // cam = camera position, look = target, sx/sy = how far the scene is pushed right/down (fraction of screen),
  // m = mascot [x, z, rotY, scale], need = half-width (world units) that must stay visible
  const POSES = {
    // lk = which left-hand text panel the 3D must stay clear of, ext = book's world x-extent in that pose
    hero:     { cam: [0, 5.2, 10.6], look: [0, .2, .2], sx: .20, sy: 0,   m: [2.2, 1.8, -.25, .66], need: 4.6, lk: 'hero', ext: [-1.55, 1.55], say: "Hi! I'm Jeet's buddy!" },
    about:    { cam: [0, 9.4, 7.0],  look: [0, 0, .3],  sx: .20, sy: -.03,   m: [3.7, 2.5, -.3, .5],  need: 4.8, lk: 'about', ext: [-3.05, 3.05], say: 'Meet Jeet, the builder!' },
    proj:     { cam: [0, 10.6, 4.4], look: [0, 0, .2],  sx: .17, sy: -.07,   m: [3.8, 2.7, -.35, .5], need: 4.6, lk: 'proj', ext: [-3.05, 3.05], say: 'Keep scrolling to flip!' },
    services: { cam: [-1.5, 9.5, 9],  look: [0, 0, -.5], sx: 0,  sy: 0,   m: [3.9, 2.0, -.5, .55], need: 6.2, say: 'Pick something fun!' },
    process:  { cam: [1.5, 9.5, 9],   look: [0, 0, -.5], sx: 0,  sy: 0,   m: [6.7, 2.0, -.5, .55], need: 6.2, say: 'Just 4 easy steps!' },
    pricing:  { cam: [-1, 8.5, 9.4],  look: [0, 0, -.2], sx: 0,  sy: 0,   m: [4.4, 2.0, -.5, .55], need: 6.2, say: "Let's find your fit!" },
    contact:  { cam: [0, 7.2, 9.4],   look: [0, 0, .4],  sx: 0,  sy: 0,   m: [4.9, 2.2, -.5, .55],  need: 5.6, say: CONFIG.whatsapp ? 'Message Jeet on WhatsApp!' : 'Say hello! I am excited!' },
  };
  const HERO_SAY = [POSES.hero.say, "Scroll down, I'll open the book!"];
  const PROJ_SAY = ['Click the page to visit!', 'Fancy a look? Click it!', 'Ooh, this one is fun!', "It's live! Give it a click!"];
  const REEL_SAY = ['Click the page for a video tour!', 'This one has a video. Click it!', 'Watch it in action: click the page!'];
  const poseState = { cam: new THREE.Vector3(), look: new THREE.Vector3(), sx: 0, sy: 0, m: [0, 0, 0, 1], first: true };

  const S = {}; // section offsets
  const L = { hero: .5, about: .5, proj: .5 }; // right edge of each left-hand panel, as a fraction of screen width
  function measure() {
    ['hero', 'about', 'projects', 'services', 'process', 'pricing', 'contact'].forEach((id) => {
      const el = document.getElementById(id), r = el.getBoundingClientRect();
      S[id] = { top: r.top + scrollY, h: r.height };
    });
    const edge = (sel) => { const el = document.querySelector(sel); return el ? clamp(el.getBoundingClientRect().right / innerWidth, 0, 1) : .5; };
    L.hero = edge('.hero-copy'); L.about = edge('.about-card'); L.proj = edge('.proj-panel');
  }
  const R = () => Math.max(1, S.projects.h - innerHeight);
  const projY = (i) => S.projects.top + R() * (i + 1) / (N - 1);   // scroll position where project i is showing

  function keys() {
    const vh = innerHeight;
    return [
      [0, 'hero'], [S.about.top - vh * .85, 'hero'],
      [S.about.top - vh * .15, 'about'], [S.about.top + vh * .35, 'about'],
      [S.projects.top, 'proj'], [S.projects.top + R(), 'proj'],
      [S.services.top - vh * .1, 'services'], [S.process.top - vh * .1, 'process'],
      [S.pricing.top - vh * .1, 'pricing'], [S.contact.top - vh * .1, 'contact'],
    ];
  }
  function fitPose(p) {
    const aspect = innerWidth / innerHeight, mobile = aspect < .95;
    const cam = new THREE.Vector3(...p.cam), look = new THREE.Vector3(...p.look);
    const dist = cam.distanceTo(look), halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * aspect;
    let k = Math.max(1, (mobile ? p.need * .72 : p.need) / halfW);
    const mk = clamp(aspect / 1.4, .42, 1);
    const m = [p.m[0] * mk, p.m[1], p.m[2], p.m[3] * (mobile ? .8 : 1)];
    let sx = mobile ? 0 : p.sx;
    if (!mobile && p.lk) {
      // Tablets, small laptops, narrow windows: if the text panel would cover the book, refit the scene into the free space.
      const PS = 1.12, g = .03, Lp = L[p.lk];
      const x0 = p.ext[0], x1 = Math.max(p.ext[1], m[0] + 1.5 * m[3]);   // book + mascot (incl. its ears and perspective)
      let hw = halfW * k;
      const leftEdge = .5 + sx + (x0 - look.x) * PS / (2 * hw);
      if (leftEdge < Lp - .01) {
        const F = Math.max(.2, 1 - Lp - 2 * g);
        const full = (x1 - x0) * PS / (2 * F);
        if (full <= hw * 1.3) {            // whole scene fits with a small zoom-out: centre it in the free space
          hw = Math.max(hw, full);
          sx = Lp + g + F / 2 - .5 - ((x0 + x1) / 2 - look.x) * PS / (2 * hw);
        } else {                           // open book: spine at the panel edge, right page + mascot in view
          hw = Math.max(hw, (x1 - look.x) * PS / (2 * F));
          sx = Lp + g - .5;
        }
        k = hw / halfW;
      }
    }
    cam.sub(look).multiplyScalar(k).add(look);
    return { cam, look, sx, sy: mobile ? (p === POSES.hero ? .2 : p === POSES.proj ? -.2 : p === POSES.about ? -.12 : 0) : p.sy, m };
  }
  function sample(y) {
    const K = keys(); let a = K[0], b = K[K.length - 1];
    if (y <= K[0][0]) b = a; else if (y >= b[0]) a = b;
    else for (let i = 0; i < K.length - 1; i++) if (y >= K[i][0] && y <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
    const t = a === b || b[0] === a[0] ? 0 : smooth((y - a[0]) / (b[0] - a[0]));
    const A = fitPose(POSES[a[1]]), B = fitPose(POSES[b[1]]);
    return {
      cam: A.cam.clone().lerp(B.cam, t), look: A.look.clone().lerp(B.look, t),
      sx: A.sx + (B.sx - A.sx) * t, sy: A.sy + (B.sy - A.sy) * t,
      m: A.m.map((v, i) => v + (B.m[i] - v) * t), name: t < .5 ? a[1] : b[1],
    };
  }
  function targets(y) {
    const vh = innerHeight, tp = new Array(N).fill(0);
    tp[0] = clamp((y - (S.about.top - vh * .5)) / (vh * .75), 0, 1);
    const u = clamp((y - S.projects.top) / R(), 0, 1) * (N - 1);
    for (let k = 1; k < N; k++) tp[k] = clamp((u - (k - 1) - .2) / .6, 0, 1);   // each flip happens mid-segment, pages rest at both ends
    return tp;
  }

  /* ---------- pointer / picking ---------- */
  const ptr = new THREE.Vector2(0, 0), pS = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
  let overCanvas = false, hit = null, bookHover = 0, bookHoverT = 0, down = null, needPick = false, hoverKey = null, ringEl = null;
  function pickAt() {
    ray.setFromCamera(ptr, camera);
    book.group.updateMatrixWorld(true);
    const list = [mascot.group, ...props.pick, ...book.pickables()];
    const h = ray.intersectObjects(list, true)[0];
    if (!h) return null;
    let o = h.object;
    if (o.userData.bookPage) return { type: 'page', obj: o };
    while (o) { if (o.userData.isMascot) return { type: 'mascot' }; if (o.userData.hover) return { type: 'prop', obj: o }; o = o.parent; }
    return null;
  }
  function setHover(h) {
    hit = h;
    const key = h ? (h.type === 'prop' ? h.obj : h.type) : null;
    if (key === hoverKey) return;                         // nothing changed: no DOM or material work
    hoverKey = key;
    props.pick.forEach((o) => (o.userData.hover.target = h && h.obj === o ? 1 : 0));
    mascot.setHover(h && h.type === 'mascot');
    bookHoverT = h && h.type === 'page' ? 1 : 0;
    ringEl = ringEl || document.querySelector('.cursor-ring'); if (ringEl) ringEl.classList.toggle('hover', !!h);
    canvas.style.cursor = h ? 'pointer' : '';
  }
  // pointer moves only record the position; the 3D hit-test runs at most once per frame in the loop
  addEventListener('pointermove', (e) => {
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    overCanvas = e.target === canvas;
    if (e.pointerType === 'touch') return;
    if (overCanvas) needPick = true; else if (hoverKey !== null) setHover(null);
  }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = e.timeStamp - down.t; down = null;   // event times, so a busy frame can't swallow a click
    if (moved > 8 || dt > 900) return;
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    const h = pickAt(); if (!h) return;
    if (h.type === 'mascot') { mascot.jump(); return; }
    if (h.type === 'prop') { h.obj.userData.hover.kick = 1; return; }
    if (h.type === 'page') {
      const cur = book.cur;
      if (cur >= N) { if (CONFIG.whatsapp) openLink(waLink()); else go('contact'); return; }
      if (cur === 0) { go('about'); return; }
      const s = cur - 1;
      if (s === 0) { scrollTo({ top: projY(0), behavior: 'smooth' }); return; }
      if (s >= 1 && s <= P) { if (!openVideo(s - 1)) openLink(PROJECTS[s - 1].url); }
    }
  });
  function go(id) { scrollTo({ top: S[id].top, behavior: 'smooth' }); }
  function openLink(url) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
  ui.onDot((i) => scrollTo({ top: projY(i), behavior: 'smooth' }));
  ui.onPrevNext((d) => { const i = clamp(ui.panelIndex + d, -1, P); scrollTo({ top: i < 0 ? S.projects.top : projY(i), behavior: 'smooth' }); });

  /* ---------- bubble ---------- */
  const bubble = $('#bubble'); let bubbleText = '', bubbleHide = 0, bubbleVis = false, bSize = null, uiBlock = false, uiTick = 0; const v3 = new THREE.Vector3();
  function say(text) {
    if (text === bubbleText) return; bubbleText = text; bubble.firstElementChild.textContent = text; bubble.classList.add('show'); bubbleVis = true; bSize = null; uiTick = 0;
    if (window.gsap) gsap.fromTo(bubble.firstElementChild, { scale: .5, transformOrigin: '50% 130%' }, { scale: 1, duration: .55, ease: 'back.out(2.4)' });
    bubbleHide = 5.5;
  }

  // the bubble never covers buttons, panels or the WhatsApp button (matters on phones)
  const avoid = ['.cta-row', '.scroll-cue', '#wa-float', '#proj-panel', '.about-card'].map((q) => document.querySelector(q)).filter(Boolean);
  function hitsUI(l, t, r, b) {
    for (const el of avoid) {
      if (el.closest('.gone') || el.classList.contains('away')) continue;
      const q = el.getBoundingClientRect();
      if (q.width && r > q.left - 8 && l < q.right + 8 && b > q.top - 8 && t < q.bottom + 8) return true;
    }
    return false;
  }

  /* ---------- resize ---------- */
  // The canvas is resized inside the animation frame, right before it is drawn: resizing it between
  // frames clears it, which showed as a flash (on phones every time the address bar slid in or out).
  let sizeDirty = false;
  function applySize() {
    sizeDirty = false;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  }
  function resize() { sizeDirty = true; measure(); bSize = null; }
  addEventListener('resize', resize); applySize(); measure();
  addEventListener('load', measure);
  new ResizeObserver(measure).observe(document.body);

  /* ---------- loop ---------- */
  const prog = new Array(N).fill(0); let last = performance.now(), t = 0, frames = 0, activeName = '', lastProj = -2, heroT = 2.2, heroMsg = 0, perfAcc = 0, perfN = 0;
  // while a video plays, the 3D scene stops drawing so the video stays smooth
  let videoPlaying = false;
  onVideoToggle((on) => { videoPlaying = on; });
  function frame(now) {
    requestAnimationFrame(frame);
    if (videoPlaying) { last = now; return; }
    const rdt = Math.min(1, (now - last) / 1000), dt = Math.min(.05, rdt); last = now; t += dt;
    if (sizeDirty) applySize();
    const y = scrollY, s = sample(y), k = poseState.first ? 1 : 1 - Math.exp(-dt * 4.2);
    poseState.first = false;
    poseState.cam.lerp(s.cam, k); poseState.look.lerp(s.look, k);
    poseState.sx += (s.sx - poseState.sx) * k; poseState.sy += (s.sy - poseState.sy) * k;
    poseState.m = poseState.m.map((v, i) => v + (s.m[i] - v) * k);
    const kq = 1 - Math.exp(-dt * 9); pS.x += (ptr.x - pS.x) * kq; pS.y += (ptr.y - pS.y) * kq;   // smoothed mouse parallax
    camera.position.copy(poseState.cam).add(v3.set(pS.x * .38, pS.y * .22, 0));
    camera.lookAt(poseState.look);
    camera.setViewOffset(innerWidth, innerHeight, -poseState.sx * innerWidth, -poseState.sy * innerHeight, innerWidth, innerHeight);

    const tp = targets(y), kp = 1 - Math.exp(-dt * 7);
    for (let i = 0; i < N; i++) { prog[i] += (tp[i] - prog[i]) * kp; if (Math.abs(tp[i] - prog[i]) < .003) prog[i] = tp[i]; }
    bookHover += (bookHoverT - bookHover) * (1 - Math.exp(-dt * 9));
    book.update(prog, bookHover);

    mascot.group.position.set(poseState.m[0], 0.05, poseState.m[1]);
    mascot.group.rotation.y = poseState.m[2]; mascot.group.scale.setScalar(poseState.m[3]);
    mascot.update(dt, t, ptr);
    props.update(dt, t);
    if (overCanvas && !down && (needPick || frames % 6 === 0)) { needPick = false; setHover(pickAt()); }

    // panel + bubble text
    let sum = 0; for (const p of prog) sum += p;
    const spread = Math.round(sum) - 1;                              // 0 about, 1..P projects, P+1 cta
    const inProj = y > S.projects.top - innerHeight * .4 && y < S.projects.top + R() + innerHeight * .4;
    if (inProj) {
      const pi = clamp(spread - 1, -1, P);
      ui.setPanel(pi);
      if (pi !== lastProj) { lastProj = pi; say(pi < 0 ? POSES.proj.say : pi >= P ? 'Your project next?!' : PROJECTS[pi].reel ? REEL_SAY[pi % REEL_SAY.length] : PROJ_SAY[pi % PROJ_SAY.length]); }
    } else if (s.name !== activeName) { activeName = s.name; lastProj = -2; say(POSES[s.name].say); }
    // in the hero, the mascot alternates its hello with a nudge to scroll
    if (!inProj && s.name === 'hero' && y < innerHeight * .5) { heroT += rdt; if (heroT > 5.2) { heroT = 0; heroMsg ^= 1; say(HERO_SAY[heroMsg]); } }
    else { heroT = 0; heroMsg = 0; }

    bubbleHide -= dt;
    if (bubbleHide > 0) {
      mascot.headWorld(v3).project(camera);
      const sx = (v3.x * .5 + .5) * innerWidth, sy = (-v3.y * .5 + .5) * innerHeight;
      const mobile = innerWidth / innerHeight < .95, bubbleOk = !mobile || activeName === 'hero' || inProj;
      if (!bSize) bSize = [bubble.offsetWidth, bubble.offsetHeight];   // measured once per message, not every frame
      const [bw, bh] = bSize;
      if (uiTick-- <= 0) { uiTick = 3; uiBlock = hitsUI(sx - bw / 2, sy - 8 - bh, sx + bw / 2, sy - 8); }
      const vis = bubbleOk && v3.z < 1 && sx > 70 && sx < innerWidth - 70 && sy > 90 && !uiBlock;
      bubble.style.transform = `translate(${sx}px,${sy - 8}px) translate(-50%,-100%)`;
      if (vis !== bubbleVis) { bubbleVis = vis; bubble.classList.toggle('show', vis); }
    } else if (bubbleVis) { bubbleVis = false; bubble.classList.remove('show'); }

    // keep motion smooth on slower computers: if frames take too long, render at a lower resolution
    if (t > 3) {
      perfAcc += Math.min(rdt, .1); perfN++;
      if (perfAcc > 1.5) {
        const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
        if (avg > 1 / 45 && pr > 1) { pr = Math.max(1, Math.round((pr - .25) * 100) / 100); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); }
      }
    }

    if (++frames === 3) { hideLoader(); }
    renderer.render(scene, camera);
  }
  // make the bubble use its own scale via gsap on an inner transform-free property
  bubble.style.left = '0'; bubble.style.top = '0';
  requestAnimationFrame(frame);
  window.__dbg = { scene, camera, book, mascot, prog, S, poseState, renderer };
})();
