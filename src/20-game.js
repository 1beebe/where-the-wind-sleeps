/* ===== the game ===== */
const $ = id => document.getElementById(id), UP = new V3(0, 1, 0);
const S = { stage: 'title', kin: 0, seeds: new Set(), notes: 0, auto: false, breath: 1, done: false, sky: 0, t: 0, st: 0, litT: 0 };
const P = { p: new V3(TOWER.x, TOWER.y + 4, TOWER.z + 14), yaw: 0, pitch: 0, roll: 0, sp: 30, ix: 0, iy: 0, gust: 0, dive: 0, low: 99, vy: 0, stream: 0 };
const input = { x: 0, y: 0, gust: false, flare: false, held: false, level: false };
const vis = { mist: 1, hole: 0, rain: 0, bow: 0, fade: 0, fadeT: 1, white: 0 };

/* --- trails of lights and rivers of wind between places --- */
const over = (a, c = 14) => a.map(([x, y, z]) => [x, Math.max(y, groundAt(x, z) + c), z]);
const PATHS = {
  reeds: over([[0, 214, -738], [30, 185, -640], [110, 140, -520], [230, 105, -400], [380, 70, -290], [510, 48, -190], [590, 40, -110]]),
  flats: over([[700, 60, 90], [650, 80, 230], [540, 62, 400], [400, 36, 540], [260, 20, 650], [130, 16, 730]], 10),
  arches: over([[20, 40, 760], [-130, 60, 640], [-290, 56, 480], [-390, 52, 320], [-370, 44, 200], [-318, 30, 104]], 12),
  wood: over([[-890, 50, -110], [-878, 78, -190], [-845, 70, -270], [-795, 50, -335], [-735, 34, -390], [-690, 32, -418]], 10),
  mist: over([[-400, 40, -352], [-335, 40, -300], [-292, 36, -215], [-282, 34, -115], [-255, 29, -20], [-190, 28, 70], [-150, 29, 130]], 5)
};
const STREAM = {}; for (const k in PATHS) STREAM[k] = new Stream(PATHS[k]);
const SEEDS = [];
{
  const r = rng(63), add = (x, y, z, g) => SEEDS.push({ p: new V3(x, Math.max(y, groundAt(x, z) + 3), z), g, i: SEEDS.length, ph: r() * 9 });
  for (const k in PATHS) { const c = STREAM[k].curve, n = Math.round(STREAM[k].len / 58); for (let i = 1; i < n; i++) { const q = c.getPointAt(i / n); add(q.x + Math.sin(i * 1.1) * 5, q.y + Math.cos(i * .8) * 4, q.z, k); } }
  // arcs hidden about the valley for wanderers
  for (const [x, z, rad, h] of [[330, -560, 34, 12], [-330, -470, 40, 10], [880, 170, 36, 14], [470, 210, 40, 9], [-560, 560, 40, 9], [-760, 330, 36, 12], [380, 860, 42, 7], [-60, 960, 44, 6], [-255, 170, 40, 34], [262, -60, 36, 30], [560, -480, 40, 14], [-640, -420, 40, 16]]) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, X = x + Math.cos(a) * rad, Z = z + Math.sin(a) * rad; add(X, Math.max(0, heightAt(X, Z)) + h * .5 + 4, Z, 'free'); }
}
const NOTES = [[610, 26, -70], [645, 48, 95], [775, 34, 70], [790, 58, -95], [690, 30, -165], [560, 40, 40], [600, 22, -190]].map(([x, h, z], i) => ({ p: new V3(x, groundAt(x, z) + h, z), i, got: false }));

const DREAMS = [[-245, 72, 195], [-95, 57, 300], [105, 44, 290], [245, 33, 105]].map(([x, y, z]) => new V3(x, y, z)).concat(eyeAt(44, 6, 6)).map((p, i) => ({ p, i, got: false })); DREAMS.seq = true; // always downward
const HOPS = [[-60, 760], [-120, 940], [205, 800]];
/* a dry meadow the valley misses most */
const MEADOW = { x: -330, z: 520, r: 150, pts: [] }; for (let a = 0; a < 90; a++) { const R = MEADOW.r * Math.sqrt((a + .5) / 90), q = a * 2.39996, x = MEADOW.x + Math.cos(q) * R, z = MEADOW.z + Math.sin(q) * R; if (heightAt(x, z) > 1.5) MEADOW.pts.push(new V3(x, heightAt(x, z), z)); }
const maskAt = (x, z) => MASK[clamp((z / SIZE + .5) * MASKN | 0, 0, 255) * MASKN + clamp((x / SIZE + .5) * MASKN | 0, 0, 255)];
const meadowPct = () => MEADOW.pts.filter(p => maskAt(p.x, p.z) > 110).length / MEADOW.pts.length;

/* --- words. The valley speaks for itself. --- */
let sayQ = [], sayT = 0, sayLast = -99, readEase = 0, savedT = 0; const lineEl = $('line'), JOURNAL = [];
const asLine = (s, who = 'The Valley', kind = 'story', major = false) => typeof s === 'object' && s ? s : { who, text: String(s), kind, major };
function logJournal(who, text, kind = 'story') {
  if (!text) return; const last = JOURNAL[JOURNAL.length - 1]; if (last && last.text === text && last.who === who) return;
  JOURNAL.push({ who, text, kind, t: S.t }); $('pause').classList.add('unread');
}
function say(...a) { sayQ.push(...a.map(s => asLine(s, 'The Valley', 'story', true))); }
function murmurSay(s) { sayQ.push(asLine(s, 'The Valley', 'story', false)); }
function sayAs(who, ...a) { const kind = who === 'Field Note' ? 'secret' : /Rest|Stair|Terrace|Bar|Shelf|Balcony|Table|Stone|Sill/.test(who) ? 'land' : 'story'; sayQ.push(...a.map(s => asLine(s, who, kind, true))); }
function sayNow(...a) { sayQ = a.map(s => asLine(s, 'The Valley', 'story', true)); sayT = Math.min(sayT, .4); }
function sayNowAs(who, ...a) { sayQ = a.map(s => asLine(s, who, who === 'Field Note' ? 'secret' : 'land', true)); sayT = Math.min(sayT, .4); }
function aside(k, s) { if (!sayQ.length && sayT <= 0 && S.t - sayLast > 22 && hintT <= 0) first(k, () => say(s)); }
const HUSHED = 1.3;
function updateSay(dt) {
  sayT -= dt; if (savedT > 0 && (savedT -= dt) <= 0) $('saved').classList.remove('on');
  if (sayT <= HUSHED && lineEl.classList.contains('on')) lineEl.classList.remove('on');
  if (sayT <= 0 && sayQ.length) {
    const s = asLine(sayQ.shift()); $('lineTxt').textContent = s.text; lineEl.classList.add('on');
    const read = Math.max(s.major ? 5.2 : 3.4, HUSHED + 2.1 + s.text.length * .055); sayT = read; sayLast = S.t;
    if (s.kind === 'gift') { $('savedL').textContent = 'An affirmation, yours to keep or to send'; $('saved').classList.add('on'); savedT = 5; return; } logJournal(s.who, s.text, s.kind); $('savedL').textContent = 'Saved to your Flight Journal'; if (s.major && !cine && STAGES[S.stage] && S.stage !== 'launch') { readEase = 2.8; $('saved').classList.add('on'); savedT = 2.6; }
  }
  if (readEase > 0) { if (Math.abs(input.x) > .18 || Math.abs(input.y) > .18) readEase = 0; else readEase -= dt; }
}
let hintT = 0; function hint(s, d = 7) { $('hint').textContent = s; $('hint').classList.add('on'); hintT = d; }
const once = new Set(), first = (k, f) => { if (!once.has(k)) { once.add(k); f(); } };
const MURMUR = {
  shy: ['I had forgotten the sound of cloth in the air.', 'You fly quietly. I like that.'],
  curious: ['Go lower. I would like to feel your shadow.', 'Those hills were an ocean once. They still remember the shape of waves.'],
  glad: ['The birds are back. I did not call them. You did.', 'I have been lonelier than I knew.'],
  singing: ['Do you hear it? That is all of me at once.', 'I would keep you, if you were the kind of thing that could be kept.', 'Everything that grows here grows a little toward you now.']
};
const moodWord = () => S.kin < .2 ? 'shy' : S.kin < .48 ? 'curious' : S.kin < .8 ? 'glad' : 'singing';

/* --- cinematic camera --- */
let cine = null; cineNow = () => cine; const camP = new V3(), camL = new V3();
function play(dur, cam, end, o = {}) { document.body.classList.toggle('canskip', !!(o.skip || o.btn)); cine = { t: 0, dur, cam, end, ...o }; document.body.classList.add('cine'); }
function endCine() { const c = cine; cine = null; cloudMesh.visible = true; document.body.classList.remove('cine'); snapCam = false; if (c && c.end) c.end(); }
let snapCam = true;

/* --- the story --- */
const ORDER = ['launch', 'reeds', 'flats', 'calf', 'meadow', 'arches', 'canyon', 'wood', 'mist', 'great', 'free'];
/* signs. For most of the story there is only this: a sound, a swelling in the mist, a shape under it. */
const sign = { swell: 0, swellT: 0, shade: 0, shadeT: 0, depth: 0, breath: 0 };
// something out in the mist answers. It has to be seen as well as heard: many people play with the sound off
function answer() {
  const dx = -P.p.x, dz = 60 - P.p.z, l = Math.hypot(dx, dz) || 1; sound.deep(0, .24); stir(.5, 7); ripple(P.p.x + dx / l * 150, P.p.z + dz / l * 150, 1.5); S.tremble = 1; S.startle = S.t + 6;
  if (isTouch) try { navigator.vibrate?.([70, 90, 260]); } catch { }
  sayNow('Something out in the mist just hummed back. That was not me.');
}
function stir(k = 1, d = 7, sh = Math.min(1, k * .95)) { sign.swellT = k; sign.shadeT = sh; const id = sign.id = (sign.id || 0) + 1; later(d, () => { if (sign.id !== id) return; sign.swellT = 0; sign.shadeT = 0; }); }
const mistTop = (x, z) => 25 + U.uDome.value * smooth(480, 40, Math.hypot(x - 0, z - 60));
/* the hill that was not there yesterday. Staged like a picture: one great pale shape breaking the skyline, a dark tower close by at the edge,
   and the glider, tiny, crossing in front of it so you can see how big it is */
