/* ===== hands, buttons, and the loop ===== */
const body = document.body; let paused = false, letGo = () => { };
{
  const keys = new Set(); let stick = null, gustPtr = null, flarePtr = null; const nub = $('nub'), base = $('base');
  const playing = () => STAGES[S.stage] && !cine; const mouse = { x: 0, y: 0, on: false };
  function mix() { let x = 0, y = 0; if (keys.size) { x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); } if (!x && !y) { if (stick) { x = stick.x; y = stick.y; } else if (mouse.on) { x = mouse.x; y = mouse.y; } } input.x = x; input.y = y; input.gust = keys.has('g') || gustPtr !== null; input.flare = keys.has('f') || flarePtr !== null; $('flare').classList.toggle('on', !!input.flare); }
  const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'g', ShiftLeft: 'g', ShiftRight: 'g', ControlLeft: 'f', ControlRight: 'f' };
  addEventListener('keydown', e => { if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat && !body.classList.contains('photo')) { pause(!paused); return; } if (paused) return; if (K[e.code] && !(e.target.closest && e.target.closest('button') && e.code === 'Space' && !playing())) { keys.add(K[e.code]); mix(); if (playing()) e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyF') $('auto').click(); if (e.code === 'KeyI') setInvert(!invert); if (e.code === 'KeyM') $('snd').click(); if (e.code === 'KeyH') photo(!body.classList.contains('photo')); if (e.code === 'Escape' && body.classList.contains('photo')) photo(false); if ((e.code === 'Enter' || e.code === 'Space') && cine && cine.skip) skip(); });
  addEventListener('keyup', e => { if (K[e.code]) { keys.delete(K[e.code]); mix(); } }); letGo = () => { keys.clear(); stick = null; gustPtr = null; flarePtr = null; mouse.on = false; base.classList.remove('on'); $('gust').classList.remove('on'); $('flare').classList.remove('on'); mix(); }; addEventListener('blur', letGo);
  const curveIn = v => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 1.35);
  canvas.addEventListener('pointerdown', e => {
    if (cine && cine.skip) { skip(); return; } if (body.classList.contains('photo')) { photo(false); return; }
    if (e.pointerType === 'mouse') { gustPtr = e.pointerId; mix(); return; } if (stick) { if (gustPtr === null) { gustPtr = e.pointerId; mix(); } return; } stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }; base.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; base.classList.add('on'); nub.style.transform = ''; mix();
  });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const R = Math.min(innerWidth, innerHeight) * .46, dz = v => Math.abs(v) < .06 ? 0 : v - Math.sign(v) * .06; mouse.x = curveIn(dz((e.clientX - innerWidth / 2) / R)); mouse.y = curveIn(dz(-(e.clientY - innerHeight / 2) / R)); mouse.on = true; mix(); return; }
    if (stick && e.pointerId === stick.id) { const R = 62; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy); if (l > R) { stick.ox += dx * (1 - R / l) * .5; stick.oy += dy * (1 - R / l) * .5; dx *= R / l; dy *= R / l; } stick.x = curveIn(dx / R); stick.y = curveIn(-dy / R); nub.style.transform = `translate(${dx}px,${dy}px)`; mix(); }
  });
  const up = e => { if (stick && e.pointerId === stick.id) { stick = null; base.classList.remove('on'); } if (e.pointerId === gustPtr) { gustPtr = null; $('gust').classList.remove('on'); } if (e.pointerId === flarePtr) { flarePtr = null; $('flare').classList.remove('on'); } mix(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('mouseleave', () => { mouse.on = false; mix(); });
  $('gust').addEventListener('pointerdown', e => { e.preventDefault(); gustPtr = e.pointerId; $('gust').classList.add('on'); mix(); });
  $('flare').addEventListener('pointerdown', e => { e.preventDefault(); flarePtr = e.pointerId; $('flare').classList.add('on'); mix(); }); addEventListener('contextmenu', e => e.preventDefault());
}
const press = (b, v) => $(b).setAttribute('aria-pressed', v);
function photo(v) { body.classList.toggle('photo', v); }
$('auto').onclick = () => { if (!STAGES[S.stage]) return; S.auto = !S.auto; press('auto', S.auto); hint(S.auto ? 'The breeze in your sails knows the way. Sit back, or nudge it any time.' : 'You have the lines again.', 4); $('auto').blur(); };
function setInvert(v, quiet) {
  invert = v; press('inv', v); press('inv2', v); press('inv3', v); $('inv2').textContent = $('inv3').textContent = v ? 'Steering: pull down to climb, like a flight sim' : 'Steering: push up to climb';
  if (quiet) return; try { localStorage.setItem('wind-invert', v ? '1' : '0'); } catch { } if (LESSON[L.i]) { L.held = 0; teachWords(LESSON[L.i]); } else if (S.stage !== 'title') hint(v ? 'Flight-sim steering. Pull down to climb, push up to dive.' : 'Push up to climb, pull down to dive.', 5);
}
setInvert(invert, true); $('inv').onclick = () => { setInvert(!invert); $('inv').blur(); }; $('inv2').onclick = $('inv3').onclick = () => setInvert(!invert);
const sndText = v => { press('snd', v); $('snd2').textContent = v ? 'Sound: on' : 'Sound: off'; }; sndText(true);
$('snd').onclick = () => { sndText(sound.toggle()); $('snd').blur(); }; $('snd2').onclick = () => sndText(sound.toggle());
$('pic').onclick = () => { photo(true); $('pic').blur(); };
$('skyb').onclick = () => { const l = ['clear', 'gold', 'dusk', 'dawn', 'morning']; S.sky = (S.sky + 1) % 5; setMood(l[S.sky]); $('skyb').blur(); };
/* everything holds still: the flight, the story, the music */
function pause(v) {
  if (v === paused || (v && /title|loading/.test(body.className))) return; paused = v; body.classList.toggle('paused', v); sound.pause(v); letGo(); last = performance.now();
  if (v) { save(); $('restP').textContent = STAGES[S.stage] && S.stage !== 'launch' && load() ? 'You can close this and carry on from here later, on this device.' : ''; $('onB').focus({ preventScroll: true }); } else document.activeElement?.blur();
}
$('pause').onclick = () => pause(true); $('onB').onclick = () => pause(false);
$('skip').onclick = () => { if (cine && (cine.skip || cine.btn)) { sayQ = []; sayT = .3; endCine(); } };
$('noteach').onclick = () => { if (S.stage === 'launch') finishLesson(); $('noteach').blur(); };
function skip() { if (cine && cine.skip) { sayQ = []; sayT = .3; endCine(); } }
const saved = TEST ? null : load(); if (saved && saved.stage !== 'launch') $('cont').hidden = false;
function begin(resume) {
  sound.start(); body.classList.remove('title'); vis.fadeT = 0; $('start').inert = true;
  const f = () => { vis.fadeT = 1; if (resume) { restore(saved); } else { S.stage = 'intro'; intro(); } }; TEST ? f() : setTimeout(f, 900);
}
$('go').onclick = () => begin(false); $('cont').onclick = () => begin(true);
/* the opening: one great shape to a picture, held long enough to look at, and the last one opens out into the whole valley */
function intro() {
  P.p.set(TOWER.x, TOWER.y + 3, TOWER.z + 14); sayQ = []; const W4 = ['I am the valley. I have been holding my breath.', 'A hundred days without wind. They say something in the mist has taken it.', 'One small breeze was left, asleep in a bedsheet. Now it is sewn into these sails.', 'So nobody else can go and look.'];
  const tall = camera.aspect < 1, Y = YARD, D = [6.4, 7.6, 7.2, 9.4], T = [0, 6.4, 14, 21.2, 30.6]; let cur = -1; setMood('first'); updateMood(0, true);
  play(30.6, (t, d, pos, look) => {
    let i = 3; while (T[i] > t) i--; const u = clamp((t - T[i]) / D[i]), e = u * u * (3 - 2 * u);
    if (i !== cur) { cur = i; cine.cut = true; sayNow(W4[i]); } cloudMesh.visible = i !== 2; cine.fov = [tall ? 62 : 46, tall ? 66 : 48, tall ? 60 : 44, tall ? 72 : 56][i];
    if (i === 0) { pos.set(lerp(84, 98, u), lerp(118, 111, e), lerp(66, 92, u)); look.set(pos.x + 47, pos.y + (tall ? 15 : 9), pos.z + 94); }
    else if (i === 1) { pos.set(lerp(548, 560, u), lerp(24, 31, e), lerp(-176, -158, u)); look.set(pos.x + 55, pos.y + (tall ? 26 : 16), pos.z + 84); }
    else if (i === 2) { pos.set(Y.x + lerp(6, 3.5, u), Y.h + lerp(2.6, 4, e), Y.z + lerp(-12, -11, u)); look.set(Y.x - 11, Y.h + lerp(4, 6, e), Y.z + 3); }
    else { const a = lerp(2.5, .42, e) , R = lerp(15, tall ? 34 : 26, e); P.p.set(TITLE.x, TITLE.y + Math.sin(t * .8) * .4, TITLE.z); P.yaw = TITLE.yaw; P.pitch = .04; P.roll = Math.sin(t * .7) * .06; fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); pos.set(P.p.x - Math.sin(a) * R, P.p.y + lerp(1.4, -3, e), P.p.z - Math.cos(a) * R); look.copy(P.p).addScaledVector(fwd, 8 * e); look.x += Math.sin(a) * 26 * e; look.z += Math.cos(a) * 26 * e; look.y += lerp(.6, tall ? 5 : 3, e); return; }
    pos.y = Math.max(pos.y, groundAt(pos.x, pos.z) + 2);
  }, () => { setMood('dawn'); go('launch'); }, { skip: true });
}
/* title view: the great cloud, the sail in front of it, the small flock between */
const TITLE = { x: 46, y: 204, z: -640, yaw: .50 };
function titleCam(t) {
  const tall = camera.aspect < 1, a = .50 + Math.sin(t * .07) * .05, R = tall ? 34 : 27; P.p.set(TITLE.x, TITLE.y + Math.sin(t * .6) * .5, TITLE.z); P.yaw = TITLE.yaw + Math.sin(t * .23) * .12; P.roll = Math.sin(t * .5) * .10 + .06; P.pitch = .05 + Math.sin(t * .37) * .03; fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  camP.set(TITLE.x - Math.sin(a) * R, TITLE.y - 3.5, TITLE.z - Math.cos(a) * R); if (!tall) camP.addScaledVector(tmp.set(-Math.cos(a), 0, Math.sin(a)), -9); camera.position.copy(camP); camera.up.copy(UP); lookP.set(camP.x + Math.sin(a) * 60, camP.y + (tall ? 9 : 8), camP.z + Math.cos(a) * 60); fovNow = camera.fov = tall ? 72 : 52; camera.updateProjectionMatrix(); camera.lookAt(lookP); camera.updateMatrixWorld(); snapCam = true; cYaw.v = a;
}
const _cam = cam; cam = function (dt) { S.stage === 'title' ? titleCam(S.t) : _cam(dt); };

