/* ===== first flight: four calm steps, skippable, replayable ===== */
let invert = false; try { invert = localStorage.getItem('wind-invert') === '1'; } catch { }
const climbIn = () => invert ? -input.y : input.y;
const LESSON = [
  { k: 'steer', touch: 'Touch and drag anywhere to steer.', keys: 'Steer left and right with Arrow keys / WASD.', dir: [-1, 0], done: () => Math.abs(input.x) > .28, need: .35, hold: 5 },
  { k: 'float', touch: 'Hold Float to slow down and drift · Tap Gust for a burst of wind.', keys: 'Hold Shift (or Float) to slow down and drift · Tap Gust for a burst of wind.', dir: null, done: () => input.flare || input.gust, need: .25, hold: 5 },
  { k: 'light', touch: 'Fly through a golden light to return wind to the valley.', keys: 'Fly through a golden light to return wind to the valley.', dir: null, need: 0, hold: 10 },
  { k: 'journal', touch: 'Notes, secrets, and the full story are saved here anytime you want to pause and read.', keys: 'Notes, secrets, and the full story are saved here anytime you want to pause and read.', dir: null, need: 0, hold: 3 }
];
function teachWords(q) { $('teachT').textContent = isTouch ? q.touch : q.keys; $('teach').dataset.k = q.k; $('teachD').style.setProperty('--x', q.dir ? q.dir[0] : 0); $('teachD').style.setProperty('--y', q.dir ? q.dir[1] * (invert ? 1 : -1) : 0); }
const L = { i: -1, held: 0, wait: 0, t: 0, light: null, replay: false, bank: 0 };
function teach(i) {
  L.i = i; L.held = 0; L.t = 0; L.wait = 0; const q = LESSON[i]; $('teach').classList.toggle('on', !!q); document.body.classList.toggle('learning', !!q); $('gust').classList.remove('look'); $('flare').classList.remove('look'); $('pause').classList.remove('pulse'); if (!q) return;
  teachWords(q); $('teachP').innerHTML = LESSON.map((_, j) => `<b class="${j < i ? 'did' : j === i ? 'now' : ''}"></b>`).join('');
  if (q.k === 'float') { $('gust').classList.add('look'); $('flare').classList.add('look'); }
  if (q.k === 'journal') $('pause').classList.add('pulse');
  if (q.k === 'light') {
    const a = P.yaw; L.light = { p: new V3(P.p.x + Math.sin(a) * 168, 0, P.p.z + Math.cos(a) * 168), got: false, i: 0 };
    L.light.p.y = Math.max(groundAt(L.light.p.x, L.light.p.z) + 18, Math.min(P.p.y + 2, 90));
  }
}
function waterStart() {
  const spots = [[205, -800], [232, -700], [80, 860], [41, 942], [150, -420]];
  for (const [x, z] of spots) if (heightAt(x, z) < 1.2) return { x, z, y: Math.max(22, heightAt(x, z) + 26), yaw: Math.atan2(0 - x, -738 - z) };
  return { x: 205, z: -800, y: 28, yaw: -.4 };
}
function loiter() { const a = Math.atan2(P.p.x - 205, P.p.z + 800) + .4; const x = 205 + Math.sin(a) * 90, z = -800 + Math.cos(a) * 90; return tmp.set(x, Math.max(groundAt(x, z) + 24, 26), z).clone(); }
function startFirstFlight(replay) {
  L.replay = !!replay; L.light = null; L.bank = 0;
  if (!replay) { const w = waterStart(); P.p.set(w.x, w.y, w.z); P.yaw = w.yaw; P.pitch = 0; P.roll = 0; P.sp = 24; }
  sayAs('The Valley', 'Oh. You are hardly heavier than a seed.');
  teach(0);
}
Object.assign(STAGES.launch, {
  path: null,
  enter() { startFirstFlight(false); },
  update(dt) {
    L.t += dt; if (S.auto) { if (S.st > 8) finishLesson(); return; }
    if (L.i < 0) { teach(0); return; } const q = LESSON[L.i]; if (!q) return;
    if (L.wait > 0) { if ((L.wait -= dt) <= 0) { if (L.i === LESSON.length - 1) finishLesson(); else teach(L.i + 1); } return; }
    if (q.k === 'light') { if (L.light) { drift([L.light], dt); if (L.light.p.distanceTo(P.p) < 20) { L.light.got = true; burst(L.light.p, 44, [1, .78, .38], 18); passed(q); } } if (L.t > q.hold + 6 && L.light && !L.light.got) { L.light.p.lerp(P.p, .04); } return; }
    if (q.k === 'steer') { if (input.x < -.22) L.bank |= 1; if (input.x > .22) L.bank |= 2; if (L.bank === 3 || (L.bank && L.t > 2.2) || L.t > q.hold + 3) { L.held += dt; if (L.held >= q.need || L.t > q.hold + 3) passed(q); } return; }
    if (q.k === 'journal') { if (L.t >= q.hold) passed(q); return; }
    if (q.done()) { L.held += dt; if (L.held >= q.need) passed(q); }
    else if (L.t > q.hold + 4) passed(q);
  },
  goal: () => L.light && !L.light.got && LESSON[L.i] && LESSON[L.i].k === 'light' ? L.light.p : null, count: () => 0,
  target() { return this.goal() || (S.auto ? new V3(690, 30, -20) : null); }, label: () => 'A golden light', auto: () => STREAM.reeds.P[Math.min(STREAM.reeds.n, STREAM.reeds.near(P.p)[1] + 8)]
});
function passed(q) {
  L.wait = q.k === 'journal' ? .4 : 1.15; $('teach').classList.add('done'); setTimeout(() => $('teach').classList.remove('done'), 900); sound.note(Math.max(0, L.i)); S.kin = Math.min(1, S.kin + .012);
  if (q.k !== 'light') burst(P.p, 16, [1, .9, .6], 12, .9);
  if (q.k === 'light') { S.kin = Math.min(1, S.kin + .04); ripple(P.p.x, P.p.z, 1); grow(P.p.x, P.p.z, 140, 3); first('asleep-breath', () => sayAs('The Valley', 'That part of me was asleep. It gave you a little breath.')); }
}
function finishLesson() {
  const step = LESSON[Math.max(0, L.i)] ? LESSON[Math.max(0, L.i)].k : '';
  if (!L.skipped) track('first_flight_complete', { step, replay: !!L.replay });
  L.skipped = false;
  teach(-1); L.light = null; $('pause').classList.remove('pulse');
  if (L.replay) { L.replay = false; document.body.classList.remove('learning'); return; }
  go('reeds');
}
function replayFirstFlight() { pause(false); S.auto = false; press('auto', false); startFirstFlight(true); document.body.classList.add('learning'); }
