// Draws every page of the 3D book onto canvases (no image files needed).
import * as THREE from './vendor/three.module.js';
import { PROJECTS, CONFIG, fmtLen } from './data.js?v=9';

const PW = 768, PH = 1024;
const FH = '"Poppins","Trebuchet MS","Segoe UI",Arial,sans-serif';
const FB = '"Nunito","Segoe UI",Arial,sans-serif';
const NAVY = '#0d2a57', SKY = '#6cb8ff', ROYAL = '#2f63e8', AQUA = '#5fd3ff';
// a different blue for every project page
const BLUES = ['#2f7bff', '#1c49c9', '#22b8ff', '#4f6bff', '#0e8fe0', '#3d8bff', '#6a9cff'];

const RS = Math.min(innerWidth, innerHeight) < 700 ? 0.75 : 1;   // lighter page textures on phones
function mk() {
  const c = document.createElement('canvas');
  c.width = Math.round(PW * RS); c.height = Math.round(PH * RS);
  const ctx = c.getContext('2d'); ctx.scale(RS, RS);
  return [c, ctx];
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, font, color) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = s.split(' '); let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); line = w; y += lh; } else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}
function chip(ctx, s, x, y, bg, fg) {
  ctx.font = `700 26px ${FB}`;
  const w = ctx.measureText(s).width + 40;
  rr(ctx, x, y, w, 52, 26); ctx.fillStyle = bg; ctx.fill();
  text(ctx, s, x + 20, y + 35, `700 26px ${FB}`, fg);
  return w + 12;
}
function paper(ctx, side) {
  const g = ctx.createLinearGradient(0, 0, 0, PH);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9f6ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  ctx.fillStyle = 'rgba(124,196,255,.20)';
  for (let y = 44; y < PH; y += 52) for (let x = 44; x < PW; x += 52) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
  const sx = side === 'L' ? PW : 0, ex = side === 'L' ? PW - 110 : 110;
  const g2 = ctx.createLinearGradient(sx, 0, ex, 0);
  g2.addColorStop(0, 'rgba(30,70,120,.30)'); g2.addColorStop(1, 'rgba(30,70,120,0)');
  ctx.fillStyle = g2; ctx.fillRect(Math.min(sx, ex), 0, 110, PH);
}
function pageNo(ctx, n, side) {
  text(ctx, String(n).padStart(2, '0'), side === 'L' ? 56 : PW - 56, PH - 44, `700 26px ${FH}`, 'rgba(30,58,95,.45)', side === 'L' ? 'left' : 'right');
}
function bot(ctx, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  // antenna
  ctx.strokeStyle = '#3d95f0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(0, -108); ctx.stroke();
  ctx.fillStyle = AQUA; ctx.beginPath(); ctx.arc(0, -114, 12, 0, 7); ctx.fill();
  // ears
  ctx.fillStyle = AQUA; rr(ctx, -92, -14, 16, 40, 8); ctx.fill(); rr(ctx, 76, -14, 16, 40, 8); ctx.fill();
  // body + head
  ctx.fillStyle = '#5bb8ff'; ctx.beginPath(); ctx.ellipse(0, 100, 62, 66, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.ellipse(0, 108, 38, 42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5bb8ff'; ctx.beginPath(); ctx.ellipse(0, 0, 86, 78, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#eaf7ff'; ctx.beginPath(); ctx.ellipse(0, 6, 66, 50, 0, 0, 7); ctx.fill();
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.ellipse(-26, 0, 11, 15, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(26, 0, 11, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-22, -6, 4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(30, -6, 4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,150,190,.8)'; ctx.beginPath(); ctx.ellipse(-46, 18, 11, 7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(46, 18, 11, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = NAVY; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 14, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}
function cloud(ctx, x, y, s, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff';
  [[0, 0, 46], [52, -18, 56], [110, 0, 44], [56, 14, 50]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill(); });
  ctx.restore();
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
  return t;
}

/* ---------------- individual pages ---------------- */
function cover() {
  const [c, ctx] = mk();
  const g = ctx.createLinearGradient(0, 0, PW, PH);
  g.addColorStop(0, '#2f7bff'); g.addColorStop(.55, '#7cc0ff'); g.addColorStop(1, '#cde8ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  // glossy shine
  const sh = ctx.createLinearGradient(0, 0, PW, 0);
  sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(.35, 'rgba(255,255,255,0)'); sh.addColorStop(.7, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh; ctx.fillRect(0, 0, PW, PH);
  // spine groove
  ctx.fillStyle = 'rgba(30,80,150,.25)'; ctx.fillRect(0, 0, 26, PH);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(26, 0, 4, PH);
  // border
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 6; rr(ctx, 64, 54, PW - 100, PH - 108, 34); ctx.stroke();
  cloud(ctx, 130, 920, 1.3, .9); cloud(ctx, 440, 960, 1.1, .85); cloud(ctx, 520, 130, .8, .7);
  // logo mark
  ctx.save(); ctx.translate(PW / 2 + 14, 230);
  rr(ctx, -70, -70, 140, 140, 38); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.fillStyle = '#1c49c9'; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(40, -23); ctx.lineTo(40, 23); ctx.lineTo(0, 46); ctx.lineTo(-40, 23); ctx.lineTo(-40, -23); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7cc4ff'; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(40, -23); ctx.lineTo(0, 0); ctx.lineTo(-40, -23); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 54px ${FH}`; ctx.textAlign = 'center'; ctx.fillText('J', 0, 40);
  ctx.restore();
  text(ctx, "JEET'S", PW / 2 + 14, 430, `800 96px ${FH}`, '#ffffff', 'center');
  text(ctx, '3D PORTFOLIO', PW / 2 + 14, 520, `800 64px ${FH}`, NAVY, 'center');
  text(ctx, 'Websites you can feel', PW / 2 + 14, 580, `700 34px ${FB}`, 'rgba(13,42,87,.85)', 'center');
  bot(ctx, PW / 2 + 14, 790, 1.15);
  return tex(c);
}

function aboutL() {
  const [c, ctx] = mk(); paper(ctx, 'L');
  text(ctx, 'Hello!', 70, 190, `800 110px ${FH}`, SKY);
  text(ctx, "I'm " + CONFIG.name, 70, 290, `800 76px ${FH}`, NAVY);
  let y = wrap(ctx, 'I build playful, fast 3D websites that make visitors smile, explore and get in touch.', 70, 380, 580, 46, `600 34px ${FB}`, '#35557a');
  y += 18;
  let x = 70;
  ['Three.js', 'GSAP', 'WebGL'].forEach(s => { x += chip(ctx, s, x, y, '#d9f0ff', NAVY); });
  y += 70; x = 70;
  ['Vercel', 'Cloudflare', 'SEO'].forEach(s => { x += chip(ctx, s, x, y, '#dff3ff', NAVY); });
  bot(ctx, 520, 800, .95);
  pageNo(ctx, 1, 'L');
  return tex(c);
}

function aboutR() {
  const [c, ctx] = mk(); paper(ctx, 'R');
  text(ctx, 'Contents', 80, 180, `800 80px ${FH}`, NAVY);
  ctx.fillStyle = SKY; rr(ctx, 80, 206, 150, 10, 5); ctx.fill();
  if (PROJECTS.some((p) => p.reel)) {                   // legend: the play mark means "has a video tour"
    rr(ctx, PW - 262, 138, 192, 50, 25); ctx.fillStyle = '#e1efff'; ctx.fill();
    playIcon(ctx, PW - 236, 163, 15, ROYAL, '#fff');
    text(ctx, 'video tour', PW - 212, 172, `800 24px ${FB}`, '#1656c9');
  }
  // the list shrinks to fit as projects are added
  const lh = Math.min(78, Math.floor((PH - 540) / (PROJECTS.length + 1))), fs = lh >= 72 ? 34 : lh >= 58 ? 30 : 26;
  let y = 320;
  PROJECTS.forEach((p, i) => {
    text(ctx, String(i + 1).padStart(2, '0'), 80, y, `800 ${fs}px ${FH}`, SKY);
    ctx.font = `700 ${fs}px ${FB}`;
    let t = p.title; while (ctx.measureText(t).width > 400) t = t.slice(0, -2);
    if (t !== p.title) t += '…';
    text(ctx, t, 150, y, `700 ${fs}px ${FB}`, NAVY);
    if (p.reel) { ctx.font = `700 ${fs}px ${FB}`; playIcon(ctx, 150 + ctx.measureText(t).width + 24, y - fs * .34, fs * .42, ROYAL, '#fff'); }
    ctx.fillStyle = 'rgba(30,58,95,.25)'; for (let dx = 0; dx < 3; dx++) { ctx.beginPath(); ctx.arc(590 + dx * 14, y - 6, 2.5, 0, 7); ctx.fill(); }
    text(ctx, String(3 + i * 2).padStart(2, '0'), PW - 70, y, `800 ${fs - 4}px ${FH}`, NAVY, 'right');
    y += lh;
  });
  text(ctx, '→', 80, y, `800 ${fs}px ${FH}`, ROYAL);
  text(ctx, "Let's talk", 150, y, `700 ${fs}px ${FB}`, NAVY);
  text(ctx, String(3 + PROJECTS.length * 2).padStart(2, '0'), PW - 70, y, `800 ${fs - 4}px ${FH}`, NAVY, 'right');
  wrap(ctx, 'Keep scrolling and the pages turn by themselves.', 80, PH - 150, 560, 40, `600 28px ${FB}`, '#5b7ea3');
  pageNo(ctx, 2, 'R');
  return tex(c);
}

function playIcon(ctx, cx, cy, r, disc = '#fff', tri = ROYAL) {
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.fillStyle = tri; ctx.beginPath(); ctx.moveTo(cx - r * .32, cy - r * .44); ctx.lineTo(cx + r * .5, cy); ctx.lineTo(cx - r * .32, cy + r * .44); ctx.closePath(); ctx.fill();
}
function videoBadge(ctx, cx, cy, secs, kind = 'Video tour') {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(cx, cy, 92, 0, 7); ctx.fill();
  ctx.shadowColor = 'rgba(8,30,80,.4)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  playIcon(ctx, cx, cy, 70);
  ctx.restore();
  const label = `${kind} · ${fmtLen(secs)}`.toUpperCase(); ctx.font = `800 22px ${FH}`;
  const w = ctx.measureText(label).width + 44;
  rr(ctx, cx - w / 2, cy + 112, w, 46, 23); ctx.fillStyle = NAVY; ctx.fill();
  text(ctx, label, cx, cy + 143, `800 22px ${FH}`, '#fff', 'center');
}

function projL(p, i) {
  const [c, ctx] = mk(); paper(ctx, 'L');
  text(ctx, String(i + 1).padStart(2, '0'), 64, 250, `800 210px ${FH}`, BLUES[i % BLUES.length] + 'cc');
  text(ctx, p.kind.toUpperCase(), 70, 330, `800 26px ${FH}`, ROYAL);
  let y = wrap(ctx, p.title, 70, 410, 590, 66, `800 58px ${FH}`, NAVY);
  y = wrap(ctx, p.blurb, 70, y + 20, 590, 42, `600 31px ${FB}`, '#35557a');
  y += 24; let x = 70;
  p.tags.forEach(t => {
    ctx.font = `700 26px ${FB}`;
    const w = ctx.measureText(t).width + 52;
    if (x + w > PW - 60) { x = 70; y += 66; }
    x += chip(ctx, t, x, y, '#d9f0ff', NAVY);
  });
  // "click" hint
  rr(ctx, 70, PH - 160, 330, 70, 35); ctx.fillStyle = NAVY; ctx.fill();
  text(ctx, p.reel ? 'Watch the video' : 'Click the page', 112, PH - 114, `700 28px ${FB}`, '#fff');
  ctx.strokeStyle = '#7cc4ff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(335, PH - 125); ctx.lineTo(368, PH - 125); ctx.moveTo(356, PH - 138); ctx.lineTo(369, PH - 125); ctx.lineTo(356, PH - 112); ctx.stroke();
  pageNo(ctx, 3 + i * 2, 'L');
  return tex(c);
}

/* little pictures for browser windows */
function artCube(ctx, x, y, w, h, pal) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const iso = (cx, cy, s, a, b, d) => {
    ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s * .87, cy - s * .5); ctx.lineTo(cx, cy); ctx.lineTo(cx - s * .87, cy - s * .5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(cx - s * .87, cy - s * .5); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s * .87, cy + s * .5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(cx + s * .87, cy - s * .5); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx + s * .87, cy + s * .5); ctx.closePath(); ctx.fill();
  };
  iso(x + w * .5, y + h * .5, 120, '#bff3ff', '#5fc3ff', '#2f7bff');
  iso(x + w * .22, y + h * .72, 52, '#fff', '#cfe6ff', '#9fc8ff');
  iso(x + w * .8, y + h * .3, 44, '#d4f6ff', '#7ee8ff', '#38c4ee');
  ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, x + 36, y + 36, 190, 18, 9); ctx.fill(); rr(ctx, x + 36, y + 66, 130, 14, 7); ctx.globalAlpha = .6; ctx.fill(); ctx.globalAlpha = 1;
}
function artShoe(ctx, x, y, w, h, pal) {
  ctx.fillStyle = pal[1]; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = pal[2]; ctx.globalAlpha = .45; ctx.beginPath(); ctx.arc(x + w * .5, y + h * .52, 150, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  const cx = x + w * .5, cy = y + h * .55;
  ctx.fillStyle = '#fff'; rr(ctx, cx - 175, cy + 40, 350, 40, 20); ctx.fill();
  ctx.fillStyle = '#e8e8f2'; rr(ctx, cx - 175, cy + 62, 350, 18, 9); ctx.fill();
  ctx.fillStyle = pal[0]; ctx.beginPath();
  ctx.moveTo(cx - 170, cy + 44); ctx.lineTo(cx - 166, cy - 36); ctx.quadraticCurveTo(cx - 162, cy - 78, cx - 112, cy - 76);
  ctx.lineTo(cx - 44, cy - 62); ctx.quadraticCurveTo(cx + 20, cy - 22, cx + 94, cy - 12); ctx.quadraticCurveTo(cx + 172, cy, cx + 176, cy + 44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 120, cy + 30); ctx.quadraticCurveTo(cx - 20, cy - 10, cx + 90, cy + 24); ctx.stroke();
  ctx.lineWidth = 6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx - 70 + i * 24, cy - 56 + i * 11); ctx.lineTo(cx - 40 + i * 24, cy - 46 + i * 11); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 36, y + 34, 170, 18, 9); ctx.fill();
}
function artBowl(ctx, x, y, w, h, pal) {
  ctx.fillStyle = pal[1]; ctx.fillRect(x, y, w, h);
  const cx = x + w * .5, cy = y + h * .6;
  ctx.fillStyle = pal[0]; ctx.beginPath(); ctx.arc(cx, cy - 10, 120, 0, Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a73220'; rr(ctx, cx - 128, cy - 26, 256, 22, 11); ctx.fill();
  ctx.fillStyle = pal[0]; rr(ctx, cx - 170, cy - 8, 50, 16, 8); ctx.fill(); rr(ctx, cx + 120, cy - 8, 50, 16, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  [-50, 0, 50].forEach((dx, i) => { ctx.beginPath(); ctx.moveTo(cx + dx, cy - 50); ctx.bezierCurveTo(cx + dx - 26, cy - 90, cx + dx + 26, cy - 120 - i * 8, cx + dx, cy - 160); ctx.stroke(); });
  ctx.fillStyle = '#fff'; rr(ctx, x + 40, y + h - 76, 120, 46, 14); ctx.fill(); rr(ctx, x + 176, y + h - 76, 120, 46, 14); ctx.fill(); rr(ctx, x + 312, y + h - 76, 120, 46, 14); ctx.fill();
  ctx.fillStyle = pal[0]; ctx.fillRect(x + 54, y + h - 62, 60, 8); ctx.fillRect(x + 190, y + h - 62, 60, 8); ctx.fillRect(x + 326, y + h - 62, 60, 8);
}
function heartPath(ctx, cx, cy, s) {
  ctx.beginPath(); ctx.moveTo(cx, cy + s * .9);
  ctx.bezierCurveTo(cx - s * 1.6, cy - s * .1, cx - s * .9, cy - s * 1.2, cx, cy - s * .45);
  ctx.bezierCurveTo(cx + s * .9, cy - s * 1.2, cx + s * 1.6, cy - s * .1, cx, cy + s * .9); ctx.closePath();
}
function artHeart(ctx, x, y, w, h, pal) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const cx = x + w * .5, cy = y + h * .5;
  ctx.shadowColor = 'rgba(255,255,255,.7)'; ctx.shadowBlur = 40; ctx.fillStyle = '#fff'; heartPath(ctx, cx, cy, 110); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,.55)'; heartPath(ctx, x + w * .2, y + h * .25, 26); ctx.fill(); heartPath(ctx, x + w * .82, y + h * .72, 34); ctx.fill(); heartPath(ctx, x + w * .75, y + h * .2, 18); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 30, y + h - 90, 190, 48, 24); ctx.fill(); rr(ctx, x + w - 190, y + h - 150, 160, 48, 24); ctx.fill();
}
function artBurger(ctx, x, y, w, h, pal) {
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, pal[1]); g.addColorStop(1, '#ff6b35');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.translate(x + w / 2, y + h * .56); ctx.fillStyle = 'rgba(255,255,255,.13)';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, -h); ctx.lineTo(46, -h); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  const cx = x + w / 2, by = y + h * .8, bw = 300, L = cx - bw / 2;
  ctx.fillStyle = 'rgba(70,25,0,.28)'; ctx.beginPath(); ctx.ellipse(cx, by + 16, bw * .58, 22, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e39a43'; rr(ctx, L, by - 46, bw, 46, 22); ctx.fill();
  ctx.fillStyle = pal[0]; rr(ctx, L - 10, by - 94, bw + 20, 52, 26); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(L, by - 106);
  for (let i = 0; i < 6; i++) { const px = L + i * bw / 6; ctx.lineTo(px, by - 100); ctx.lineTo(px + bw / 12, by - 70 - (i % 2) * 14); ctx.lineTo(px + bw / 6, by - 100); }
  ctx.lineTo(L + bw, by - 106); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4cc47c'; ctx.beginPath(); ctx.moveTo(L - 16, by - 104);
  for (let i = 0; i < 10; i++) { const s0 = L - 16 + i * (bw + 32) / 10; ctx.quadraticCurveTo(s0 + (bw + 32) / 20, by - 122 + (i % 2) * 22, s0 + (bw + 32) / 10, by - 106); }
  ctx.lineTo(L + bw + 16, by - 118); ctx.lineTo(L - 16, by - 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946'; rr(ctx, L + 12, by - 136, bw - 24, 22, 11); ctx.fill();
  ctx.fillStyle = '#f2b35e'; ctx.beginPath(); ctx.moveTo(L, by - 130); ctx.bezierCurveTo(L, by - 262, L + bw, by - 262, L + bw, by - 130); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(cx - 62, by - 206, 62, 17, -.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff7e0'; [[-92, -172], [-40, -204], [10, -188], [62, -206], [102, -166], [-8, -152], [44, -160], [-70, -146]].forEach(([dx, dy], i) => { ctx.beginPath(); ctx.ellipse(cx + dx, by + dy, 9, 5, i * .5, 0, 7); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 32, y + 30, 196, 42, 21); ctx.fill();
  text(ctx, 'BUILD YOURS', x + 52, y + 59, `800 20px ${FH}`, pal[0]);
}
function artPaw(ctx, x, y, w, h, pal) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, pal[0]); g.addColorStop(1, '#1b3322');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const cx = x + w * .5, cy = y + h * .56;
  ctx.fillStyle = 'rgba(232,223,209,.12)'; ctx.beginPath(); ctx.arc(cx, cy, 215, 0, 7); ctx.fill();
  ctx.fillStyle = pal[2];
  ctx.beginPath(); ctx.ellipse(cx, cy + 52, 108, 88, 0, 0, 7); ctx.fill();
  [[-124, -38, 42, 54, -.5], [-50, -102, 45, 58, -.15], [50, -102, 45, 58, .15], [124, -38, 42, 54, .5]].forEach(([dx, dy, rx, ry, r]) => { ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, ry, r, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#e1a8b0'; heartPath(ctx, cx, cy + 56, 30); ctx.fill();
  ctx.fillStyle = pal[1];
  [[x + 90, y + 120, 16], [x + w - 100, y + 150, 20], [x + w - 80, y + h - 110, 13], [x + 110, y + h - 90, 11]].forEach(([sx, sy, r]) => {
    ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * .36 : r; ctx.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } ctx.closePath(); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 32, y + 30, 226, 42, 21); ctx.fill();
  text(ctx, 'GROOMING & SPA', x + 52, y + 58, `800 19px ${FH}`, pal[0]);
}
function artMenu(ctx, x, y, w, h, pal) {
  ctx.fillStyle = pal[0]; ctx.fillRect(x, y, w, h);
  const g = ctx.createRadialGradient(x + w * .5, y + h * .55, 30, x + w * .5, y + h * .55, w * .62); g.addColorStop(0, 'rgba(244,239,228,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const cx = x + w * .5, cy = y + h * .6;
  ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(cx + 8, cy + 22, 212, 70, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(cx, cy, 212, 72, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = pal[1]; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, 182, 58, 0, 0, 7); ctx.stroke();
  [[-72, 2], [8, -12], [82, 4]].forEach(([dx, dy], i) => {
    ctx.fillStyle = i === 1 ? '#e59d42' : '#f0b35c'; ctx.beginPath(); ctx.moveTo(cx + dx, cy + dy - 94); ctx.lineTo(cx + dx + 54, cy + dy + 6); ctx.lineTo(cx + dx - 54, cy + dy + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(cx + dx, cy + dy - 94); ctx.lineTo(cx + dx - 14, cy + dy + 6); ctx.lineTo(cx + dx - 54, cy + dy + 6); ctx.closePath(); ctx.fill();
  });
  [[-142, '#5fb04a'], [148, '#7a2a1c']].forEach(([dx, col]) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx + dx, cy + 20, 34, 14, 0, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx + dx, cy + 18, 26, 9, 0, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#6cc070'; [[x + 80, y + 150, .6], [x + w - 100, y + 140, -.4], [x + 120, y + h - 70, -.8], [x + w - 90, y + h - 110, .9]].forEach(([lx, ly, r]) => { ctx.beginPath(); ctx.ellipse(lx, ly, 26, 11, r, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(x + w - 170, y + h - 60, 30, 8, .5, 0, 7); ctx.fill();
  text(ctx, 'SAFFRON & SAGE', cx, y + 76, `600 30px ${FH}`, pal[2], 'center');
  ctx.fillStyle = pal[1]; rr(ctx, cx - 40, y + 94, 80, 4, 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,239,228,.95)'; rr(ctx, x + w - 112, y + 26, 84, 42, 21); ctx.fill();
  text(ctx, '3D', x + w - 70, y + 55, `800 22px ${FH}`, pal[0], 'center');
}
function artCommunity(ctx, x, y, w, h, pal) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const cx = x + w * .5, cy = y + h * .58, R = Math.min(w, h) * .31;
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(cx, cy, R + 48, 0, 7); ctx.fill();
  const spots = Array.from({ length: 6 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 3; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 4; ctx.setLineDash([2, 12]); ctx.lineCap = 'round';
  spots.forEach(([sx, sy], k) => { const [nx, ny] = spots[(k + 1) % 6]; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(sx, sy); ctx.lineTo(nx, ny); ctx.stroke(); });
  ctx.setLineDash([]);
  ctx.shadowColor = 'rgba(255,255,255,.7)'; ctx.shadowBlur = 30; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 74, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  text(ctx, '50+', cx, cy + 20, `800 56px ${FH}`, pal[0], 'center');
  const ic = pal[0];
  const icons = [
    (ax, ay) => { ctx.fillStyle = ic; rr(ctx, ax - 20, ay - 14, 18, 28, 3); ctx.fill(); rr(ctx, ax + 2, ay - 14, 18, 28, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(ax - 15, ay - 6, 9, 3); ctx.fillRect(ax + 7, ay - 6, 9, 3); ctx.fillRect(ax - 15, ay + 1, 9, 3); ctx.fillRect(ax + 7, ay + 1, 9, 3); },
    (ax, ay) => { ctx.fillStyle = ic; ctx.beginPath(); ctx.moveTo(ax - 22, ay + 2); ctx.lineTo(ax + 22, ay - 16); ctx.lineTo(ax + 6, ay + 18); ctx.lineTo(ax - 2, ay + 6); ctx.closePath(); ctx.fill(); },
    (ax, ay) => { ctx.fillStyle = ic; rr(ctx, ax - 22, ay - 12, 44, 30, 7); ctx.fill(); rr(ctx, ax - 8, ay - 19, 16, 9, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ax, ay + 3, 9, 0, 7); ctx.fill(); ctx.fillStyle = ic; ctx.beginPath(); ctx.arc(ax, ay + 3, 5, 0, 7); ctx.fill(); },
    (ax, ay) => { ctx.fillStyle = ic; ctx.beginPath(); ctx.ellipse(ax, ay, 12, 22, .7, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax - 12, ay + 12); ctx.lineTo(ax + 12, ay - 12); ctx.stroke(); },
    (ax, ay) => { ctx.strokeStyle = ic; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ax, ay, 19, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(ax, ay, 8, 19, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ax - 19, ay); ctx.lineTo(ax + 19, ay); ctx.stroke(); },
    (ax, ay) => { ctx.fillStyle = ic; rr(ctx, ax - 20, ay - 16, 40, 36, 6); ctx.fill(); ctx.fillStyle = '#fff'; for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) { ctx.fillRect(ax - 13 + q * 10, ay - 2 + r * 9, 6, 6); } ctx.fillStyle = ic; ctx.fillRect(ax - 12, ay - 22, 5, 10); ctx.fillRect(ax + 7, ay - 22, 5, 10); },
  ];
  spots.forEach(([sx, sy], k) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, 40, 0, 7); ctx.fill(); icons[k](sx, sy); });
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 32, y + 30, 318, 42, 21); ctx.fill();
  text(ctx, 'CLUBS · TRAVEL · EVENTS', x + 52, y + 58, `800 19px ${FH}`, pal[0]);
}
function artPod(ctx, x, y, w, h, pal) {
  // a room with the pod in it: light wall, warm floor, the brand navy fading in from the left
  ctx.fillStyle = pal[2]; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#d9d3c9'; ctx.fillRect(x, y + h * .74, w, h * .26);
  const g = ctx.createLinearGradient(x, 0, x + w * .62, 0); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[0] + '00');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(30,53,80,.5)'; ctx.lineWidth = 6;                    // glass-wall mullions
  [.1, .24].forEach((f) => { ctx.beginPath(); ctx.moveTo(x + w * f, y); ctx.lineTo(x + w * f, y + h * .74); ctx.stroke(); });
  const ph = h * .78, pw = ph / 2.1 * 1.05, px = x + w * .5 - pw * .36, py = y + h * .9 - ph, sd = pw * .32;
  ctx.fillStyle = 'rgba(20,30,45,.22)'; ctx.beginPath(); ctx.ellipse(px + pw * .62, py + ph + 6, pw * .9, 16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#dde2e8'; ctx.beginPath();                               // side panel in perspective
  ctx.moveTo(px + pw, py); ctx.lineTo(px + pw + sd, py - sd * .32); ctx.lineTo(px + pw + sd, py + ph - sd * .32); ctx.lineTo(px + pw, py + ph); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2f4f7'; ctx.beginPath();                               // roof
  ctx.moveTo(px, py); ctx.lineTo(px + sd, py - sd * .32); ctx.lineTo(px + pw + sd, py - sd * .32); ctx.lineTo(px + pw, py); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7f8fa'; rr(ctx, px, py, pw, ph, 8); ctx.fill();       // aluminium front frame
  ctx.strokeStyle = '#c3cad3'; ctx.lineWidth = 3; ctx.stroke();
  const gx = px + 14, gy = py + 22, gw = pw - 34, gh = ph - 48;             // glass door
  ctx.fillStyle = '#b8c3cf'; ctx.fillRect(gx, gy, gw, gh);                  // felt back wall seen through it
  ctx.fillStyle = 'rgba(214,234,248,.55)'; ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = '#fafbfc'; ctx.fillRect(gx + gw * .18, gy + gh * .46, gw * .74, 10);   // fold-down desk
  ctx.strokeStyle = '#2b2f36'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(gx + gw * .3, gy + gh * .46 + 10); ctx.lineTo(gx + gw * .42, gy + gh * .56); ctx.moveTo(gx + gw * .78, gy + gh * .46 + 10); ctx.lineTo(gx + gw * .66, gy + gh * .56); ctx.stroke();
  ctx.fillStyle = '#e9ecef'; ctx.fillRect(gx + gw * .62, gy + gh * .32, gw * .22, 12);  // sockets
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath();                  // reflections on the glass
  ctx.moveTo(gx + gw * .08, gy); ctx.lineTo(gx + gw * .3, gy); ctx.lineTo(gx + gw * .02, gy + gh * .42); ctx.lineTo(gx, gy + gh * .42); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(gx + gw * .42, gy); ctx.lineTo(gx + gw * .5, gy); ctx.lineTo(gx + gw * .18, gy + gh * .5); ctx.lineTo(gx + gw * .1, gy + gh * .5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9d0d8'; ctx.lineWidth = 4; ctx.strokeRect(gx, gy, gw, gh);
  text(ctx, 'INDIE', gx + gw / 2, gy + 44, `800 italic 26px ${FH}`, pal[1], 'center');
  ctx.fillStyle = '#23272e'; rr(ctx, gx + 4, gy + gh * .5 - 4, 26, 8, 4); ctx.fill();   // handle
  [.12, .5, .86].forEach((f) => { ctx.fillStyle = '#23272e'; ctx.fillRect(px + pw - 18, py + ph * f, 7, 26); });   // hinges
  ctx.fillStyle = pal[1]; ctx.beginPath(); ctx.arc(px + pw * .5, py + 11, 5, 0, 7); ctx.fill();       // light
  [[px + 16, 0], [px + pw - 16, 0], [px + pw + sd - 10, -sd * .32]].forEach(([cx, dy]) => {        // castors
    ctx.fillStyle = '#2b2f36'; ctx.beginPath(); ctx.arc(cx, py + ph + 8 + dy, 8, 0, 7); ctx.fill();
    ctx.fillStyle = pal[1]; ctx.fillRect(cx - 6, py + ph - 1 + dy, 12, 4);
  });
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 32, y + 30, 236, 42, 21); ctx.fill();
  text(ctx, 'OFFICE POD · 3D', x + 52, y + 58, `800 20px ${FH}`, pal[0]);
  rr(ctx, x + w - 92, y + 30, 60, 42, 21); ctx.fillStyle = pal[0]; ctx.fill();
  text(ctx, 'AR', x + w - 62, y + 58, `800 20px ${FH}`, '#fff', 'center');
}
function artShop(ctx, x, y, w, h, pal) {
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#bfe6ff'); g.addColorStop(.62, '#fff4e2'); g.addColorStop(1, '#ffe2c2');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const L = x + 40, R = x + w - 40, W = R - L, top = y + h * .2, base = y + h * .84, t = 34;
  // checkered floor in front of the shop
  for (let i = 0; i * t < w; i++) for (let j = 0; j * t < y + h - base; j++) { ctx.fillStyle = (i + j) % 2 ? '#d7322a' : '#fff4e2'; ctx.fillRect(x + i * t, base + j * t, t, t); }
  // shop front and sign
  ctx.fillStyle = '#d7322a'; rr(ctx, L, top, W, base - top, 14); ctx.fill();
  ctx.fillStyle = pal[1]; rr(ctx, L + 40, top + 18, W - 80, 62, 14); ctx.fill();
  ctx.strokeStyle = '#fff4e2'; ctx.lineWidth = 4; rr(ctx, L + 48, top + 25, W - 96, 48, 10); ctx.stroke();
  text(ctx, 'Munchi Mart', x + w / 2, top + 62, `800 34px ${FH}`, '#c62a1f', 'center');
  // striped awning
  const ay = top + 96, ah = 44, n = 10, sw = W / n;
  for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#fff4e2' : '#e23b24'; ctx.fillRect(L + i * sw, ay, sw, ah); ctx.beginPath(); ctx.arc(L + i * sw + sw / 2, ay + ah, sw / 2, 0, Math.PI); ctx.fill(); }
  // two windows full of snacks
  const wy = ay + ah + 30, wh = base - wy - 16, ww = (W - 150) / 2, cols = ['#ff7a1a', '#3fa9e0', '#5aa832', '#d6246e', '#ffd23f', '#5b2a86', '#0f8b8d', '#e02d26'];
  [L + 20, R - 20 - ww].forEach((wx, side) => {
    ctx.fillStyle = '#fffaf0'; rr(ctx, wx, wy, ww, wh, 8); ctx.fill();
    const rh = (wh - 30) / 3, cw = (ww - 24) / 7;
    for (let r = 0; r < 3; r++) {
      const sy = wy + 22 + r * rh;
      for (let k = 0; k < 7; k++) { ctx.fillStyle = cols[(k + r * 3 + side * 2) % cols.length]; rr(ctx, wx + 12 + k * cw, sy, cw - 5, rh - 14, 3); ctx.fill(); }
      ctx.fillStyle = '#c62a1f'; ctx.fillRect(wx + 6, sy + rh - 12, ww - 12, 5);
    }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(wx + 14, wy + wh - 10); ctx.lineTo(wx + ww * .5, wy + 8); ctx.lineTo(wx + ww * .62, wy + 8); ctx.lineTo(wx + 30, wy + wh - 10); ctx.closePath(); ctx.fill();
  });
  // open door with the waving lucky cat
  const dx = x + w / 2 - 50, cx = x + w / 2, cy = base - 62;
  ctx.fillStyle = '#ffe9c4'; rr(ctx, dx, wy - 6, 100, base - wy + 6, 8); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy + 26, 30, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy - 14, 26, 0, 7); ctx.fill();
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 24, cy - 24); ctx.lineTo(cx + s * 18, cy - 46); ctx.lineTo(cx + s * 6, cy - 34); ctx.closePath(); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(cx + 31, cy - 6, 9, 20, -.3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#25140f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 9, cy - 14, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  ctx.fillStyle = '#e23b24'; ctx.fillRect(cx - 18, cy + 4, 36, 6);
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, x + 32, y + 30, 238, 42, 21); ctx.fill();
  text(ctx, 'WALK-IN 3D SHOP', x + 52, y + 58, `800 19px ${FH}`, pal[0]);
}
function artBrowser(ctx, x, y, w, h, pal) { artCube(ctx, x, y, w, h, pal); }
const ARTS = { cube: artCube, shoe: artShoe, bowl: artBowl, heart: artHeart, community: artCommunity, burger: artBurger, paw: artPaw, menu: artMenu, pod: artPod, shop: artShop, browser: artBrowser };

function projR(p, i) {
  const [c, ctx] = mk(); paper(ctx, 'R');
  const g = ctx.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, BLUES[i % BLUES.length] + '30'); g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  text(ctx, 'LIVE PROJECT ' + String(i + 1).padStart(2, '0'), 90, 118, `800 26px ${FH}`, ROYAL);
  // live badge
  rr(ctx, PW - 220, 82, 140, 50, 25); ctx.fillStyle = '#e1efff'; ctx.fill();
  ctx.fillStyle = '#1e8fff'; ctx.beginPath(); ctx.arc(PW - 190, 107, 8, 0, 7); ctx.fill();
  text(ctx, 'LIVE', PW - 170, 116, `800 24px ${FH}`, '#1656c9');
  // browser window
  const bx = 70, by = 170, bw = PW - 140, bh = 640;
  ctx.shadowColor = 'rgba(30,70,120,.28)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
  rr(ctx, bx, by, bw, bh, 28); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#eef6ff'; ctx.save(); rr(ctx, bx, by, bw, 64, 28); ctx.clip(); ctx.fillRect(bx, by, bw, 64); ctx.restore();
  ['#a9d0ff', '#5fa8ff', '#2f7bff'].forEach((col, k) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx + 36 + k * 28, by + 32, 8, 0, 7); ctx.fill(); });
  rr(ctx, bx + 130, by + 16, bw - 160, 34, 17); ctx.fillStyle = '#fff'; ctx.fill();
  let host = p.url.replace(/^https?:\/\//, '').replace(/\/$/, ''); if (host.length > 30) host = host.slice(0, 29) + '…';
  text(ctx, host, bx + 150, by + 40, `700 20px ${FB}`, '#5b7ea3');
  ctx.save(); rr(ctx, bx + 14, by + 74, bw - 28, bh - 88, 18); ctx.clip();
  (ARTS[p.art] || artCube)(ctx, bx + 14, by + 74, bw - 28, bh - 88, p.palette);
  if (p.reel) { ctx.fillStyle = 'rgba(8,30,80,.18)'; ctx.fillRect(bx + 14, by + 74, bw - 28, bh - 88); }
  ctx.restore();
  if (p.reel) videoBadge(ctx, PW / 2, by + 74 + (bh - 88) / 2 - 40, p.secs, p.videoLabel);
  // caption
  text(ctx, p.title, PW / 2, 880, `800 38px ${FH}`, NAVY, 'center');
  rr(ctx, PW / 2 - 150, 912, 300, 54, 27); ctx.fillStyle = AQUA; ctx.fill();
  if (p.reel) { playIcon(ctx, PW / 2 - 102, 939, 15, NAVY, '#fff'); text(ctx, 'Click to watch', PW / 2 + 16, 948, `800 26px ${FB}`, NAVY, 'center'); }
  else text(ctx, 'Click to visit', PW / 2, 948, `800 26px ${FB}`, NAVY, 'center');
  pageNo(ctx, 4 + i * 2, 'R');
  return tex(c);
}

function ctaL() {
  const [c, ctx] = mk(); paper(ctx, 'L');
  text(ctx, 'Your', 70, 220, `800 120px ${FH}`, SKY);
  text(ctx, 'project', 70, 340, `800 120px ${FH}`, NAVY);
  text(ctx, 'next?', 70, 460, `800 120px ${FH}`, ROYAL);
  wrap(ctx, 'A new 3D website, a store, a launch page. Tell me the idea and I will make it feel alive.', 70, 540, 580, 46, `600 34px ${FB}`, '#35557a');
  bot(ctx, 500, 830, 1.0);
  pageNo(ctx, 3 + PROJECTS.length * 2 - 1, 'L');
  return tex(c);
}
// simple chat-bubble icon (24-unit grid), drawn white with dots in the background colour
function chatIcon(ctx, cx, cy, s, bg) {
  ctx.save(); ctx.translate(cx - 12 * s, cy - 12 * s); ctx.scale(s, s);
  ctx.fillStyle = '#fff'; ctx.fill(new Path2D('M6 4h12a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-3.5 3.5h-.5l1.2 3.6c.2.6-.5 1.1-1 .7L12.9 17H6a3.5 3.5 0 0 1-3.5-3.5v-6A3.5 3.5 0 0 1 6 4z'));
  ctx.fillStyle = bg; [8.2, 12, 15.8].forEach((x) => { ctx.beginPath(); ctx.arc(x, 10.5, 1.3, 0, 7); ctx.fill(); });
  ctx.restore();
}
function ctaR() {
  const [c, ctx] = mk(); paper(ctx, 'R');
  const g = ctx.createLinearGradient(0, 0, PW, PH); g.addColorStop(0, '#4f9dff'); g.addColorStop(1, '#c8e6ff');
  ctx.fillStyle = g; rr(ctx, 70, 90, PW - 140, PH - 180, 44); ctx.fill();
  cloud(ctx, 120, 860, 1.2, .9); cloud(ctx, 420, 900, 1, .8);
  text(ctx, "Let's build", PW / 2, 330, `800 84px ${FH}`, '#fff', 'center');
  text(ctx, 'something', PW / 2, 420, `800 84px ${FH}`, '#fff', 'center');
  text(ctx, 'that feels alive.', PW / 2, 510, `800 60px ${FH}`, NAVY, 'center');
  if (CONFIG.whatsapp) {
    const WA = '#1fb45a';
    rr(ctx, PW / 2 - 235, 580, 470, 100, 50); ctx.fillStyle = WA; ctx.fill();
    chatIcon(ctx, PW / 2 - 165, 630, 2.5, WA);
    text(ctx, 'Chat on WhatsApp', PW / 2 + 32, 644, `800 36px ${FB}`, '#fff', 'center');
    text(ctx, CONFIG.whatsappDisplay, PW / 2, 752, `800 44px ${FH}`, NAVY, 'center');
    text(ctx, CONFIG.email, PW / 2, 800, `700 24px ${FB}`, 'rgba(13,42,87,.75)', 'center');
  } else {
    rr(ctx, PW / 2 - 190, 600, 380, 84, 42); ctx.fillStyle = AQUA; ctx.fill();
    text(ctx, 'Get in touch', PW / 2, 655, `800 38px ${FB}`, NAVY, 'center');
    text(ctx, CONFIG.email, PW / 2, 740, `700 26px ${FB}`, 'rgba(13,42,87,.85)', 'center');
  }
  pageNo(ctx, 3 + PROJECTS.length * 2, 'R');
  return tex(c);
}

export function buildTextures() {
  const P = PROJECTS.length, N = P + 2;
  const front = new Array(N), back = new Array(N);
  const L = [aboutL(), ...PROJECTS.map(projL), ctaL()];   // left pages, spread 0..P+1
  const R = [aboutR(), ...PROJECTS.map(projR)];           // right pages for spreads 0..P
  const base = ctaR();                                     // right page of the last spread
  front[0] = cover();
  for (let k = 0; k < N; k++) {
    back[k] = L[k];
    if (k > 0) front[k] = R[k - 1];
  }
  return { front, back, base, N };
}
