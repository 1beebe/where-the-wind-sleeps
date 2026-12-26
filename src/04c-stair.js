/* ===== the Salt Stair: a village leaning on a hillside, and the worn steps that go down through it into the water ===== */
const TOWN = { houses: [], x0: STAIR.x - 14, x1: STAIR.x + 112, z0: STAIR.z - 60, z1: STAIR.z + 60 };
const stairV = u => 10 * Math.sin((u - 10) * .07); // how the steps wander as they climb
const stairY = (x, z) => { const u = x - STAIR.x; if (u < 14 || u > 92 || Math.abs(z - STAIR.z - stairV(u)) > 3.4) return -99; return STAIR.rise(u) + .65; };
town = (x, z) => { if (x < TOWN.x0 || x > TOWN.x1 || z < TOWN.z0 || z > TOWN.z1) return 0; for (const h of TOWN.houses) if (Math.abs(x - h.x) < h.hx + 1 && Math.abs(z - h.z) < h.hz + 1) return h.top; return 0; };
{
  const r = rng(2024), g = new GB(), X0 = STAIR.x, Z0 = STAIR.z, box = new THREE.BoxGeometry(1, 1, 1), rise = STAIR.rise;
  const walls = [0xe4aa88, 0xebc484, 0xe09888, 0xf3dcb8, 0xd48c78, 0xefd0a8, 0xe4b6a8, 0xf6e6cc].map(hex), roofs = [hex(0xb56c56), hex(0xa86050), hex(0xc28062)], shut = [hex(0x3a6e70), hex(0x457c6c), hex(0x486278)], stone = hex(0xb8a894), stoneD = hex(0x8f8478), leaf = [hex(0x467c62), hex(0x62965e), hex(0x3a6c64)], flower = [hex(0xd86a86), hex(0xe89268), hex(0xf0c86a)];
  const B = (x, y, z, sx, sy, sz, c, k, ry = 0, fn) => g.add(box, M4(x, y, z, sx, sy, sz, 0, ry, 0), c, k, fn);
  // the landing, and four more steps that belong to the tide
  B(X0 + 7.5, .1, Z0, 16, 5.1, 74, stone, [0, 0], 0, (x, y) => ({ c: y < 0 ? stoneD : stone }));
  for (let i = 0; i < 5; i++) B(X0 - 1.4 - i * 1.7, .9 - i * .75 - 1, Z0 - 4, 2.2, 2, 26 - i * 1.6, i % 2 ? stone : stoneD.clone().lerp(stone, .6));
  for (let i = 0; i < 9; i++) B(X0 + 2 + (i % 2) * 6.2, 2.67, Z0 - 32 + i * 8, 5.6, .06, 7.2, stone.clone().multiplyScalar(.9 + r() * .2));
  // the steps, no two quite level
  for (let u = 14; u < 92; u += .78) { const v = stairV(u), dv = .7 * Math.cos((u - 10) * .07), a = -Math.atan(dv), w = 5 + Math.sin(u * 1.7) * .5, c = stone.clone().lerp(stoneD, r() * .5).multiplyScalar(.95 + r() * .18); B(X0 + u, rise(u) - .17, Z0 + v, 1.3, 1.65, w + .5, c, [0, 0], a * .12, (x, y, z) => ({ c: y > 0 && Math.abs(z) < .3 ? c.clone().multiplyScalar(1.12) : c })); }
  // a low wall down one side, with pots on it
  for (let u = 17; u < 90; u += 3.1) { const s = Math.sin((u - 10) * .035) > 0 ? 1 : -1, v = stairV(u) + s * 3.5; B(X0 + u, rise(u) + .5, Z0 + v, 3.3, 2.4, .7, walls[7], [0, 0], -Math.atan(.7 * Math.cos((u - 10) * .07))); if (r() < .5) { const q = r() < .6 ? flower[(r() * 3) | 0] : leaf[(r() * 3) | 0]; g.add(weld(new THREE.IcosahedronGeometry(1, 1)), M4(X0 + u, rise(u) + 1.95 + r() * .2, Z0 + v, .75 + r() * .4, .42 + r() * .3, .7 + r() * .3, 0, r() * 3, 0), q.clone().lerp(leaf[0], .35), [.08, 0], shadeBlob(q)); } }
  // houses, shoulder to shoulder, each one looking over the head of the one below
  for (let i = 0; i < 6; i++) { const u = 25 + i * 12.4, half = 43 - i * 3.6 - (i === 5 ? 7 : 0); let v = -half + r() * 4;
    while (v < half) { const w = 6.6 + r() * 3.6, c = v + w / 2, U = u + (r() - .5) * 3, d = 8.4; v += w + .15 + (r() < .16 ? 3 : 0); if ([U - 6, U, U + 6].some(q => Math.abs(c - stairV(q)) < w / 2 + 4.4)) continue;
      const base = rise(U - d / 2), H = 10.5 + r() * 7.5 - (i === 5 ? 2 : 0), wl = walls[(r() * 8) | 0], rf = roofs[(r() * 3) | 0], sh = shut[(r() * 3) | 0], x = X0 + U, z = Z0 + c, top = base + H, f = x - d / 2;
      B(x, top - (H + 7) / 2, z, d, H + 7, w, wl, [0, 0], 0, (X, Y) => ({ c: wl.clone().multiplyScalar(.80 + .26 * clamp((Y * (H + 7) + H / 2) / H + .1)) }));
      if (r() < .74) { g.add(new THREE.ConeGeometry(.7071, 1, 4, 1).rotateY(Math.PI / 4), M4(x, top + 1.3, z, d + 1.6, 2.7, w + 1.3), rf); B(x, top + .02, z, d + 1.2, .3, w + .9, rf.clone().multiplyScalar(.7)); }
      else { B(x, top + .3, z, d + .3, .9, w + .3, wl.clone().multiplyScalar(.82)); g.add(weld(new THREE.IcosahedronGeometry(1, 1)), M4(x - 2, top + 1.4, z + w * .25, 1.6, 1.1, 1.4), leaf[(r() * 3) | 0], [.1, 0], shadeBlob(leaf[1])); }
      const cols = w > 8.6 ? 3 : 2; for (let y = base + 3.2; y < top - 1.8; y += 4.1) for (let q = 0; q < cols; q++) { if (r() < .1) continue; const wz = z + ((q + .5) / cols - .5) * w * .92, on = r() < .34; B(f - .06, y, wz, .16, 2.1, 2.05, sh); B(f - .12, y, wz, .2, 1.9, .95, on ? hex(0xffc46b) : hex(0x3a3340), [0, on ? .82 : 0]); if (r() < .28) { const fl = flower[(r() * 3) | 0]; B(f - .5, y - 1.25, wz, .7, .5, 2, fl, [.03, 0]); } }
      if (i === 0) { const dz = z + w * .22; B(f - .1, base + 1.6, dz, .3, 3.4, 1.9, sh.clone().multiplyScalar(.8)); }
      TOWN.houses.push({ x, z, hx: d / 2, hz: w / 2, top: top + 2.4 }); if (r() < .6) stampShadow(x, z, 7, .35);
    } }
  // the lamp-house at the top: round, like the towers on the Sill, so everyone knows whose cousins they are
  { const U = 97, v = 6, y = rise(U), x = X0 + U, z = Z0 + v; g.add(new THREE.CylinderGeometry(3.7, 5, 30, 14, 4), M4(x, y + 13, z), walls[3], [0, 0], (X, Y) => ({ c: walls[3].clone().lerp(walls[0], clamp(.3 - Y / 30)) })); g.add(new THREE.CylinderGeometry(5.2, 4, 1.4, 14), M4(x, y + 28.4, z), stone); for (let k = 0; k < 6; k++) g.add(new THREE.CylinderGeometry(.22, .26, 5, 6), M4(x + Math.sin(k * 1.047) * 3.7, y + 31.5, z + Math.cos(k * 1.047) * 3.7), PAL.bark2); g.add(new THREE.SphereGeometry(1.5, 10, 8), M4(x, y + 31.2, z), hex(0xffc46b), [0, .9]); g.add(new THREE.LatheGeometry([[6.2, -.6], [5, .5], [2.6, 2.6], [.9, 5.4], [.02, 8]].map(q => new THREE.Vector2(...q)), 16), M4(x, y + 34.4, z), hex(0x5e8f88)); TOWN.houses.push({ x, z, hx: 4.4, hz: 4.4, top: y + 38 }); STAIR.lamp = new V3(x, y + 31.2, z); }
  // washing across the gap: lines stay put; cloth hangs still until the wind returns
  const wash = new GB();
  for (const [u, n] of [[33, 6], [45.5, 5], [58, 6], [71, 5]]) { const c = stairV(u), y0 = rise(u) + 9.4, L = 13; for (let q = 0; q < 12; q++) { const t = q / 11 * 2 - 1; g.add(new THREE.CylinderGeometry(.04, .04, L * 2 / 11, 3), M4(X0 + u, y0 + t * t * 1.4, Z0 + c + t * L * .5, 1, 1, .52, Math.PI / 2), PAL.cream); } for (let q = 0; q < n; q++) { const t = (q + .5) / n * 2 - 1, w = 1.1 + r() * .8, h = 1.5 + r() * 1.3, col = [PAL.cream, walls[1], hex(0x9fc4b4), PAL.cream, hex(0xb7a6c9), walls[2]][(q + n) % 6]; const p = new THREE.PlaneGeometry(1, 1, 2, 5).rotateY(Math.PI / 2); wash.add(p, M4(X0 + u, y0 + t * t * 1.4 - h / 2, Z0 + c + t * L * .5, 1, h, w), col, [0, 0], (X, Y) => ({ c: col, k: [clamp(.5 - Y), .08] })); } }
  // boats, lamps, nets
  for (const [u, v, a, c] of [[-13, 15, .4, walls[4]], [-17, 23, .15, hex(0x3d7f8a)], [-11, -26, -.5, walls[1]]]) { const hull = []; for (let i = 0; i <= 10; i++) hull.push(new THREE.Vector2(.05 + 1.5 * Math.pow(Math.sin(Math.PI * i / 10), .7), i - 5)); g.add(new THREE.LatheGeometry(hull, 10, 0, Math.PI), M4(X0 + u, 1.05, Z0 + v, 1, 1, .95, Math.PI / 2, 0, a), c, [0, 0], (x, y, z) => ({ c: z < .35 ? PAL.cream : c })); B(X0 + u, .75, Z0 + v, 1.9, .18, .7, PAL.bark2, [0, 0], -a); }
  STAIR.lamps = []; for (const v of [-31, -12, 5, 19]) { g.add(new THREE.CylinderGeometry(.14, .22, 6.4, 6), M4(X0 + 1.6, 5.6, Z0 + v), hex(0x3c5a5c)); g.add(new THREE.CylinderGeometry(.55, .4, 1.1, 6), M4(X0 + 1.6, 9.2, Z0 + v), hex(0xffd9a0), [0, .88]); g.add(new THREE.ConeGeometry(.95, .7, 6), M4(X0 + 1.6, 10.1, Z0 + v), hex(0x3c5a5c)); STAIR.lamps.push([X0 + 1.6, 9.2, Z0 + v]); }
  for (let i = 0; i < 7; i++) { const v = -30 + i * 9.5 + r() * 3; if (Math.abs(v - stairV(14)) < 6) continue; g.add(new THREE.CylinderGeometry(.7, .55, 1, 10), M4(X0 + 13.6, 3.1, Z0 + v), hex(0xc99a5c)); const q = leaf[i % 3]; g.add(weld(new THREE.IcosahedronGeometry(1, 1)), M4(X0 + 13.6, 4.5, Z0 + v, 1.2, 1.3, 1.2), q, [.1, 0], shadeBlob(q)); }
  const geo = g.build(); geo.computeBoundingSphere(); geo.boundingSphere.radius += 4; STAIR.mesh = new THREE.Mesh(geo, objMat({ side: 2, bump: '.22' })); scene.add(STAIR.mesh); STAIR.tris = geo.index.count / 3 | 0;
  clothMesh(wash, '.14');
}
/* two coastal windmills on the hill above the stair: plaster towers, red caps, slow linen sails */
const MILLS = [];
{
  const plaster = hex(0xf3e2c4), plasterD = hex(0xd4be9c), cap = hex(0xb9644c), sail = hex(0xf6ead2), wood = PAL.bark2, stone = hex(0xb8a894);
  // face the stair and the water, so the linen sails read from the coast road
  for (const [x, z, yaw] of [[590, 678, Math.atan2(STAIR.x + 28 - 590, STAIR.z - 678)], [612, 792, Math.atan2(STAIR.x + 40 - 612, STAIR.z - 792)]]) {
    const h = heightAt(x, z); if (h < 6) continue;
    const tower = new GB();
    tower.add(new THREE.CylinderGeometry(3.55, 3.85, 1.15, 12), M4(0, .55, 0), stone);
    tower.add(new THREE.CylinderGeometry(2.35, 3.35, 16.2, 12, 1), M4(0, 8.7, 0), plaster, [0, 0], (X, Y) => ({ c: plaster.clone().lerp(plasterD, .22 + .18 * Math.sin(Y * 1.6 + X * 2.1)) }));
    tower.add(new THREE.CylinderGeometry(3.15, 2.85, .42, 12), M4(0, 16.55, 0), wood);
    tower.add(new THREE.CylinderGeometry(2.85, 2.55, 1.35, 12), M4(0, 17.35, 0), cap);
    tower.add(new THREE.ConeGeometry(3.05, 2.55, 12), M4(0, 19.2, 0), cap);
    tower.add(new THREE.BoxGeometry(.86, 1.85, .16), M4(0, 2.55, 3.22), hex(0x3a3340));
    tower.add(new THREE.BoxGeometry(.58, 1.42, .12), M4(0, 5.55, 2.78), hex(0xffc46b), [0, .88]);
    const body = new THREE.Mesh(tower.build(), objMat({ bump: '.28' }));
    const bg = new GB();
    bg.add(new THREE.CylinderGeometry(.42, .42, .78, 8), M4(0, 0, .12, 1, 1, 1, Math.PI / 2, 0, 0), wood);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      const put = (geo, lx, ly, lz, col, k) => bg.add(geo, M4(lx * ca - ly * sa, lx * sa + ly * ca, lz, 1, 1, 1, 0, 0, a), col, k);
      put(new THREE.BoxGeometry(.15, 8.7, .15), 0, 4.35, 0, wood);
      put(new THREE.PlaneGeometry(1.92, 7.35), 1.08, 4.45, .05, sail, [.04, 0]);
      put(new THREE.BoxGeometry(.08, 7.35, .1), 2.02, 4.45, .06, wood);
      for (let k = 0; k < 5; k++) put(new THREE.BoxGeometry(1.86, .07, .09), 1.08, 1.25 + k * 1.35, .07, wood);
    }
    const blades = new THREE.Group(); blades.add(new THREE.Mesh(bg.build(), objMat({ side: 2, bump: '.12' }))); blades.position.set(0, 16.35, 3.15);
    const mill = new THREE.Group(); mill.position.set(x, h - .35, z); mill.rotation.y = yaw; mill.add(body); mill.add(blades); scene.add(mill);
    blades.userData.x = x; blades.userData.z = z; blades.userData.h = h + 16; MILLS.push(blades); SPIRES.push({ x, z, r: 6.0, top: h + 22 }); stampShadow(x, z, 13, .48);
  }
}
function updateMills(dt = 0) {
  const br = U.uBreeze.value, amb = br * br;
  for (let i = 0; i < MILLS.length; i++) {
    const m = MILLS[i], u = m.userData, d = Math.hypot(P.p.x - u.x, P.p.z - u.z), near = smooth(56, 12, d) * smooth(46, 8, Math.abs(P.p.y - u.h));
    const wake = Math.max(near * smooth(9, 34, P.sp), near * (P.gust || 0), near * (U.uPulse.value.w || 0) * smooth(90, 18, d));
    if (wake > .16 && !u.hit) { u.w = (u.w || 0) + .62 + wake * 1.25; u.hit = 1; }
    if (wake < .07) u.hit = 0;
    const lazy = S.stage !== 'great' && br > .06 && br < .72 ? .38 + .62 * Math.max(0, Math.sin(S.t * .27 + i * 1.7)) : 1;
    const want = amb * lazy * (.72 + i * .1);
    u.w = damp(u.w || 0, want, S.stage === 'great' ? 2.1 : br > .18 ? 1.35 : .7, dt);
    if (br < .08 && wake < .08) u.w *= Math.exp(-dt * .92);
    if (Math.abs(u.w) < .004 && br < .04) u.w = 0;
    u.a = (u.a || 0) + dt * (u.w || 0); m.rotation.z = u.a;
  }
}