const HILLS = { day: { a: 2.25, R: 316, h: .10, sx: 5, y: 90, hq: .06, hd: 245, hr: 86, hh: 100, sh: .95, g: [.13, .0] }, night: { a: 3.4, R: 374, h: -.03, sx: -5, y: 90, hq: -.09, hd: 255, hr: 86, hh: 104, sh: -.95, g: [.0, -.15] } };
const _hub = new V3(); // the mist is finest around this point, so the great outline stays smooth
const hillShot = o => (t, d, pos, look) => {
  const u = t / d, e = smooth(0, d, t), hd = o.a + Math.PI + o.h, at = (q, r) => [Math.sin(o.a) * o.R + Math.cos(hd) * o.sx + Math.sin(hd + q) * r, 60 + Math.cos(o.a) * o.R - Math.sin(hd) * o.sx + Math.cos(hd + q) * r], tall = camera.aspect < 1;
  if (!t || t < .06) { cine.cut = true; cine.fov = tall ? 62 : 50; cloudMesh.visible = false; }
  const [px, pz] = at(0, e * 16), [lx, lz] = at((tall ? .03 : .13) * Math.sign(o.sx), 200), [hx, hz] = at(o.hq, o.hd), up = smooth(.5, 7.5, t);
  pos.set(px, o.y + e * 5, pz); look.set(lx, o.y + (tall ? 46 : 24) + e * 5, lz); U.uHump.value.set(hx, hz, o.hr, o.hh * (tall ? 1 : .6) * up); cine.hub = _hub.set(lerp(px, hx, .8), o.y, lerp(pz, hz, .8)); U.uHumpS.value.set(Math.cos(hd) * o.sh, -Math.sin(hd) * o.sh);
  const [gx, gz] = at(lerp(o.g[0], o.g[1], u) * (tall ? 1 : 1.5), 112), gy = o.y + 26 + Math.sin(t * .7) * .8, way = o.g[1] > o.g[0] ? 1 : -1; /* seen from behind in a gentle bank, so both wings read as a glider and not a scrap of cloth */ craft.position.set(gx, gy, gz); craft.rotation.set(.16, hd + way * .16, -way * .26); craft.updateMatrixWorld();
};
const hillGone = () => { U.uHump.value.w = 0; };
const STAGES = {
  launch: {},
  reeds: {
    enter() { STREAM.reeds.on = true; say('Follow the lights. They know the way.'); }, target: () => { const n = nextNote(); return S.near && n ? n.p : new V3(690, 40, -20); }, goal: () => S.near ? nextNote()?.p : null, count: () => S.notes, label: () => S.near && nextLamp() ? `Next note · ${S.notes + 1} of 7` : 'The Reedspires',
    path: 'reeds', update(dt) {
      const d = Math.hypot(P.p.x - 690, P.p.z + 20); if (!S.near && d < 270) { S.near = true; S.autoI = 99; STREAM.reeds.on = false; say('Something used to sing here at night. The song broke.', 'Seven notes. I would like to hear it whole again.'); }
      if (S.near) { drift(NOTES, dt); }
      if (S.near) for (const n of NOTES) if (!n.got && n.p.distanceTo(P.p) < 18) {
        n.got = true; S.notes++; logJournal('Field Note', `Reedspire note ${S.notes} of 7`, 'note'); sound.note(S.notes - 1); burst(n.p, 40, [1, .6, .45], 18); ripple(n.p.x, n.p.z, 1); vis.white = .12; paintBloom(n.p.x, n.p.z, 90);
        if (S.notes === 2) say('Those are not rocks, out in the mist. Rocks do not have windows.');
        if (S.notes === 3) later(2.2, () => answer());
        if (S.notes === 5) later(2, () => { if (S.notes > 6) return; sound.deep(1, .22); stir(.45, 6); });
        if (S.notes === 6) say('It is under the mist. It always has been.');
      }
      if (S.notes === 7 && !S.lock) { S.lock = true; later(1.2, () => { sound.deep(2, .34); stir(1, 9, 0); }); setMood('morning'); grow(690, -20, 420, 9); play(14, hillShot(HILLS.day), () => { hillGone(); yardScene(() => { S.lock = false; go('flats'); }); }, { btn: true }); sayNow('Something heard you.', 'That hill was not there yesterday.'); }
    }
  },
  flats: {
    enter() { STREAM.flats.on = true; sound.layer(1); say('One breath of wind. It took a bedsheet south, to the sea. Something under the water still holds it.'); }, path: 'flats', target: () => new V3(205, 20, 800), label: () => 'The Saltglass',
    update() { if (Math.hypot(P.p.x - 205, P.p.z - 800) < 180 + Math.max(0, G2.help - 9) * 12) { STREAM.flats.on = false; go('calf'); } }
  },
  calf: {
    enter() { say('There, by the water. The sheet is moving. There is no wind.'); }, target: () => S.found ? new V3(205, 22, 800) : sheet.pos, goal: () => S.found ? null : sheet.pos, count: () => S.hop || 0, label: () => 'Catch the bedsheet',
    update() {
      const near = !S.found && S.t - (S.hopT ?? -9) > 3.5 && sheet.pos.distanceTo(P.p) < 50 + Math.max(0, G2.help - 9) * 6; if (!near) return; S.hop = (S.hop || 0) + 1; S.hopT = S.t; burst(sheet.pos, 24, [1, .9, .7], 14); ripple(sheet.pos.x, sheet.pos.z, .6); sound.note(S.hop);
      if (S.hop === 2) { say('There is no wind to carry it. Something under the mist is pulling it.'); }
      if (S.hop === 3) { S.found = true; S.lock = true; sound.chord(); setMood('gold'); grow(60, 860, 470, 9); sayNow('Now come up a little. Higher.', 'Something lay down here to sleep, once. And then it got up.'); later(6.5, () => sound.deep(1, .3));
        play(17, (t, d, pos, look) => { const u = smooth(1, 11, t), tall = camera.aspect < 1; pos.set(205 + 20 * (1 - u), lerp(34, tall ? 400 : 270, u), 800 + lerp(120, 78, u)); look.set(205, 0, lerp(780, 800, u)); }, () => { S.lock = false; go('meadow'); }, { btn: true }); }
    }
  },
  meadow: {
    enter() { sound.layer(2); S.near = false; say('I know what made it. I would rather you met it yourself.', 'I had a meadow, west of here. It was my favorite.'); }, path: null, target: () => { if (!S.near) return new V3(MEADOW.x, groundAt(MEADOW.x, MEADOW.z) + 22, MEADOW.z); return STAGES.meadow.auto(); }, goal: () => S.near ? STAGES.meadow.auto() : null, count: () => meadowPct() * 12 | 0, label: () => S.near ? `Sleeping grass · ${Math.min(99, Math.round(meadowPct() / .62 * 100))}% awake` : 'The dry meadow',
    auto() { if (!S.near) return STAGES.meadow.target(); if (!S.mp || S.mp.distanceTo(P.p) < 45 || S.st - S.mpT > 9) { const l = MEADOW.pts.filter(p => maskAt(p.x, p.z) < 110 && p.distanceTo(P.p) > 50); S.mp = (l.length ? l[(Math.random() * l.length) | 0] : MEADOW.pts[0]).clone(); S.mp.y += 7; S.mpT = S.st; } return S.mp; },
    update() { const d = Math.hypot(P.p.x - MEADOW.x, P.p.z - MEADOW.z); if (!S.near && d < MEADOW.r + 30 + Math.max(0, S.st - 60) * 5) { S.near = true; } if (S.near) { if (P.alt < 90) paintBloom(P.p.x, P.p.z, 46); if (G2.help > 14 && S.mp && S.t - (S.mg || -9) > 2) { S.mg = S.t; grow(S.mp.x, S.mp.z, 75, 2); } const m = meadowPct(); if (m > .62 && !S.lock) { S.lock = true; sound.chord(); ripple(P.p.x, P.p.z, 1); grow(MEADOW.x, MEADOW.z, 260, 5); petals(60); S.kin = Math.min(1, S.kin + .1); sayNow('Thank you.'); later(4, () => { sound.deep(3, .34); stir(.8, 8); sayNow('It breathed in. Did you feel it?'); }); later(11, () => { S.lock = false; S.near = false; go('arches'); }); } } }
  },
  arches: { enter() { STREAM.arches.on = true; say('Come away from the mist for a while.'); }, path: 'arches', target: () => new V3(-330, 26, 92), label: () => 'The Red Arches', update() { if (Math.hypot(P.p.x + 345, P.p.z - 88) < 75 + Math.max(0, G2.help - 14) * 10) { STREAM.arches.on = false; go('canyon'); } } },
  canyon: {
    enter() { say('I will tell you what they tell their children.'); }, target: () => { const v = veils.find(v => !v.done); return v ? new V3(v.a.x, 26, v.a.z) : new V3(-900, 24, -60); }, goal: () => { const v = veils.find(v => !v.done); return v ? (S.ring = S.ring || new V3()).set(v.a.x, 26, v.a.z) : null; }, count: () => veils.filter(v => v.done).length, label: () => veils.some(v => !v.done) ? 'Next ring' : 'The far pool',
    update() {
      for (let i = 0; i < veils.length; i++) { const v = veils[i]; if (v.done) continue; const dx = P.p.x - v.a.x, dz = P.p.z - v.a.z, al = dx * Math.sin(v.a.ang) + dz * Math.cos(v.a.ang), ac = Math.hypot(dx * Math.cos(v.a.ang) - dz * Math.sin(v.a.ang), P.p.y - 26); if (Math.abs(al) < 14 && ac < 85) { for (let j = 0; j <= i; j++) { if (!veils[j].done) { veils[j].done = true; veils[j].hit = 1; } } if (ac < 38) { sound.note(i); P.sp = Math.min(96, P.sp + 16); P.kick = 1; ripple(v.a.x, v.a.z, 1); burst(P.p, 26, [1, .8, .5], 22); } paintBloom(v.a.x, v.a.z, 110); if (i === 1) sayNow('One night they heard something under the mist. Very large. Very slow.'); if (i === 3) sayNow('Nobody went to look. They rang bells until it stopped.'); } }
      if (!S.lock && Math.hypot(P.p.x + 900, P.p.z + 60) < 130) { S.lock = true; veils.forEach(v => { if (!v.done) { v.done = true; v.hit = .6; } }); setMood('night'); grow(-820, -20, 460, 9); later(2, () => { sound.deep(4, .42); stir(1.35, 10, 0); }); play(14, hillShot(HILLS.night), () => { hillGone(); towerScene(() => { S.lock = false; go('wood'); }); }, { btn: true }); sayNow('It never stopped. It only got quieter.'); }
    }
  },
  // the way round: a wood with lanterns nobody has lit in a long time
  wood: {
    enter() { STREAM.wood.on = true; S.near = false; for (const l of [...HUSH.lamps, ...HUSH.far]) l.got = l.lit = false; setMood('wood'); sound.layer(1); say('They are ringing for you to come back.', 'Go round by the Hush. They will not follow you there.'); },
    path: 'wood', target: () => nextLamp()?.p || new V3(-405, 34, -358), goal: () => S.near ? nextLamp()?.p : null, count: () => HUSH.lamps.filter(l => l.got).length, label: () => S.near && nextLamp() ? `Dark lantern · ${Math.min(4, HUSH.lamps.filter(l => l.got).length + 1)} of 4` : S.near ? 'Toward the lake' : 'The Hush',
    auto() { if (S.near) return STAGES.wood.target(); const c = STREAM.wood, [, i] = c.near(P.p); S.autoI = Math.max(S.autoI || 0, i); return S.autoI < c.n - 3 ? c.P[Math.min(c.n, S.autoI + 8)] : HUSH.lamps[0].p; },
    update(dt) {
      const d = Math.hypot(P.p.x - WOOD.x, P.p.z - WOOD.z); if (!S.near && d < 200 + Math.max(0, S.st - 60) * 5 && P.p.y < 140) { S.near = true; STREAM.wood.on = false; }
      if (!S.near) return; const n = nextLamp(); if (n && (Math.hypot(n.p.x - P.p.x, n.p.z - P.p.z) < 18 + Math.max(0, G2.help - 9) * 5 && Math.abs(P.p.y - n.p.y) < 34 + G2.help)) {
        n.got = n.lit = true; const k = HUSH.lamps.filter(l => l.got).length; sound.note(k); burst(n.at, 26, [1, .66, .3], 9, 1.3);
        if (k === 2) say('Every tree leans the same way. Toward the lake.');
        if (k === 3) { later(2.5, () => sound.deep(3, .26)); }
        if (k === 4) { S.lock = true; sayNow('Shh.'); HUSH.far.forEach((l, i) => later(.4 + i * .3, () => { l.lit = true; sound.note(i); })); // the rest light by themselves, then something breathes out
          later(2.6, () => { sound.breathe(); sound.deep(4, .42); stir(.9, 7); [...HUSH.far].reverse().concat([...HUSH.lamps].reverse()).forEach((l, i) => later(.4 + i * .38, () => { l.lit = false; burst(l.at, 8, [.5, .5, .5], 4, 1); })); }); later(5.6, () => sayNow('It breathed out.')); later(9.5, () => { S.lock = false; S.near = false; go('mist'); }); }
      }
    }
  },
  mist: {
    enter() { STREAM.mist.on = true; setMood('night'); sound.layer(1); say('You can turn back. I would not mind. But I think you should go down.'); }, path: 'mist', target: () => { const n = nextDream(); return S.deep && n ? n.p : new V3(0, 30, 60); }, goal: () => S.deep ? nextDream()?.p : null, count: () => S.dreams || 0, label: () => S.deep ? `Deeper · ${(S.dreams || 0) + 1} of 5` : 'Into the mist',
    update(dt) {
      if (!S.deep && Math.hypot(P.p.x, P.p.z - 60) < 290 + Math.max(0, G2.help - 14) * 6) { S.deep = true; great.hidden = false; STREAM.mist.on = false; }
      if (S.deep) drift(DREAMS, dt); if (!S.deep) return;
      for (const n of DREAMS) if (!n.got && n === DREAMS.cur && n.p.distanceTo(P.p) < 21) {
        n.got = true; S.dreams = (S.dreams || 0) + 1; sound.note(5 - S.dreams); burst(n.p, 44, [.45, 1, .8], 18); vis.white = .06; const k = S.dreams;
        if (k === 1) { sayNow('Lower. There used to be streets here.'); later(3, () => sound.deep(2, .2)); }
        if (k === 3) { sayNow('That was very close.'); sound.deep(4, .4); great.u.uGlow.value = 1; }
        if (k === 4) { sayNow('Keep going. Do not turn around.'); later(2, () => { sound.deep(5, .34); great.u.uGlow.value = 1.2; }); }
      }
      if (S.dreams === 5) go('great');
    }
  },
  great: {
    enter() {
      S.lock = true; great.hidden = false; great.mode = 'great'; S.gt = 0; S.sh = -1; sayQ = []; sayT = Math.min(sayT, .4); $('hint').classList.remove('on'); hintT = 0; const e = eyeAt(), out = new V3(-Math.cos(great.yaw), 0, Math.sin(great.yaw)), al = new V3(Math.sin(great.yaw), 0, Math.cos(great.yaw));
      play(1e9, (_, d, pos, look) => {
        const t = S.gt; if (t >= RIDE.END.t) cine.dur = 0; if (t < 14) warmUp(t);
        if (t >= RIDE.t0) { cloudMesh.visible = true; if (S.sh !== 9) { S.sh = 9; cine.cut = true; } ride(t, S.dt, pos, look); return; }
        const tall = camera.aspect < 1, sh = t < 16 ? 0 : 1; if (sh !== S.sh) { S.sh = sh; cine.cut = true; } cloudMesh.visible = true;
        if (sh === 0) { const u = smooth(1, 14, t), R = lerp(tall ? 42 : 30, tall ? 66 : 54, u); pos.copy(e).addScaledVector(out, R).addScaledVector(al, lerp(7, 3, u)); pos.y += lerp(-3, 2, u); look.copy(e).addScaledVector(al, tall ? .5 : 3); look.y += lerp(-1, tall ? -4 : -1, u); return; }
        const k = smooth(16, 25, t), f = 105 * (1 - smooth(16, 24, t)), a = great.yaw + (tall ? 1.25 : -1.4) + (t - 16) * .03, R = lerp(120, tall ? 560 : 470, k), hx = great.pos.x + Math.sin(great.yaw) * f, hz = great.pos.z + Math.cos(great.yaw) * f; pos.set(hx + Math.sin(a) * R, great.pos.y * lerp(1, .8, k) + lerp(16, 34, k), hz + Math.cos(a) * R); pos.y = Math.max(pos.y, groundAt(pos.x, pos.z) + 12); look.set(hx, great.pos.y + lerp(6, 24, k), hz);
      }, () => { cloudMesh.visible = true; S.lock = false; S.done = true; rideOver(); P.p.set(RIDE.END.x, RIDE.END.y, RIDE.END.z); P.yaw = RIDE.END.yaw; P.pitch = P.roll = 0; P.sp = 34; S.gt = 99; go('free'); });
    },
    update(dt) {
      const t = S.gt += dt * RIDE.rate(S.gt), out = tmp.set(-Math.cos(great.yaw), 0, Math.sin(great.yaw)); if (t < 16) { const e = eyeAt(13 + Math.sin(t * .5) * 1.2, (camera.aspect < 1 ? -5.2 : -4.2) + Math.sin(t * .8) * .7, camera.aspect < 1 ? -.6 : -2); P.p.copy(e); P.yaw = Math.atan2(-out.x, -out.z) - .35; P.pitch = .06; P.roll = Math.sin(t * .7) * .05; P.sp = 17; }
      U.uEyeP.value.copy(eyeAt(0)); U.uEye.value = smooth(4, 7, t) * smooth(15.5, 14.5, t); great.u.uWave.value = Math.max(0, t - .6) * 1.15; if (t > 3.6) first('eye', () => { great.wakeT = 1; sound.deep(2, .3); }); if (t > 7.4) first('g0', () => sayNow('She heard the bells, and thought she was hurting them. So she held her breath.'));
      if (t > 14.4) first('exhale', () => { sound.breathe(); sound.song(38, .26); vis.white = .45; const e = eyeAt(10, -6, 26); for (let i = 0; i < 70; i++) sparks.push({ p: e.clone().add(new V3((Math.random() - .5) * 30, Math.random() * 16, (Math.random() - .5) * 30)), v: new V3(Math.sin(great.yaw) * 18 + (Math.random() - .5) * 20, 5 + Math.random() * 14, Math.cos(great.yaw) * 18 + (Math.random() - .5) * 20), c: [[1, .82, .5], [.6, 1, .8]][i % 2], t: 0, l: 3 + Math.random() * 2, s: 1.2 }); });
      if (t < 14.9) vis.holeT = 0; else { vis.holeT = 760; vis.holeK = .45; first('open', () => { sound.chord(); setMood('clear'); vis.rainT = 1; sound.layer(4); }); }
      if (t > 16) first('g1', () => grow(0, 60, 760, 16)); if (t > 18.5) first('g4', () => sayNow('That is all the wind ever was. Her, asleep, and happy.'));
      vis.rainT = t > 22 ? 0 : vis.rainT; if (t > 29) vis.bowT = 1; homecoming(t, dt);
    }, target: () => null
  },
  free: { enter() { S.kin = Math.max(S.kin, .8); vis.mistT = .0; for (const k in STREAM) STREAM[k].on = true; sound.layer(4); if (!S.resumed) { card('The wind is home', 'Stay as long as you like. The valley has more to show you.'); } showEndNote(true); }, target: () => FEST.far ? FESTAT : null, label: () => 'The lanterns', update() { if (bloomPct() > .9) first('full', () => { sayNow('You have touched every part of me. I will know your shadow anywhere.'); sound.chord(); }); } }
};
/* the old city, noticed in passing and never explained */
function relics() {
  if (cine || S.stage === 'title' || S.stage === 'launch') return; const near = (q, d) => q && q.distanceTo(P.p) < d;
  if (near(CITY.train, 95)) aside('c-train', 'It is still waiting for someone to get on.');
  if (!S.done && Math.hypot(P.p.x - 495, P.p.z - WHARF.z) < 150 && P.p.y < 90) aside('c-wharf', 'Every morning they untie the boats. Every evening they tie them up again.');
  if (near(CITY.bus, 60)) aside('c-bus', 'I grew round it, so it would not be lonely.');
}
/* everything that breathes, breathes together */
function signs(dt) {
  const st = S.stage, n = S.dreams || 0, t = S.t, want = { reeds: .05 + S.notes * .02, flats: .2, calf: .22, meadow: .3, arches: .42, canyon: .55, wood: .62, mist: S.deep ? .7 + n * .06 : .65 }[st] ?? (st === 'great' && S.gt < 9 ? 1 : 0);
  sign.depth = damp(sign.depth, want, .5, dt); sign.breath = Math.sin(t * .62); sign.swell = damp(sign.swell, sign.swellT, .55, dt); sign.shade = damp(sign.shade, sign.shadeT, .7, dt);
  U.uDome.value = (S.done ? 0 : 46) + sign.breath * 3 + sign.swell * 50; const sh = U.uShade.value; sh.z = great.yaw + Math.sin(t * .11) * .14; sh.w = st === 'great' || S.done ? 0 : sign.shade;
  const dk = st === 'mist' && S.deep ? (.34 + .125 * n) * U.uCamMist.value : st === 'great' ? (S.gt < 5 ? .93 : S.gt < 15 ? .72 : 0) : 0; U.uDeep.value = damp(U.uDeep.value, dk, dk < U.uDeep.value ? 1.1 : .7, dt);
  U.uBlow.value += dt * Math.max(U.uBreeze.value, U.uWind.value) * (2 + 9 * U.uWind.value + (sign.depth * 7 + (S.done ? 5 : 0)) * sign.breath); lens.out.uniforms.deep.value = sign.depth * (1 - U.uDeep.value * .5);
  const sf = st === 'great' && S.gt < 16 ? 1 : R.on && (R.ph === 'sit' || R.ph === 'walk') ? .7 : 0; lens.out.uniforms.soft.value = damp(lens.out.uniforms.soft.value, sf, 1.4, dt);
  const cl = st === 'flats' || st === 'calf'; sheet.g.visible = cl && !S.found; sheet.g.scale.setScalar(1); if (S.loose) { const q = t - S.loose; sheet.g.visible = q > 0; const u = Math.max(0, q); sheet.pos.set(YARD.x - 8 + u * .9 + Math.sin(u * 1.4) * 1.2, YARD.h + 3.6 + u * u * .22 + Math.sin(u * 2.3) * .5, YARD.z - 1 + u * u * .35); sheet.g.scale.setScalar(.2); sheet.g.rotation.set(1.1 + Math.sin(u * 2) * .5, u * .5, Math.sin(u * 1.7) * .6); } else if (cl) { const h = HOPS[Math.min(2, S.hop || 0)], a = t * .32, far = Math.hypot(h[0] - sheet.pos.x, h[1] - sheet.pos.z) > 70; sheet.swim(h[0] + Math.sin(a) * 34, 17 + Math.sin(t * 1.1) * 4, h[1] + Math.cos(a) * 34, far ? 46 : 11, dt, far ? 1.4 : .8); sheet.g.rotation.set(-sheet.pitch + Math.sin(t * 1.3) * .22 - .25, sheet.yaw + Math.sin(t * .7) * .3, sheet.roll + Math.sin(t * .9) * .3); }
}

