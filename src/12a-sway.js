/* ===== things that answer the wind with their own weight =====
   Bells are pendulums, reedspires are tall springs: a gust pushes them, they give, swing past, and settle.
   The stem leads and the crown trails a moment behind it, so the bend travels up and rolls out at the tip. */
const WINDX = .552, WINDZ = -.834, BELLS = [];
const tubeGeo = (r, L, y) => new THREE.CylinderGeometry(r, r, L, 10).translate(0, y - L / 2, 0);
/* hang something from a point. period: seconds for one full swing. give: how far a full gust carries it, in radians */
function hangBell(x, y, z, build, o) {
  const g = new GB(); build(g); const m = new THREE.Mesh(g.build(), objMat({ side: 2, bump: '.12', nosh: true })); m.position.set(x, y, z); m.rotation.order = 'XZY'; m.visible = false; scene.add(m);
  const b = { m, x, y, z, a: 0, b: 0, va: 0, vb: 0, w: TAU / o.period, z2: 2 * (o.damp ?? .05) * TAU / o.period, give: o.give, far: o.far, toll: o.toll, r: o.r || 30, ph: x * .7 + z * 1.3 + y }; 
  if (o.clapper) { const c = new GB(); o.clapper(c); b.c = new THREE.Mesh(c.build(), m.material); b.c.position.y = -.3; b.ca = b.cb = b.cva = b.cvb = 0; m.add(b.c); }
  BELLS.push(b); return b;
}
const spring = (x, v, to, w, d, dt) => { v += ((to - x) * w * w - v * d) * dt; return [x + v * dt, v]; };
/* how hard the air pushes at a place: the valley's own breeze in slow traveling gusts, and whatever is flying past */
const _push = [0, 0, 0, 0]; // the breeze x z, then what is flying past x z
function pushAt(x, y, z, R, out = _push) {
  const br = U.uBreeze.value, along = x * WINDX + z * WINDZ, g = .5 + .5 * Math.sin(S.t * .85 - along * .021) * Math.sin(S.t * .37 - along * .009 + 1.7), q = br * br * (.35 + .65 * g); out[0] = WINDX * q; out[1] = WINDZ * q; out[2] = out[3] = 0;
  const d = Math.hypot(P.p.x - x, (P.p.y - y) * .7, P.p.z - z); if (d < R * 2.4 && STAGES[S.stage]) { const k = Math.exp(-(d * d) / (R * R)) * (.16 * smooth(8, 40, P.sp) + 1.1 * smooth(45, 110, P.sp) + (U.uWisp.value ? .8 : .3 * (P.gust || 0))), dx = x - P.p.x, dz = z - P.p.z, l = Math.max(4, Math.hypot(dx, dz)); out[2] = (fwd.x * .85 + dx / l * .35) * k; out[3] = (fwd.z * .85 + dz / l * .35) * k; }
  return out;
}
function swayBells(dt) {
  const n = dt > .02 ? 2 : 1, h = dt / n, cp = camera.position;
  for (const b of BELLS) {
    const d = Math.hypot(cp.x - b.x, cp.y - b.y, cp.z - b.z); if (!(b.m.visible = d < b.far)) continue;
    const [px, pz, qx, qz] = pushAt(b.x, b.y, b.z, b.r), fl = .22 + .12 * Math.sin(S.t * b.w * .96 + b.ph) * Math.sin(S.t * .31 + b.ph), tx = clamp(px * fl + qx, -1.1, 1.1) * b.give, tz = clamp(pz * fl + qz, -1.1, 1.1) * b.give, was = b.vv || 0;
    for (let i = 0; i < n; i++) { [b.a, b.va] = spring(b.a, b.va, tx, b.w, b.z2, h); [b.b, b.vb] = spring(b.b, b.vb, tz, b.w, b.z2, h); if (b.c) { [b.ca, b.cva] = spring(b.ca, b.cva, b.a, b.w * 1.25, .5, h); [b.cb, b.cvb] = spring(b.cb, b.cvb, b.b, b.w * 1.25, .5, h); } }
    b.m.rotation.x = -b.b; b.m.rotation.z = b.a; if (b.c) { b.c.rotation.x = -clamp(b.cb - b.b, -.34, .34); b.c.rotation.z = clamp(b.ca - b.a, -.34, .34); }
    // the big one speaks at the top of each swing, when the clapper catches up with it
    if (b.toll) { const A = Math.hypot(b.a, b.b); b.vv = b.a * b.va + b.b * b.vb; if (was > 0 && b.vv <= 0 && A > .2 && S.t - (b.rang || -9) > .8 && d < 260) { b.rang = S.t; sound.toll(clamp(A * 2) * smooth(260, 40, d)); } }
  }
}
/* the reedspires */
function swayReeds(dt) {
  if (!REEDS.im) return; const A = REEDS.a, n = dt > .02 ? 2 : 1, h = dt / n;
  REEDS.L.forEach((q, i) => {
    const [bx, bz, qx, qz] = pushAt(q.x, Math.min(q.top, Math.max(q.top - 60, P.p.y)), q.z, 62), px = bx + qx, pz = bz + qz, tx = clamp(px, -1.25, 1.25) * .27, tz = clamp(pz, -1.25, 1.25) * .27;
    for (let k = 0; k < n; k++) { [q.a, q.va] = spring(q.a, q.va, tx, q.w, q.w * .42, h); [q.b, q.vb] = spring(q.b, q.vb, tz, q.w, q.w * .42, h); [q.c, q.vc] = spring(q.c, q.vc, q.a, q.w * 1.7, q.w * .75, h); [q.d, q.vd] = spring(q.d, q.vd, q.b, q.w * 1.7, q.w * .75, h); }
    A[i * 4] = q.a; A[i * 4 + 1] = q.b; A[i * 4 + 2] = q.c; A[i * 4 + 3] = q.d;
  }); for (const a of REEDS.at) a.needsUpdate = true;
}
function sway(dt) { swayBells(dt); swayReeds(dt); }
{
  const brass = hex(0xd9a552), rope = hex(0xc98d5e), red = hex(0xf2664e), v2 = p => p.map(q => new THREE.Vector2(...q)), band = hex(0xd98f5a);
  const [bx, by, bz] = TBELLS.big;
  hangBell(bx, by, bz, g => { g.add(new THREE.LatheGeometry(v2([[2.55, -4.9], [2.75, -4.75], [2.6, -4.3], [2.2, -3.4], [1.95, -2.3], [1.8, -1.2], [1.4, -.45], [.7, -.08], [.02, 0]]), 32), null, brass, [0, .08], (X, Y) => ({ c: Math.abs(Y + 4.3) < .06 || Math.abs(Y + 1.2) < .06 ? hex(0x7a8a5c) : brass.clone().multiplyScalar(.72 + .3 * clamp(1 + Y / 5)) })); g.add(new THREE.LatheGeometry(v2([[.02, -.3], [1.6, -1.2], [2.0, -3.4], [2.5, -4.88]]), 24), null, hex(0x6e4a35)); },
    { period: 2.7, damp: .055, give: .5, far: 900, toll: true, r: 58, clapper: g => { g.add(new THREE.CylinderGeometry(.09, .09, 4.4, 5), M4(0, -2.3, 0), PAL.bark); g.add(new THREE.SphereGeometry(.46, 12, 10), M4(0, -4.7, 0), PAL.bark); g.add(new THREE.CylinderGeometry(.06, .06, 3.2, 5), M4(0, -6.4, 0), red); g.add(new THREE.ConeGeometry(.26, .9, 10), M4(0, -8.2, 0), red); } });
  for (const [x, y, z, L] of TBELLS) hangBell(x, y, z, g => { g.add(tubeGeo(.035, 1.6, 0), null, rope); g.add(tubeGeo(.2, L, -1.6), null, brass, [0, .1], (X, Y) => ({ c: Math.abs(Y + 1.6 + L * .16) < .2 ? band : brass, k: [0, .1] })); }, { period: .8 + L * .22, damp: .045, give: .6, far: 420, r: 46 });
  for (const [x, y, z, L] of WHARF.chimes) hangBell(x, y, z, g => { g.add(tubeGeo(.018, .35, 0), null, rope); g.add(tubeGeo(.06, L, -.35), null, brass, [0, .1]); }, { period: .7 + L * .35, damp: .05, give: .6, far: 130, r: 26 });
  for (const [x, y, z, k, pr] of SMALLBELLS) hangBell(x, y, z, g => g.add(new THREE.LatheGeometry(pr, 12), M4(0, -.15, 0, k), hex(0xd9b46a), [0, .1]), { period: .7 + k * .3, damp: .05, give: .6, far: 150, r: 26 });
  // the one she took still rocks a little in the shallows
  { const q = hangBell(SUNKBELL.at.x, 0, SUNKBELL.at.z, () => {}, { period: 5.2, damp: .07, give: .10, far: 1e9, r: 70 }); q.m.geometry = SUNKBELL.g.build(); }
}
