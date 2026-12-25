/* ===== learning to fly: one small thing at a time, each waiting until you have done it ===== */
/* two ways to hold the lines: push up to climb, or, as in a flight sim, pull down to climb. Remembered on this device */
let invert = false; try { invert = localStorage.getItem('wind-invert') === '1'; } catch { }
const climbIn = () => invert ? -input.y : input.y;
const LESSON = [
  { k: 'left', touch: 'Slide your thumb left, and hold it there.', keys: 'Turn left. Move the mouse left, or hold the ← key.', dir: [-1, 0], done: () => input.x < -.3, need: 1.1, say: 'There. I felt you lean.' },
  { k: 'right', touch: 'Now slide right.', keys: 'Now turn right. Mouse right, or the → key.', dir: [1, 0], done: () => input.x > .3, need: 1.1 },
  { k: 'up', touch: 'Slide up to climb.', keys: 'Climb. Mouse up, or the ↑ key.', dir: [0, 1], touchI: 'Pull down to climb.', keysI: 'Pull back to climb. Mouse down, or the ↓ key.', done: () => climbIn() > .3, need: 1.0 },
  { k: 'down', touch: 'Slide down to swoop.', keys: 'Swoop down. Mouse down, or the ↓ key.', dir: [0, -1], touchI: 'Push up to swoop.', keysI: 'Push forward to swoop. Mouse up, or the ↑ key.', done: () => climbIn() < -.3, need: .9, say: 'Down is where the speed is kept.' },
  { k: 'gust', touch: 'Press and hold Gust.', keys: 'Hold the mouse button, or Space, for a gust.', dir: null, done: () => input.gust, need: .8, say: 'That breeze has been wanting to run.' },
  { k: 'light', touch: 'Now fly to the coral light. Follow the gold arrow.', keys: 'Now fly to the coral light. Follow the gold arrow.', dir: null, need: 0 }
];
function teachWords(q) { const v = invert && q.touchI; $('teachT').textContent = isTouch ? (v ? q.touchI : q.touch) : v ? q.keysI : q.keys; $('teach').dataset.k = q.k; $('teachD').style.setProperty('--x', q.dir ? q.dir[0] : 0); $('teachD').style.setProperty('--y', q.dir ? q.dir[1] * (v ? 1 : -1) : 0); }
const L = { i: -1, held: 0, wait: 0, t: 0, light: null };
function teach(i) {
  L.i = i; L.held = 0; L.t = 0; L.wait = 0; const q = LESSON[i]; $('teach').classList.toggle('on', !!q); document.body.classList.toggle('learning', !!q); $('gust').classList.remove('look'); if (!q) return;
  teachWords(q); $('teachP').innerHTML = LESSON.map((_, j) => `<b class="${j < i ? 'did' : j === i ? 'now' : ''}"></b>`).join('');
  if (q.k === 'gust') $('gust').classList.add('look');
  if (q.k === 'light') { const a = P.yaw + .35; L.light = { p: new V3(P.p.x + Math.sin(a) * 210, 0, P.p.z + Math.cos(a) * 210), got: false, i: 0 }; const R = Math.hypot(L.light.p.x, L.light.p.z + 380); if (R > 330) { L.light.p.x *= .5; L.light.p.z = -380 + (L.light.p.z + 380) * .5; } L.light.p.y = Math.max(groundAt(L.light.p.x, L.light.p.z) + 26, Math.min(P.p.y, 170)); }
}
/* where you drift while you are thinking about it: a slow wide ring over the high meadows */
function loiter() { const a = Math.atan2(P.p.x - 40, P.p.z + 400) + .55; const x = 40 + Math.sin(a) * 190, z = -400 + Math.cos(a) * 190; return tmp.set(x, Math.max(groundAt(x, z) + 60, 172), z).clone(); }
Object.assign(STAGES.launch, {
  path: null,
  enter() { P.p.set(TOWER.x, TOWER.y + 3, TOWER.z + 24); P.yaw = 0; P.pitch = 0; P.sp = 26; L.i = -1; L.t = 0; say('Oh. You are hardly heavier than a seed.'); },
  update(dt) {
    L.t += dt; if (S.auto) { teach(-1); if (S.st > 11) finishLesson(); return; }
    if (L.i < 0) { if (L.t > 6.5) teach(0); return; } const q = LESSON[L.i]; if (!q) return;
    if (L.wait > 0) { if ((L.wait -= dt) <= 0) { if (L.i === LESSON.length - 1) finishLesson(); else teach(L.i + 1); } return; }
    if (q.k === 'light') { drift([L.light], dt); if (L.light.p.distanceTo(P.p) < 19) { L.light.got = true; burst(L.light.p, 44, [1, .6, .45], 18); passed(q); } return; }
    if (q.done()) { L.held += dt; if (L.held >= q.need) passed(q); }
  },
  goal: () => L.light && !L.light.got && LESSON[L.i] && LESSON[L.i].k === 'light' ? L.light.p : null, count: () => 0,
  target() { return this.goal() || (S.auto ? new V3(690, 30, -20) : null); }, label: () => 'Fly here', auto: () => STREAM.reeds.P[Math.min(STREAM.reeds.n, STREAM.reeds.near(P.p)[1] + 8)]
});
function passed(q) { L.wait = 2.6; $('teach').classList.add('done'); setTimeout(() => $('teach').classList.remove('done'), 1500); sound.note(L.i); S.kin = Math.min(1, S.kin + .01); if (q.k !== 'light') burst(P.p, 16, [1, .9, .6], 12, .9); if (q.say) sayNow(q.say); }
function finishLesson() { teach(-1); L.light = null; go('reeds'); first('flare-hint', () => hint(isTouch ? 'Hold Float, or pull hard to climb, to slow down and drift.' : 'Hold Ctrl, or pull hard to climb, to slow down and float.', 7)); }