/* the next light stays the next light until you have it, or drift much closer to another */
const nextOf = L => { if (L.seq) return L.cur = L.find(n => !n.got); const near = L.filter(n => !n.got).sort((a, b) => a.p.distanceTo(P.p) - b.p.distanceTo(P.p))[0]; if (!near || !L.cur || L.cur.got || near.p.distanceTo(P.p) < L.cur.p.distanceTo(P.p) * .5) L.cur = near; return L.cur; };
const nextDream = () => nextOf(DREAMS), nextNote = () => nextOf(NOTES), nextLamp = () => HUSH.lamps.find(l => !l.got);

/* --- the wind helps: it notices when you are not getting anywhere, and leans in --- */
const G2 = { key: '', T: 0, best: 1e9, stall: 0, help: 0, t: null, goal: false, d: 0 };
function guide(dt) {
  const s = STAGES[S.stage]; G2.t = null; if (cine || !s || S.lock || S.stage === 'free' || (S.stage === 'launch' && !s.goal())) { G2.help = 0; G2.stall = 0; return; }
  const g = s.goal ? s.goal() : null, key = S.stage + (g ? s.count() : 'go'); if (key !== G2.key) { const rem = g && G2.goal && G2.help > 9 ? 8 : 0; G2.key = key; G2.T = G2.stall = rem; G2.best = 1e9; } // if you needed a hand last time, it comes sooner
  const aim = g || s.target(); if (!aim) return; const d = G2.d = aim.distanceTo(P.p); G2.T += dt; if (d < G2.best - 8) { G2.best = d; G2.easing = 1.2; } G2.easing = (G2.easing || 0) - dt; G2.stall = clamp(G2.stall + (G2.easing > 0 ? -1.6 : 1) * dt, 0, 45);
  G2.goal = !!g; G2.t = g || autoAim(); G2.help = g ? Math.max(G2.stall, G2.T - 12) : G2.stall;
}
/* lights drift to you once you are close, and from further off the longer you have been trying */
function drift(L, dt) { const cur = nextOf(L); for (const n of L) { if (n.got) continue; n.home = n.home || n.p.clone(); const d = n.p.distanceTo(P.p), late = n === cur ? Math.max(0, G2.help - 9) : 0, R = 85 + late * 16; if (d < R) { const v = lerp(12, P.sp + 28, Math.max(1 - d / R, smooth(8, 18, late))); tmp.copy(P.p).sub(n.p).multiplyScalar(Math.min(1, v * dt / Math.max(d, .01))); n.p.add(tmp); } else n.p.lerp(n.home, 1 - Math.exp(-dt * .6)); } }
function steer(t) { const dx = t.x - P.p.x, dz = t.z - P.p.z, d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); let x = clamp(-a * 1.8, -1, 1); if (d < 45 && Math.abs(a) > 1.1) x *= -.25; return [x, clamp(Math.atan2(t.y - P.p.y, Math.max(d, 18)) * 2.2, -1, 1)]; }
function go(s) { S.stage = s; S.st = 0; S.autoI = 0; STAGES[s].enter(); if (s !== 'great') save(); if (s !== 'free') showEndNote(false); track('stage_reach', { stage: s, lights: S.seeds.size }); }
function setMood(m) { moodName = m; }
const growers = []; function grow(x, z, r, d) { growers.push({ x, z, r, d, t: 0, k: 0 }); }
function ripple(x, z, s) { U.uPulse.value.set(x, z, 0, s); }
function card(a, b) { $('cardT').textContent = a; $('cardB').textContent = b; $('card').classList.add('on'); setTimeout(() => $('card').classList.remove('on'), 7500); }

