/* ===== people on foot: the traveller, and those who live on the Sill ===== */
const folkMat = objMat({ nosh: true, bump: '.10' });
/* height about 1.9, facing +z. Limbs hang from their own pivots so they can swing. */
function person(o = {}) {
  const g = new THREE.Group(), S = o.s || 1.5, coat = o.coat, trim = o.trim || PAL.cream, skin = o.skin || hex(0xa86b4c), hair = o.hair || hex(0x2d2028);
  const part = (x, y, z, f) => { const b = new GB(); f(b); const m = new THREE.Mesh(b.build(), folkMat), p = new THREE.Group(); p.position.set(x, y, z); p.add(m); g.add(p); return p; };
  const torso = part(0, .78, 0, b => {
    const pr = [[.44, -.36], [.40, -.22], [.32, .02], [.27, .26], [.25, .44], [.17, .58], [.06, .62]].map(q => new THREE.Vector2(...q));
    b.add(new THREE.LatheGeometry(pr, 14), M4(0, 0, 0, 1, 1, .8), coat, [0, 0], (x, y) => ({ c: y < -.25 ? trim : y < -.14 ? coat.clone().multiplyScalar(.75) : coat.clone().multiplyScalar(.92 + y * .25) }));
    b.add(new THREE.TorusGeometry(.29, .035, 5, 16), M4(0, .1, 0, 1, .82, 1, Math.PI / 2), o.belt || hex(0x9a5f45));
    if (o.scarf) b.add(new THREE.TorusGeometry(.17, .085, 6, 14), M4(0, .58, 0, 1, 1, 1, 1.45), o.scarf);
    if (o.apron) b.add(new THREE.BoxGeometry(.42, .62, .05), M4(0, -.06, .3, 1, 1, 1, -.12), o.apron);
  });
  const head = part(0, 1.52, 0, b => {
    b.add(new THREE.SphereGeometry(.24, 16, 13), M4(0, .08, 0, 1, 1.08, .98), skin);
    for (const s of [-1, 1]) { b.add(new THREE.SphereGeometry(.03, 7, 6), M4(s * .085, .085, .228, 1, 1.35, .5), hex(0x231a20)); b.add(new THREE.SphereGeometry(.045, 7, 6), M4(s * .14, .01, .195, 1, .7, .4), skin.clone().lerp(PAL.coral, .4)); }
    if (o.mender) mender(b, 0, .08, 0, 1);
    else if (o.hood) { const pr = [[.37, -.12], [.31, .0], [.29, .14], [.24, .27], [.13, .38], [.05, .44], [.045, .5], [.0, .52]].map(q => new THREE.Vector2(...q)); b.add(new THREE.LatheGeometry(pr, 14), M4(0, .08, -.05, 1, 1, 1, -.2), o.hood, [0, 0], (x, y) => ({ c: y < -.05 ? trim : o.hood.clone().multiplyScalar(.85 + y * .5) })); }
    else { b.add(new THREE.SphereGeometry(.262, 14, 12), M4(0, .13, -.055, 1.04, 1.02, 1), hair); b.add(new THREE.SphereGeometry(.13, 10, 8), M4(0, .42, -.12), hair); b.add(new THREE.TorusGeometry(.1, .032, 5, 10), M4(0, .33, -.1, 1, 1, 1, 1.3), PAL.gold); }
  });
  const arm = s => part(s * .27, 1.28, 0, b => { b.add(new THREE.CapsuleGeometry(.085, .4, 3, 8), M4(s * .03, -.22, 0, 1, 1, 1, 0, 0, s * .12), coat.clone().multiplyScalar(1.08)); b.add(new THREE.SphereGeometry(.085, 8, 6), M4(s * .06, -.5, 0), skin); });
  const leg = s => part(s * .14, .52, 0, b => { b.add(new THREE.CapsuleGeometry(.1, .3, 3, 8), M4(0, -.2, 0), o.trousers || hex(0x5b4a52)); b.add(new THREE.SphereGeometry(.125, 8, 6), M4(0, -.44, .05, .9, .7, 1.4), hex(0x4a3330)); });
  const P0 = { g, torso, head, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1), ph: Math.random() * 9 }; g.scale.setScalar(S); g.visible = false; scene.add(g);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.62, 18).rotateX(-Math.PI / 2), shadeMat); sh.position.y = .06; sh.renderOrder = 2; g.add(sh); g.traverse(m => { m.frustumCulled = false; }); return P0;
}
const shadeMat = mat({ transparent: true, v0: 'vN2=p.xz/.62;', vd: 'varying vec2 vN2;', fd: 'varying vec2 vN2;', f: 'col=vec3(.10,.13,.16);al=.42*smoothstep(1.,.1,length(vN2));' }); shadeMat.polygonOffset = true; shadeMat.polygonOffsetFactor = -4;
function strideTo(q, ph, amt) { const s = Math.sin(ph) * amt; q.legL.rotation.x = s * .85; q.legR.rotation.x = -s * .85; q.armL.rotation.x = -s * .7; q.armR.rotation.x = s * .7; q.torso.rotation.z = Math.cos(ph) * .03 * amt; q.g.children[0].position.y = .78 + Math.abs(Math.cos(ph)) * .05 * amt; q.head.position.y = 1.52 + Math.abs(Math.cos(ph)) * .05 * amt; }
const traveller = person({ coat: hex(0x6e4560), trim: hex(0xe9d3a6), mender: true, belt: hex(0x3a3f78), trousers: hex(0xd8c9a8), s: 1.5 });

