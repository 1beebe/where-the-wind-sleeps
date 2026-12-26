/* ===== resting: set down somewhere quiet, stay as long as you like, and let a breeze lift you off ===== */
const RESTS = [
  { n: 'The Salt Stair', x: STAIR.x + 7, z: STAIR.z + 31, yaw: 2.86, walk: true, hub: { x: STAIR.x + 48, z: STAIR.z, r: 68, h: 2.6 }, cf: 3, cs: -7.5, say: ['One step for every child born here. They stopped counting. They did not stop cutting.', 'The bottom four are mine at high tide. Nobody minds.', 'There is always a lamp in the lowest window. I have never asked who it is for.'] },
  { n: 'The Washing Terrace', x: YARD.x, z: YARD.z, yaw: .18, walk: true, hub: { x: YARD.x, z: YARD.z, r: 46, h: YARD.h }, cf: 9, cs: 9, say: ['Sit a while. Nobody is timing you. I would know.', 'They carry water up these steps every morning, and sing badly while they do it.', 'I have never told them I listen. It might make them sing better.'] },
  { n: 'The Low-Tide Bar', x: 41, z: 942, yaw: .62, say: ['Twice a day this is the bottom of the sea.', 'A crab has lived under that stone for eleven years. She has moved it a thumb’s width to the left.', 'She seems pleased with it now.'] },
  { n: 'The Fern Shelf', x: 897, z: 25, yaw: -2.33, say: ['Each reedspire uncurls one turn in a lifetime.', 'If you sit very still you can hear them deciding.', 'There. No. That was you, breathing.'] },
  { n: 'The Red Balcony', x: -721, z: -96, yaw: -2.2, say: ['I had a river here once, when I was young and in a hurry.', 'It took the red out of these walls a grain at a time, and gave it to the sea.', 'I got it all back as sunsets. A fair trade, I think.'] },
  { n: 'The Shepherd’s Table', x: -698, z: 118, yaw: .12, say: ['Someone used to eat lunch here. Always the same end of the stone.', 'He would leave me the crusts. I sent him birds.', 'We never spoke about it.'] },
  { n: 'The Middle Stone', x: -371, z: 413, yaw: -.62, say: ['This is the place furthest from any of my edges.', 'When it rains, I can feel it arrive from every side at once.', 'You are very light. Has anyone told you?'] }
];
S.rests = new Set();
{ const g = new GB(), socks = new GB(), r = rng(66); for (const q of RESTS) { q.h = Math.max(.3, heightAt(q.x, q.z)); q.fx = Math.sin(q.yaw); q.fz = Math.cos(q.yaw); q.sx = q.fz; q.sz = -q.fx; q.cx = q.x + q.fx * (q.cf ?? -3) + q.sx * (q.cs ?? -11.5); q.cz = q.z + q.fz * (q.cf ?? -3) + q.sz * (q.cs ?? -11.5); // a cairn with one long pale streamer marks each place
    const cx = q.cx, cz = q.cz, cy = Math.max(0, heightAt(cx, cz)); for (let i = 0; i < 5; i++) g.add(weld(new THREE.IcosahedronGeometry(1, 1)), M4(cx + (r() - .5) * .3, cy + .5 + i * .85, cz + (r() - .5) * .3, 1.35 - i * .22, .55, 1.25 - i * .2, 0, r() * 3), hex(0xb9b2ac));
    g.add(new THREE.CylinderGeometry(.09, .13, 11, 5), M4(cx, cy + 7, cz), PAL.bark); hangFlag(socks, cx, cy + 12, cz, -.95, 8.6, hex(0xdff3f6), 1, .12); }
  const m = new THREE.Mesh(g.build(), objMat({ side: 2, bump: '.2' })); m.frustumCulled = false; scene.add(m); clothMesh(socks, '.12'); }