/* --- saving --- */
function snapshot() { let b = ''; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) b += String.fromCharCode(32 + Math.round(MASK[(j * 4 + 2) * MASKN + i * 4 + 2] / 255 * 90)); return { v: 1, stage: S.stage, seeds: [...S.seeds], kin: S.kin, secrets: [...S.secrets], rests: [...S.rests], b, once: [...once], journal: JOURNAL.slice(-80), spread: saveSpread() }; }
function save() { if (S.stage === 'title' || S.stage === 'intro') return; try { localStorage.setItem('wind-sleeps', JSON.stringify(snapshot())); } catch (e) { } }
function load() { try { const s = JSON.parse(localStorage.getItem('wind-sleeps')); return s && s.v === 1 && ORDER.includes(s.stage) && typeof s.b === 'string' && s.b.length >= 4096 ? s : null; } catch (e) { return null; } }
function restore(s) {
  const arr = a => Array.isArray(a) ? a : [];
  S.seeds = new Set(arr(s.seeds).map(n => +n).filter(n => Number.isFinite(n))); S.kin = Number.isFinite(+s.kin) ? +s.kin : 0; arr(s.secrets).forEach(i => S.secrets.add(i)); arr(s.rests).forEach(i => S.rests.add(i)); arr(s.once).forEach(o => once.add(o)); JOURNAL.length = 0; for (const e of arr(s.journal)) if (e && typeof e.text === 'string' && e.text) JOURNAL.push({ who: String(e.who || 'The Valley'), text: e.text, kind: typeof e.kind === 'string' ? e.kind : 'story', t: e.t || 0 }); $('pause').classList.remove('unread'); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const v = (s.b.charCodeAt(j * 64 + i) - 32) / 90 * 255; if (v > 4) for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) { const q = (j * 4 + a) * MASKN + i * 4 + c; if (LANDOK[q]) maskSum += Math.max(0, v - MASK[q]) / 255; MASK[q] = v; } } mossIsles();
  let st = s.stage; st = { great: 'mist', calf: 'flats', canyon: 'arches', launch: 'reeds' }[st] || st; const past = q => ORDER.indexOf(st) > ORDER.indexOf(q);
  if (past('canyon')) veils.forEach(v => v.done = true); moodName = past('mist') ? 'clear' : past('wood') ? 'night' : past('canyon') ? 'wood' : past('calf') ? 'gold' : past('reeds') ? 'morning' : 'dawn'; updateMood(0, true); sound.layer(past('mist') ? 4 : past('canyon') ? 1 : past('calf') ? 2 : past('reeds') ? 1 : 0);
  if (past('mist')) { S.done = S.resumed = true; great.hidden = false; great.wake = great.wakeT = 1; U.uDome.value = 0; great.pos.set(0, 150, 60); great.mode = 'cruise'; S.gt = 99; vis.hole = vis.holeT = 760; vis.mist = 0; vis.bowT = 1; }
  const at = { reeds: [0, 214, -738, 0], flats: [690, 80, 40, 0], meadow: [60, 50, 800, -2.2], arches: [-250, 60, 600, -.6], wood: [-890, 60, -90, 3.04], mist: [-420, 60, -352, .95], free: [0, 214, -738, 0] }[st]; P.p.set(at[0], at[1], at[2]); P.yaw = at[3]; markLightsSeen(); restoreSpread(s.spread); go(st);
}

