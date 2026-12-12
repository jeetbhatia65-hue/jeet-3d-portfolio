// Velvet Prism – particle-scatter engine. Plain WebGL2: transform feedback updates
// position/velocity buffers on the GPU (spring home + cursor wind + morph), then draws grains.

const SWIRL = `
vec3 swirl(vec3 p, float t) {
  return 0.5 * vec3(
    sin(p.y * 2.1 + t) + cos(p.z * 1.7 - t * 0.7),
    sin(p.z * 1.9 - t * 0.8) + cos(p.x * 2.3 + t * 0.5),
    sin(p.x * 1.6 + t * 0.6) + cos(p.y * 2.2 - t * 0.9));
}
float morphP(float seed, float hb, float m) {
  float h = clamp(0.5 - 0.5 * hb, 0.0, 1.0);
  float d = 0.4 * (0.6 * seed + 0.4 * h);
  float p = clamp((m - d) / 0.6, 0.0, 1.0);
  return p * p * (3.0 - 2.0 * p);
}`;

const UPDATE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aVel;
layout(location=2) in vec3 aHomeA;
layout(location=3) in vec3 aHomeB;
layout(location=4) in vec3 aNrmA;
layout(location=5) in vec3 aNrmB;
layout(location=6) in vec2 aSeed;
uniform float uDt, uTime, uMorph, uK, uDamp, uIdle, uWind, uR;
uniform vec3 uP0, uP1, uV, uDir;
uniform vec4 uBurst;
out vec3 vPos;
out vec3 vVel;
${SWIRL}
void main() {
  float p = morphP(aSeed.x, aHomeB.y, uMorph);
  vec3 home = mix(aHomeA, aHomeB, p);
  vec3 n = normalize(mix(aNrmA, aNrmB, p) + 1e-5);
  home += (n * 0.6 + swirl(home * 1.3, uTime * 0.3) * 0.8) * sin(3.14159 * p) * 0.35;
  vec3 pos = aPos, vel = aVel;
  vec3 acc = uK * (home - pos);
  // project onto the plane through the pointer facing the camera, then distance to the swipe segment
  vec3 q = pos - dot(pos - uP1, uDir) * uDir;
  vec3 seg = uP1 - uP0;
  float t = clamp(dot(q - uP0, seg) / max(dot(seg, seg), 1e-6), 0.0, 1.0);
  vec3 dv = q - (uP0 + seg * t);
  float d = length(dv);
  if (uWind > 0.0 && d < uR) {
    float f = 1.0 - d / uR; f *= f;
    acc += f * uWind * (uV * 2.4 + dv / max(d, 1e-4) * 1.1 + swirl(pos * 1.8, uTime * 0.6) * 1.6);
  }
  if (uBurst.w > 0.0) {
    vec3 bq = pos - dot(pos - uBurst.xyz, uDir) * uDir - uBurst.xyz;
    float bl = length(bq), br = uR * 1.4;
    if (bl < br) vel += normalize(bq + uDir * 0.3 + 1e-4) * uBurst.w * (1.0 - bl / br) * (0.6 + aSeed.x);
  }
  acc += swirl(pos * 0.9, uTime * 0.15) * uIdle;
  vel += acc * uDt;
  vel *= exp(-uDamp * uDt);
  float sp = length(vel);
  if (sp > 6.0) vel *= 6.0 / sp;
  vPos = pos + vel * uDt;
  vVel = vel;
}`;

const UPDATE_FS = `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(0.0); }`;

const RENDER_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=3) in vec3 aHomeB;
layout(location=4) in vec3 aNrmA;
layout(location=5) in vec3 aNrmB;
layout(location=6) in vec2 aSeed;
uniform mat4 uProj, uModel;
uniform float uCamZ, uSize, uTime, uMorph;
uniform vec3 uColA, uColB, uGlint;
out vec3 vCol;
${SWIRL}
void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vec4 mv = vec4(wp.xy, wp.z - uCamZ, 1.0);
  gl_Position = uProj * mv;
  float dist = -mv.z;
  gl_PointSize = uSize * (uCamZ / dist) * (0.75 + 0.5 * fract(aSeed.x * 7.31));
  float p = morphP(aSeed.x, aHomeB.y, uMorph);
  vec3 n = normalize(mat3(uModel) * normalize(mix(aNrmA, aNrmB, p) + 1e-5));
  vec3 L = normalize(vec3(-0.45, 0.65, 0.62));
  float diff = max(dot(n, L), 0.0) + 0.3 * max(dot(-n, L), 0.0);
  float rim = pow(1.0 - abs(n.z), 2.0);
  vec3 col = mix(uColA, uColB, fract(aSeed.x * 13.7));
  col *= (0.56 + 0.55 * diff + 0.2 * rim) * mix(1.0, 0.76, clamp((dist - uCamZ + 0.6) / 1.4, 0.0, 1.0));
  float tw = 0.5 + 0.5 * sin(uTime * 1.3 + aSeed.x * 60.0);
  vCol = mix(col, uGlint, step(0.98, aSeed.y) * tw * 0.85);
}`;

