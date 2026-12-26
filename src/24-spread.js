/* ===== spreading: grass, light and love. What you wake by day is what shines by night ===== */
const DAYLEN = 480, NIGHT0 = .75, MOONS = 6, PIPS = 3, GIFT = 20; // eight minutes to a day, the last quarter of it night; six nights from one full moon to the next
S.clock = DAYLEN * .46; S.day = 0; S.spreads = 0; S.gifts = 0; S.sent = new Set(); S.holdSky = false;

/* --- the turning of the days. The story keeps its own light; once the wind is home, time moves --- */
MOODS.sink = mood({ el: .06, sun: hex(0xd98a80).multiplyScalar(.24), top: 0x172a49, mid: 0x3d4c70, hor: 0xa87f8c, ambS: 0x4a5c82, ambG: 0x3a3650, fogT: 0x7d7890, fog: .00052, cl: 0xb08d9c, cd: 0x424d6e, cover: .47, mist: 0x7488aa, glow: 0x54b4b4, night: .9, moon: .4, az: .2 });
MOODS.moonlit = mood({ el: .38, sun: hex(0xa9c2ea).multiplyScalar(.56), top: 0x0f2040, mid: 0x294466, hor: 0x6d86a4, ambS: 0x4a6288, ambG: 0x30364e, fogT: 0x546c8a, fog: .00046, cl: 0xa9bcd8, cd: 0x31425f, cover: .42, mist: 0x5f7898, glow: 0x4a9aa0, night: 1, moon: 1, az: .40 });
MOODS.moonless = mood({ el: .38, sun: hex(0x8fa8d8).multiplyScalar(.24), top: 0x0a152b, mid: 0x172a45, hor: 0x40566f, ambS: 0x415779, ambG: 0x2c3249, fogT: 0x32465f, fog: .00046, cl: 0x5d7190, cd: 0x1f2c44, cover: .34, mist: 0x3f5673, glow: 0x4a9aa0, night: 1, moon: 1, az: .40 });
MOODS.turn = mood({ ...MOODS.clear }); for (const k in MU) MOODS.turn[k] = MOODS.clear[k].clone();
const moonPhase = () => realFull() ? 0 : (S.day % MOONS) / MOONS, moonFull = () => .5 + .5 * Math.cos(moonPhase() * TAU); // 1 full, 0 dark
const HOURS = [[0, 'dawn'], [.05, 'dawn'], [.15, 'morning'], [.28, 'morning'], [.36, 'clear'], [.54, 'clear'], [.62, 'gold'], [.68, 'gold'], [.735, 'dusk'], [.765, 'sink'], [.80, 'night'], [.955, 'night'], [.982, 'sink'], [1, 'dawn']];
const _na = {}; for (const k in MU) _na[k] = new V3();
function nightNow() { const f = moonFull(), a = MOODS.moonless, b = MOODS.moonlit; for (const k in MU) _na[k].copy(a[k]).lerp(b[k], f); for (const k of ['el', 'fog', 'cover', 'night', 'moon', 'az']) _na[k] = lerp(a[k], b[k], f); return _na; }
function moonFace() { const p = STAGES[S.stage] && S.stage === 'free' ? moonPhase() : 0; U.uMoon.value.y = Math.cos(p * TAU); U.uMoon.value.z = p < .5 ? 1 : -1; }
function turning(dt) {
  moonFace(); if (S.stage !== 'free' || S.holdSky) return;
  if (!cine) S.clock += dt; if (S.clock >= DAYLEN) { S.clock -= DAYLEN; S.day++; save(); }
  const u = S.clock / DAYLEN, i = Math.max(1, HOURS.findIndex(h => h[0] > u)), A = HOURS[i - 1], B = HOURS[i], k = smooth(A[0], B[0], u), n = nightNow(), a = A[1] === 'night' ? n : MOODS[A[1]], b = B[1] === 'night' ? n : MOODS[B[1]], T = MOODS.turn;
  for (const q in MU) T[q].copy(a[q]).lerp(b[q], k); for (const q of ['el', 'fog', 'cover', 'night', 'moon', 'az']) T[q] = lerp(a[q], b[q], k); moodName = 'turn';
  if (u > .80 && u < .94 && !cine) { aside('night1', 'Night. Now we can see what you have lit.'); if (moonFull() < .1) aside('newmoon', 'No moon tonight. We have your lights.'); }
}
/* "Change the light" steps on to the next part of the day instead of stopping the clock */
function nextLight() { const u = S.clock / DAYLEN, t = [.02, .20, .42, .64, .82].find(q => q > u + .01); if (t === undefined) { S.clock = DAYLEN * .02; S.day++; } else S.clock = DAYLEN * t; S.holdSky = false; }

