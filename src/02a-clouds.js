if (TEST) console.time('clouds');
/* ===== painted clouds. Each one is a heap of round lobes, lit once and kept as a picture ===== */
const NT = U.uNoise.value.image.data, nq = (x, y, c) => (NT[(((y & 255) << 8) | (x & 255)) * 4 + c] - 128) / 80;
function paintLobes(W, H, lobes, light, wrap) { // lobes: x,y,r,z,far  (y up)
  const A = new Float32Array(W * H), Lm = new Float32Array(W * H), F = new Float32Array(W * H), Z = new Float32Array(W * H).fill(-1e9);
  for (const q of lobes) {
    const { x, y, r, z, far, tx, ty, tr } = q, R = r * 1.12, [lx, ly, lz] = light(x);
    for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, y + R); j++) for (let i = Math.floor(x - R); i <= x + R; i++) {
      if (!wrap && (i < 0 || i >= W)) continue; const I = ((i % W) + W) % W, wob = nq(i * 3.1 + z * 60, j * 3.1, 0) * .13 + nq(i * 2.4, j * 2.4 + z * 40, 2) * .06, dx = (i - x) / r, dy = (j - y) / r, d2 = dx * dx + dy * dy, d = Math.sqrt(d2) + wob; if (d >= 1) continue;
      const k = j * W + I, nz = Math.sqrt(1 - d * d), dep = z + nz * r, a = clamp((1 - d) * r * .5); if (dep < Z[k]) { A[k] = Math.max(A[k], a); continue; }
      const gx = (i - tx) / tr, gy = (j - ty) / tr; let l = (dx * lx + dy * ly + nz * lz) * .62 + (gx * lx + gy * ly) * .55 + .42 - .16 * smooth(.5, 0, nz) * (dy < 0 ? 1 : 0);
      l += nq(i * 4 + 90, j * 2, 1) * .07; l = clamp(l); l = lerp(l, l < .26 ? .12 : l < .58 ? .46 : .96, .68); // a painter's three tones, not quite mixed
      const old = A[k]; Lm[k] = old > .02 ? lerp(Lm[k], l, a) : l; F[k] = old > .02 ? lerp(F[k], far, a) : far; A[k] = Math.max(old, a); if (a > .5) Z[k] = dep;
    }
  }
  return { A, Lm, F };
}
/* a heap: a broad foot, shoulders, and small bright heads budding from the top */
function heap(r, X, w, h, z, far, out, base = 0) {
  const tr = Math.max(w * .8, h * .75), T = { tx: X, ty: base + h * .42, tr, far }; const n = 7 + (w * h) ** .5 * .12 | 0;
  for (let i = 0; i < n; i++) {
    const v = Math.pow(i / n, 1.15), spread = w * (1 - v * .72) * (.75 + .25 * r()), x = X + (r() * 2 - 1) * spread * .8 + Math.sin(v * 3 + X) * w * .14, R = Math.min(w, h) * lerp(.34, .20, v) * (.75 + r() * .5), y = base + v * h * .86 + R * .3;
    out.push({ x, y, r: R, z: z + r() * R, ...T });
    for (let k = 0, m = 5 + r() * 4; k < m; k++) { const a = (r() * 1.3 - .15) * Math.PI, R2 = R * (.40 + r() * .24), x2 = x + Math.cos(a) * R * .72, y2 = y + Math.sin(a) * R * .72; out.push({ x: x2, y: y2, r: R2, z: z + R * (.2 + r() * .6), ...T }); if (r() < .7) { const b = a + (r() - .5) * 1.4, R3 = R2 * (.4 + r() * .25); out.push({ x: x2 + Math.cos(b) * R2 * .72, y: y2 + Math.sin(b) * R2 * .72, r: R3, z: z + R * .5 + r() * R2, ...T }); } }
  }
}
const texRG = (W, H, p, wrap, mip) => { const t = new THREE.DataTexture(p, W, H, THREE.RGBAFormat); t.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!mip; t.needsUpdate = true; return t; };
const packed = ({ A, Lm, F }) => { const d = new Uint8Array(A.length * 4); for (let i = 0; i < A.length; i++) { d[i * 4] = Lm[i] * 255; d[i * 4 + 1] = A[i] * 255; d[i * 4 + 2] = F[i] * 255; d[i * 4 + 3] = 255; } return d; };
// big, medium, small: one great cloud to a view, standing where each part of the journey heads, one quieter one between, and otherwise open sky
const HEROES = [[30, 235, 425], [108, 205, 330], [178, 90, 70], [236, 215, 400], [322, 190, 290]];
{ // the ring of great clouds around the horizon
  const W = isTouch ? 3072 : 4096, H = W / 4096 * 512, k = W / 4096, r = rng(411), out = [], sunAz = Math.atan2(-.5, .75);
  const at = (deg, w, h, z, far) => heap(r, ((deg / 360 + .5) % 1) * W, w * k, h * k, z * k * 400, far, out, -14 * k);
  for (let i = 0; i < 26; i++) at(i / 26 * 360 + r() * 9, 70 + r() * 90, 20 + r() * 30, 0, 1); // far low bank
  for (const [d, w, h] of HEROES) at(d, w, h, 1, .55);
  for (const [d, w, h] of [[8, 120, 62], [58, 140, 84], [152, 140, 60], [212, 120, 66], [262, 140, 88], [306, 110, 54]]) at(d, w, h, 2, .2);
  const p = paintLobes(W, H, out, x => { const D = (x / W - .5) * TAU - sunAz; const l = [Math.sin(-D) * .8, .72, -Math.cos(D) * .55 + .12], q = Math.hypot(...l); return l.map(v => v / q); }, true);
  U.uRing = { value: texRG(W, H, packed(p), true) };
}
{ // four small drifting ones, to fly through
  const W = 1024, C = 512, all = new Uint8Array(W * W * 4);
  for (let q = 0; q < 4; q++) { const r = rng(90 + q * 7), out = []; heap(r, C / 2, 196 + q * 8, 128 + (q % 2) * 40, 0, 0, out, 176); const p = packed(paintLobes(C, C, out.filter(o => o.x - o.r > 12 && o.x + o.r < C - 12 && o.y + o.r < C - 12 && o.y - o.r > 8), () => [-.42, .78, .46])); const X = (q & 1) * C, Y = (q >> 1) * C; for (let j = 0; j < C; j++) all.set(p.subarray(j * C * 4, (j + 1) * C * 4), ((Y + j) * W + X) * 4); }
  U.uPuff = { value: texRG(W, W, all, false, true) };
}
if (TEST) console.timeEnd('clouds');