const R = { on: null, ph: '', t: 0, near: null, from: new V3(), a: new V3(), b: new V3(), end: new V3(), yaw0: 0, dur: 4, line: 0, lt: 0, cam: 0 };
const W = { p: new V3(), yaw: 0, sp: 0, ph: 0, cy: 0, near: null };
const turnTo = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
function restUI() {
  const st = STAGES[S.stage] && !cine && !S.lock && S.stage !== 'launch' && !document.body.classList.contains('photo'); document.body.classList.toggle('resting', !!R.on);
  $('restB').classList.toggle('on', !!(st && !R.on && R.near)); $('flyB').classList.toggle('on', R.on && (R.ph === 'sit' || R.ph === 'walk')); $('walkB').classList.toggle('on', !!(R.on && R.on.walk && R.ph === 'sit')); $('flyB').textContent = R.ph === 'walk' ? 'Back to the sail' : 'Fly on';
}
function startRest(q) {
  if (!q || R.on || cine || S.lock) return; R.on = q; R.ph = 'in'; R.t = 0; R.from.copy(P.p); R.yaw0 = P.yaw; R.end.set(q.x, q.h + 1.5, q.z); const d = R.from.distanceTo(R.end); R.dur = clamp(d / 26, 2.8, 6.5);
  U.uMowAt.value.set(q.x, q.z); R.a.copy(fwd).multiplyScalar(Math.min(70, d * .5)).add(R.from); R.b.set(q.x - q.fx * 34, q.h + 13, q.z - q.fz * 34); R.b.y = Math.max(R.b.y, groundAt(R.b.x, R.b.z) + 7); R.a.y = Math.max(R.a.y, groundAt(R.a.x, R.a.z) + 9); sayQ = []; sayT = Math.min(sayT, .4); hintT = Math.min(hintT, .1); logJournal(q.n, 'A quiet place to rest.', 'land'); restUI();
}
function endRest() { if (!R.on) return; if (R.ph === 'walk') { R.ph = 'sit'; R.t = 9; seat(); restUI(); return; } if (R.ph !== 'sit') return; R.ph = 'out'; R.t = 0; traveller.g.visible = false; pilot.visible = true; sound.gust(); sound.chord(); petals(30); restUI(); }
function seat() { const q = R.on, sf = q.walk ? 1.5 : 9, ss = q.walk ? 5 : -8, x = q.x + q.sx * ss + q.fx * sf, z = q.z + q.sz * ss + q.fz * sf; /* out in front and to one side, a small dark shape with clear air round it */ pilot.visible = false; const T = traveller; T.g.visible = true; T.g.position.set(x, Math.max(.25, heightAt(x, z)) - .62, z); T.g.rotation.set(0, q.yaw, 0); strideTo(T, 0, 0); T.legL.rotation.x = -1.42; T.legR.rotation.x = -1.3; T.legL.rotation.z = .12; T.armL.rotation.set(.5, 0, -.25); T.armR.rotation.set(.5, 0, .25); T.torso.rotation.x = -.1; }
function startWalk() { if (R.ph !== 'sit' || !R.on.walk) return; R.ph = 'walk'; const T = traveller; $('card').classList.remove('on'); T.torso.rotation.set(0, 0, 0); T.legL.rotation.set(0, 0, 0); T.legR.rotation.set(0, 0, 0); T.armL.rotation.set(0, 0, 0); T.armR.rotation.set(0, 0, 0); W.p.copy(T.g.position); W.p.y = walkY(W.p.x, W.p.z); W.yaw = R.on.yaw; W.cy = R.on.yaw - .9; W.sp = 0; sayQ = []; restUI(); }
function resting(dt) {
  if (R.ph === 'sit' || R.ph === 'walk') { R.bird = (R.bird ?? 3) - dt; if (R.bird <= 0) { R.bird = 2.5 + Math.random() * 6; sound.chirp(); } }
  const q = R.on; U.uMow.value = damp(U.uMow.value, R.ph === 'out' ? 0 : R.ph === 'in' ? smooth(.6, 1, R.t / R.dur) : 1, 3, dt); grassRest.visible = true; R.t += dt; P.turn = P.roll = 0; P.gust = 0; P.flare = 0; P.stream = 0; P.kick = 0; P.ix = P.iy = 0;
  if (R.ph === 'in') {
    const u = clamp(R.t / R.dur), e = u * (2 - u) * .75 + u * .25, a = 1 - e, last = tmp.copy(P.p).clone(); P.p.set(0, 0, 0).addScaledVector(R.from, a * a * a).addScaledVector(R.a, 3 * a * a * e).addScaledVector(R.b, 3 * a * e * e).addScaledVector(R.end, e * e * e);
    const m = P.p.clone().sub(last); P.sp = m.length() / Math.max(dt, .001); const face = m.x * m.x + m.z * m.z > 1e-5 ? Math.atan2(m.x, m.z) : q.yaw; P.yaw = turnTo(P.yaw, u > .8 ? q.yaw : face, 1 - Math.exp(-dt * 4)); P.pitch = damp(P.pitch, u > .75 ? .16 : clamp(m.y / Math.max(m.length(), .01), -.5, .3), 4, dt); P.roll = 0;
    if (u >= 1) { R.ph = 'sit'; R.t = 0; R.line = 0; R.lt = 2.2; P.sp = 0; P.p.copy(R.end); P.yaw = q.yaw; seat(); sound.note(2); grow(q.x, q.z, 150, 16); burst(P.p, 14, [1, .95, .8], 6, 1.4); $('card').classList.add('small'); card(q.n, ''); if (!S.rests.has(q.n)) { S.rests.add(q.n); S.kin = Math.min(1, S.kin + .04); save(); } restUI(); }
  } else if (R.ph === 'sit') {
    P.pitch = damp(P.pitch, -.05, 2, dt); P.yaw = turnTo(P.yaw, q.yaw, .05); traveller.head.rotation.y = Math.sin(S.t * .23) * .5; traveller.head.rotation.x = -.08 + Math.sin(S.t * .31) * .07; traveller.legL.rotation.x = -1.42 + Math.sin(S.t * 1.7) * .06;
    if (R.line < q.say.length && (R.lt -= dt) <= 0 && sayT < 0 && !sayQ.length) { sayAs(q.n, q.say[R.line++]); R.lt = 13; }
  } else if (R.ph === 'walk') walking(dt);
  else if (R.ph === 'out') { const u = R.t / 2.4; P.sp = lerp(4, 34, smooth(0, 1, u)); P.pitch = damp(P.pitch, .42 * (1 - smooth(.7, 1, u)), 3, dt); fwd.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch)); P.p.addScaledVector(fwd, P.sp * dt); P.p.y += (1 - u) * 9 * dt; P.p.y = Math.max(P.p.y, groundAt(P.p.x, P.p.z) + 2.6); if (u >= 1) { R.on = null; R.ph = ''; U.uMow.value = 0; grassRest.visible = false; $('card').classList.remove('small'); R.cool = S.t + 6; P.lift = 5; P.kick = 1; restUI(); } }
  fwd.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch)); P.alt = P.p.y - groundAt(P.p.x, P.p.z); P.vy = 0;
}
const walkY = (x, z) => Math.max(heightAt(x, z), stairY(x, z), .3);
function walking(dt) {
  const C = R.on.hub;
  const T = traveller, m = Math.min(1, Math.hypot(input.x, input.y)), go = m > .08; if (go) { const a = W.cy + Math.atan2(-input.x, input.y); W.yaw = turnTo(W.yaw, a, 1 - Math.exp(-dt * 9)); } W.sp = damp(W.sp, go ? 3 + m * 6 : 0, 8, dt);
  let nx = W.p.x + Math.sin(W.yaw) * W.sp * dt, nz = W.p.z + Math.cos(W.yaw) * W.sp * dt; const h = walkY(W.p.x, W.p.z);
  const ok = (x, z) => heightAt(x, z) > 1.6 && Math.abs(walkY(x, z) - h) <= Math.max(.02, Math.hypot(x - W.p.x, z - W.p.z) * .95) || Math.abs(walkY(x, z) - C.h) < Math.abs(h - C.h); if (!ok(nx, nz)) { if (ok(nx, W.p.z)) nz = W.p.z; else if (ok(W.p.x, nz)) nx = W.p.x; else { nx = W.p.x; nz = W.p.z; } }
  const push = (x, z, r) => { const dx = nx - x, dz = nz - z, d = Math.hypot(dx, dz); if (d < r && d > .001) { nx = x + dx / d * r; nz = z + dz / d * r; } }; for (const q of HUTS) push(q[0], q[1], q[2] + 1); for (const f of FOLK) push(f.g.position.x, f.g.position.z, 1.6); push(YARD.x + 9, YARD.z - 4, 2.2); for (const b of TOWN.houses) { const dx = nx - b.x, dz = nz - b.z, ex = b.hx + .9 - Math.abs(dx), ez = b.hz + .9 - Math.abs(dz); if (ex > 0 && ez > 0) { if (ex < ez) nx += Math.sign(dx) * ex; else nz += Math.sign(dz) * ez; } } push(R.on.x, R.on.z, 3); { const dx = nx - C.x, dz = nz - C.z, d = Math.hypot(dx, dz); if (d > C.r) { nx = C.x + dx / d * C.r; nz = C.z + dz / d * C.r; } }
  const mv = Math.hypot(nx - W.p.x, nz - W.p.z) / Math.max(dt, .001); W.p.set(nx, damp(W.p.y, walkY(nx, nz), 14, dt), nz); W.ph += mv * dt * 1.15; strideTo(T, W.ph, clamp(mv / 6)); T.g.position.copy(W.p); T.g.rotation.y = W.yaw; T.head.rotation.set(0, 0, 0);
  W.cy = turnTo(W.cy, W.yaw, (1 - Math.exp(-dt * .9)) * clamp(mv / 6) * (Math.cos(W.yaw - W.cy) > -.5 ? 1 : .25)); // the camera wanders round behind you, never whips
  let near = null, nd = 8.5; for (const f of FOLK) { const d = Math.hypot(f.g.position.x - W.p.x, f.g.position.z - W.p.z); if (d < nd) { nd = d; near = f; } }
  if (near !== W.near) { W.near = near; if (near) { const L = S.done && near.after ? near.after : near.before; near.i = ((near.i ?? -1) + 1) % L.length; sayNowAs(near.far ? 'Salt Stair' : 'The Sill', '“' + L[near.i] + '”'); sound.note(FOLK.indexOf(near) + 1); } } if (near) T.head.rotation.y = clamp(Math.atan2(Math.sin(Math.atan2(near.g.position.x - W.p.x, near.g.position.z - W.p.z) - W.yaw), Math.cos(Math.atan2(near.g.position.x - W.p.x, near.g.position.z - W.p.z) - W.yaw)), -.9, .9);
}
/* meanwhile, on the Sill: small scenes between the large ones */
function yardScene(end) { S.gustAt = S.t + 1.6; S.loose = S.t + 3.2; sayQ = []; grow(YARD.x - 4, YARD.z, 46, 3); const tall = camera.aspect < 1;   play(10.5, (t, d, pos, look) => { if (!t || t < .06) cine.cut = true; const u = smooth(0, d, t); U.uMow.value = 1; U.uMowAt.value.set(YARD.x, YARD.z); grassRest.visible = true; if (tall) pos.set(YARD.x + lerp(3.4, 1.6, u), YARD.h + lerp(3, 3.8, u), YARD.z + lerp(-8.4, -8, u)); else pos.set(YARD.x + lerp(9, 6.5, u), YARD.h + lerp(3.6, 4.4, u), YARD.z + lerp(-11.5, -11, u)); pos.y = Math.max(pos.y, groundAt(pos.x, pos.z) + 1.8); if (tall) look.set(YARD.x + lerp(-10.5, -11, u), YARD.h + lerp(3.4, 5, u), YARD.z + .5); else look.set(YARD.x + lerp(-9, -9.5, u), YARD.h + lerp(3, 4.6, u), YARD.z + 3); if (t > 2.6) first('yard1', () => sayNowAs('The Sill', '“The sheets,” someone says. “Look at the sheets.”')); }, () => { sayQ = []; S.loose = 0; sheet.place(-60, 20, 760, 1); U.uMow.value = 0; grassRest.visible = false; end(); }, { btn: true, fov: tall ? 64 : 44 }); }
function towerScene(end) { sayQ = []; play(9.5, (t, d, pos, look) => { if (!t || t < .06) cine.cut = true; const u = smooth(0, d, t), a = 2.2 + u * .25; pos.set(TOWER.x + Math.sin(a) * 27, TOWER.y + lerp(-3, 1, u), TOWER.z - Math.cos(a) * 27); look.set(TOWER.x, TOWER.y + 2.5, TOWER.z); if (t > 1.8) first('tower1', () => { sound.bells(); sayNowAs('The Valley', 'On the Sill they ring every bell they have.', 'That is what being afraid sounds like, from down here.'); }); }, () => { sayQ = []; end(); }, { btn: true }); }
/* everyone on the terrace keeps busy whether or not you are watching */
function folk(dt) {
  smoke(dt);
  const d = Math.hypot(camera.position.x - YARD.x, camera.position.y - YARD.h, camera.position.z - YARD.z), vis = d < 420; YARD.mesh.visible = d < 900; const t = S.t;
  ringers();
  for (const f of FOLK) { const seen = f.far ? camera.position.distanceTo(f.g.position) < 260 : vis; f.g.visible = seen; if (!seen) continue; const me = R.ph === 'walk' ? W.p : R.on ? traveller.g.position : P.p, dm = Math.hypot(f.g.position.x - me.x, f.g.position.z - me.z), up = !f.far && cine && S.gustAt && S.t > S.gustAt, look = up || dm < (R.on ? 13 : 70); const a = Math.atan2(me.x - f.g.position.x, me.z - f.g.position.z);
    f.g.rotation.y = turnTo(f.g.rotation.y, look && R.ph === 'walk' && dm < 9 ? a : f.yaw, 1 - Math.exp(-dt * 3)); const rel = Math.atan2(Math.sin(a - f.g.rotation.y), Math.cos(a - f.g.rotation.y)); f.head.rotation.y = damp(f.head.rotation.y, look ? clamp(rel, -1, 1) : Math.sin(t * .4 + f.ph) * .3, 4, dt); f.head.rotation.x = damp(f.head.rotation.x, look && !R.on ? -.5 : 0, 3, dt); if (up) f.g.rotation.y = turnTo(f.g.rotation.y, .5, 1 - Math.exp(-dt * 2));
    const s = Math.sin(t * 1.6 + f.ph); if (up) { f.armL.rotation.set(0, 0, -.1); f.armR.rotation.set(f.act === 'hang' ? -2.4 : 0, 0, f.act === 'hop' ? 2.6 : .1); f.torso.rotation.x = 0; } else if (look && !R.on) { f.armR.rotation.set(0, 0, 2.6 + Math.sin(t * 7) * .3); f.armL.rotation.set(0, 0, -.1); } // waving as you fly by
    else if (f.act === 'hang') { const u = smooth(-.3, .5, s); f.armL.rotation.set(-2.5 * u - .3, 0, -.1); f.armR.rotation.set(-2.5 * u - .3, 0, .1); f.torso.rotation.x = .25 * (1 - u); }
    else if (f.act === 'tap') { f.armR.rotation.set(-2 - Math.max(0, Math.sin(t * 3 + f.ph)) * .5, 0, 0); f.armL.rotation.set(-1.9, 0, .2); }
    else { const h = Math.max(0, Math.sin(t * 3.1 + f.ph)) * (Math.sin(t * .5) > 0 ? 1 : 0); f.g.children[0].position.y = .78 + h * .12; strideTo(f, t * 3, h * .4); }
  }
}
const C2 = p => p.x > TOWN.x0 && p.x < TOWN.x1 && Math.abs(p.z - STAIR.z) < 62;
const _camR = cam; cam = function (dt) {
  if (!R.on || R.ph === 'in' || R.ph === 'out') { R.cam = 0; return _camR(dt); }
  const q = R.on, tall = camera.aspect < 1; let k = 1.1;
  if (R.ph === 'sit' && !q.walk) { // staged: low in the grass, one great shape in the sky, the glider to one side, somebody small looking at it all
    const u = smooth(0, 30, R.t), a = q.yaw + (tall ? -.06 : -.02) + Math.sin(R.t * .04) * .05, D = lerp(tall ? 25 : 19, tall ? 31 : 25, u), sd = tall ? -4 : -5; camP.set(q.x + q.sx * sd - Math.sin(a) * D, 0, q.z + q.sz * sd - Math.cos(a) * D); camP.y = Math.max(groundAt(camP.x, camP.z) + 2.3, q.h + 2.3 + u * 1.2);
    camL.set(camP.x + Math.sin(a) * 40, camP.y + (tall ? 9.5 : 6) - Math.max(0, camP.y - q.h - 3) * 1.6, camP.z + Math.cos(a) * 40);
  } else if (R.ph === 'sit') { const u = smooth(0, 26, R.t), a = q.yaw + Math.PI - (tall ? .3 : .55) + Math.sin(R.t * .045) * .42, D = lerp(tall ? 19 : 15, tall ? 30 : 25, u); camP.set(q.x + q.sx * 2.5 + Math.sin(a) * D, 0, q.z + q.sz * 2.5 + Math.cos(a) * D); camP.y = Math.max(q.h + lerp(4.6, 9, u), groundAt(camP.x, camP.z) + 2.4); camL.set(q.x + q.sx * 2.5 + q.fx * (tall ? 9 : 26), q.h + (tall ? 5.6 : 4), q.z + q.sz * 2.5 + q.fz * (tall ? 9 : 26)); }
  else { k = 4; const D = tall ? 13 : 11; camP.set(W.p.x - Math.sin(W.cy) * D, 0, W.p.z - Math.cos(W.cy) * D); camP.y = Math.max(W.p.y + 5.2, heightAt(camP.x, camP.z) + 1.8); if (C2(W.p)) { let f = 1; for (let i = 1; i <= 8; i++) { const x = lerp(W.p.x, camP.x, i / 8), z = lerp(W.p.z, camP.z, i / 8); if (town(x, z) > W.p.y + 4) { f = Math.max(.34, (i - 1) / 8); break; } } camP.x = lerp(W.p.x, camP.x, f); camP.z = lerp(W.p.z, camP.z, f); camP.y = Math.max(W.p.y + lerp(6.4, 5.2, f), heightAt(camP.x, camP.z) + 2.2); } for (const h of HUTS) { const dx = camP.x - h[0], dz = camP.z - h[1], d = Math.hypot(dx, dz); if (d < h[2] + 1.5 && Math.abs(h[3] - W.p.y) < 14) { camP.x = h[0] + dx / d * (h[2] + 1.5); camP.z = h[1] + dz / d * (h[2] + 1.5); camP.y = Math.max(camP.y, W.p.y + 7); } } camL.set(W.p.x + Math.sin(W.cy) * 4, W.p.y + 3, W.p.z + Math.cos(W.cy) * 4); }
  R.cam = Math.min(1, R.cam + dt * .7); const e = 1 - Math.exp(-dt * k * (.4 + R.cam)); camera.position.lerp(camP, e); camera.position.y = Math.max(camera.position.y, groundAt(camera.position.x, camera.position.z) + 1.6); lookP.lerp(camL, e); camera.up.copy(UP); fovNow = damp(fovNow, tall ? 68 : 52, 1.2, dt); camera.fov = fovNow; camera.updateProjectionMatrix(); camera.lookAt(lookP); camera.updateMatrixWorld(); cYaw.v = P.yaw; cPit.v = P.pitch;
};
function restNear(dt) {
  folk(dt); if (R.on) return; R.nt = (R.nt || 0) - dt; if (R.nt > 0) return; R.nt = .2; let n = null, nd = 125; if (S.t > (R.cool || 0)) for (const q of RESTS) { const d = Math.hypot(q.x - P.p.x, q.z - P.p.z); if (d < nd && P.p.y - q.h < 130) { nd = d; n = q; } } R.near = n; restUI();
}
$('restB').onclick = () => { startRest(R.near); $('restB').blur(); }; $('flyB').onclick = () => { endRest(); $('flyB').blur(); }; $('walkB').onclick = () => { startWalk(); $('walkB').blur(); };
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyR') { if (R.on) endRest(); else if (R.near) startRest(R.near); } });

/* supper smoke from a few chimneys: thin, pale, and leaning with the wind */
const HEARTHS = HUTS.filter((_, i) => i % 5 === 2).slice(0, 9); let smokeT = 0;
function smoke(dt) { smokeT -= dt; if (smokeT > 0) return; smokeT = .16; const d = Math.hypot(camera.position.x, camera.position.z + 740); if (d > 520 || puffs.L.length > 150) return; const q = HEARTHS[(Math.random() * HEARTHS.length) | 0], w = U.uBreeze.value; puffs.add(new V3(q[0], q[3] + q[2] * 2.35, q[1]), new V3(1.6 * w, 8.5, -2.4 * w), 1.7, 6.5); }