/* --- where the wind would steer you --- */
function autoAim() {
  const s = STAGES[S.stage]; let t = null;
  
  if (s.auto) return s.auto(); if (s.path && !(S.stage === 'reeds' && S.near) && !(S.stage === 'mist' && S.deep)) { const c = STREAM[s.path]; let [d, i] = c.near(P.p); i = Math.max(S.autoI || 0, i); S.autoI = i; if (i < c.n - 3) return c.P[Math.min(c.n, i + 8)]; }
  if (S.stage === 'free') { if (!S.wp || S.wp.distanceTo(P.p) < 60 || S.wpT < 0) { const u = SEEDS.filter(q => !S.seeds.has(q.i)); const hid = SECRETS.findIndex((_, i) => !S.secrets.has(i)), hq = SECRETS[hid]; const near = hq && Math.random() < .4 ? { p: new V3(hq.x, hq.h + 26, hq.z) } : u.sort((a, b) => a.p.distanceTo(P.p) - b.p.distanceTo(P.p))[(Math.random() * Math.min(4, u.length)) | 0]; const a = Math.random() * TAU, R = 200 + Math.random() * 650; S.wp = near ? near.p.clone() : new V3(Math.cos(a) * R, 0, Math.sin(a) * R); if (!near) S.wp.y = groundAt(S.wp.x, S.wp.z) + 14 + Math.random() * 40; S.wpT = 40; } S.wpT -= .016; return S.wp; }
  t = s.target(); return t;
}
const tmp = new V3(), fwd = new V3(), right = new V3();
let keyEase = 0; // 1 while arrow keys steer and for a moment after: a key has no travel, so the craft has to answer at once
function flight(dt) {
  keyEase = input.keys ? 1 : Math.max(0, keyEase - dt * 1.6); const keyed = keyEase > 0;
  let ix = input.x, iy = climbIn(), gust = input.gust, flare = input.flare;
  if (readEase > 0 && !input.held) { ix *= .12; iy *= .08; }
  if (input.level && !input.held) { ix *= .2; iy *= .05; P.roll = damp(P.roll, 0, 3.4, dt); P.pitch = damp(P.pitch, 0, 2.6, dt); if (Math.abs(P.roll) < .02 && Math.abs(P.pitch) < .03) input.level = false; }
  if (cine || S.auto || S.stage === 'title') { // hands off: glide toward the next thing
    let t = cine ? tmp.set(P.p.x + Math.sin(P.yaw - .35) * 60, Math.max(groundAt(P.p.x, P.p.z) + 38, Math.min(P.p.y, 120)), P.p.z + Math.cos(P.yaw - .35) * 60) : autoAim();
    if (t && !(S.auto && !cine && (Math.abs(ix) > .25 || Math.abs(iy) > .25))) { [ix, iy] = steer(t); gust = false; flare = false; }
  }
  else if (G2.t) { // a light hand on the lines: soft near a light, firmer if you have been circling, always yours if you push
    const act = Math.min(1, Math.hypot(ix, iy)), k = G2.goal ? Math.max(S.stage === 'launch' ? 0 : smooth(150, 60, G2.d) * .4, smooth(4, 13, G2.help) * .92) * (1 - Math.min(1, act * 1.6) * .92 * (1 - .4 * smooth(16, 28, G2.help))) : smooth(8, 15, G2.help) * .75 * (1 - Math.min(1, act * 2.5) * (1 - .6 * smooth(22, 34, G2.help)));
    if (k > .01) { const [x, y] = steer(G2.t); if (!(input.keys && ix * x < 0)) ix = lerp(ix, x, k); iy = lerp(iy, y, k); }
  }
  if (S.stage === 'launch' && !S.auto && !cine && !G2.t) { const act = Math.min(1, Math.hypot(ix, iy) * 3), out = smooth(330, 520, Math.hypot(P.p.x - 40, P.p.z + 400)), k = Math.max(.75 * (1 - act), out * .8), [x, y] = steer(loiter()); ix = lerp(ix, x, input.keys && ix * x < 0 ? k * .45 : k); iy = lerp(iy, y, k * .8); }
  P.ix = damp(P.ix, ix, keyed ? 20 : input.held ? 11 : 5, dt); P.iy = damp(P.iy, iy, 4.2, dt);
  S.breath = clamp(S.breath + dt * (gust ? -.22 : .10 + (P.alt < 14 ? .25 : 0) + (P.stream > .3 ? .3 : 0))); if (gust && S.breath <= 0) P.winded = true; if (S.breath > .25) P.winded = false; const gOn = gust && !P.winded; if (gOn && P.gust < .1) { P.kick = 1; sound.gust(); burst(P.p, 14, [1, .95, .8], 16, .8); ripple(P.p.x, P.p.z, 1); } P.gust = damp(P.gust, gOn ? 1 : 0, 4, dt);
  // look ahead: the air turns you from walls before you reach them
  let turn = -P.ix * (1.18 + .10 * keyEase) * (1 - .85 * smooth(1130, 1260, Math.hypot(P.p.x, P.p.z * (P.p.z > 0 ? .86 : 1)))); const look = P.sp * .95, gh = groundAt(P.p.x, P.p.z), at = (a, l) => groundAt(P.p.x + Math.sin(P.yaw + a) * l, P.p.z + Math.cos(P.yaw + a) * l), yL = P.p.y + Math.sin(P.pitch) * look * .6;
  const f = at(0, look); if (f > yL - 1) { const L = at(.5, look), R = at(-.5, look), k = clamp((f - yL + 8) / 22); const w = clamp((R - L) / 16, -1, 1) * 1.15 * k; turn += w * (input.keys && w * ix > 0 ? .4 : 1); }
  turn += streetTurn(P.p, P.yaw, P.sp);
  let edge = Math.max(0, Math.hypot(P.p.x, P.p.z * (P.p.z > 0 ? .86 : 1)) - 1090) / 90; if (edge > 0) { let a = Math.atan2(-P.p.x, -P.p.z) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); turn += clamp(a, -1, 1) * Math.min(edge, 1.6); first('edge', () => say('Not that way yet. Lean back into me.')); }
  P.turn = damp(P.turn || 0, turn, keyed ? 11 : input.held ? 7.5 : 5, dt); P.yaw += P.turn * dt * (1 - .18 * smooth(50, 100, P.sp));
  let pt = P.iy * (P.iy > 0 ? .62 : .72); if (P.p.y > 300) pt = Math.min(pt, (330 - P.p.y) / 50); const near = Math.max(at(0, P.sp * .28), gh); const clear = near + 4.2 - P.p.y; if (clear > -5) pt = Math.max(pt, clamp((clear + 5) * .075, 0, .75));
  const flareWant = !gust && (flare || climbIn() > .82); P.flare = damp(P.flare || 0, flareWant ? 1 : 0, 3.1, dt); const diveKeep = smooth(-.04, -.30, P.pitch), flareK = (P.flare || 0) * (1 - diveKeep * .88); if (flareK > .04) pt = Math.max(pt, .10 * flareK); P.pitch = damp(P.pitch, pt, 2.7, dt);
  // dives give more than climbs take; a held flare eases you into a slow float without stalling
  const s = Math.sin(P.pitch); P.sp += (s < 0 ? -s * 54 : -s * 18) * dt; const cruise0 = (S.stage === 'launch' ? 25 : 30) + P.gust * 38, cruise = lerp(cruise0, 13.2, flareK); P.sp += (cruise - P.sp) * (P.sp > cruise ? .24 + flareK * .62 : .9 + P.gust) * dt;
  // streams carry you
  let st = 0; for (const k in STREAM) { const q = STREAM[k]; if (q.vis < .3) continue; const [d, i] = q.near(P.p); if (d < 17) { st = 1; const n = q.P[Math.min(q.n, i + 4)]; if (i < q.n - 5) { let a = Math.atan2(n.x - P.p.x, n.z - P.p.z) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.3) { P.yaw += clamp(a, -1, 1) * dt * 1.0 * (1 - Math.abs(ix) * .8); P.p.y += clamp(n.y - P.p.y, -8, 8) * dt * .8 * (1 - Math.abs(iy) * .7); } else st = 0; } } }
  P.stream = damp(P.stream, st, 2, dt); if (st) { P.sp += (52 - P.sp) * dt * 1.1 * (P.sp < 52 ? 1 : 0); }
  P.sp = clamp(P.sp, lerp(17, 11.4, P.flare || 0), 100);
  fwd.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch)); P.p.addScaledVector(fwd, P.sp * dt); P.float = damp(P.float || 0, P.lift || 0, 2, dt); P.lift = damp(P.lift || 0, 0, 1.2, dt); P.p.y += P.float * dt;
  for (const q of SPIRES) { if (P.p.y > q.top) continue; const dx = P.p.x - q.x, dz = P.p.z - q.z, d = Math.hypot(dx, dz), R = q.r + 3; if (d < R && d > .01) { P.p.x += dx / d * (R - d) * Math.min(1, dt * 9); P.p.z += dz / d * (R - d) * Math.min(1, dt * 9); let a = Math.atan2(dx, dz) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); P.yaw += clamp(a, -1, 1) * dt * 1.4; } }
  const g2 = groundAt(P.p.x, P.p.z); P.alt = P.p.y - g2; if (P.alt < 2.6 && !boarding()) { P.p.y = damp(P.p.y, g2 + 2.7, 9, dt); if (P.p.y < g2 + 1.3) P.p.y = g2 + 1.3; P.alt = P.p.y - g2; }
  P.roll = damp(P.roll, -P.turn * .82, 3.4 + 2.2 * keyEase, dt); if (P.spin > 0) P.spin = Math.max(0, P.spin - dt / 1.05); P.vy = fwd.y * P.sp;
  // the valley notices how you fly
  if (!cine) {
    if (P.pitch < -.22) { P.dive = Math.min(1.5, P.dive + dt * 1.6); P.low = 99; } else P.dive = Math.max(0, P.dive - dt * .55); P.low = Math.min(P.low, P.alt);
    if (P.dive > .35 && P.pitch > .04 && P.low < 17) { P.dive = 0; P.low = 99; P.lift = 11; P.sp = Math.min(100, P.sp + 13); P.kick = 1; S.kin = Math.min(1, S.kin + .045); S.breath = 1; ripple(P.p.x, P.p.z, 1); sound.note((Math.random() * 6) | 0); petals(9); if (Math.random() < .4) flourish(); paintBloom(P.p.x, P.p.z, 78); }
    if (P.alt < 16) S.kin = Math.min(1, S.kin + dt * .0045);
  }
  const br = P.alt < 70 ? 24 + (70 - P.alt) * .34 + S.kin * 10 : 0; if (br && S.stage !== 'title') { paintBloom(P.p.x, P.p.z, br, clamp((80 - P.alt) / 40)); }
}
const wetAt = (x, z) => heightAt(x, z) < .5 || RIVERS.some((R, k) => { const L = R.P; for (let i = 0; i < L.length; i += 2) if (Math.abs(L[i].x - x) < 13 && Math.abs(L[i].z - z) < 13) return true; return false; });
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
function flourish() { if (P.spin > 0 || CALM) return; P.spin = 1; P.spinD = P.turn > 0 ? -1 : 1; petals(7); }
function petals(n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = 4 + Math.random() * 16; sparks.push({ p: new V3(P.p.x + Math.cos(a) * r, groundAt(P.p.x, P.p.z) + 1.5, P.p.z + Math.sin(a) * r), v: new V3(fwd.x * P.sp * .7 + Math.cos(a) * 5, 7 + Math.random() * 13, fwd.z * P.sp * .7 + Math.sin(a) * 5), c: [[1, .5, .42], [1, .82, .4], [.7, .62, 1], [.6, 1, .75]][i % 4], t: 0, l: 1.6 + Math.random() * 1.6, s: 1 }); } }

/* --- secrets, and small courtesies --- */
S.secrets = new Set();
function wander(dt) {
  if (cine || S.st < 3) return; S.wt = (S.wt || 0) + dt; if (S.wt < .15) return; S.wt = 0;
  SECRETS.forEach((q, i) => { const d = Math.hypot(P.p.x - q.x, P.p.z - q.z), a = P.p.y - q.h; if (!S.secrets.has(i) && d < 62 && a < 85) { S.secrets.add(i); sound.chord(); ripple(q.x, q.z, 1); grow(q.x, q.z, 150, 4); burst(new V3(q.x, q.h + 14, q.z), 50, [1, .8, .6], 22, 2); S.kin = Math.min(1, S.kin + .07); logJournal('Field Note', q.n, 'secret'); sayNowAs('Field Note', q.say); save(); } });
  const dt2 = Math.hypot(P.p.x - TOWER.x, P.p.z - TOWER.z); if (dt2 < 46 && Math.abs(P.p.y - TOWER.y) < 40 && S.st > 12 && S.t - (S.bell || -99) > 14) { S.bell = S.t; sound.chord(); if (S.done) first('bells', () => sayNow('There. Do you hear? They ring to wish her good night.')); }
}

/* --- giants --- */
sleeper = (x, z) => { if (great.hidden || great.wake > .08 || S.done) return 0; const dx = x - great.pos.x, dz = z - great.pos.z, c = Math.cos(great.yaw), s = Math.sin(great.yaw), lx = (dx * c - dz * s) / 15, t = (10 - (dx * s + dz * c) / 15) / 20; if (t < 0 || t > 1) return 0; const w = tbW(t), q = 1 - (lx / w) * (lx / w); return q > 0 ? great.pos.y + tbTop(t) * Math.pow(q, .41) * 15 : 0; };
function beasts(dt) {
  const t = S.t;
  for (const b of BEASTS) {
    if (b.hidden) continue; const floor = groundAt(b.pos.x, b.pos.z) + b.s * 5;
    if (b.mode === 'great') { b.pos.y += (150 - b.pos.y) * dt * .2 * smooth(15.5, 21, S.gt); b.pitch = damp(b.pitch, .1 * smooth(15, 18, S.gt) * smooth(35, 27, S.gt), .4, dt); if (S.stage === 'free') b.mode = 'cruise'; }
    else if (b.mode === 'cruise') { const a = t * .012; b.swim(Math.sin(a) * 400, 185 + 20 * Math.sin(t * .05), 40 + Math.cos(a) * 400, 11, dt, .06); }
    if (b.mode && b.mode !== 'great' && b.pos.y < floor) b.pos.y = damp(b.pos.y, floor, 1.4, dt);
    // your air parts gently around them
    if (!cine && !b.hidden && b.wake > .5) { const dx = P.p.x - b.pos.x, dz = P.p.z - b.pos.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), lx = (dx * c - dz * s) / (6.2 * b.s), lz = (dx * s + dz * c) / (11 * b.s), ly = (P.p.y - b.pos.y) / (4.6 * b.s), q = Math.sqrt(lx * lx + ly * ly + lz * lz); if (q < 1.15 && q > .01) { const k = (1.15 - q) * dt * 2.4; P.p.y += (ly >= -.1 ? 1 : -1) * k * 5 * b.s; P.p.x += dx * k * .6; P.p.z += dz * k * .6; } if (q < 2) first('pet' + BEASTS.indexOf(b), () => { sound.song(b === great ? 36 : 47, .12); b.u.uGlow.value = 1; }); b.u.uGlow.value = damp(b.u.uGlow.value, Math.max(q < 2 ? .7 : 0, valueOf('tideback') * U.uNight.value * 1.1), .8, dt); }
    if (!(!cine && b.wake > .5)) b.u.uGlow.value = damp(b.u.uGlow.value, 0, .5, dt); b.update(dt);
  }
}