/* --- what can be lit, and who can be loved --- */
const KINDS = { grow: { n: 'Growth', c: '#8fd19a' }, light: { n: 'Light', c: '#ffd27a' }, love: { n: 'Love', c: '#ff9d8c' } }; // one more kind is one more line here, one ring in the corner, and things that carry it
const THINGS = []; // { id, kind, n: name, at() position, r: how near, h: how low, lamps: [[x, y, z, size]], pool: how far its light lies, v: 0..3 }
{
  const add = o => THINGS.push({ v: 0, t: -99, d: 0, out: true, ph: THINGS.length * 1.7, kind: 'light', lamps: [], pool: 34, r: 60, h: 60, ...o, at: o.at || (() => o.p) });
  MILLS.forEach((m, i) => { const u = m.userData, p = new V3(u.x, u.h, u.z); add({ id: 'mill' + i, n: i ? 'The far windmill' : 'The windmill', p, r: 52, h: 46, pool: 44, lamps: [[u.x, u.h + 7.5, u.z, 13], [u.x, u.h - 4, u.z, 8]] }); });
  add({ id: 'harbor', n: 'The harbor lamps', p: new V3(STAIR.x, 10, STAIR.z - 5), r: 60, h: 45, pool: 30 });
  add({ id: 'beacon', n: 'The harbor light', p: STAIR.lamp.clone(), r: 55, h: 45, pool: 46, lamps: [[STAIR.lamp.x, STAIR.lamp.y, STAIR.lamp.z, 15]] });
  add({ id: 'fleet', n: 'The fishing boats', at: () => { let b = BOATS[0]; for (const q of BOATS) if (q.lamp.distanceToSquared(P.p) < b.lamp.distanceToSquared(P.p)) b = q; return b.lamp; }, r: 46, h: 40, pool: 0 });
  // the houses share their light by the neighborhood
  const quarters = (id, names, L, r) => { const C = [L[0]]; while (C.length < names.length) C.push(L.reduce((b, q) => { const d = Math.min(...C.map(c => Math.hypot(c[0] - q[0], c[2] - q[2]))); return d > b[0] ? [d, q] : b; }, [-1])[1]); const G = C.map(() => []); for (const q of L) { let b = 0; C.forEach((c, i) => { if (Math.hypot(c[0] - q[0], c[2] - q[2]) < Math.hypot(C[b][0] - q[0], C[b][2] - q[2])) b = i; }); G[b].push(q); }
    G.forEach((g, i) => { const p = new V3(); for (const q of g) p.add(tmp.set(q[0], q[1], q[2])); p.multiplyScalar(1 / g.length); add({ id: id + i, n: names[i], p, r, h: 60, homes: g, pool: 24 }); }); };
  quarters('sill', ['The bell quarter', 'The windy terraces', 'The far terraces', 'The highest houses', 'The washing terraces'], HUTS.map(q => [q[0], q[3] + 3, q[1]]), 62);
  quarters('stair', ['The painted houses', 'The harbor houses', 'The upper steps'], TOWN.houses.map(q => [q.x, q.top - 5, q.z]), 46);
  { const q = SECRETS[3]; add({ id: 'nest', n: 'The lantern nest', p: new V3(q.x, q.h + 5, q.z), r: 55, h: 60, pool: 42, lamps: [[q.x, q.h + 6, q.z, 14]] }); }
  // glow bugs, asleep in the grass until somebody flies low over them
  const r = rng(8181), spots = []; for (let k = 0; k < 4000 && spots.length < 14; k++) { const x = (r() - .5) * 1960, z = (r() - .5) * 1960, h = heightAt(x, z); if (Math.hypot(x, z) > 1010 || h < 2.5 || h > 120 || Math.hypot(x, z - 60) < 470 || Math.hypot(x - WOOD.x, z - WOOD.z) < 240 || town(x, z) || spots.some(q => Math.hypot(q[0] - x, q[1] - z) < 235)) continue; let s = 0; for (let a = 0; a < 6; a++) s = Math.max(s, Math.abs(heightAt(x + Math.cos(a) * 12, z + Math.sin(a) * 12) - h)); if (s > 5) continue; spots.push([x, z]);
    const L = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 3 + 4.4 * Math.sqrt(i), X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; L.push([X, heightAt(X, Z) + 1.6 + r() * 2.6, Z, 2.2 + r()]); } add({ id: 'bugs' + (spots.length - 1), n: 'Glow bugs', bugs: L, p: new V3(x, h + 3, z), r: 46, h: 42, pool: 36 }); }
  add({ id: 'tideback', n: 'The tideback', at: () => great.pos, r: 150, h: 150, pool: 0, when: () => S.done });
  // people
  FOLK.forEach((f, i) => add({ id: 'folk' + i, kind: 'love', n: ['The step counter', 'The child on the stair', 'The washing keeper', 'The bell tuner', 'The child on the terrace'][i], f, at: () => f.g.position, r: 42, h: 32, pool: 18 }));
  RINGERS.forEach((f, i) => add({ id: 'ring' + i, kind: 'love', n: ['The bell ringer', 'The second ringer', 'The smallest ringer'][i], f, at: () => f.g.position, r: 46, h: 36, pool: 15 }));
}
const THING = Object.fromEntries(THINGS.map(q => [q.id, q])), valueOf = id => THING[id] ? THING[id].v / PIPS : 0;
const meter = k => { if (k === 'grow') return bloomPct(); let a = 0, n = 0; for (const q of THINGS) if (q.kind === k) { a += q.v; n += PIPS; } return a / n; };

