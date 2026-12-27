/* ===== the Hush: a wood nobody cuts. Great dark trunks, all leaning the same way, with mist asleep on the floor ===== */
const HUSH = { trees: [], lamps: [], far: [], eyes: [] };
{
  const r = rng(1313), bark = hex(0x4b4148), barkL = hex(0x6d5f60), moss = hex(0x4f7a52), leaf = hex(0x1b4f55), leaf2 = hex(0x28594e);
  const limb = (g, pts, r0, r1, n, fl = 0) => { // a tapering, slightly crooked tube through a few points
    const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), S = Math.max(3, pts.length * 2), pos = [], ix = [], T = new V3(), A = new V3(), B = new V3(), P = new V3(), h = [];
    for (let i = 0; i <= S; i++) { const t = i / S; c.getPointAt(t, P); c.getTangentAt(t, T); A.set(0, 0, 1).cross(T).normalize(); B.crossVectors(T, A); const R = lerp(r0, r1, Math.pow(t, .8)); for (let j = 0; j <= n; j++) { const a = j / n * TAU, q = R * (1 + fl * Math.pow(1 - t, 9) * (1.1 + Math.cos(a * 4 + r0))); pos.push(P.x + (A.x * Math.cos(a) + B.x * Math.sin(a)) * q, P.y + (A.y * Math.cos(a) + B.y * Math.sin(a)) * q, P.z + (A.z * Math.cos(a) + B.z * Math.sin(a)) * q); h.push(t, Math.sin(a * 3 + t * 9)); if (i < S && j < n) { const k = i * (n + 1) + j, m = k + n + 1; ix.push(k, m, k + 1, m, m + 1, k + 1); } } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ix); b.computeVertexNormals();
    g.add(b, null, bark, [0, 0], (x, y, z, i) => ({ c: bark.clone().lerp(barkL, clamp(h[i * 2 + 1] * .4 + .35)).lerp(moss, smooth(16, 0, y) * .55) }));
  };
  const old = (seed, bare) => { // one old tree. Its local +x is the way they all lean
    const q = rng(seed), g = new GB(), H = 66 + q() * 16, lean = 10 + q() * 7, w = () => (q() - .5) * 5, spine = t => [lean * t * t, H * t, 0];
    limb(g, [[0, -4, 0], [w() * .4, H * .2, w() * .4], [lean * .2 + w() * .5, H * .48, w()], [lean * .55, H * .76, w()], [lean, H, 0]], 3.5 + q(), .9, 9, .5);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + q(), L = 8 + q() * 7, c = Math.cos(a), s = Math.sin(a); limb(g, [[c * 1.5, 4.5, s * 1.5], [c * L * .45, 1.8, s * L * .45], [c * L, -1.6, s * L]], 1.35, .25, 5); }
    for (let i = 0; i < (bare ? 9 : 6); i++) { const t = (bare ? .3 : .34) + i * (bare ? .075 : .10), a = i * 2.3 + q(), L = 9 + q() * 11, [x, y] = spine(t), c = Math.cos(a), s = Math.sin(a), up = 3 + q() * 7; const e = [x + c * L + 5, y + up, s * L]; limb(g, [[x, y, 0], [x + c * L * .45 + 1, y + up * .1 - 1, s * L * .45], [x + c * L * .7 + 3, y + up * .9, s * L * .7 + w() * .5], e], .9, .12, 4);
      for (let k = 0; k < 2; k++) { // beard moss: a ragged fringe of thin strands, longest in the middle
        const u = .46 + k * .32, l = 3 + q() * 5.5, D = Math.hypot(e[0] - x, e[2]), p = [], ix = [], n = 6, tone = [];
        for (let j = 0; j < n; j++) { const v = (j - (n - 1) / 2) * .62, uu = u + v / D, X = lerp(x, e[0], uu), Y = y + up * uu * .72 + .3, Z = lerp(0, e[2], uu), dx = c * .36, dz = s * .36, len = l * (.45 + .55 * Math.sin((j + .7) / n * Math.PI)) * (.7 + q() * .5), b = p.length / 3; p.push(X - dx, Y, Z - dz, X + dx, Y, Z + dz, X - dx * .8 + .12, Y - len * .55, Z - dz * .8, X + dx * .6 + .12, Y - len * .5, Z + dz * .6, X + .3, Y - len, Z + .1); ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3); for (const t of [0, 0, .5, .5, 1]) tone.push([t, .75 + .4 * (j % 2)]); }
        const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); m.setIndex(ix); m.computeVertexNormals(); g.add(m, null, moss, [.5, 0], (a1, b1, c1, i) => ({ c: moss.clone().lerp(hex(0x8fae7c), tone[i][0] * .6).multiplyScalar(tone[i][1]), k: [.02 + tone[i][0] * .065, 0] })); } }
    if (!bare) for (let i = 0; i < 5; i++) { const a = i * 1.26 + q(), R = i ? 9 + q() * 4 : 0, x = lean + Math.cos(a) * R + 3, y = H - 3 + (i ? -q() * 11 : 3), z = Math.sin(a) * R, s = 9.5 + q() * 4, b = new THREE.IcosahedronGeometry(1, 1), P = b.attributes.position; for (let k = 0; k < P.count; k++) { const X = P.getX(k), Y = P.getY(k), Z = P.getZ(k), v = 1 + .3 * noise(X * 2 + i * 5, Z * 2 + seed); P.setXYZ(k, X * v, (Y < 0 ? Y * .4 : Y) * v, Z * v); }
      const col = i % 2 ? leaf : leaf2; g.add(weld(b), M4(x, y, z, s, s * .42, s), col, [.4, 0], shadeBlob(col)); leafFringe(g, q, 16, 3.6, col, (b1, e) => [x + Math.cos(b1) * Math.cos(e) * s, y + Math.sin(e) * s * .42 * (e < 0 ? .4 : 1), z + Math.sin(b1) * Math.cos(e) * s]); }
    return g.build();
  };
  const kinds = [old(3), old(11), old(29), old(41, true)], sets = kinds.map(() => [[], [], []]);
  for (let t = 0; t < 9000 && HUSH.trees.length < 92; t++) {
    const a = r() * TAU, d = 182 * Math.sqrt(r()), x = WOOD.x + Math.cos(a) * d, z = WOOD.z + Math.sin(a) * d, lane = segDist(x, z, LANE); if (lane < 21 || HUSH.trees.some(q => Math.hypot(q.x - x, q.z - z) < 17) || RIVERS.some(R => R.P.some(q => Math.hypot(q.x - x, q.z - z) < 20))) continue;
    const h = heightAt(x, z), s = .72 + r() * .5; if (h > 46) continue; HUSH.trees.push({ x, z, r: 4.2 * s, top: h + 62 * s }); SPIRES.push({ x, z, r: 4.2 * s, top: h + 62 * s }); sets[Math.min(3, (r() * 4.2) | 0)][x < WOOD.x - 50 ? 0 : x < WOOD.x + 55 ? 1 : 2].push(M4(x, h - 1, z, s, s, s, 0, -.64 + (r() - .5) * .5, 0)); stampShadow(x, z, 15 * s, .5);
  }
  sets.forEach((cells, k) => cells.forEach(l => { if (!l.length) return; const im = new THREE.InstancedMesh(kinds[k], woodMat, l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.boundingSphere.radius += 12; im.matrixAutoUpdate = false; scene.add(im); }));
  // lanterns somebody hung along the way, on bent poles
  const g = new GB(), c = new THREE.CatmullRomCurve3(LANE.map(([x, z]) => new V3(x, 0, z)));
  [.11, .26, .42, .57, .67, .75, .83, .91].forEach((t, i) => { const p = c.getPointAt(t), v = c.getTangentAt(t), sd = i & 1 ? 1 : -1, x = p.x - v.z * 9 * sd, z = p.z + v.x * 9 * sd, h = heightAt(x, z), tx = p.x - v.z * 5.2 * sd, tz = p.z + v.x * 5.2 * sd; limb(g, [[x, h - 1, z], [x, h + 8, z], [lerp(x, tx, .4), h + 13.5, lerp(z, tz, .4)], [tx, h + 13, tz]], .34, .12, 5);
    const y = h + 10.4; g.add(new THREE.CylinderGeometry(.03, .03, 2, 3), M4(tx, y + 1.9, tz), bark); g.add(new THREE.ConeGeometry(1.15, .8, 6), M4(tx, y + 1.1, tz), hex(0x3c5a5c)); g.add(new THREE.CylinderGeometry(.75, .6, 1.5, 6), M4(tx, y, tz), hex(0xd9b98a), [0, .12]); (i < 4 ? HUSH.lamps : HUSH.far).push({ p: new V3(p.x, h + 12, p.z), at: new V3(tx, y, tz), lit: false, got: false, k: 0, i }); });
  const poles = new THREE.Mesh(g.build(), objMat({ side: 2, bump: '.2' })); scene.add(poles);
  for (let i = 0; i < 16; i++) { const q = HUSH.trees[(i * 17 + 5) % HUSH.trees.length]; HUSH.eyes.push({ x: q.x, z: q.z, y: heightAt(q.x, q.z) + 5 + r() * 16, ph: r() * 9, r: q.r + 1.6 }); }
  // the mist on the floor: two slow sheets, only drawn while you are near
  HUSH.sheets = [3.5, 9].map((up, l) => { const m = new THREE.Mesh(new THREE.CircleGeometry(196, 40).rotateX(-Math.PI / 2), mat({ transparent: true, side: 2, nofog: true, f: `vec2 q=vW.xz;float d=length(vW-cameraPosition);float a=texture2D(uNoise,q*.0052+vec2(uTime*.004,-uTime*.003)*${l ? '1.7' : '1.'}).r*.6+texture2D(uNoise,q*.021-uTime*.006).g*.4;float cut=smoothstep(${l ? '.47,.60' : '.36,.52'},a);
   col=woodMist(normalize(vW-cameraPosition))*(1.45+.35*smoothstep(.45,.7,a));al=cut*${l ? '.34' : '.72'}*uWoodA*smoothstep(196.,150.,length(q-WOODC))*smoothstep(6.,40.,d);` })); m.position.set(WOOD.x, WOOD.y + up, WOOD.z); m.material.forceSinglePass = true; m.renderOrder = 4 + l; m.frustumCulled = true; scene.add(m); return m; });
}