/* --- lights --- */
const fire = [];
function lights(dt) {
  const t = S.t; glows.begin(); let best = null;
  for (const s of SEEDS) { if (S.seeds.has(s.i)) continue; const d = s.p.distanceTo(P.p); if (d > 620) continue; if (d < 13 && !cine && S.stage !== 'title') { S.seeds.add(s.i); noteLights(); spread('grow'); S.litT = S.t; S.run = S.t - (S.runT || 0) < 4 ? (S.run || 0) + 1 : 1; S.runT = S.t; sound.pick(S.run); if (S.run % 7 === 0) flourish(); burst(s.p, 12, [1, .88, .5], 10, .9); P.sp = Math.min(92, P.sp + 3); P.kick = Math.max(P.kick || 0, .3); S.kin = Math.min(1, S.kin + .006); S.breath = Math.min(1, S.breath + .2); P.lift = Math.max(P.lift || 0, 2.5); if (S.seeds.size <= 3) { ripple(s.p.x, s.p.z, 1); grow(s.p.x, s.p.z, 150, 3); petals(30); sound.note(S.seeds.size - 1); if (S.seeds.size === 1) first('asleep-breath', () => say('That part of me was asleep. It gave you a little breath.')); } else paintBloom(s.p.x, s.p.z, 62); if (fire.length < 3) fire.push(Math.random() * TAU); continue; } const k = smooth(620, 420, d), pull = d < 30 ? (30 - d) / 30 : 0; if (pull) s.p.lerp(P.p, pull * dt * 3.5); glows.put(s.p.x, s.p.y + Math.sin(t * 1.6 + s.ph) * .8, s.p.z, 1 * k, .80 * k, .42 * k, 3.4 + Math.sin(t * 3 + s.ph) * .4); }
  // a thin thread of light rises from the nearest sleeping ones, so there is always somewhere to go
  if (!cine && S.stage !== 'title' && !G2.goal && U.uCamMist.value < .3) { if (!(S.nsT > S.t)) { S.nsT = S.t + .4; const c = SEEDS.filter(s => !S.seeds.has(s.i) && (s.p.x - P.p.x) * fwd.x + (s.p.z - P.p.z) * fwd.z > 0).map(s => [s.p.distanceTo(P.p), s]).filter(q => q[0] < 420).sort((a, b) => a[0] - b[0]); S.ns = []; for (const [, s] of c) if (S.ns.length < 2 && S.ns.every(q => q.p.distanceTo(s.p) > 70)) S.ns.push(s); }
    for (const s of S.ns || []) { if (S.seeds.has(s.i)) continue; const d = s.p.distanceTo(P.p), k = smooth(14, 50, d) * smooth(430, 330, d); s.k = damp(s.k || 0, k, 2, dt); for (let i = 0; i < 5; i++) { const u = (i / 5 + t * .09 + s.ph) % 1, b = s.k * Math.sin(Math.min(1, u * 5) * Math.PI / 2) * (1 - u); glows.put(s.p.x + Math.sin(u * 5 + s.ph + t * .5) * (1 + u * 3), s.p.y + u * 34, s.p.z + Math.cos(u * 4 + s.ph) * u * 3, 1.4 * b, 1.0 * b, .46 * b, 3 + d * .024); } glows.put(s.p.x, s.p.y, s.p.z, .42 * s.k, .28 * s.k, .12 * s.k, 9 + d * .05); } }
  if (S.stage === 'reeds') for (const n of NOTES) if (!n.got) { const y = n.p.y + Math.sin(t + n.i) * 2; { const d = n.p.distanceTo(P.p), z = n === NOTES.cur ? 1.5 : 1; glows.put(n.p.x, y, n.p.z, 1.6, .5, .4, (14 + d * .07) * z + Math.sin(t * 2.4 + n.i) * 2); glows.put(n.p.x, y, n.p.z, .42, .11, .08, (26 + d * .15) * z); } for (let k = 0; k < 3; k++) glows.put(n.p.x + Math.cos(t * 1.5 + k * 2.1) * 5, y + Math.sin(t * 2 + k) * 2, n.p.z + Math.sin(t * 1.5 + k * 2.1) * 5, 1, .7, .5, 1.6); }
  if (L.light && !L.light.got) { const q = L.light.p, d = q.distanceTo(P.p); glows.put(q.x, q.y, q.z, 1.6, .5, .4, 20 + d * .08); glows.put(q.x, q.y, q.z, .42, .11, .08, 34 + d * .16); }
  if (S.stage === 'mist') for (const n of DREAMS) if (!n.got) { { const d = n.p.distanceTo(P.p), z = n === DREAMS.cur ? 1.5 : 1; glows.put(n.p.x, n.p.y + Math.sin(t + n.i) * 2, n.p.z, .4, 1.3, .9, (15 + d * .07) * z + Math.sin(t * 2 + n.i) * 2); glows.put(n.p.x, n.p.y, n.p.z, .1, .42, .3, (34 + d * .16) * z); } for (let k = 0; k < 3; k++) glows.put(n.p.x + Math.cos(t + k * 2.1) * 7, n.p.y + Math.sin(t * 1.7 + k) * 3, n.p.z + Math.sin(t + k * 2.1) * 7, .4, 1, .7, 2); }
  if (camera.position.x > 0 && camera.position.z > 200) { const f = .55 + (.9 * valueOf('harbor') - .15) * U.uNight.value; for (const q of STAIR.lamps) glows.put(q[0], q[1], q[2], .5 * f, .27 * f, .1 * f, 9); const l = STAIR.lamp, d = l.distanceTo(P.p); glows.put(l.x, l.y, l.z, .75 * f, .46 * f, .2 * f, 11 + d * .02); }
  { const wd = Math.hypot(P.p.x - WOOD.x, P.p.z - WOOD.z); if (wd < 620) { // lanterns, and the small pale things that blink between the trunks and are gone when you look
    for (const l of [...HUSH.lamps, ...HUSH.far]) { l.k = damp(l.k, l.lit || S.done ? 1 : 0, l.lit ? 3 : 6, dt); if (l.k > .02) { const f = l.k * (.9 + .1 * Math.sin(t * 7 + l.i * 3)); glows.put(l.at.x, l.at.y, l.at.z, 1.5 * f, .82 * f, .34 * f, 8); glows.put(l.at.x, l.at.y, l.at.z, .30 * f, .14 * f, .05 * f, 30); } if (S.stage === 'wood' && l === nextLamp()) { const d = l.at.distanceTo(P.p), b = .75 + .25 * Math.sin(t * 2.2); glows.put(l.at.x, l.at.y, l.at.z, .9 * b, .6 * b, .3 * b, 5 + d * .05); } }
    if (U.uWoodA.value > .2 && !S.done) for (const e of HUSH.eyes) { const dx = P.p.x - e.x, dz = P.p.z - e.z, d = Math.hypot(dx, dz), k = smooth(34, 62, d) * smooth(190, 120, d) * (Math.sin(t * .7 + e.ph) > -.3 && Math.sin(t * 3.1 + e.ph * 5) > -.96 ? 1 : 0) * U.uWoodA.value; e.k = damp(e.k || 0, k, 12, dt); if (e.k < .03) continue; const ux = dx / d, uz = dz / d; for (const s of [-1, 1]) glows.put(e.x + ux * e.r - uz * s * .62, e.y, e.z + uz * e.r + ux * s * .62, .75 * e.k, 1.05 * e.k, .8 * e.k, 1.15); } } }
  if (S.stage === 'calf' && !S.found) glows.put(sheet.pos.x, sheet.pos.y + 2, sheet.pos.z, .7, .5, .3, 12 + sheet.pos.distanceTo(P.p) * .07);
  if (G2.t && !S.auto && !cine && (G2.goal || G2.help > 6) && G2.d > 24) { const L = Math.min(G2.d - 8, 95); for (let i = 0; i < 10; i++) { const u = (i / 10 + t * .22) % 1, l = 9 + u * (L - 9), k = Math.sin(u * Math.PI); tmp.copy(G2.t).sub(P.p).setLength(l).add(P.p); glows.put(tmp.x, tmp.y + 1.5 + Math.sin(u * 7 + t) * .8, tmp.z, 1.2 * k, .85 * k, .4 * k, 1.5); } }
  if (!R.on && S.stage !== 'title' && !cine) for (const q of RESTS) { const d = Math.hypot(q.x - P.p.x, q.z - P.p.z); if (d < 900) glows.put(q.cx, q.h + 13.5, q.cz, .5, .8, 1, (2.5 + d * .02) * (S.rests.has(q.n) ? .5 : 1) * (.9 + .1 * Math.sin(t * 1.5 + q.x))); }
  fire.forEach((a, i) => { const q = a + t * (1.1 + i * .07), r = 2.6 + (i % 3) * .8; glows.put(P.p.x + Math.cos(q) * r - fwd.x * (3 + i * .5), P.p.y + 1 + Math.sin(q * 1.7) * 1.2, P.p.z + Math.sin(q) * r - fwd.z * (3 + i * .5), .9, .75, .4, .62); });
  tmp.set(0, .42, -3.05); craft.localToWorld(tmp); glows.put(tmp.x, tmp.y, tmp.z, .9, .55, .25, 1.6 + U.uNight.value * 2);
  if (U.uCamMist.value > .2) for (let i = 0; i < 34; i++) { const a = i * 2.4, R = 40 + (i * 37 % 150), x = Math.sin(a) * R + Math.sin(t * .2 + i) * 14, z = 60 + Math.cos(a) * R, y = 4 + (i * 13 % 26) + Math.sin(t * .5 + i) * 3; glows.put(x, y, z, .3, .95, .8, (3 + i % 4) * U.uCamMist.value * (1 - U.uDeep.value * .75)); }
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; if (s.t > s.l) { sparks.splice(i, 1); continue; } s.v.multiplyScalar(1 - dt * 1.5); s.v.y -= dt * 1.5; s.p.addScaledVector(s.v, dt); s.p.x += Math.sin(s.t * 5 + i) * dt * 3; const k = 1 - s.t / s.l; glows.put(s.p.x, s.p.y, s.p.z, s.c[0] * k, s.c[1] * k, s.c[2] * k, s.s * (.7 + k * .7)); }
  // spray, dust and petals when you skim
  if (P.alt < 9 && !cine && !R.on && Math.random() < dt * 14 && sparks.length < 380) { const wet = heightAt(P.p.x, P.p.z) < .5, b = MASK[clamp(((P.p.z / SIZE + .5) * MASKN) | 0, 0, 255) * MASKN + clamp(((P.p.x / SIZE + .5) * MASKN) | 0, 0, 255)] > 120, sd = Math.random() < .5 ? -1 : 1; right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); sparks.push({ p: P.p.clone().addScaledVector(right, sd * (1 + Math.random() * 5)).setY(groundAt(P.p.x, P.p.z) + .4), v: new V3(right.x * sd * 5 + fwd.x * 8, 4 + Math.random() * 6, right.z * sd * 5 + fwd.z * 8), c: wet ? [.7, .95, 1] : b ? [[1, .55, .45], [1, .85, .45], [.75, .7, 1]][(Math.random() * 3) | 0] : [.9, .72, .45], t: 0, l: .9 + Math.random() * .8, s: wet ? 1.1 : .8 }); }
  // cutting through mist and cloud as if it were water
  const mr = Math.hypot(P.p.x, P.p.z - 60), inM = smooth(480, 380, mr) * (vis.hole < 40 ? 1 : 0) * vis.mist, top = mistTop(P.p.x, P.p.z), dy = P.p.y - top, near = inM * (dy > 0 ? smooth(62, 14, dy) : smooth(24, 5, -dy)), ahead = Math.max(0, dy) * 1.7; S.skim = near; // skimming counts from well above, and the wake opens ahead where you can see it
  right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  if (near > .05 && !cine) { cutMist(P.p.x + fwd.x * (6 + ahead), P.p.z + fwd.z * (6 + ahead), 17 + P.sp * .12, near); S.breath = Math.min(1, S.breath + dt * .2); }
  healMist(dt); S.air = (S.air || 0) + (cine || S.stage === 'title' ? 0 : dt); S.cl = (S.cl || 0) + dt; let cl = 0; if (S.cl > .1) { S.cl = 0; S.inC = P.p.y > 30 && !cine && S.air > 6 ? inCloud(P.p, t) : 0; } cl = S.inC || 0;
  // into a cloud: white, close and quiet. Out of it: everything at once
  S.wet = damp(S.wet || 0, cine ? 0 : smooth(.05, .5, cl), cl > .05 ? 6 : 9, dt); sound.muffle(S.wet > .06 ? S.wet : 0); if (S.wet > .55) S.inn = 1; if (S.inn && S.wet < .3) { S.inn = 0; if (!cine) { vis.white = Math.max(vis.white, .13); P.kick = Math.max(P.kick || 0, .8); S.breath = 1; P.sp = Math.min(90, P.sp + 5); sound.note((Math.random() * 3) | 0); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; tmp.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(UP, Math.sin(a)); puffs.add(P.p.clone().addScaledVector(tmp, 4 + Math.random() * 3).addScaledVector(fwd, 3), tmp.clone().multiplyScalar(10 + Math.random() * 7).addScaledVector(fwd, P.sp * .55), 2.6 + Math.random() * 3, .9 + Math.random() * .8, Math.cos(a) > 0 ? -1.4 : 1.4); } } }
  const rate = Math.max(near, cl) * (S.stage === 'title' ? 0 : 1); if (rate > .08 && !cine) { S.pf = (S.pf || 0) + dt * rate * (44 + P.sp * .7) * puffRoom(); while (S.pf > 1) { S.pf--; const sd = Math.random() < .5 ? -1 : 1, o = 1.5 + Math.random() * 5; const q = P.p.clone().addScaledVector(right, sd * o).addScaledVector(fwd, 2 + Math.random() * 5); if (!cl) { q.addScaledVector(fwd, ahead); q.y = Math.min(q.y, top + Math.random() * 3); } puffs.add(q, new V3(right.x * sd * (6 + Math.random() * 9) + fwd.x * P.sp * .45, 5 + Math.random() * 9 * (cl ? .6 : 1), right.z * sd * (6 + Math.random() * 9) + fwd.z * P.sp * .45), 3.6 + Math.random() * 4.6, 1.1 + Math.random() * 1.3, -sd * (1.6 + Math.random() * 1.4)); } }
  // low over water: a soft spray folds up behind each wing
  if (P.alt < 12 && !cine && !R.on && S.stage !== 'title' && wetAt(P.p.x, P.p.z)) { S.sf = (S.sf || 0) + dt * smooth(12, 6, P.alt) * (16 + P.sp * .7); while (S.sf > 1) { S.sf--; const sd = Math.random() < .5 ? -1 : 1; puffs.add(P.p.clone().addScaledVector(right, sd * (3 + Math.random() * 3)).addScaledVector(fwd, 3).setY(P.p.y - P.alt + .6), new V3(right.x * sd * 6 + fwd.x * P.sp * .5, 6 + Math.random() * 5, right.z * sd * 6 + fwd.z * P.sp * .5), 1.5 + Math.random() * 1.8, .9 + Math.random() * .6, -sd * 2); } }
  // vapor clings in cloud or mist, then peels off the wings for a couple of seconds after you punch out
  const inDeck = inM * (P.p.y < top + 7 ? 1 : 0) * (dy < 12 ? 1 : 0), wetNow = Math.max(cl, inDeck);
  if (!cine && S.stage !== 'title' && wetNow > .16) { S.wasWet = 1; S.cloudWet = Math.max(S.cloudWet || 0, wetNow); S.wetY = P.p.y; }
  if (S.wasWet && wetNow < .10) { const climbed = P.p.y > (S.wetY || P.p.y) - .2 || P.vy > .15; S.cloudCling = Math.max(S.cloudCling || 0, (climbed ? 1.7 : 1.5) + (S.cloudWet || 0) * .8); S.wasWet = 0; S.cloudWet = 0; }
  S.cloudCling = Math.max(0, (S.cloudCling || 0) - dt);
  if ((S.cloudCling || 0) > .04 && !cine && !R.on && S.stage !== 'title') {
    craft.position.copy(P.p); craft.rotation.set(-P.pitch, P.yaw, P.roll); craft.updateMatrixWorld();
    S.cf = (S.cf || 0) + dt * (18 + P.sp * .26) * smooth(0, .28, S.cloudCling);
    while (S.cf > 1 && puffs.L.length < 168) {
      S.cf--; const tip = Math.random() < .62, sd = Math.random() < .5 ? -1 : 1, s = tip ? .88 + Math.random() * .12 : .30 + Math.random() * .54;
      const ww = 4.3 * lerp(.17, 1, smooth(.02, .66, s)) * Math.sqrt(Math.max(.004, 1 - Math.pow(clamp((s - .66) / .34), 2.3)));
      tmp.set(sd * (.25 + s * 5.5), .3 + 2.05 * Math.pow(s, 1.25) - ww * .16, .75 + .55 * Math.sin(s * 2.6) - ww);
      const qp = craft.localToWorld(tmp.clone()), vel = fwd.clone().multiplyScalar(P.sp);
      const ax = new V3().setFromMatrixColumn(craft.matrixWorld, 2).normalize(), rt = new V3().setFromMatrixColumn(craft.matrixWorld, 0).normalize();
      const circ = (tip ? 2.55 : 1.15) * (.72 + P.sp / 48) * (1 + Math.abs(P.roll) * 1.35 + Math.abs(P.turn || 0) * .9) * (1 + Math.max(0, -sd * P.roll) * .55);
      puffs.add(qp, vel, 2.35 + Math.random() * 1.55, 1.85 + Math.random() * .7, sd, 1, { ax, rt, circ, bank: P.roll, v0: P.sp, drag: 1.78 + Math.random() * .28 });
    }
  }
  spreadGlows(t); vis.veil = S.wet * .30; puffs.update(dt);
  glows.end();
}