/* the pools of color on the ground */
const LAMPS = new Uint8Array(MASKN * MASKN * 4), lampTex = new THREE.DataTexture(LAMPS, MASKN, MASKN, THREE.RGBAFormat); lampTex.magFilter = lampTex.minFilter = THREE.LinearFilter; U.uLamp.value = lampTex;
const POOL = { light: [1, .60, .22], bugs: [.62, .95, .32], love: [1, .42, .34] };
function paintLamps() {
  LAMPS.fill(0); const k = MASKN / SIZE;
  const pool = (x, z, r, c, a) => { const cx = (x / SIZE + .5) * MASKN - .5, cz = (z / SIZE + .5) * MASKN - .5, R = r * k + 1; for (let j = Math.max(0, Math.ceil(cz - R)); j <= Math.min(MASKN - 1, cz + R); j++) for (let i = Math.max(0, Math.ceil(cx - R)); i <= Math.min(MASKN - 1, cx + R); i++) { const d = Math.hypot(i - cx, j - cz) / R; if (d >= 1) continue; const q = (j * MASKN + i) * 4, w = 255 * a * (1 - d) * (1 - d); for (let e = 0; e < 3; e++) LAMPS[q + e] = Math.max(LAMPS[q + e], w * c[e]); } };
  for (const q of THINGS) { if (!q.v || !q.pool) continue; const p = q.at(), a = .35 + .65 * q.v / PIPS, c = POOL[q.bugs ? 'bugs' : q.kind]; if (q.homes) for (const h of q.homes) pool(h[0], h[2], q.pool, c, a * .8); else pool(p.x, p.z, q.pool * (.7 + .3 * q.v / PIPS), c, a); }
  lampTex.needsUpdate = true;
}
paintLamps();

