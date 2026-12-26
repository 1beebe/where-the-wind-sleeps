/* ===== the wharf: a jetty of fishing boats with nothing to fill their sails. When the wind comes home they go out, and at night their lamps stand on the water ===== */
const WHARF = { z: STAIR.z - 35, x0: STAIR.x - 1, x1: STAIR.x - 66, y: 2.5, lamps: [], chimes: [] }, BOATS = [];
{
  const r = rng(3131), g = new GB(), socks = new GB(), wood = hex(0x8a6a54), dark = hex(0x5b4a46), pale = hex(0xb59878), iron = hex(0x3c4a50), coral = hex(0xe07a5c), cream = PAL.cream, { z, x0, x1, y } = WHARF, box = new THREE.BoxGeometry(1, 1, 1);
  // the jetty: planks no two alike, on piles that lean a little
  for (let x = x0; x > x1; x -= .92) g.add(box, M4(x, y + r() * .06, z, .84, .16, 3.9 + r() * .3, 0, (r() - .5) * .04, 0), (r() < .5 ? wood : pale).clone().multiplyScalar(.86 + r() * .26));
  for (const s of [-1, 1]) g.add(box, M4((x0 + x1) / 2, y - .28, z + s * 1.5, x0 - x1, .3, .3), dark);
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const x = lerp(x0 - 3, x1 + .6, i / 8), top = i % 2 ? .3 : 1.5; g.add(new THREE.CylinderGeometry(.24, .3, 7 + top, 7), M4(x, y - 3.5 + top / 2, z + s * 2.05, 1, 1, 1, (r() - .5) * .06, 0, (r() - .5) * .06), dark); if (top > 1) g.add(new THREE.TorusGeometry(.3, .07, 5, 9), M4(x, y + .8, z + s * 2.05, 1, 1, 1, Math.PI / 2), cream); }
  // crab pots, a coil of rope, nets hung up to dry with their cork floats
  for (const [x, s] of [[-12, 1], [-13.2, 1.1], [-34, -1], [-55, 1]]) { g.add(new THREE.CylinderGeometry(.55, .62, .9, 9), M4(x0 + x, y + .5, z + s * 1.2), hex(0xc99a5c)); g.add(new THREE.TorusGeometry(.4, .1, 5, 10), M4(x0 + x, y + 1, z + s * 1.2, 1, 1, 1, Math.PI / 2), dark); }
  for (const [u, w] of [[-21, 5.5], [-46, 5]]) { for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(.08, .11, 3.6, 5), M4(x0 + u + s * w / 2, y + 1.8, z - 1.5), dark); for (let i = 0; i < 14; i++) { const t = i / 13 * 2 - 1; g.add(new THREE.CylinderGeometry(.022, .022, 2.1 + t * t * .5, 3), M4(x0 + u + t * w / 2, y + 2.35 + t * t * .2, z - 1.5, 1, 1, 1, 0, 0, (i % 2 ? 1 : -1) * .22), hex(0x5f8f88), [.10, 0]); if (i % 3 === 1) g.add(new THREE.SphereGeometry(.13, 7, 5), M4(x0 + u + t * w / 2, y + 1.25, z - 1.5), coral, [.12, 0]); } }
  // lamps, and a frame of chimes at the landward end
  for (const u of [-9, -30, -51, -64.5]) { g.add(new THREE.CylinderGeometry(.09, .13, 4.4, 6), M4(x0 + u, y + 2.2, z + 1.8), iron); g.add(new THREE.CylinderGeometry(.4, .3, .8, 6), M4(x0 + u, y + 4.6, z + 1.8), hex(0xffd9a0), [0, .7]); g.add(new THREE.ConeGeometry(.62, .5, 6), M4(x0 + u, y + 5.25, z + 1.8), iron); WHARF.lamps.push([x0 + u, y + 4.6, z + 1.8]); }
  { const X = x0 - 3.5; for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(.12, .16, 5, 6), M4(X, y + 2.5, z + s * 1.95), dark); g.add(new THREE.CylinderGeometry(.11, .11, 4.8, 6), M4(X, y + 4.9, z, 1, 1, 1, Math.PI / 2), dark); for (let i = 0; i < 9; i++) { const L = .7 + (i * 4 % 9) * .13; WHARF.chimes.push([X, y + 4.85, z - 1.5 + i * .37, L]); } }
  // windsocks: one at the end of the jetty, one on the harbor wall
  for (const [x, Y, Z, L] of [[x1 + .5, y, z - 1.6, 6.4], [STAIR.x - 40, 2.8, STAIR.z + 53, 6]]) { g.add(new THREE.CylinderGeometry(.07, .13, 9.5, 6), M4(x, Y + 4.7, Z), dark); g.add(new THREE.SphereGeometry(.18, 7, 6), M4(x, Y + 9.6, Z), PAL.gold); for (let k = 0; k < 4; k++) hangFlag(socks, x, Y + 9.2 - k * .32, Z, -.95 + k * .06, L - k * .5, k % 2 ? cream : coral, 1.05); }
  const m = new THREE.Mesh(g.build(), objMat({ side: 2, bump: '.18', nosh: true })); m.frustumCulled = false; scene.add(m); clothMesh(socks, '.1'); WHARF.mesh = m;

  /* one boat: a round hull, a short mast, one tall three-cornered sail. uFill 0: the sail hangs off its spar like washing. 1: drum tight */
  const hullGeo = c => { const b = new GB(), L = 5.2, prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; prof.push([t * L, 1.55 * Math.pow(Math.max(0, 1 - t * t), .62), .55 * Math.pow(Math.abs(t), 2.6)]); }
    const p = [], ix = [], cs = [], n = 8; prof.forEach(([Z, w, lift]) => { for (let k = 0; k <= n; k++) { const a = k / n * Math.PI; p.push(Math.cos(a) * w, .85 + lift - Math.sin(a) * (1.15 + lift * .3) * Math.min(1, w + .12), Z); cs.push(k === 0 || k === n ? cream : k === 1 || k === n - 1 ? c : c.clone().multiplyScalar(.80)); } }); for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) { const q = i * (n + 1) + k; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); b.add(G, null, c, [0, 0], (X, Y, Z, i) => ({ c: cs[i] }));
    for (const Z of [-3, -.9, 1.3]) b.add(box, M4(0, .55, Z, 2.4, .12, .55), pale); b.add(box, M4(0, .12, 0, 1.7, .1, 7), wood);
    b.add(new THREE.CylinderGeometry(.09, .14, 9.6, 7), M4(0, 5, .9), wood); b.add(new THREE.CylinderGeometry(.06, .08, 5.2, 6), M4(0, 1.75, -1.7, 1, 1, 1, Math.PI / 2), wood); b.add(box, M4(0, .7, -5.05, .12, 1.7, .7), dark); b.add(new THREE.CylinderGeometry(.24, .2, .5, 7), M4(0, 2.15, 3.9), hex(0xffd9a0), [0, .55]); b.add(new THREE.CylinderGeometry(.05, .05, 1.2, 5), M4(0, 1.6, 3.9), dark);
    b.add(new THREE.CylinderGeometry(.36, .42, .6, 8), M4(.55, .55, -3.9), hex(0xc99a5c)); return b.build(); };
  const sailGeo = (c, c2) => { const b = new GB(), p = [], ix = [], nu = 9, nv = 11, G = new THREE.BufferGeometry(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv; p.push(0, 1.95 + v * 7.4, .78 - (i / nu) * 4.5 * (1 - v * .94)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); b.add(G, null, c, [0, 0], (X, Y) => ({ c: c2 && ((Y - 1.9) / 7.4 * 5.5 | 0) % 2 ? c2 : c })); return b.build(); };
  const SAILV = /* glsl */`float t=clamp((p.y-1.95)/7.4,0.,1.);float w=4.5*(1.-t*.94);float s=clamp((.78-p.z)/w,0.,1.);float f=uFill;
 float bel=sin(3.1416*pow(s,.72))*(1.-t*.55)*1.75;float dbel=3.1416*.72*pow(max(s,.03),-.28)*cos(3.1416*pow(s,.72))*(1.-t*.55)*1.75/w;
 float fold=sin(s*17.+t*2.)*.24*s;float dfold=cos(s*17.+t*2.)*4.1*s/(w*.42);
 float lf=sin(uTime*7.+s*9.-t*4.)*.09*s*f*(1.-f*.55);
 p.z=.78-s*w*mix(.42,1.,f);p.y-=(1.-f)*(s*s*1.15*(1.-t*.4)+t*.7*s);p.x+=mix(fold,(bel+lf)*uSide,f);
 n=normalize(vec3(1.,mix(-.05,.25*uSide*s,f),mix(dfold,dbel*uSide,f)));`;
  const paint = [0x3d7f8a, 0xc8604c, 0xe2b45a, 0x4a6f9c, 0x7aa58a, 0xb7a6c9].map(hex), sails = [[cream, 0], [hex(0xe58a62), 0], [cream, hex(0x8fb9b4)], [hex(0xefc268), 0], [cream, hex(0xe79a84)], [hex(0xb9d3cb), 0]];
  const hulls = paint.map(hullGeo), cloths = sails.map(q => sailGeo(q[0], q[1])), hullMat = objMat({ side: 2, bump: '.14', nosh: true });
  for (let i = 0; i < 9; i++) {
    const end = i === 8, s = i % 2 ? 1 : -1, bx = end ? x1 - 4.4 : x0 - 30 - (i >> 1) * 9.6, bz = end ? z : z + s * 8.6, by = end ? .06 : s > 0 ? (r() - .5) * .16 : Math.PI + (r() - .5) * .16, k = .86 + r() * .22, G = new THREE.Group(), u = { uFill: { value: 0 }, uSide: { value: 1 } };
    G.add(new THREE.Mesh(hulls[(i * 5 + 1) % 6], hullMat)); G.add(new THREE.Mesh(cloths[i % 6], objMat({ side: 2, bump: '.1', nosh: true, uniforms: u, vd: 'uniform float uFill,uSide;', v0: SAILV, f0: 'if(!gl_FrontFacing)n=-n;' }))); G.scale.setScalar(k); G.rotation.order = 'YXZ'; scene.add(G);
    // out round the harbor wall, then a slow loop on the fishing ground
    const far = i % 3 === 2, cx = far ? 428 : 420 + (i % 2) * 26, cz = far ? 1074 : 872 + (i % 4) * 9, ra = far ? 62 : 30 + (i % 4) * 9, rb = far ? 26 : 26 + (i % 3) * 8, a0 = .4 + i * .31;
    const lp = a => [cx + Math.cos(a) * ra, cz + Math.sin(a) * rb], P0 = lp(a0), pts = [[bx, bz], end ? [bx - 7, z + 14] : [bx - 5, bz + s * 13], [464 - (i * 2 % 5) * 9, 754 + (i % 4) * 3], [460 - (i * 2 % 5) * 11, 810 + (i % 3) * 6], P0];
    const out = new THREE.CatmullRomCurve3(pts.map(q => new V3(q[0], 0, q[1])), false, 'centripetal'); BOATS.push({ g: G, u, x: bx, z: bz, yaw: by, i, out, len: out.getLength(), lp, a0, a: a0, per: TAU / (Math.PI * (ra + rb)), d: 0, sp: 0, fill: 0, ph: r() * 9, go: false, hit: 0, lamp: new V3() });
  }
}
/* fleet: what the boats do. No wind, no sailing. With it, a few are out by day and all of them by night */
const _bt = new V3();
function fleet(dt, t, home, night, front) {
  const sea = smooth(.6, 1, U.uBreeze.value);
  for (const b of BOATS) {
    if (front && Math.hypot(front.x - b.x, front.z - b.z) < 46) b.hit = 1; const wind = home || b.hit; b.go = !!(wind && (front || !home || night || b.i % 3 !== 1));
    b.wait = b.go || b.d > 0 ? (b.wait || 0) + dt : 0; const L = b.len, under = b.d > 0 || (b.go && b.wait > (front ? .8 + (8 - b.i) * .75 : 2 + b.i * 3.2));
    b.fill = damp(b.fill, wind ? (under ? 1 : .55 + .12 * Math.sin(t * .8 + b.ph)) : .02 + .02 * Math.sin(t * .5 + b.ph), front ? 1.9 : .9, dt); b.u.uFill.value = b.fill;
    let yaw = b.yaw, x = b.x, z = b.z; b.sp = damp(b.sp, under ? (front ? 10.5 : 4.6) : 0, .5, dt);
    if (under) {
      if (b.d < L) { const s = b.go ? 1 : -1; b.d = clamp(b.d + b.sp * dt * s, 0, L); const u = b.d / L; b.out.getPointAt(u, _bt); x = _bt.x; z = _bt.z; b.out.getTangentAt(u, _bt); yaw = Math.atan2(_bt.x * s, _bt.z * s); if (b.d >= L) b.a = b.a0; if (!b.go && b.d <= 1) { b.d = 0; b.sp = 0; } }
      else { b.a += b.sp * dt * b.per; const [X, Z] = b.lp(b.a), [X2, Z2] = b.lp(b.a + .02); x = X; z = Z; yaw = Math.atan2(X2 - X, Z2 - Z); if (!b.go && Math.cos(b.a - b.a0) > .995) b.d = L - .01; }
    }
    b.g.visible = Math.hypot(camera.position.x - x, camera.position.z - z) < 1100; b.cy = turnTo(b.cy ?? b.yaw, yaw, 1 - Math.exp(-dt * (b.d > 0 ? 1.1 : .7))); const go = clamp(b.sp / 4.6), side = Math.sin(b.cy) * .83 + Math.cos(b.cy) * .55 > 0 ? 1 : -1; b.u.uSide.value = damp(b.u.uSide.value, side, 1.2, dt);
    const out = sea * (b.d > 0 ? 1 : .35); /* bow up, over, and down: the pitch runs a quarter wave ahead of the lift */ b.g.position.set(x, .18 + Math.sin(t * .9 + b.ph) * (.05 + .10 * b.fill) + Math.sin(t * 2.1 + b.ph) * .17 * out, z); b.g.rotation.set(Math.sin(t * .8 + b.ph) * (.012 + .025 * b.fill) - Math.cos(t * 2.1 + b.ph) * .062 * out, b.cy, Math.sin(t * .6 + b.ph * 2) * .03 + Math.sin(t * 1.5 + b.ph * 3) * .035 * out - b.u.uSide.value * .13 * go); b.lamp.set(x + Math.sin(b.cy) * 3.6, 2.5, z + Math.cos(b.cy) * 3.6);
  }
}