/* --- camera --- */
let fovNow = 60; const cYaw = { v: 0 }, cPit = { v: 0 }, lookP = new V3();
// leaving the board: the first moments pass the tower's own roof and posts, so nothing pushes at her and the camera stays close until she is clear of them
const boarding = () => S.stage === 'launch' && !L.replay && S.st < 2.4;
function cam(dt) {
  const asp = camera.aspect, tall = asp < 1; let fov;
  if (cine) { cine.t += dt; cine.cam(cine.t, cine.dur, camP, camL); if (cine.t < dt * 1.5 || cine.cut || cine.hard) { camera.position.copy(camP); lookP.copy(camL); cine.cut = false; S.cutT = S.t; } else { camera.position.lerp(camP, 1 - Math.exp(-dt * 3)); lookP.lerp(camL, 1 - Math.exp(-dt * 3)); } fov = cine.fov || (tall ? 72 : 52); camera.up.copy(UP); if (cine.roll) { right.set(lookP.z - camera.position.z, 0, camera.position.x - lookP.x).normalize(); camera.up.set(0, Math.cos(cine.roll), 0).addScaledVector(right, -Math.sin(cine.roll)); } snapCam = true; if (cine.t >= cine.dur) endCine(); }
  else {
    if (snapCam) { cYaw.v = P.yaw; cPit.v = P.pitch; } let a = P.yaw - cYaw.v; a = Math.atan2(Math.sin(a), Math.cos(a)); cYaw.v += a * (1 - Math.exp(-dt * (3.3 + 1.9 * keyEase))); cPit.v = damp(cPit.v, P.pitch, 3, dt); const k = smooth(30, 82, P.sp); P.kick = damp(P.kick || 0, 0, 2.6, dt);
    const D = lerp(tall ? 16 : 13, (tall ? 25 : 17) + k * 5 - P.kick * 3.5, S.stage === 'launch' && !L.replay ? smooth(.2, 2.8, S.st) : 1), hh = 5.6 + (P.alt > 60 ? 1 : 0) - cPit.v * 3.5; const s = Math.sin(cYaw.v), c = Math.cos(cYaw.v), cp = Math.cos(cPit.v * .7), sp = Math.sin(cPit.v * .7); camP.set(P.p.x - s * D * cp, P.p.y - sp * D + hh, P.p.z - c * D * cp); if (!boarding()) camP.y = Math.max(camP.y, groundAt(camP.x, camP.z) + 1.8); if (snapCam) camera.position.copy(camP); else { camera.position.x = damp(camera.position.x, camP.x, 14, dt); camera.position.z = damp(camera.position.z, camP.z, 14, dt); camera.position.y = damp(camera.position.y, camP.y, 9, dt); }
    camL.set(P.p.x + s * 34 * cp, P.p.y + sp * 34 + (tall ? 2 : .2), P.p.z + c * 34 * cp); lookP.copy(camL); snapCam = false; const ro = CALM ? 0 : P.roll * .22; right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); camera.up.set(0, Math.cos(ro), 0).addScaledVector(right, -Math.sin(ro)); fov = (tall ? 74 : 60) + k * 21 + P.kick * 5;
  }
  fovNow = damp(fovNow, fov, 2.6, dt); if (Math.abs(camera.fov - fovNow) > .02) { camera.fov = fovNow; camera.updateProjectionMatrix(); } camera.lookAt(lookP); camera.updateMatrixWorld();
}

/* ambient wind follows the story: still through the opening, stirring later, full when she wakes */
function valleyBreeze() {
  if (S.done || S.stage === 'free') return 1;
  if (S.stage === 'great') { const t = S.gt || 0; return t < 14 ? .03 : t < 34 ? lerp(.08, .42, smooth(14, 34, t)) : lerp(.42, 1, smooth(33, 46, t)); }
  const st = S.stage; if (!st || st === 'title' || st === 'intro' || st === 'launch' || st === 'reeds') return 0;
  return { flats: .14, calf: .20, meadow: .28, arches: .36, canyon: .46, wood: .54, mist: .64 }[st] ?? clamp(S.kin);
}

