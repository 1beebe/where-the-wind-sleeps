/* ===== first flight: steer, a light, a gust. Skippable, replayable ===== */
let invert = false; try { invert = localStorage.getItem('wind-invert') === '1'; } catch { }
const climbIn = () => invert ? -input.y : input.y;
/* shown, not told: a ghost thumb draws the first turn, a light waits in the way, then one button glows. Float glows later, when slowing down is useful,
   and the Journal speaks for itself the first time something is written in it */
const LESSON = [
  { k: 'steer', touch: 'Drag to steer', keys: 'Drag, or use the arrow keys', need: .35, hold: 11 },
  { k: 'light', need: 0, hold: 10 },
  { k: 'gust', done: () => input.gust, need: .1, hold: 5 }
];
function teachWords(q) { $('teachT').textContent = (isTouch ? q.touch : q.keys) || ''; $('teachD').style.setProperty('--y', invert ? 1 : -1); }
const L = { i: -1, held: 0, wait: 0, t: 0, light: null, replay: false, bank: 0 };
function teach(i) {
  L.i = i; L.held = 0; L.t = 0; L.wait = 0; const q = LESSON[i]; $('teach').classList.toggle('on', !!(q && q.touch)); document.body.classList.toggle('learning', !!q); document.body.dataset.step = q ? q.k : ''; $('gust').classList.toggle('look', !!q && q.k === 'gust'); if (!q) return;
  teachWords(q);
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
  teach(0);
}
function lesson(dt) {
  L.t += dt; const q = LESSON[L.i]; if (!q) return;
  if (L.wait > 0) { if ((L.wait -= dt) <= 0) { if (L.i === LESSON.length - 1) finishLesson(); else teach(L.i + 1); } return; }
  if (q.k === 'light') { if (L.light) { drift([L.light], dt); if (L.light.p.distanceTo(P.p) < 20) { L.light.got = true; burst(L.light.p, 44, [1, .78, .38], 18); passed(q); } } if (L.t > q.hold + 6 && L.light && !L.light.got) { L.light.p.lerp(P.p, .04); } return; }
  if (q.k === 'steer') { if (input.x < -.22) L.bank |= 1; if (input.x > .22) L.bank |= 2; if (L.bank === 3 || (L.bank && L.t > 2.2) || L.t > q.hold + 3) { L.held += dt; if (L.held >= q.need || L.t > q.hold + 3) passed(q); } return; }
  if (q.done()) { L.held += dt; if (L.held >= q.need) passed(q); }
  else if (L.t > q.hold + 4) passed(q);
}
Object.assign(STAGES.launch, {
  path: null,
  enter() { startFirstFlight(false); },
  update(dt) { if (S.auto) { L.t += dt; if (S.st > 8) finishLesson(); return; } if (L.i < 0) { teach(0); return; } lesson(dt); },
  goal: () => L.light && !L.light.got && LESSON[L.i] && LESSON[L.i].k === 'light' ? L.light.p : null, count: () => 0,
  target() { return this.goal() || (S.auto ? new V3(690, 30, -20) : null); }, label: () => 'Fly through', auto: () => STREAM.reeds.P[Math.min(STREAM.reeds.n, STREAM.reeds.near(P.p)[1] + 8)]
});
function passed(q) {
  L.wait = q.k === 'steer' ? .7 : 1.15; $('teach').classList.remove('on'); sound.note(Math.max(0, L.i)); S.kin = Math.min(1, S.kin + .012);
  if (q.k !== 'light') burst(P.p, 16, [1, .9, .6], 12, .9);
  if (q.k === 'light') { S.kin = Math.min(1, S.kin + .04); ripple(P.p.x, P.p.z, 1); grow(P.p.x, P.p.z, 140, 3); first('asleep-breath', () => sayAs('The Valley', 'That part of me was asleep. It gave you a little breath.')); }
}
function finishLesson() {
  const step = LESSON[Math.max(0, L.i)] ? LESSON[Math.max(0, L.i)].k : '';
  if (!L.skipped) track('first_flight_complete', { step, replay: !!L.replay });
  L.skipped = false;
  teach(-1); L.light = null;
  if (L.replay) { L.replay = false; document.body.classList.remove('learning'); return; }
  go('reeds');
}
function replayFirstFlight() { pause(false); S.auto = false; press('auto', false); startFirstFlight(true); document.body.classList.add('learning'); }
/* Float is worth knowing once there is something to line up with: it glows on the way to the first note, until it is tried */
let floatT = 0; const reedsUpdate = STAGES.reeds.update;
STAGES.reeds.update = function (dt) {
  reedsUpdate.call(this, dt); const n = S.near && !S.auto && nextNote(); if (floatT < 0 || !n) return;
  if (floatT > 0 || n.p.distanceTo(P.p) < 150) { floatT += dt; const over = input.flare || floatT > 7; $('flare').classList.toggle('look', !over); if (over) floatT = -1; }
};