/* sizes and quality: picture first, but never at the cost of smoothness */
let scale = 1, grass = 1; const Q = { t: 0, n: 0, drops: 0 };
function resize() { const w = innerWidth, h = innerHeight, cap = isTouch ? 1.5 : 2; let r = Math.min(devicePixelRatio || 1, cap); r = Math.min(r, Math.sqrt((isTouch ? 1.25e6 : 3.2e6) / (w * h))) * scale; renderer.setPixelRatio(1); const W = Math.max(2, w * r | 0), H = Math.max(2, h * r | 0), big = isTouch ? Math.max(1, Math.min(Math.min(devicePixelRatio || 1, 2.2) / r, Math.sqrt(2.1e6 / (W * H)))) : 1; renderer.setSize(W * big | 0, H * big | 0, false); camera.aspect = w / h; camera.updateProjectionMatrix(); lens.size(W, H); snapCam = true; if (paused) draw(); }
addEventListener('resize', resize); canvas.addEventListener('webglcontextlost', () => { save(); hint('The picture was lost. Reload to carry on from here.', 60); }); if (isTouch) grass = .5;
function density() { const hi = clamp((230 - P.alt || 0) / 110); grassNear.geometry.instanceCount = Math.round(grassNear.userData.max * grass * (P.alt < 90 || cine ? 1 : .0)); grassFar.geometry.instanceCount = Math.round(grassFar.userData.max * grass * Math.max(hi, cine ? 1 : 0)); flowers.geometry.instanceCount = Math.round(flowers.userData.max * grass * (P.alt < 150 || cine ? 1 : 0)); }
// if the picture falls behind for about a second, step down one notch; the paint goes last. The device's level is remembered for next time
const NOTCH = [() => { scale *= .86; }, () => { grass *= .6; scale *= .92; }, () => { scale *= .86; }, () => { scale *= .88; grass *= .7; }, () => { paintOn = 0; }, () => { scale *= .82; }, () => { scale *= .85; }];
function measure(ms) { if (TEST || document.hidden || ms > 400 || vis.fade < .9) return; Q.t += ms; Q.n++; if (Q.n >= 30 && Q.t > 700) { const a = Q.t / Q.n; Q.t = Q.n = 0; Q.bad = a > 20.5 ? (Q.bad || 0) + (a > 28 ? 2 : 1) : 0; if (Q.bad >= 2 && Q.drops < NOTCH.length) { Q.bad = 0; NOTCH[Q.drops++](); resize(); snapCam = false; try { localStorage.setItem('wind-pace', Q.drops); } catch { } } } }
{ let n = 0; try { n = Math.min(4, (+localStorage.getItem('wind-pace') || 0) - 1); } catch { } while (Q.drops < n) NOTCH[Q.drops++](); }
function draw() { density(); const q = isTouch ? .8 : 1.1; updateChunks(q); updateTrees(q); lens.render(S.t); }
moodName = 'first'; updateMood(0, true); resize(); renderer.setRenderTarget(null); renderer.compile(scene, camera); cloth.forEach(([r]) => r.reset(P.p)); wake.forEach(([r]) => r.reset(P.p));
let last = 0;
function frame(now) { requestAnimationFrame(frame); const ms = now - last; last = now; if (document.hidden || paused) return; measure(ms); const d = Math.min(.05, ms / 1000), late = Math.min(.5, ms / 1000) - d; if (late > 0) { sayT -= late; if (hintT > .1) hintT = Math.max(.1, hintT - late); } step(d); // words keep real time, even on a slow device
   draw(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pause(true); } sound.pause(document.hidden || paused); last = performance.now(); }); addEventListener('pagehide', save); setInterval(() => { if (!TEST) save(); }, 15000);
window.claude?.hot?.snapshot?.(() => (STAGES[S.stage] ? snapshot() : null));
if (TEST) { window.G = { pause, get paused() { return paused; }, HUSH, STAIR, TOWN, stairV, get invert() { return invert; }, teach, setInvert, cam: camera, snapshot, CITY, renderer, shotCam(e, l) { camera.position.copy(e); camera.up.set(0, 1, 0); camera.lookAt(l); camera.updateMatrixWorld(); draw(); }, yardScene, towerScene, RESTS, R, W, FOLK, YARD, startRest, endRest, startWalk, grow, snapMood: () => updateMood(0, true), G2, L, finishLesson, get mossa() { return mossa; }, SECRETS, RIVERS, S, P, U, vis, input, step, draw, go, begin, restore, STAGES, get cine() { return cine; }, bloomPct, skip, heightAt, BEASTS, moodWord, setMood, sound, MILLS, craft, puffs, info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls }), run(n, dt = 1 / 30) { for (let i = 0; i < n; i++) step(dt); draw(); } }; }
step(.016); draw(); body.classList.remove('loading'); body.classList.add('title');
if (!TEST) requestAnimationFrame(t => { last = t; frame(t); }); else vis.fade = 1;
window.__ready = true;