/* --- one step of the world --- */
const waits = []; function later(s, f) { waits.push({ s, f }); }
let murmurAt = 70;
function step(dt) {
  S.dt = dt; S.t += dt; S.st += dt; U.uTime.value = S.t; if (S.stage !== 'title' && S.stage !== 'intro') { if (R.on) resting(dt); else { guide(dt); flight(dt); } if (!R.on && (!cine || S.stage === 'great')) STAGES[S.stage].update(dt); if (L.replay && !cine) lesson(dt); }
  craft.position.copy(P.p); craft.rotation.set(-P.pitch, P.yaw, P.roll + (P.spin ? smooth(0, 1, 1 - P.spin) * TAU * P.spinD : 0)); craft.position.y += Math.sin(S.t * 1.3) * .12; if (S.wet > .05 && !CALM) { craft.rotation.z += Math.sin(S.t * 31) * .022 * S.wet; craft.rotation.x += Math.sin(S.t * 23) * .012 * S.wet; } craft.updateMatrixWorld(); craftU.uLift.value = damp(craftU.uLift.value, lens.sense.ok ? 1 - smooth(.46, .74, lens.sense.v) : 0, .9, dt); craftU.uFlex.value = damp(craftU.uFlex.value, .28 + P.pitch * .7 + (P.kick || 0) * .4 + (P.flare || 0) * .22, 5, dt); craftU.uTurn.value = P.turn || 0; craftU.uGust.value = P.gust;
  tmp.copy(fwd).negate(); const v = new V3(); for (const [r, o] of cloth) r.update(craft.localToWorld(v.copy(o)), tmp, Math.min(dt, .033), S.t);
  const dive = smooth(-.08, -.40, P.pitch), rush = smooth(48, 72, P.sp), bank = smooth(.34, .80, Math.abs(P.turn || 0)), misty = Math.max(S.wet || 0, smooth(.22, .58, U.uCamMist.value));
  const tr = R.on || cine || S.stage === 'title' ? 0 : Math.max(dive * Math.max(rush, .62), rush * .9, bank, misty), fat = .18 + smooth(.25, .9, Math.abs(P.turn || 0)) + smooth(-.15, -.55, P.pitch) * .6 + misty * .35; for (const [r, o] of wake) { r.fat = damp(r.fat || 0, fat, 3, dt); r.u.uO.value = damp(r.u.uO.value, tr, 3.4, dt); r.mesh.visible = r.u.uO.value > .02; r.update(craft.localToWorld(v.copy(o)), tmp, dt, S.t); }
  if (STAGES[S.stage]) wander(dt); riverMat.uniforms.uFlow.value = S.kin; streaks.userData.u.uDir.value.copy(fwd); streaks.userData.u.uO.value = cine ? (U.uWisp.value ? smooth(50, 130, P.sp) * .4 : 0) : Math.max(smooth(38, 74, P.sp) * .34, (S.wet || 0) * .5);
  if (Math.random() < dt * 9) { const q = SECRETS[1]; if (Math.hypot(P.p.x - q.x, P.p.z - q.z) < 260 && sparks.length < 300) sparks.push({ p: new V3(q.x + (Math.random() - .5) * 44, q.h + 40, q.z + (Math.random() - .5) * 44), v: new V3(3, -4, -4), c: [1, .62, .6], t: 0, l: 5, s: .9 }); }
  signs(dt); relics(); restNear(dt); beasts(dt); cam(dt); lights(dt); updateMills(dt); showCraft(); sway(dt); fleet(dt, S.t, S.done, U.uNight.value > .55, riding() ? P.p : null); festival(dt); flock.update(dt, S.t, cYaw.v, (!cine || S.stage === 'intro') && U.uDeep.value < .3 && U.uCamMist.value < .3 && U.uWoodA.value < .3); updateBirds(dt, S.t, S.stage === 'title' ? 0 : S.t < (S.startle || 0) ? birds.n : Math.floor(clamp(S.kin * 1.25 - .12) * smooth(.4, .1, U.uDeep.value) * (R.on ? 5 : 16)));
  for (let i = growers.length - 1; i >= 0; i--) { const g = growers[i]; g.t += dt; g.k += dt; if (g.k > .1 || g.t >= g.d) { g.k = 0; paintBloom(g.x, g.z, g.r * smooth(0, g.d, g.t)); } if (g.t >= g.d) growers.splice(i, 1); }
  if (maskDirty && (S.mt = (S.mt || 0) + dt) > .05) { maskTex.needsUpdate = true; maskDirty = false; S.mt = 0; }
  const pu = U.uPulse.value; pu.z += dt * 95; pu.w = Math.max(0, pu.w - dt * .42);
  if (STAGES[S.stage]) { turning(dt); spreading(dt); } updateMood(dt); vis.hole = damp(vis.hole, vis.holeT || 0, vis.holeK || .16, dt); vis.mist = damp(vis.mist, vis.mistT ?? 1, .25, dt); vis.rain = damp(vis.rain, vis.rainT || 0, .7, dt); vis.bow = damp(vis.bow, vis.bowT || 0, .3, dt); U.uMistHole.value = vis.hole; U.uMistAmt.value = vis.mist; U.uRain.value = vis.bow; for (const m of mistMats) m.mesh.visible = vis.mist > .02;
  rainMesh.visible = vis.rain > .02; rainMesh.userData.u.uO.value = vis.rain;
  { const c = camera.position, r = Math.hypot(c.x, c.z - 60), y = c.y - U.uDome.value * smooth(480, 40, r), k = smooth(510, 367, r) * smooth(vis.hole - 90, vis.hole + 60, r) * vis.mist * smooth(U.uMist.value.w + 9, U.uMist.value.w - 7, y); U.uCamMist.value = damp(U.uCamMist.value, S.stage === 'great' && S.gt < 16 ? lerp(.9, .42, smooth(3, 9, S.gt)) : k, 3, dt); }
  { const c = camera.position, k = smooth(225, 160, Math.hypot(c.x - WOOD.x, c.z - WOOD.z)) * smooth(125, 78, c.y); U.uWoodA.value = snapCam || cine ? k : damp(U.uWoodA.value, k, 2, dt); for (const m of HUSH.sheets) m.visible = U.uWoodA.value > .02; flowers.visible = U.uWoodA.value < .9 && U.uCamMist.value < .9; }
  U.uPlayer.value.copy(cine && cine.hub || P.p); U.uYaw.value = P.yaw; U.uSpeed.value = P.sp; U.uPGust.value = P.gust || 0; U.uBreeze.value = damp(U.uBreeze.value, valleyBreeze(), S.stage === 'great' ? 1.55 : .62, dt); U.uWind.value = damp(U.uWind.value, U.uBreeze.value * .81 + P.stream * .22 + (S.done || S.stage === 'free' ? .08 : 0), .8, dt); tmp.set(camera.position.x, 0, camera.position.z); camera.getWorldDirection(v); U.uFocus.value.copy(tmp).addScaledVector(v.setY(0).normalize(), 68); if (U.uMow.value > .5) U.uFocus.value.set(U.uMowAt.value.x, 0, U.uMowAt.value.y);
  for (const k in STREAM) STREAM[k].update(dt); for (const q of veils) { q.hit = damp(q.hit, 0, 1.3, dt); q.u.uHit.value = q.hit; const on = S.stage === 'canyon' && !q.done ? 1 : q.done ? q.hit : S.stage === 'arches' ? .5 : 0; q.u.uO.value = damp(q.u.uO.value, on, 2, dt); q.m.visible = q.u.uO.value > .01; }
  const tg = !cine && STAGES[S.stage] ? STAGES[S.stage].target() : null, bu = beacon.material.uniforms.uO; if (tg) beacon.position.set(tg.x, groundAt(tg.x, tg.z) - 5, tg.z); bu.value = damp(bu.value, tg ? smooth(90, 260, Math.hypot(tg.x - P.p.x, tg.z - P.p.z)) : 0, 1.5, dt); beacon.visible = bu.value > .01;
  vis.white = damp(vis.white, 0, 1.8, dt); vis.fade = damp(vis.fade, vis.fadeT, 1.6, dt); lens.out.uniforms.white.value = vis.white + (vis.veil || 0); lens.out.uniforms.fade.value = vis.fade;
  for (let i = waits.length - 1; i >= 0; i--) if ((waits[i].s -= dt) <= 0) waits.splice(i, 1)[0].f();
  { const k = { launch: .3, reeds: .36, flats: .47, calf: .56, meadow: .72, arches: .74, canyon: .79, wood: .86, mist: .95 }[S.stage] ?? 1; if (S.kin > k) S.kin = k; } // trust is earned a chapter at a time
  updateSay(dt); if (hintT > 0 && (hintT -= dt) <= 0) $('hint').classList.remove('on');
  if (!cine && STAGES[S.stage] && S.t - sayLast > murmurAt && !sayQ.length && hintT <= 0) { const m = MURMUR[moodWord()], l = m.find(q => !once.has(q)); murmurAt = 85 + Math.random() * 35; if (l) { once.add(l); murmurSay(l); } else sayLast = S.t; }
  sound.update(smooth(18, 80, P.sp), P.gust, U.uCamMist.value, vis.rain, sign.depth, sign.breath); hud(tg);
}
let hudT = 0;
function nearestLight() { let best = null, bd = 1e9; for (const s of SEEDS) { if (S.seeds.has(s.i)) continue; const d = s.p.distanceTo(P.p); if (d < bd) { bd = d; best = s.p; } } return best; }
/* how high and how low the marker may sit, clear of whatever notices are up. Asking the page where they are makes it lay itself out again, so it is asked a few times a second, not for every picture */
const ROOM = { t: -1, a: 0, b: 0, w: 0, h: 0, lab: '' };
function markRoom(m, w, h, lab) {
  if (S.t - ROOM.t < .2 && S.t >= ROOM.t && ROOM.w === w && ROOM.h === h && ROOM.lab === lab) return;
  let minY = h > w ? 190 : 90, maxY = h > w ? h * .66 : h - 170; if (h > w) { const mh = Math.max(29, (m.firstElementChild.getBoundingClientRect().height || 58) / 2); minY = 112 + mh; const lift = el => { if (!el) return; const r = el.getBoundingClientRect(); if (r.height > 1 && r.width > 1) minY = Math.max(minY, r.bottom + 12 + mh); }; lift($('me')); if ($('hint').classList.contains('on')) lift($('hint')); if ($('teach').classList.contains('on')) lift($('teach')); if (document.body.classList.contains('learning')) lift($('noteach')); if ($('card').classList.contains('on')) lift($('card')); maxY = h * .62; if ($('line').classList.contains('on')) { const lr = $('line').getBoundingClientRect(); if (lr.height > 1) { if (lr.top < h * .5) minY = Math.max(minY, lr.bottom + 12 + mh); else maxY = Math.min(maxY, lr.top - 12 - mh); } } const actOn = document.querySelector('.act button.on'); if (actOn) { const ar = actOn.getBoundingClientRect(); if (ar.height > 1) maxY = Math.min(maxY, ar.top - 12 - mh); } if (maxY < minY) maxY = minY; }
  Object.assign(ROOM, { t: S.t, a: minY, b: maxY, w, h, lab });
}
function hud(tg) {
  const wander = !cine && STAGES[S.stage] && S.stage !== 'launch' && S.stage !== 'title' && (S.t - (S.litT || 0) > 18) && !G2.goal && !FEST.far;
  if (wander) { const n = nearestLight(); if (n) tg = n; }
  const m = $('mark'), gl = (G2.goal && !!G2.t) || wander; if (tg && !document.body.classList.contains('photo')) { tmp.copy(tg); if (gl) tmp.y += S.stage === 'canyon' ? 0 : 11; tmp.project(camera); const front = tmp.z < 1, w = VIEW.w, h = VIEW.h; let x = (tmp.x * .5 + .5) * w, y = (-tmp.y * .5 + .5) * h; if (!front) { x = w - x; y = h * .6; } const lab = wander ? 'A light nearby' : STAGES[S.stage].label ? STAGES[S.stage].label() : '', half = lab.length * 4.7 + 10, pad = 34, off = !front || x < pad || x > w - pad || y < 80 || y > (h > w ? h * .72 : h - 150); if (!front) x = x < w / 2 ? pad : w - pad; const cx = clamp(x, pad, w - pad); if ($('markL').textContent !== lab) $('markL').textContent = lab; markRoom(m, w, h, lab); const cy = clamp(y, ROOM.a, ROOM.b); m.style.transform = `translate(${cx}px,${cy}px)`; m.classList.add('on'); m.classList.toggle('wander', !!wander); const d = Math.hypot(tg.x - P.p.x, tg.z - P.p.z); m.style.opacity = off ? 1 : gl ? smooth(14, 30, d) : smooth(40, 120, d); $('arrow').style.transform = off ? `rotate(${Math.atan2(y - h / 2, x - w / 2) + Math.PI / 2}rad)` : 'rotate(180deg)'; $('markL').style.transform = `translateX(${clamp(cx, half, w - half) - cx}px)`; } else { m.classList.remove('on'); m.classList.remove('wander'); }
  if (S.t - hudT > .25 || S.t < hudT) { hudT = S.t; spreadHud(); $('gustR').style.strokeDashoffset = 100 - S.breath * 100; }
}
