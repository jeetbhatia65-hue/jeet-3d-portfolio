// Desk, mat, coffee, plant, laptop, sticky notes, pencil, clouds and bubbles.
import * as THREE from './vendor/three.module.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
const S = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const hov = () => ({ amt: 0, target: 0, kick: 0 });

export function createProps() {
  const root = new THREE.Group();
  const pick = [];            // objects with userData.hover
  const ticks = [];           // per-frame animators
  const add = (g, name, onKick) => { g.userData.hover = hov(); g.userData.name = name; g.userData.onKick = onKick; pick.push(g); root.add(g); return g; };

  /* ---- desk ---- */
  const wood = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#5e90d8'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      x.strokeStyle = `rgba(14,48,120,${.06 + Math.random() * .14})`; x.lineWidth = 1 + Math.random() * 2.2;
      const y = Math.random() * h; x.beginPath(); x.moveTo(0, y);
      for (let px = 0; px <= w; px += 64) x.lineTo(px, y + Math.sin(px * .03 + i) * 5); x.stroke();
    }
  }, [7, 4]);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(46, .6, 24), std(0xffffff, { map: wood, roughness: .75 }));
  desk.position.set(0, -.3, -1.5); desk.receiveShadow = true; root.add(desk);

  const matMain = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(19, 11.6, 1.1), { depth: .05, bevelEnabled: false }), std(0x8fcfff, { roughness: .9 }));
  matMain.rotation.x = -Math.PI / 2; matMain.position.set(0, 0, 0); matMain.receiveShadow = true; root.add(matMain);
  const matIn = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedShape(18.3, 10.9, .9), { depth: .02, bevelEnabled: false }), std(0xb4e0ff, { roughness: .95 }));
  matIn.rotation.x = -Math.PI / 2; matIn.position.set(0, .05, 0); matIn.receiveShadow = true; root.add(matIn);

  /* ---- coffee ---- */
  const coffee = new THREE.Group();
  const sau = new THREE.Mesh(new THREE.CylinderGeometry(.85, .72, .07, 40), std(0xffffff, { roughness: .3 })); sau.position.y = .095; sau.castShadow = true; coffee.add(sau);
  const prof = [[0, .1], [.34, .1], [.42, .2], [.52, .85], [.55, .9], [.5, .9], [.46, .85], [.38, .25], [0, .22]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), std(0xffffff, { roughness: .25, side: THREE.DoubleSide })); cup.position.y = .08; cup.castShadow = true; coffee.add(cup);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(.535, .5, .16, 40, 1, true), std(0x7cc4ff, { side: THREE.DoubleSide })); stripe.position.y = .52; coffee.add(stripe);
  const liquid = new THREE.Mesh(new THREE.CircleGeometry(.47, 32), std(0x2c5cb8, { roughness: .2 })); liquid.rotation.x = -Math.PI / 2; liquid.position.y = .86; coffee.add(liquid);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(.24, 24), std(0xd8eaff)); foam.rotation.x = -Math.PI / 2; foam.position.y = .865; coffee.add(foam);
  const hnd = new THREE.Mesh(new THREE.TorusGeometry(.2, .055, 12, 24), std(0xffffff, { roughness: .25 })); hnd.position.set(.58, .55, 0); hnd.castShadow = true; coffee.add(hnd);
  const steamTex = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const steam = [];
  for (let i = 0; i < 9; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.userData = { off: i / 9 }; coffee.add(sp); steam.push(sp);
  }
  coffee.position.set(4.1, 0.05, -2.6); coffee.scale.setScalar(1.25); coffee.rotation.y = .6;
  add(coffee, 'coffee', () => {});
  ticks.push((dt, t) => {
    const h = coffee.userData.hover; const sp = 1 + h.amt * 1.2;
    steam.forEach(s => {
      const u = ((t * .22 * sp + s.userData.off) % 1);
      s.position.set(Math.sin(u * 9 + s.userData.off * 6) * .1 * (1 + u), .95 + u * 1.6, Math.cos(u * 7) * .06);
      s.scale.setScalar(.25 + u * .55); s.material.opacity = Math.sin(u * Math.PI) * .5;
    });
    coffee.rotation.z = Math.sin(t * 14) * .05 * h.kick; coffee.position.y = .05 + h.amt * .08 + Math.abs(Math.sin(t * 10)) * .12 * h.kick;
  });

  /* ---- plant ---- */
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.62, .46, .8, 32), std(0x2f6fe0, { roughness: .45 })); pot.position.y = .4; pot.castShadow = true; plant.add(pot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(.68, .64, .16, 32), std(0xffffff, { roughness: .4 })); rim.position.y = .82; rim.castShadow = true; plant.add(rim);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .05, 24), std(0x1b3366)); soil.position.y = .88; plant.add(soil);
  const leaves = [];
  const greens = [0x3cc8ea, 0x1fa9dc, 0x74ddf6];   // teal-blue leaves
  for (let i = 0; i < 11; i++) {
    const piv = new THREE.Group(); piv.position.y = .88; piv.rotation.y = i * 2.4;
    const lf = new THREE.Mesh(S(1, 20, 14), std(greens[i % 3], { roughness: .5 })); lf.scale.set(.2, .78 + (i % 3) * .14, .06); lf.position.set(0, .8, 0); lf.castShadow = true;
    const tilt = new THREE.Group(); tilt.rotation.z = .22 + (i % 4) * .17; tilt.add(lf); piv.add(tilt); plant.add(piv); leaves.push({ tilt, base: tilt.rotation.z, ph: i });
  }
  plant.position.set(6.0, 0.05, -3.0); plant.scale.setScalar(1.6);
  add(plant, 'plant');
  ticks.push((dt, t) => {
    const h = plant.userData.hover;
    leaves.forEach(l => { l.tilt.rotation.z = l.base + Math.sin(t * 1.6 + l.ph) * .04 + Math.sin(t * 9 + l.ph) * .1 * (h.amt + h.kick); });
    plant.rotation.z = Math.sin(t * 8) * .04 * h.kick;
  });

  /* ---- notebook ---- */
  const nb = new THREE.Group();
  const nbTex = canvasTex(256, 340, (x, w, hh) => {
    x.fillStyle = '#f2f8ff'; x.fillRect(0, 0, w, hh);
    x.fillStyle = '#7cc4ff'; for (let y = 60; y < hh; y += 34) x.fillRect(20, y, w - 40, 3);
    x.fillStyle = '#0d2a57'; x.font = '800 38px Poppins, Trebuchet MS, sans-serif'; x.fillText('IDEAS', 26, 46);
    x.fillStyle = '#3355ff'; x.beginPath(); x.arc(205, 30, 11, 0, 7); x.fill();
  });
  const nbBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, .22, 2.6), [std(0xffffff), std(0xffffff), std(0xffffff, { map: nbTex }), std(0xffffff), std(0xfffaf0), std(0xfffaf0)]);
  nbBody.position.y = .11; nbBody.castShadow = nbBody.receiveShadow = true; nb.add(nbBody);
  for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.09, .02, 8, 16), std(0x3d95f0)); r.rotation.y = Math.PI / 2; r.position.set(-1.0, .24, -1.0 + i * .28); nb.add(r); }
  nb.position.set(-5.6, .05, -3.0); nb.rotation.y = .35;
  add(nb, 'notebook');
  ticks.push((dt, t) => { const h = nb.userData.hover; nb.rotation.y = .35 + Math.sin(t * 10) * .06 * h.kick; nb.position.y = .05 + h.amt * .1; });

  /* ---- sticky notes ---- */
  const notes = [];
  [[0xbfe1ff, 'Ship it!', -.2, 0], [0xc6d0ff, 'More 3D', .25, 1], [0x9fe8ff, 'Smile :)', -.05, 2]].forEach(([col, label, rot, i]) => {
    const tx = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(0, 0, w, 18); x.fillStyle = '#0d2a57'; x.font = '800 28px Poppins, Trebuchet MS, sans-serif'; x.textAlign = 'center'; x.fillText(label, 64, 78); });
    const n = new THREE.Mesh(new THREE.BoxGeometry(1.05, .03, 1.05), [std(col), std(col), std(0xffffff, { map: tx }), std(col), std(col), std(col)]);
    n.castShadow = n.receiveShadow = true;
    const g = new THREE.Group(); g.add(n); n.position.y = .03 + i * .035;
    g.position.set(-5.2 + i * 1.25, .05, 3.5 + (i % 2) * .15); g.rotation.y = rot;
    add(g, 'note', () => {}); notes.push({ g, n, rot, i });
  });
  ticks.push((dt, t) => notes.forEach(({ g, n, rot, i }) => {
    const h = g.userData.hover; g.rotation.y = rot + Math.sin(t * 12 + i) * .1 * (h.amt + h.kick); g.position.y = .05 + h.amt * .25;
    g.rotation.x = -h.amt * .35;
  }));

  /* ---- pencil ---- */
  const pencil = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.9, 6), std(0x2f6fe4, { roughness: .4 })); pb.rotation.z = Math.PI / 2; pb.castShadow = true; pencil.add(pb);
  const pt = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 6), std(0xf2d2a9)); pt.rotation.z = Math.PI / 2; pt.position.x = 1.1; pencil.add(pt);
  const pl = new THREE.Mesh(new THREE.ConeGeometry(.03, .1, 6), std(0x1e3a5f)); pl.rotation.z = Math.PI / 2; pl.position.x = 1.3; pencil.add(pl);
  const pe = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .2, 12), std(0xff9fc2)); pe.rotation.z = Math.PI / 2; pe.position.x = -1.05; pencil.add(pe);
  pencil.position.set(-1.6, .2, 3.6); pencil.rotation.y = -.4;
  add(pencil, 'pencil');
  ticks.push((dt, t) => { const h = pencil.userData.hover; pencil.rotation.x = Math.sin(t * 16) * .5 * h.kick; pencil.position.z = 3.6 + h.amt * .25; });

  /* ---- laptop ---- */
  const lap = new THREE.Group();
  const lb = new THREE.Mesh(new THREE.BoxGeometry(3.0, .1, 2.0), std(0xdce8f6, { roughness: .35, metalness: .2 })); lb.position.y = .1; lb.castShadow = lb.receiveShadow = true; lap.add(lb);
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .9), std(0xb8cde6)); kb.rotation.x = -Math.PI / 2; kb.position.set(0, .152, .15); lap.add(kb);
  const lid = new THREE.Group(); lid.position.set(0, .15, -1.0); lap.add(lid);
  const scr = canvasTex(512, 340, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#eaf6ff'); g.addColorStop(1, '#bfe3ff'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, 34); ['#a9d0ff', '#5fa8ff', '#2f7bff'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(20 + i * 20, 17, 6, 0, 7); x.fill(); });
    const cols = ['#3d95f0', '#1c49c9', '#22b8ff', '#6f7dff'];
    for (let i = 0; i < 9; i++) { x.fillStyle = cols[i % 4]; x.globalAlpha = .85; x.fillRect(34 + (i % 3) * 18, 60 + i * 26, 60 + ((i * 53) % 150), 11); }
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(380, 120); x.lineTo(440, 150); x.lineTo(440, 220); x.lineTo(380, 250); x.lineTo(320, 220); x.lineTo(320, 150); x.closePath(); x.fill();
    x.fillStyle = '#7cc4ff'; x.beginPath(); x.moveTo(380, 120); x.lineTo(440, 150); x.lineTo(380, 180); x.lineTo(320, 150); x.closePath(); x.fill();
  });
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, .08), std(0xdce8f6, { roughness: .35, metalness: .2 })); lidBack.position.set(0, 1.0, 0); lidBack.castShadow = true; lid.add(lidBack);
  const lidScr = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.8), new THREE.MeshBasicMaterial({ map: scr })); lidScr.position.set(0, 1.0, .045); lid.add(lidScr);
  lap.position.set(.4, .05, -4.4); lap.rotation.y = -.12; lap.scale.setScalar(1.05);
  add(lap, 'laptop');
  let lidOpen = -.3;
  ticks.push((dt, t) => { const h = lap.userData.hover; const goal = -.3 - h.amt * .14 + Math.sin(t * 12) * .06 * h.kick; lidOpen += (goal - lidOpen) * (1 - Math.exp(-dt * 8)); lid.rotation.x = lidOpen; });

  /* ---- bubbles + clouds ---- */
  const bubGeo = S(1, 16, 12);
  const bubMat = std(0xcfeaff, { transparent: true, opacity: .42, emissive: 0x6ab8ff, emissiveIntensity: .25, roughness: .15 });
  const NB = 34, bubs = new THREE.InstancedMesh(bubGeo, bubMat, NB); bubs.frustumCulled = false; root.add(bubs);
  const bd = Array.from({ length: NB }, () => ({ x: (Math.random() - .5) * 24, y: Math.random() * 9, z: (Math.random() - .6) * 10, r: .08 + Math.random() * .22, v: .15 + Math.random() * .3, ph: Math.random() * 6 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  ticks.push((dt, t) => {
    bd.forEach((b, i) => { b.y += b.v * dt; if (b.y > 9.5) { b.y = .3; b.x = (Math.random() - .5) * 24; } p3.set(b.x + Math.sin(t * .8 + b.ph) * .4, b.y, b.z); s3.setScalar(b.r); m4.compose(p3, q, s3); bubs.setMatrixAt(i, m4); });
    bubs.instanceMatrix.needsUpdate = true;
  });

  const cloudMat = std(0xffffff, { roughness: 1, emissive: 0xdff3ff, emissiveIntensity: .6 });
  const clouds = [];
  for (let c = 0; c < 7; c++) {
    const g = new THREE.Group();
    [[0, 0, 1.2], [1.3, .3, 1.5], [2.6, 0, 1.1], [1.4, -.2, 1.3]].forEach(([x, y, r]) => { const m = new THREE.Mesh(S(r, 18, 14), cloudMat); m.position.set(x, y, 0); g.add(m); });
    g.position.set(-26 + c * 9, 3 + (c % 3) * 1.8, -18 - (c % 2) * 6); g.scale.setScalar(1.6 + (c % 3) * .5);
    g.userData.v = .25 + (c % 3) * .1; clouds.push(g); root.add(g);
  }
  ticks.push((dt) => clouds.forEach(g => { g.position.x += g.userData.v * dt; if (g.position.x > 30) g.position.x = -32; }));

  /* ---- hover smoothing ---- */
  ticks.push((dt) => pick.forEach(o => {
    const h = o.userData.hover; h.amt += (h.target - h.amt) * (1 - Math.exp(-dt * 10)); h.kick = Math.max(0, h.kick - dt * 1.4);
  }));

  return { group: root, pick, update: (dt, t) => ticks.forEach(f => f(dt, t)) };
}