const RENDER_FS = `#version 300 es
precision mediump float;
in vec3 vCol;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c);
  if (d > 0.25) discard;
  float a = smoothstep(0.25, 0.17, d);
  o = vec4(vCol * a, a);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(gl, vs, fs, varyings) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  if (varyings) gl.transformFeedbackVaryings(p, varyings, gl.SEPARATE_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}
const rotX = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };

export function createEngine(canvas, opts) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const N = opts.count;
  const reduced = !!opts.reduced;
  let upd, ren;
  try {
    upd = program(gl, UPDATE_VS, UPDATE_FS, ['vPos', 'vVel']);
    ren = program(gl, RENDER_VS, RENDER_FS);
  } catch (err) {
    console.warn('Particle engine disabled:', err);
    return null;
  }

  const buf = (data, usage = gl.DYNAMIC_COPY) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
  // start as a loose cloud so the first sculpture forms in front of the visitor
  const start = new Float32Array(N * 3), seeds = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 1.4, s = Math.sqrt(1 - z * z);
    start[i * 3] = r * s * Math.cos(a); start[i * 3 + 1] = r * z; start[i * 3 + 2] = r * s * Math.sin(a);
    seeds[i * 2] = Math.random(); seeds[i * 2 + 1] = Math.random();
  }
  const pos = [buf(start), buf(start)];
  const vel = [buf(new Float32Array(N * 3)), buf(new Float32Array(N * 3))];
  const homeA = buf(start, gl.DYNAMIC_DRAW), homeB = buf(start, gl.DYNAMIC_DRAW);
  const flat = new Float32Array(N * 3).fill(0.577);
  const nrmA = buf(flat, gl.DYNAMIC_DRAW), nrmB = buf(flat, gl.DYNAMIC_DRAW);
  const seed = buf(seeds, gl.STATIC_DRAW);

  const attr = (loc, b, size) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
  const updVao = [0, 1].map((i) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, pos[i], 3); attr(1, vel[i], 3); attr(2, homeA, 3); attr(3, homeB, 3); attr(4, nrmA, 3); attr(5, nrmB, 3); attr(6, seed, 2); return v; });
  const renVao = [0, 1].map((i) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, pos[i], 3); attr(3, homeB, 3); attr(4, nrmA, 3); attr(5, nrmB, 3); attr(6, seed, 2); return v; });
  gl.bindVertexArray(null);
  const tf = [0, 1].map((i) => { const t = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, t); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, pos[i]); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, vel[i]); return t; });
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, null);

  const shapes = {};
  let pair = [null, null], wanted = [null, null], morph = 0, read = 0, drawN = N, started = false;
  let colors = { a: [0.92, 0.83, 0.79], b: [0.97, 0.94, 0.9], g: [0.95, 0.54, 0.65] };
  let layout = { scale: 0.72, x: 0.34, y: 0 };
  let w = 1, h = 1, dpr = 1, halfH = 1, halfW = 1;
  const camZ = 3.6, fov = 32 * Math.PI / 180;
  let rotYAngle = 0.4, tiltX = 0, tiltY = 0;
  const baseTilt = 0.32;
  const ptr = { ndc: [0, 0], active: false, last: 0, obj: [9, 9, 9], prev: [9, 9, 9], vel: [0, 0, 0], burst: 0 };

  function upload(target, data) { gl.bindBuffer(gl.ARRAY_BUFFER, target); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); }
  function applyPair() {
    const a = shapes[wanted[0]], b = shapes[wanted[1]] || a;
    if (!a) return;
    if (pair[0] !== wanted[0]) { upload(homeA, a.pos); upload(nrmA, a.nrm); }
    if (pair[1] !== (shapes[wanted[1]] ? wanted[1] : wanted[0])) { upload(homeB, b.pos); upload(nrmB, b.nrm); }
    pair = [wanted[0], shapes[wanted[1]] ? wanted[1] : wanted[0]];
    if (reduced && !started) { upload(pos[read], a.pos); }
    started = true;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    halfH = Math.tan(fov / 2) * camZ; halfW = halfH * (w / h);
  }
  window.addEventListener('resize', resize);
  resize();

  function toObject(ndc) {
    let p = [ndc[0] * halfW - layout.x * halfW, ndc[1] * halfH - layout.y * halfH, 0];
    p = rotX(rotY(p, -(rotYAngle + tiltY)), -(baseTilt + tiltX));
    return [p[0] / layout.scale, p[1] / layout.scale, p[2] / layout.scale];
  }
  const interactive = (el) => el && el.closest && el.closest('a,button,input,textarea,select,label,summary,[role="button"]');
  if (!reduced) {
    const toNdc = (e) => {
      const r = canvas.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return false;
      ptr.ndc = [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
      ptr.active = true; ptr.last = performance.now();
      return true;
    };
    window.addEventListener('pointermove', (e) => { if (!toNdc(e)) ptr.active = false; }, { passive: true });
    window.addEventListener('pointerdown', (e) => { if (!interactive(e.target) && toNdc(e)) ptr.burst = 3.0; }, { passive: true });
    document.addEventListener('pointerleave', () => { ptr.active = false; });
    window.addEventListener('blur', () => { ptr.active = false; });
  }

  function modelMatrix() {
    const ay = rotYAngle + tiltY, ax = baseTilt + tiltX, s = layout.scale;
    const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    return new Float32Array([cy * s, 0, -sy * s, 0, sy * sx * s, cx * s, cy * sx * s, 0, sy * cx * s, -sx * s, cy * cx * s, 0, layout.x * halfW, layout.y * halfH, 0, 1]);
  }
  function projMatrix() {
    const f = 1 / Math.tan(fov / 2), a = w / h, n = 0.1, fa = 20;
    return new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0]);
  }

  let last = performance.now(), t0 = last, raf = 0, frames = 0, probeStart = 0, probeDone = reduced;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const time = (now - t0) / 1000;
    if (!started) return;
    if (!reduced) {
      rotYAngle = 0.32 * Math.sin(time * 0.18);
      const ty = ptr.active ? ptr.ndc[0] * 0.1 : 0, tx = ptr.active ? -ptr.ndc[1] * 0.06 : 0;
      tiltY += (ty - tiltY) * Math.min(1, dt * 2); tiltX += (tx - tiltX) * Math.min(1, dt * 2);
      if (now - ptr.last > 2500) ptr.active = false;
      const o = toObject(ptr.ndc);
      ptr.prev = ptr.obj[0] > 8 ? o : ptr.obj;
      const k = 1 - Math.exp(-dt / 0.08);
      for (let i = 0; i < 3; i++) ptr.vel[i] += ((o[i] - ptr.prev[i]) / Math.max(dt, 1e-3) - ptr.vel[i]) * k;
      ptr.obj = o;
    }
    const dir = rotX(rotY([0, 0, -1], -(rotYAngle + tiltY)), -(baseTilt + tiltX));
    const write = 1 - read;
    gl.useProgram(upd.p);
    gl.uniform1f(upd.u.uDt, dt); gl.uniform1f(upd.u.uTime, time); gl.uniform1f(upd.u.uMorph, morph);
    gl.uniform1f(upd.u.uK, reduced ? 40 : 7); gl.uniform1f(upd.u.uDamp, reduced ? 14 : 3);
    gl.uniform1f(upd.u.uIdle, reduced ? 0 : 0.05); gl.uniform1f(upd.u.uWind, !reduced && ptr.active ? 1 : 0);
    gl.uniform1f(upd.u.uR, 0.32);
    gl.uniform3fv(upd.u.uP0, ptr.prev); gl.uniform3fv(upd.u.uP1, ptr.obj); gl.uniform3fv(upd.u.uV, ptr.vel); gl.uniform3fv(upd.u.uDir, dir);
    gl.uniform4f(upd.u.uBurst, ptr.obj[0], ptr.obj[1], ptr.obj[2], ptr.burst);
    ptr.burst = 0;
    gl.bindVertexArray(updVao[read]);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf[write]);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS, 0, drawN);
    gl.endTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.disable(gl.RASTERIZER_DISCARD);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(ren.p);
    gl.uniformMatrix4fv(ren.u.uProj, false, projMatrix());
    gl.uniformMatrix4fv(ren.u.uModel, false, modelMatrix());
    gl.uniform1f(ren.u.uCamZ, camZ); gl.uniform1f(ren.u.uSize, (opts.size || 1.75) * dpr); gl.uniform1f(ren.u.uTime, time); gl.uniform1f(ren.u.uMorph, morph);
    gl.uniform3fv(ren.u.uColA, colors.a); gl.uniform3fv(ren.u.uColB, colors.b); gl.uniform3fv(ren.u.uGlint, colors.g);
    gl.bindVertexArray(renVao[write]);
    gl.drawArrays(gl.POINTS, 0, drawN);
    gl.bindVertexArray(null);
    read = write;

    // performance probe: draw fewer grains on slow devices
    if (!probeDone) {
      if (!probeStart) probeStart = now;
      frames++;
      if (now - probeStart > 2000) {
        const fps = (frames * 1000) / (now - probeStart);
        if (fps < 45 && drawN > 30000) { drawN = drawN > 50000 ? 50000 : 30000; frames = 0; probeStart = now; opts.onCount && opts.onCount(drawN); }
        else probeDone = true;
      }
    }
  }
  function startLoop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stopLoop() { cancelAnimationFrame(raf); raf = 0; }
  document.addEventListener('visibilitychange', () => (document.hidden ? stopLoop() : startLoop()));
  startLoop();

  return {
    get count() { return drawN; },
    addShape(name, data) { shapes[name] = data; if (wanted[0] === name || wanted[1] === name || !started) applyPair(); },
    setTarget(a, b, p) {
      wanted = [a, b];
      morph = reduced ? Math.round(p) : p;
      if (pair[0] !== a || pair[1] !== (shapes[b] ? b : a)) applyPair();
    },
    setColors(c) { colors = c; },
    setLayout(l) { layout = l; },
    pause() { stopLoop(); },
    resume() { if (!document.hidden) startLoop(); },
    snap() { const a = shapes[morph >= 0.5 ? pair[1] : pair[0]]; if (a) upload(pos[read], a.pos); },
  };
}