/* --- one spread, of any kind. Twenty of them, and the valley has something to say to you --- */
const AFFIRM = [
  'Something woke up today just because you passed near it.',
  'You do not have to be loud to be felt.',
  'You are allowed to arrive slowly.',
  'Small light is still light. Ask anyone who has stood in the dark.',
  'Someone is steadier today because of you. They may not have said so.',
  'You have carried more than you let on. Set a little of it down.',
  'Nothing that grows does it all in one season.',
  'You can begin again as many times as the tide does.',
  'The way you notice things is a kind of love.',
  'You are not late. The sky has never once checked the time.',
  'What you gave away is still warm.',
  'You can be tired and still be wonderful.',
  'There is room for you here, exactly the size you are.',
  'Whatever went quiet in you is only sleeping.',
  'Even the moon goes dark for a night, and nobody calls it finished.',
  'You were kind when no one was counting. I was counting.',
  'You are easier to love than you think.',
  'Wherever you land, something will be glad of it.'
];
function spread(kind, thing) {
  S.spreads++; S.spk = S.spk || {}; S.spk[kind] = S.t; if (thing) S.chip = { n: thing.n, k: kind, v: thing.v, t: S.t + 4 };
  const due = Math.min(AFFIRM.length, Math.floor(S.spreads / GIFT)); if (due > S.gifts) S.giftDue = due;
}
/* it waits for a quiet moment, so it never talks over the story */
function gifts() {
  if (!(S.giftDue > S.gifts) || cine || S.lock || sayQ.length || sayT > 0 || S.t - sayLast < 7 || hintT > 0) return;
  const i = S.gifts++; sayQ.push(asLine(AFFIRM[i], 'Affirmation', 'gift')); sound.chord(); $('pause').classList.add('unread'); track('affirmation', { n: S.gifts, stage: S.stage }); save();
}
function touch(q) {
  q.t = S.t; q.out = false; if (q.v < PIPS) { q.v++; paintLamps(); } else if (S.day > q.d) q.d = S.day; else return; q.d = Math.max(q.d, S.day);
  const p = q.at(), love = q.kind === 'love'; spread(q.kind, q); sound.note(love ? 1 + q.v : 3 + q.v); if (q.id !== 'tideback') burst(love ? tmp.copy(p).setY(p.y + 3).clone() : p.clone(), love ? 7 : 10, love ? [1, .55, .46] : q.bugs ? [.75, 1, .4] : [1, .8, .42], love ? 4 : 7, 1.2);
}
function spreading(dt) {
  gifts(); S.spt = (S.spt || 0) - dt; if (S.spt > 0 || cine || S.lock || S.stage === 'launch') return; S.spt = .18;
  const pct = Math.floor(bloomPct() * 100); if (S.gp === undefined) S.gp = pct; if (pct > S.gp) { S.gp = pct; if (!(S.t - (S.gpT ?? -9) < 4)) { S.gpT = S.t; spread('grow'); } }
  if (R.on && R.ph !== 'walk') return; const foot = R.ph === 'walk', me = foot ? W.p : P.p;
  for (const q of THINGS) { if (q.when && !q.when()) continue; const p = q.at(), d = Math.hypot(p.x - me.x, p.z - me.z), r = foot && q.kind === 'love' ? 8.5 : foot ? q.r * .3 : q.r; if (d > r * 1.35) q.out = true; if (d < r && Math.abs(p.y - me.y) < q.h && q.out && S.t - q.t > 9) { touch(q); break; } }
}
/* what shows of it: little by day, a great deal by night */
function spreadGlows(t) {
  const N = U.uNight.value, c = camera.position; if (S.stage === 'title' || S.stage === 'intro') return; const deep = 1 - U.uDeep.value;
  { const v = valueOf('fleet'), k = (.10 + (.55 + .55 * v) * N) * deep; for (const b of BOATS) { const d = c.distanceTo(b.lamp); if (d > 1000) continue; const f = k * smooth(1000, 700, d); glows.put(b.lamp.x, b.lamp.y, b.lamp.z, 1.05 * f, .64 * f, .27 * f, 4.5 + d * .016); } if (N > .05) for (const l of WHARF.lamps) { const f = (.3 + .7 * valueOf('harbor')) * N * deep; glows.put(l[0], l[1], l[2], .9 * f, .52 * f, .2 * f, 6); } }
  for (const q of THINGS) {
    const p = q.at(), d = c.distanceTo(p), v = q.v / PIPS; if (d > 900 || (!q.bugs && !q.v)) continue; const far = smooth(900, 620, d);
    if (q.bugs) { const near = v ? far : smooth(lerp(170, 420, N), lerp(90, 260, N), d), b = (v ? .12 + .3 * v : .10) + N * (v ? .35 + .75 * v : .16); q.bugs.forEach((l, i) => { if (i >= 5 + q.v * 1.4) return; const w = .55 + .45 * Math.sin(t * (1.1 + i % 3 * .3) + i * 2.1 + q.ph), k = b * w * near * deep; glows.put(l[0] + Math.sin(t * .5 + i) * 1.6, l[1] + Math.sin(t * .8 + i * 1.3) * .8, l[2] + Math.cos(t * .43 + i * 2) * 1.6, .72 * k, 1.05 * k, .36 * k, l[3] * (1 + N * .5) + d * .006); }); continue; }
    if (q.f) { if (d > 420 || !q.f.g.visible) continue; const s = q.f.g.scale.x, a = q.f.g.rotation.y, k = (.12 + .9 * N) * v * smooth(420, 300, d); glows.put(p.x + Math.cos(a) * .55 * s, p.y + 1.05 * s, p.z - Math.sin(a) * .55 * s, 1.1 * k, .52 * k, .40 * k, 3.4 + d * .012); continue; }
    const k = (.10 + .95 * N) * (.3 + .7 * v) * far * deep * (.94 + .06 * Math.sin(t * 2.3 + q.ph)); for (const l of q.lamps) { glows.put(l[0], l[1], l[2], 1.05 * k, .66 * k, .28 * k, l[3] + d * .012); }
    if (q.homes && N > .05) for (let i = 0; i < q.homes.length; i += Math.ceil(q.homes.length / 6)) { const h = q.homes[i]; glows.put(h[0], h[1], h[2], .5 * k, .29 * k, .12 * k, 11); }
  }
}

