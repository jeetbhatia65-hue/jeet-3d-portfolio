// "Bloop" — the happy blue robot mascot, built from simple Three.js shapes.
import * as THREE from './vendor/three.module.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .4, ...o });

function heartTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#ff6fa3';
  x.beginPath(); x.moveTo(64, 112); x.bezierCurveTo(8, 70, 18, 14, 64, 40); x.bezierCurveTo(110, 14, 120, 70, 64, 112); x.fill();
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(44, 44, 10, 6, -.6, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createMascot() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);

  const blue = std(0x5bb8ff, { roughness: .32 });
  const white = std(0xf4fbff, { roughness: .5 });
  const face = std(0xeaf7ff, { roughness: .35 });
  const navy = std(0x1e3a5f, { roughness: .25 });
  const yellow = std(0xffd23f, { emissive: 0xffb300, emissiveIntensity: .35 });
  const pink = std(0xff9fc2, { transparent: true, opacity: .9 });

  const S = (r, w = 36, h = 28) => new THREE.SphereGeometry(r, w, h);
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };

  // torso + belly + feet
  const torso = mesh(S(.7), blue, body, 0, .75, 0); torso.scale.set(1, 1.05, .95);
  const belly = mesh(S(.5), white, body, 0, .7, .5); belly.scale.set(.9, .95, .35);
  [-1, 1].forEach(s => { const f = mesh(S(.26), white, body, s * .32, .12, .2); f.scale.set(1, .55, 1.35); });

  // head
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  const skull = mesh(S(.85, 48, 36), blue, head); skull.scale.set(1.1, .95, 1);
  const fp = mesh(S(.62, 40, 30), face, head, 0, 0, .52); fp.scale.set(1.05, .8, .62);
  const eyes = new THREE.Group(); head.add(eyes);
  const eyeL = mesh(S(.12), navy, eyes, -.27, .06, .85); eyeL.scale.set(1, 1.3, .5);
  const eyeR = mesh(S(.12), navy, eyes, .27, .06, .85); eyeR.scale.set(1, 1.3, .5);
  const hl = std(0xffffff, { emissive: 0xffffff, emissiveIntensity: .6 });
  mesh(S(.04, 12, 8), hl, eyes, -.24, .11, .895); mesh(S(.04, 12, 8), hl, eyes, .30, .11, .895);
  [-1, 1].forEach(s => { const ch = mesh(S(.09, 16, 12), pink, head, s * .43, -.07, .79); ch.scale.set(1.2, .7, .3); ch.castShadow = false; });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.13, .024, 10, 28, Math.PI), navy);
  smile.rotation.z = Math.PI; smile.position.set(0, -.1, .885); head.add(smile);
  [-1, 1].forEach(s => { const ear = mesh(new THREE.CylinderGeometry(.17, .17, .16, 24), yellow, head, s * .93, 0, 0); ear.rotation.z = Math.PI / 2; });
  const ant = mesh(new THREE.CylinderGeometry(.025, .025, .3, 8), std(0x3d95f0), head, 0, .9, 0);
  const bulb = mesh(S(.11, 20, 16), yellow, head, 0, 1.1, 0);

  // arms
  const arms = [];
  [-1, 1].forEach(s => {
    const p = new THREE.Group(); p.position.set(s * .72, 1.02, 0); body.add(p);
    const a = mesh(new THREE.CapsuleGeometry(.14, .45, 6, 14), blue, p, 0, -.34, 0);
    mesh(S(.16, 20, 16), white, p, 0, -.72, 0);
    p.rotation.z = s * .35; arms.push(p);
  });
  const armL = arms[0], armR = arms[1];

  // hearts
  const heartTex = heartTexture();
  const hearts = [];
  root.userData.isMascot = true;

  const st = { t: 0, hover: 0, hoverT: 0, jump: -1, wave: 0, waveForce: 0, blink: 3, blinkT: 0, happy: 0, lookX: 0, lookY: 0, say: 0 };

  function burst() {
    for (let i = 0; i < 7; i++) {
      const m = new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false });
      const sp = new THREE.Sprite(m); sp.scale.setScalar(.45 + Math.random() * .25);
      sp.position.set((Math.random() - .5) * .8, 2.6 + Math.random() * .4, (Math.random() - .2) * .5);
      sp.userData = { vy: .9 + Math.random() * .8, vx: (Math.random() - .5) * .9, life: 1 };
      root.add(sp); hearts.push(sp);
    }
  }

  return {
    group: root,
    jump() { st.jump = 0; st.happy = 1; burst(); },
    setHover(b) { st.hoverT = b ? 1 : 0; },
    waveFor(sec) { st.waveForce = sec; },
    headWorld(v) { return head.getWorldPosition(v).add(new THREE.Vector3(0, .8, 0)); },
    update(dt, t, ptr) {
      st.hover += (st.hoverT - st.hover) * (1 - Math.exp(-dt * 10));
      st.happy = Math.max(0, st.happy - dt * .6);
      // idle bob + squash on hover
      let jy = 0;
      if (st.jump >= 0) { st.jump += dt / .75; if (st.jump >= 1) st.jump = -1; else jy = Math.sin(st.jump * Math.PI) * 1.1; }
      body.position.y = Math.sin(t * 2.3) * .05 + jy + st.hover * .06;
      const sq = 1 + Math.sin(t * 4.6) * .015 + st.hover * .05;
      body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      if (st.jump >= 0) body.rotation.y = st.jump * Math.PI * 2; else body.rotation.y *= .9;
      // look at cursor
      const tx = THREE.MathUtils.clamp(ptr.x, -1, 1) * .55, ty = THREE.MathUtils.clamp(-ptr.y, -1, 1) * .3;
      st.lookX += (tx - st.lookX) * (1 - Math.exp(-dt * 6)); st.lookY += (ty - st.lookY) * (1 - Math.exp(-dt * 6));
      head.rotation.y = st.lookX; head.rotation.x = st.lookY * .8 - .04;
      eyes.position.x = st.lookX * .06; eyes.position.y = st.lookY * .05;
      // blink
      st.blink -= dt; if (st.blink < 0) { st.blinkT = .14; st.blink = 2.2 + Math.random() * 3; }
      st.blinkT = Math.max(0, st.blinkT - dt);
      const sy = st.blinkT > 0 ? .1 : 1 + st.happy * .15;
      eyeL.scale.y = eyeR.scale.y = 1.3 * sy;
      // wave when hovered / forced / jumping
      st.waveForce = Math.max(0, st.waveForce - dt);
      const wantWave = (st.hover > .4 || st.waveForce > 0 || st.jump >= 0) ? 1 : 0;
      st.wave += (wantWave - st.wave) * (1 - Math.exp(-dt * 7));
      armR.rotation.z = THREE.MathUtils.lerp(-.35, -2.55 + Math.sin(t * 11) * .28, st.wave);
      armL.rotation.z = .35 + Math.sin(t * 2.3) * .05 + st.happy * .8;
      bulb.material.emissiveIntensity = .35 + (Math.sin(t * 3) * .5 + .5) * .7;
      ant.rotation.z = Math.sin(t * 3) * .08; bulb.position.x = Math.sin(t * 3) * .03;
      // hearts
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i], u = h.userData; u.life -= dt * .55;
        h.position.y += u.vy * dt; h.position.x += u.vx * dt; h.material.opacity = Math.max(0, u.life);
        if (u.life <= 0) { root.remove(h); h.material.dispose(); hearts.splice(i, 1); }
      }
    },
  };
}
