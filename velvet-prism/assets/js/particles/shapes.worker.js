import { generate, fromPoints, SHAPE_NAMES } from './shapes.js';

// face.json holds the portrait points as base64: uint32 count, int16 xyz positions, int8 xyz normals
async function loadFace() {
  const res = await fetch(new URL('../../data/face.json', import.meta.url));
  if (!res.ok) throw new Error(`face.json ${res.status}`);
  const bin = atob((await res.json()).data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const buf = bytes.buffer;
  const m = new DataView(buf).getUint32(0, true);
  return { q: new Int16Array(buf, 4, m * 3), n: new Int8Array(buf, 4 + m * 6, m * 3), m };
}

self.onmessage = async (e) => {
  const { names, count } = e.data;
  for (const name of names) {
    let s;
    if (name === 'face') {
      try {
        const f = await loadFace();
        s = fromPoints(name, f.q, f.n, f.m, count);
      } catch (err) {
        s = generate('heart', count, SHAPE_NAMES.indexOf('heart') + 1); // keeps the story working if the file is missing
      }
    } else {
      s = generate(name, count, SHAPE_NAMES.indexOf(name) + 1);
    }
    self.postMessage({ name, pos: s.pos, nrm: s.nrm }, [s.pos.buffer, s.nrm.buffer]);
  }
};