/* the terrace where the washing hangs */
const YARD = { x: 84, z: -722, sheets: [] };
{ let b = [-1e9]; for (let x = 52; x <= 72; x += 4) for (let z = -731; z <= -712; z += 3) { const h = heightAt(x, z), d = Math.min(...HUTS.filter(q => Math.abs(q[3] - h) < 8).map(q => Math.hypot(q[0] - x, q[1] - z) - q[2])); let s = 0; for (let k = 0; k < 8; k++) s += Math.abs(heightAt(x + Math.cos(k * .785) * 8, z + Math.sin(k * .785) * 8) - h); const v = Math.min(d, 22) - s * 2.2; if (v > b[0]) b = [v, x, z]; } YARD.x = b[1]; YARD.z = b[2]; YARD.h = heightAt(YARD.x, YARD.z); }
const FOLK = [];
{
  const g = new GB(), wash = new GB(), r = rng(515), at = (dx, dz) => [YARD.x + dx, heightAt(YARD.x + dx, YARD.z + dz), YARD.z + dz], cols = [hex(0xfdf3df), hex(0xe9a98c), hex(0x9fc4b4), hex(0xf0cf8c), hex(0xfdf3df), hex(0xb7a6c9)];
  const sheet = (x, y, z, a, w, h, col, str) => { const p = [], ix = [], n = 5, m = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) p.push((i / n - .5) * w, -j / m * h, Math.sin(i * 1.9) * .1 * j / m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; ix.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); wash.add(f, M4(x, y, z, 1, 1, 1, 0, a, 0), col, [0, 0], (X, Y) => ({ c: str && Math.floor(-Y * 1.8) % 2 ? col.clone().multiplyScalar(.82) : col, k: [clamp(-Y / h), .03] })); };
  // two lines of washing
  for (const [dx, dz, a, n] of [[-15, -5, .12, 6], [-13, 4, .2, 5]]) { const L = 15, [x, y, z] = at(dx, dz), ux = Math.cos(a), uz = -Math.sin(a); for (const s of [-1, 1]) { const X = x + ux * s * L / 2, Z = z + uz * s * L / 2; g.add(new THREE.CylinderGeometry(.13, .18, 6, 6), M4(X, heightAt(X, Z) + 2.7, Z), PAL.bark); } g.add(new THREE.CylinderGeometry(.035, .035, L, 4), M4(x, y + 5.3, z, 1, 1, 1, 0, a, Math.PI / 2), PAL.cream); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, c = cols[(i * 2 + (dz > 0 ? 1 : 0)) % 6]; sheet(x + ux * t * L, y + 5.25, z + uz * t * L, a, 1.5 + r() * .9, 2.2 + r() * 1.3, c, i % 3 === 1); } }
  clothMesh(wash, '.14');
  // a low table with cups, a bench, baskets, a row of small bells waiting to be tuned
  { const [x, y, z] = at(9, -4); g.add(new THREE.CylinderGeometry(1.5, 1.3, .22, 16), M4(x, y + 1.1, z), PAL.bark2); g.add(new THREE.CylinderGeometry(.3, .5, 1.1, 8), M4(x, y + .5, z), PAL.bark); const pot = [[0, 0], [.34, .02], [.42, .25], [.3, .5], [.12, .58], [.1, .66], [0, .68]].map(q => new THREE.Vector2(...q)); g.add(new THREE.LatheGeometry(pot, 12), M4(x - .3, y + 1.2, z), hex(0x3f8f88)); g.add(new THREE.CylinderGeometry(.05, .08, .5, 6), M4(x + .16, y + 1.55, z, 1, 1, 1, 0, 0, -.8), hex(0x3f8f88)); for (const [a, b] of [[.7, .4], [.5, -.7], [-.4, .9]]) g.add(new THREE.CylinderGeometry(.16, .11, .24, 10), M4(x + a, y + 1.33, z + b), hex(0xf0dcc0)); }
  { const [x, y, z] = at(14, 3); g.add(new THREE.BoxGeometry(4.4, .22, 1), M4(x, y + .95, z, 1, 1, 1, 0, .25, 0), PAL.bark2); for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(.3, .9, .8), M4(x + s * 1.7, y + .45, z - s * .43, 1, 1, 1, 0, .25, 0), PAL.bark); }
  { const [x, y, z] = at(17, -3); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(.1, .14, 4.4, 6), M4(x + s * 2.4, y + 2, z), PAL.bark); g.add(new THREE.CylinderGeometry(.08, .08, 5.2, 5), M4(x, y + 4, z, 1, 1, 1, 0, 0, Math.PI / 2), PAL.bark); const bell = [[.02, 0], [.12, -.02], [.17, -.12], [.2, -.4], [.32, -.62]].map(q => new THREE.Vector2(...q)); for (let i = 0; i < 5; i++) { const k = 1.7 - i * .2; g.add(new THREE.LatheGeometry(bell, 12), M4(x - 1.8 + i * .9, y + 3.8, z, k), hex(0xd9b46a), [.12, .1]); } }
  for (const [dx, dz, s] of [[-9, 0, 1], [-20, 0, .8], [6, 5, .7]]) { const [x, y, z] = at(dx, dz); g.add(new THREE.CylinderGeometry(.95 * s, .7 * s, .9 * s, 12, 1, true), M4(x, y + .45 * s, z), hex(0xc99a5c)); const b = weld(new THREE.IcosahedronGeometry(.75 * s, 1)); g.add(b, M4(x, y + .8 * s, z, 1, .55, 1), s === 1 ? hex(0xfdf3df) : hex(0xe0785a)); }
  // vegetable rows along the edge
  for (let i = 0; i < 26; i++) { const [x, y, z] = at(-24 + (i % 13) * 1.9, 9 + (i > 12 ? 2 : 0)); if (Math.abs(y - YARD.h) > 2.5) continue; const s = .5 + r() * .35, c = [hex(0x5aa36a), hex(0x86b95e), hex(0x3f8f72)][i % 3]; g.add(weld(new THREE.IcosahedronGeometry(1, 1)), M4(x, y + s * .4, z, s, s * .8, s), c, [.05, 0], shadeBlob(c)); if (i % 4 === 0) g.add(new THREE.SphereGeometry(.2, 7, 6), M4(x + .3, y + s, z + .3), hex(0xef7f55)); }
  const m = new THREE.Mesh(g.build(), objMat({ side: 2, bump: '.18' })); m.frustumCulled = false; scene.add(m); YARD.mesh = m;
  const add = (o, dx, dz, yaw, act, before, after) => { const f = person(o), [x, y, z] = at(dx, dz); f.g.position.set(x, y, z); f.g.rotation.y = yaw; FOLK.push({ ...f, yaw, act, before, after, near: false }); };
  // two who live on the Salt Stair
  const low = (o, u, v, yaw, act, before, after) => { const f = person(o); f.g.position.set(STAIR.x + u, Math.max(heightAt(STAIR.x + u, STAIR.z + v), stairY(STAIR.x + u, STAIR.z + v)), STAIR.z + v); f.g.rotation.y = yaw; FOLK.push({ ...f, yaw, act, before, after, near: false, far: true }); };
  low({ coat: hex(0x35606a), trim: hex(0xf3d9a4), hood: hex(0xd98f5a), apron: hex(0xf6e6c8), skin: hex(0x7d4d38), s: 1.55 }, 9, -9, -1.9, 'hang', ['Two hundred and six steps. My knees could tell you which ones are lying.', 'Go on up. The view gets better and your legs get worse. It is a fair price.'], ['The water came right up to say good morning. First time in years.']);
  low({ coat: hex(0xd9806a), trim: hex(0x3d7f6a), hair: hex(0x2d2028), skin: hex(0xa86b4c), s: 1.05 }, 53, stairV(53) - 1.7, -1.6, 'hop', ['I can do them all in one breath. Watch. Not now. Later.', 'If you sit on the bottom step the sea counts your toes.'], ['She breathed and every single shutter clapped!']);
  add({ coat: hex(0xa8553f), trim: hex(0xf3d9a4), hood: hex(0xc9803f), apron: hex(0xf6e6c8), skin: hex(0x8a5638), s: 1.55 }, -10.5, -1.6, Math.PI - .2, 'hang', ['Mind the sheets. They have hung there three days, straight as doors.', 'You smell of outside. Good.'], ['Look at them go! I have chased two pillowcases down the hill since breakfast.']);
  add({ coat: hex(0x9a5a3c), trim: hex(0xe8d9a8), hood: hex(0x4f6a84), skin: hex(0xd9a27c), s: 1.55 }, 16.6, -1.2, Math.PI, 'tap', ['Low bells for the thing in the mist, my gran said. To keep it off. No, nobody has ever seen it. That is how you know it is big.', 'Listen to this one. No? No. Flat as a pan.'], ['I am filing them down a little. She likes a sharper fourth, your big one. All that fuss, and she only wanted it in tune.']);
  add({ coat: hex(0xd79a3c), trim: hex(0x7a4a6a), hair: hex(0x7a3f24), skin: hex(0xc98a62), s: 1.05 }, 3, 5, -2.6, 'hop', ['Is it true you fall the whole time, only slowly?', 'I have a list of things I would wave at. You are fourth.'], ['I waved at her and she waved a WHOLE FOREST back.']);
}

/* the bell ringers, up on the tower */
const RINGERS = [];
for (const [dx, dz, a, o] of [[-3.6, -1.6, 1.2, { coat: hex(0x35606a), hood: hex(0xd98f5a), s: 1.45 }], [3.7, -.6, -1.5, { coat: hex(0x7d8a4a), apron: hex(0xf0dcc0), hair: hex(0x5b3a2c), s: 1.35 }], [.6, -4.4, 0, { coat: hex(0xc99643), skin: hex(0xd9a27c), hair: hex(0x4a2c22), s: .95 }]]) { const q = person(o); q.g.position.set(dx, TOWER.y - 5.4, -770 + dz); q.g.rotation.y = a; q.a = a; RINGERS.push(q); }
function ringers() { const vis = Math.hypot(camera.position.x, camera.position.z + 770) < 330; RINGERS.forEach((q, i) => { q.g.visible = vis; if (!vis) return; const w = Math.sin(U.uTime.value * 1.9 + i * 2.1); q.armR.rotation.x = -2.7 + w * .22; q.armL.rotation.x = i === 2 ? -2.5 - w * .2 : -.2 + w * .1; q.head.rotation.x = -.18 + w * .05; q.torso.rotation.z = w * .03; }); }
