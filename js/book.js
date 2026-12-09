// The 3D portfolio book: hard cover + N leaves that flip with a real curl.
import * as THREE from './vendor/three.module.js';

export const BW = 3.0, BD = 4.0, SEG = 22;
const COVER_H = 0.07, BLOCK_H = 0.22, T = 0.012;
const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

export class Book {
  constructor(tex) {
    this.N = tex.N;
    this.group = new THREE.Group();
    this.progress = new Array(this.N).fill(0);
    this.hover = 0;
    this.leaves = [];

    const blue = new THREE.MeshStandardMaterial({ color: 0x2f7bff, roughness: .45 });
    const pageEdge = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: .9 });

    // right half (cover + page block + static last page)
    this.rCover = new THREE.Mesh(new THREE.BoxGeometry(BW + .14, COVER_H, BD + .14), blue);
    this.rCover.position.set(BW / 2 + .03, COVER_H / 2, 0);
    this.rCover.castShadow = this.rCover.receiveShadow = true;
    const bg = new THREE.BoxGeometry(BW - .02, 1, BD - .02); bg.translate(0, .5, 0);
    this.rBlock = new THREE.Mesh(bg, pageEdge); this.rBlock.position.set(BW / 2, COVER_H, 0);
    this.rBlock.castShadow = true;
    this.base = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({ map: tex.base, roughness: .9, emissive: 0xffffff, emissiveMap: tex.base, emissiveIntensity: .45 }));
    this.base.rotation.x = -Math.PI / 2; this.base.position.x = BW / 2;
    this.base.userData.bookPage = 'base';

    // left half
    this.lG = new THREE.Group();
    this.lCover = new THREE.Mesh(this.rCover.geometry, blue);
    this.lCover.position.set(-BW / 2 - .03, COVER_H / 2, 0); this.lCover.castShadow = this.lCover.receiveShadow = true;
    this.lBlock = new THREE.Mesh(bg, pageEdge); this.lBlock.position.set(-BW / 2, COVER_H, 0); this.lBlock.castShadow = true;
    this.lG.add(this.lCover, this.lBlock);

    // spine
    const sg = new THREE.BoxGeometry(.12, 1, BD + .14); sg.translate(0, .5, 0);
    this.spine = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0x1c49c9, roughness: .4 }));
    this.spine.position.set(-.05, 0, 0); this.spine.castShadow = true;

    this.group.add(this.rCover, this.rBlock, this.base, this.lG, this.spine);

    // leaves
    for (let k = 0; k < this.N; k++) {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((SEG + 1) * 2 * 3);
      const uv = new Float32Array((SEG + 1) * 2 * 2);
      const idx = [];
      for (let c = 0; c <= SEG; c++) {
        uv.set([c / SEG, 1], (c * 2) * 2);       // top row (z = -BD/2)
        uv.set([c / SEG, 0], (c * 2 + 1) * 2);   // bottom row
        if (c < SEG) { const a = c * 2, b = c * 2 + 1, a2 = (c + 1) * 2, b2 = (c + 1) * 2 + 1; idx.push(a, b, a2, b, b2, a2); }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx);

      const ft = tex.front[k];
      const bt = tex.back[k].clone(); bt.needsUpdate = true;
      bt.wrapS = THREE.RepeatWrapping; bt.repeat.x = -1; bt.offset.x = 1;
      const fm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ft, roughness: .85, side: THREE.FrontSide, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: .45 }));
      const bm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bt, roughness: .85, side: THREE.BackSide, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .45 }));
      fm.castShadow = bm.castShadow = true;
      fm.frustumCulled = bm.frustumCulled = false;
      fm.userData.bookPage = 'leaf'; fm.userData.leaf = k;
      this.group.add(fm, bm);
      this.leaves.push({ geo, fm, bm });
    }
    // Flat, invisible hit area over the top right-hand page. Hover and clicks test this, not the page
    // itself, so a page that lifts when hovered can't slide out from under the mouse and flap up and down.
    this.hit = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.hit.rotation.x = -Math.PI / 2;
    this.hit.userData.bookPage = 'leaf';
    this.group.add(this.hit);
    this.update(this.progress, 0);
  }

  /** index of the next leaf to flip (== number of fully flipped leaves) */
  get cur() { let c = 0; while (c < this.N && this.progress[c] > .97) c++; return c; }

  update(progress, hover) {
    this.progress = progress;
    const N = this.N;
    let sum = 0; for (const p of progress) sum += p;
    const F = sum / N;
    const open0 = ease(Math.min(1, progress[0]));
    const rH = BLOCK_H * (1 - F) + .004, lH = BLOCK_H * F + .004;

    this.group.position.x = -BW / 2 * (1 - open0);
    this.lG.scale.x = Math.max(.001, open0);
    this.lG.visible = open0 > .01;
    this.rBlock.scale.y = Math.max(.001, rH);
    this.lBlock.scale.y = Math.max(.001, lH);
    this.base.position.y = COVER_H + rH + .002;
    this.spine.scale.y = lerp(COVER_H + BLOCK_H + N * T + .03, COVER_H - .01, open0);
    this.spine.position.x = lerp(-.05, 0, open0);

    const cur = this.cur;
    this.hoverLeaf = (cur < N && progress[cur] < .02) ? cur : -1;
    this.hit.position.set(BW / 2, COVER_H + rH + (N - Math.min(cur, N - 1)) * T + .002, 0);
    for (let k = 0; k < N; k++) {
      const p = progress[k], e = ease(p);
      const peek = (k === this.hoverLeaf) ? hover : 0;
      const theta = Math.PI * e + peek * .14;                 // a gentle corner lift when hovered
      const curl = 1.05 * Math.sin(Math.PI * e) + peek * .5;
      const yR = COVER_H + rH + (N - k) * T, yL = COVER_H + lH + (k + 1) * T;
      const yh = lerp(yR, yL, e);
      this._shape(this.leaves[k], theta, curl, yh);
    }
  }

  _shape({ geo }, theta, curl, yh) {
    const pos = geo.attributes.position.array;
    const ds = BW / SEG;
    let x = 0, y = yh;
    for (let c = 0; c <= SEG; c++) {
      const i = c * 6;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = -BD / 2;
      pos[i + 3] = x; pos[i + 4] = y; pos[i + 5] = BD / 2;
      const phi = theta + curl * (c / SEG);
      x += ds * Math.cos(phi); y += ds * Math.sin(phi);
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
  }

  /** meshes you can hover/click */
  pickables() {
    const out = [];
    if (this.cur >= this.N) out.push(this.base);
    if (this.hoverLeaf >= 0) out.push(this.hit);
    return out;
  }
}