/* --- three small rings in the corner, and the Affirmations page of the Journal --- */
const pipsOf = v => '●'.repeat(v) + '○'.repeat(PIPS - v);
function spreadHud() {
  for (const k in KINDS) { $('r-' + k).style.strokeDashoffset = 100 - meter(k) * 100; $('m-' + k).classList.toggle('up', S.t - (S.spk && S.spk[k] || -9) < 1.2); }
  const c = S.chip && S.chip.t > S.t ? S.chip : null, left = GIFT - S.spreads % GIFT; $('moodL').textContent = c ? c.n : 'The valley is ' + moodWord();
  $('cnt').textContent = c ? `${KINDS[c.k].n} ${pipsOf(c.v)}` : S.gifts >= AFFIRM.length ? `${S.seeds.size} / ${SEEDS.length} lights` : `${GIFT - left} / ${GIFT} to an affirmation`;
}
function renderAffirm() {
  $('affM').innerHTML = ''; for (const k in KINDS) { const p = Math.round(meter(k) * 100), d = document.createElement('div'); d.className = 'mrow'; d.innerHTML = `<span>${KINDS[k].n}</span><i><b style="width:${p}%;background:${{ grow: '#5f9f62', light: '#d99a2b', love: '#d9654f' }[k]}"></b></i><em>${p}%</em>`; $('affM').append(d); }
  const L = $('affList'), n = S.gifts, left = GIFT - S.spreads % GIFT; L.innerHTML = ''; $('affNext').textContent = n >= AFFIRM.length ? 'You have every one I know. They are yours to give.' : `${left} more to wake, light or greet, and the valley has something to tell you.`;
  for (let i = n - 1; i >= 0; i--) { const d = document.createElement('article'), b = document.createElement('button'), p = document.createElement('p'); d.className = 'jcard gift'; p.textContent = AFFIRM[i]; b.type = 'button'; b.textContent = S.sent.has(i) ? 'Send again' : 'Send to someone'; b.onclick = () => sendAffirm(i, b); d.append(p, b); L.append(d); }
}
/* the player picks who it goes to and presses send in their own phone's share sheet; the game never sends anything by itself */
async function sendAffirm(i, b) {
  const text = `“${AFFIRM[i]}”`, url = location.origin + '/', done = w => { b.textContent = w; if (!S.sent.has(i)) { S.sent.add(i); spread('love'); save(); } track('affirmation_send', { n: i + 1 }); };
  try { if (navigator.share) { await navigator.share({ text, url }); done('Sent'); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + '\n' + url); done('Copied. Paste it to someone.'); } catch { b.textContent = 'This browser would not share it.'; }
}
$('affB').onclick = () => { $('affB').blur(); pause(true); showTab('a'); };

/* --- keeping it --- */
function saveSpread() { return { n: S.spreads, g: S.gifts, c: Math.round(S.clock), d: S.day, sent: [...S.sent], v: Object.fromEntries(THINGS.filter(q => q.v).map(q => [q.id, [q.v, q.d]])) }; }
function restoreSpread(o) {
  o = o && typeof o === 'object' ? o : {}; const num = (v, d) => Number.isFinite(+v) && +v >= 0 ? +v : d;
  S.spreads = num(o.n ?? 0, 0) | 0; S.gifts = Math.min(AFFIRM.length, num(o.g ?? 0, 0) | 0); S.clock = num(o.c ?? S.clock, S.clock) % DAYLEN; S.day = num(o.d ?? 0, 0) | 0; S.sent = new Set(Array.isArray(o.sent) ? o.sent.filter(i => AFFIRM[i]) : []); S.gp = undefined;
  for (const q of THINGS) { const e = o.v && o.v[q.id]; q.v = Array.isArray(e) ? Math.min(PIPS, num(e[0], 0) | 0) : 0; q.d = Array.isArray(e) ? num(e[1], 0) | 0 : 0; } paintLamps();
}
