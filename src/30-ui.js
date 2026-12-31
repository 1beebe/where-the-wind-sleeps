/* ===== hands, buttons, and the loop ===== */
const body = document.body; let paused = false, letGo = () => { };
{
  const keys = new Set(); let stick = null, gustPtr = null, flarePtr = null, mouseDrag = null, keySteer = false; const nub = $('nub'), base = $('base');
  const playing = () => STAGES[S.stage] && !cine; const mouse = { x: 0, y: 0, on: false };
  function mix() {
    let x = 0, y = 0; keySteer = keys.has('l') || keys.has('r') || keys.has('u') || keys.has('d');
    if (keySteer) { x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0); mouse.on = false; }
    else if (stick) { x = stick.x; y = stick.y; }
    else if (mouseDrag && mouse.on) { x = mouse.x; y = mouse.y; }
    input.x = x; input.y = y; input.gust = keys.has('g') || gustPtr !== null; input.flare = keys.has('f') || flarePtr !== null; input.held = !!(stick || mouseDrag || keySteer); input.keys = keySteer;
    $('flare').classList.toggle('on', !!input.flare);
  }
  const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'g', ShiftLeft: 'f', ShiftRight: 'f' };
  const AGAINST = { l: 'r', r: 'l', u: 'd', d: 'u' };
  // a Mac never says that a key was let go while Command is down, as when taking a screenshot, and the lost key would go on steering against the next one
  addEventListener('keyup', e => { if (e.key === 'Meta') { keys.clear(); mix(); } });
  addEventListener('keydown', e => {
    if ($('about').open) return; // Escape closes that page and nothing behind it
    if (e.metaKey || e.key === 'Meta') { if (keys.size) { keys.clear(); mix(); } return; }
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') return;
    if (e.target && e.target.closest && e.target.closest('textarea, input, [contenteditable]')) return;
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat && !body.classList.contains('photo')) { pause(!paused); return; }
    if (paused) return;
    if (K[e.code] && !(e.target.closest && e.target.closest('button') && e.code === 'Space' && !playing())) { const k = K[e.code]; if (AGAINST[k]) keys.delete(AGAINST[k]); if (!e.shiftKey) keys.delete('f'); keys.add(k); mix(); if (playing()) e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'KeyF') $('auto').click(); if (e.code === 'KeyI') setInvert(!invert); if (e.code === 'KeyM') $('snd').click(); if (e.code === 'KeyH') photo(!body.classList.contains('photo')); if (e.code === 'Escape' && body.classList.contains('photo')) photo(false); if ((e.code === 'Enter' || e.code === 'Space') && cine && cine.skip) skip();
  });
  addEventListener('keyup', e => { if (e.target && e.target.closest && e.target.closest('textarea, input, [contenteditable]')) return; if (K[e.code]) { keys.delete(K[e.code]); mix(); } });
  letGo = () => { keys.clear(); stick = null; gustPtr = null; flarePtr = null; second = null; mouseDrag = null; mouse.on = false; input.level = isTouch; base.classList.remove('on'); $('gust').classList.remove('on'); $('flare').classList.remove('on'); mix(); };
  addEventListener('blur', () => { letGo(); holdSim(); });
  addEventListener('focus', () => { if (!document.hidden) releaseSim(); });
  const curveIn = (v, k = 1.45) => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), k);
  /* a thumb: a short travel, and shorter still toward an edge of the screen it is already close to, so a right thumb can turn right as easily as left */
  const REACH = 54;
  const grab = e => { stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, rr: clamp(innerWidth - e.clientX - 10, 24, REACH), rl: clamp(e.clientX - 10, 24, REACH) }; input.level = false; base.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; base.classList.add('on'); nub.style.transform = ''; };
  let second = null; // a finger that landed on a button, or while another was steering: slide it and it steers
  const dead = (v, z = .12) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z);
  canvas.addEventListener('pointerdown', e => {
    if (cine && cine.skip) { skip(); return; } if (body.classList.contains('photo')) { photo(false); return; }
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return; mouseDrag = { id: e.pointerId, ox: e.clientX, oy: e.clientY }; mouse.on = false; mix(); return;
    }
    if (stick) { second = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (gustPtr === null) { gustPtr = e.pointerId; mix(); } return; }
    grab(e); mix();
  });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      if (!mouseDrag || e.pointerId !== mouseDrag.id) return;
      const R = 92, dx = e.clientX - mouseDrag.ox, dy = e.clientY - mouseDrag.oy;
      mouse.x = curveIn(dead(dx / R, .08)); mouse.y = curveIn(dead(-dy / R, .08)); mouse.on = true; mix(); return;
    }
    if (second && e.pointerId === second.id && Math.hypot(e.clientX - second.x, e.clientY - second.y) > 14) {
      if (!stick || Math.hypot(stick.x, stick.y) < .3) { const at = second, onButton = at.button; second = null; if (!onButton && gustPtr === e.pointerId) gustPtr = null; grab({ pointerId: e.pointerId, clientX: at.x, clientY: at.y }); }
    }
    if (stick && e.pointerId === stick.id) {
      const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, rx = dx > 0 ? stick.rr : stick.rl; let nx = dx / rx, ny = dy / REACH; const l = Math.hypot(nx, ny);
      if (l > 1) { const k = 1 - 1 / l; stick.ox += dx * k * .42; stick.oy += dy * k * .42; nx /= l; ny /= l; } // the center follows, so turning back is quick too
      stick.x = curveIn(dead(nx, .07), 1.12); stick.y = curveIn(dead(-ny, .10), 1.3); nub.style.transform = `translate(${nx * REACH}px,${ny * REACH}px)`; mix();
    }
  });
  const up = e => {
    if (second && e.pointerId === second.id) second = null;
    if (stick && e.pointerId === stick.id) { stick = null; input.level = true; base.classList.remove('on'); }
    if (mouseDrag && e.pointerId === mouseDrag.id) { mouseDrag = null; mouse.on = false; }
    if (e.pointerId === gustPtr) { gustPtr = null; $('gust').classList.remove('on'); }
    if (e.pointerId === flarePtr) { flarePtr = null; $('flare').classList.remove('on'); }
    mix();
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('gust').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); gustPtr = e.pointerId; if (e.pointerType !== 'mouse') second = { id: e.pointerId, x: e.clientX, y: e.clientY, button: true }; $('gust').classList.add('on'); mix(); });
  $('flare').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); flarePtr = e.pointerId; if (e.pointerType !== 'mouse') second = { id: e.pointerId, x: e.clientX, y: e.clientY, button: true }; $('flare').classList.add('on'); mix(); });
  addEventListener('contextmenu', e => e.preventDefault());
}
const press = (b, v) => $(b).setAttribute('aria-pressed', v);
function photo(v) { body.classList.toggle('photo', v); if (v) pause(false); }
$('auto').onclick = () => { if (!STAGES[S.stage]) return; S.auto = !S.auto; press('auto', S.auto); hint(S.auto ? 'The breeze in your sails knows the way. Sit back, or nudge it any time.' : 'You have the lines again.', 4); $('auto').blur(); };
function setInvert(v, quiet) {
  invert = v; press('inv', v); $('invL').textContent = v ? 'Invert steering: pull down to climb' : 'Invert steering';
  if (quiet) return; try { localStorage.setItem('wind-invert', v ? '1' : '0'); } catch { } if (LESSON[L.i]) { L.held = 0; teachWords(LESSON[L.i]); }
}
setInvert(invert, true); $('inv').onclick = () => { setInvert(!invert); $('inv').blur(); };
const sndText = v => { press('snd', v); press('snd2', v); $('snd2').querySelector('span').textContent = v ? 'Sound: on' : 'Sound: off'; }; sndText(true);
$('snd').onclick = () => { sndText(sound.toggle()); $('snd').blur(); }; $('snd2').onclick = () => sndText(sound.toggle());
$('pic').onclick = () => { photo(true); $('pic').blur(); };
$('skyb').onclick = () => { if (S.stage === 'free') nextLight(); else { const l = ['clear', 'gold', 'dusk', 'night', 'dawn', 'morning']; S.sky = (S.sky + 1) % 6; setMood(l[S.sky]); } $('skyb').blur(); };
$('replayL').onclick = () => { replayFirstFlight(); };
function showTab(j) { const k = j === 'a' ? 'a' : j ? 'j' : 's'; for (const [t, id, pane] of [['j', 'tabJ', 'journalPane'], ['a', 'tabA', 'affPane'], ['s', 'tabS', 'settingsPane']]) { $(id).setAttribute('aria-selected', t === k); $(pane).hidden = t !== k; } if (k === 'a') renderAffirm(); if (k !== 's') $('pause').classList.remove('unread'); }
$('tabJ').onclick = () => showTab(true); $('tabA').onclick = () => showTab('a'); $('tabS').onclick = () => showTab(false);
function journalPlace(e) {
  const who = String(e && e.who || '').trim();
  if (!who || who === 'The Valley' || who === 'Field Note') return '';
  if (e.kind === 'land' || who === 'The Sill' || who === 'Salt Stair' || who === 'The Salt Stair' || /^The /.test(who)) return who === 'Salt Stair' ? 'The Salt Stair' : who;
  return '';
}
function renderJournal() {
  const list = $('journalList'), empty = $('journalEmpty'); list.innerHTML = '';
  if (!JOURNAL.length) { empty.hidden = false; return; } empty.hidden = true;
  for (const e of JOURNAL) {
    if (!e || typeof e.text !== 'string') continue;
    const d = document.createElement('article'); d.className = 'jcard ' + (e.kind || 'story');
    const place = journalPlace(e);
    d.innerHTML = place ? `<div class="who"></div><p></p>` : `<p></p>`;
    if (place) d.querySelector('.who').textContent = place;
    d.querySelector('p').textContent = e.text; list.appendChild(d);
  }
  if (!list.children.length) { empty.hidden = false; return; }
  list.scrollTop = list.scrollHeight;
}
function pause(v) {
  if (v === paused || (v && /title|loading/.test(body.className))) return; paused = v; body.classList.toggle('paused', v); sound.pause(v); letGo(); last = performance.now();
  if (v) { save(); renderJournal(); showTab(true); track('journal_open'); $('restP').textContent = STAGES[S.stage] && S.stage !== 'launch' && load() ? 'You can close this and carry on from here later, on this device.' : ''; $('onB').focus({ preventScroll: true }); } else document.activeElement?.blur();
}
// the page about who made this, from the title or from the journal's settings
$('aboutT').onclick = $('aboutS').onclick = () => $('about').showModal();
$('aboutX').onclick = () => $('about').close(); $('about').onclick = e => { if (e.target !== $('about')) return; const r = $('about').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('about').close(); };
$('pause').onclick = () => pause(true); $('onB').onclick = () => pause(false);
$('skip').onclick = () => { if (cine && (cine.skip || cine.btn)) { sayQ = []; sayT = .3; endCine(); } };
$('noteach').onclick = () => { if (document.body.classList.contains('learning') || S.stage === 'launch') { L.skipped = true; track('first_flight_skip', { step: LESSON[L.i] ? LESSON[L.i].k : L.i }); finishLesson(); } $('noteach').blur(); };
function skip() { if (cine && cine.skip) { sayQ = []; sayT = .3; endCine(); } }
const saved = TEST ? null : load(); if (saved && saved.stage !== 'launch') $('cont').hidden = false;
function begin(resume) {
  sound.start(); body.classList.add('leaving'); body.classList.remove('title'); setTimeout(() => body.classList.remove('leaving'), 1500); vis.fadeT = 0; $('start').inert = true; showEndNote(false); track('flight_start', { mode: resume ? 'continue' : 'new' });
  const f = () => { while (!resume && warmFilm()); vis.fadeT = 1; if (resume) { try { restore(saved); } catch (e) { S.stage = 'intro'; intro(); } } else { S.stage = 'intro'; intro(); } }; TEST ? f() : setTimeout(f, 900);
}
$('go').onclick = () => begin(false); $('cont').onclick = () => begin(true);
// the craft waits at the end of the launching board, high over the Sill, as it does when the story begins
const PARK = { x: 0, y: TOWER.y - 5.7, z: -745.5, yaw: .30 }, parked = t => { P.p.set(PARK.x, PARK.y + Math.sin(t * .7) * .05, PARK.z); P.yaw = PARK.yaw; P.pitch = .02; P.roll = Math.sin(t * .5) * .02; fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); };
function intro() {
  parked(0); sayQ = []; const W4 = ['I am the valley. I have been holding my breath.', 'A hundred days without wind.', 'One small breeze was left, asleep in a bedsheet.', 'Now it is sewn into your sails.'];
  const tall = camera.aspect < 1, Y = YARD, D = [7, 6.4, 6.2, 8.8], T = [0]; D.forEach(d => T.push(T[T.length - 1] + d)); let cur = -1; setMood('first'); updateMood(0, true);
  play(T[4], (t, d, pos, look) => {
    let i = 3; while (T[i] > t) i--; const u = clamp((t - T[i]) / D[i]), e = u * u * (3 - 2 * u);
    if (i !== cur) { cur = i; cine.cut = true; sayNow(W4[i]); if (i === 3) U.uMow.value = 0; } cloudMesh.visible = i !== 2; cine.fov = [tall ? 58 : 48, lerp(tall ? 50 : 34, tall ? 64 : 47, e), tall ? 60 : 44, lerp(tall ? 58 : 40, tall ? 76 : 60, e)][i]; parked(t);
    if (i === 0) { pos.set(lerp(596, 612, u), lerp(4.6, 7.4, e), lerp(-158, -133, u)); look.set(lerp(684, 692, e), lerp(tall ? 52 : 34, tall ? 60 : 42, e), lerp(14, 26, e)); } // low over still water: the great curled reeds, and the reeds again upside down
    else if (i === 1) { pos.set(lerp(482, 462, e), lerp(5.5, 8.5, e), lerp(716, 696, e)); look.set(lerp(548, 566, e), lerp(9, tall ? 33 : 24, e), lerp(738, 746, e)); } // the harbour, so still that it is there twice
    else if (i === 2) { U.uMow.value = 1; U.uMowAt.value.set(Y.x, Y.z); pos.set(Y.x + lerp(6, 3.5, u), Y.h + lerp(2.6, 4, e), Y.z + lerp(-12, -11, u)); look.set(Y.x - 11, Y.h + lerp(4, 6, e), Y.z + 3); }
    else { const a = lerp(2.35, .10, e), R = lerp(8.5, tall ? 15.5 : 14.5, e); pos.set(P.p.x + Math.sin(a + Math.PI) * R, P.p.y + lerp(1.2, 3.6, e), P.p.z + Math.cos(a + Math.PI) * R); look.copy(P.p).addScaledVector(fwd, 34 * e); look.y += lerp(.8, tall ? 3 : -1, e); return; } // from one patched sail, back until there is a whole valley in front of it
    pos.y = Math.max(pos.y, groundAt(pos.x, pos.z) + 2);
  }, () => { U.uMow.value = 0; setMood('dawn'); go('launch'); }, { skip: true });
}
/* The film cuts to places the title never shows, and a first look at a place means handing all of it to the graphics chip: a stutter on every cut.
   So while the title waits, each of those views is drawn once into a postage stamp nobody sees. */
const FILMWARM = [[596, 5, -158, 684, 40, 14], [612, 7, -133, 692, 50, 26], [482, 6, 716, 548, 15, 738], [462, 9, 696, 566, 28, 746], [YARD.x + 6, YARD.h + 3, YARD.z - 12, YARD.x - 11, YARD.h + 5, YARD.z + 3], [-6, 146, -737, 5, 146, -770], [4, 148, -757, 10, 146, -712], [-6, 148, -735, 90, 120, -400], [30, 145, -690, -60, 60, -300]];
let filmWarmed = 0;
function warmFilm() {
  if (filmWarmed >= FILMWARM.length) return false; const w = FILMWARM[filmWarmed++], fv = camera.fov, as = camera.aspect, at = camera.position.clone(), q0 = camera.quaternion.clone(), hid = [...gusts.map(r => r.mesh), cloudMesh].map(o => [o, o.visible]); hid.forEach(([o]) => { o.visible = true; });
  camera.position.set(w[0], w[1], w[2]); camera.up.copy(UP); camera.fov = 88; camera.aspect = Math.max(1, as); camera.updateProjectionMatrix(); camera.lookAt(w[3], w[4], w[5]); camera.updateMatrixWorld(); const q = isTouch ? .8 : 1.1; updateChunks(q); updateTrees(q); renderSun(); for (const g of [grassNear, grassFar, flowers]) g.geometry.instanceCount = 1;
  const old = renderer.getRenderTarget(); renderer.setRenderTarget(warmRT); renderer.render(scene, camera); renderer.setRenderTarget(old); hid.forEach(([o, v]) => { o.visible = v; });
  camera.position.copy(at); camera.quaternion.copy(q0); camera.fov = fv; camera.aspect = as; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return true;
}
function titleCam(t) {
  const tall = camera.aspect < 1, w = Math.sin(t * .09); parked(t);
  camera.position.set((tall ? -15.5 : -14) + w * .8, TOWER.y - (tall ? 13.4 : 14.2) + Math.sin(t * .13) * .35, (tall ? -768 : -771)); camera.up.copy(UP); lookP.set(tall ? 15 : 62 + w, TOWER.y + (tall ? 9 : 5), tall ? -690 : -702); fovNow = camera.fov = tall ? 66 : 50; camera.updateProjectionMatrix(); camera.lookAt(lookP); camera.updateMatrixWorld(); snapCam = true; cYaw.v = P.yaw;
}
const _cam = cam; cam = function (dt) { if (S.stage === 'title') { if (S.t > .4 + filmWarmed * .3) warmFilm(); titleCam(S.t); } else _cam(dt);
  if (S.tremble > .01 && !CALM) { S.tremble *= Math.exp(-dt * 1.1); camera.rotateZ(Math.sin(S.t * 31) * .006 * S.tremble); camera.rotateX(Math.sin(S.t * 27 + 1) * .004 * S.tremble); camera.updateMatrixWorld(); } };

let scale = 1, grass = 1;
function resize() { const w = VIEW.w = innerWidth, h = VIEW.h = innerHeight, cap = isTouch ? 1.5 : 2; let r = Math.min(devicePixelRatio || 1, cap); r = Math.min(r, Math.sqrt((isTouch ? 1.25e6 : 3.2e6) / (w * h))) * scale; renderer.setPixelRatio(1); const W = Math.max(2, w * r | 0), H = Math.max(2, h * r | 0), big = isTouch ? Math.max(1, Math.min(Math.min(devicePixelRatio || 1, 2.2) / r, Math.sqrt(2.1e6 / (W * H)))) : 1; { const cw = W * big | 0, ch = H * big | 0; if (!isTouch || Math.abs(canvas.width - cw) > 3 || Math.abs(canvas.height - ch) > 3) renderer.setSize(cw, ch, false); } /* a phone's canvas keeps its size when only the sharpness changes */ camera.aspect = w / h; camera.updateProjectionMatrix(); lens.size(W, H); snapCam = true; if (paused) draw(); }
addEventListener('resize', resize); canvas.addEventListener('webglcontextlost', () => { save(); hint('The picture was lost. Reload to carry on from here.', 60); }); if (isTouch) grass = .5;
function density() { const hi = clamp((230 - P.alt || 0) / 110); grassNear.geometry.instanceCount = Math.round(grassNear.userData.max * grass * (P.alt < 90 || cine ? 1 : .0)); grassFar.geometry.instanceCount = Math.round(grassFar.userData.max * grass * Math.max(hi, cine ? 1 : 0)); flowers.geometry.instanceCount = Math.round(flowers.userData.max * grass * (P.alt < 150 || cine ? 1 : 0)); }
/* ===== pace: how finely the picture is drawn, so that flight stays even =====
   each level: sharpness, share of the grass, brushwork. Level 0 is the full picture. Grass thins or fills in slowly.
   Sharpness means remaking the picture's buffers, so it waits for a cut, a rest or a stretch of calm flight. */
const LEVELS = [[1, 1, 1], [.86, 1, 1], [.79, .6, 1], [.68, .6, 1], [.60, .42, 1], [.60, .42, 0], [.49, .42, 0], [.42, .42, 0]];
const Q = { ms: [], t: 0, level: 0, want: 0, bad: 0, good: 0, since: 0, hold: 40, up: -1, mist: 0, floor: 0, keep: false, near: false };
const grassFull = grass; let grassTo = grass;
function setLevel(n) { const [s, g, p] = LEVELS[Q.level = n]; scale = s; grassTo = grassFull * g; paintOn = p; }
function measure(ms) {
  if (TEST || document.hidden || ms > 400 || vis.fade < .9 || (S.stage === 'title' && filmWarmed < FILMWARM.length)) return;
  grass += (grassTo - grass) * (1 - Math.exp(-ms / 1400)); Q.ms.push(ms); Q.t += ms; if (!cine && (crossing() || S.skim > .3)) Q.near = true; Q.since += ms / 1000;
  if (Q.ms.length >= 30 && Q.t > 700) judge(Q.ms);
  if (Q.want !== Q.level) paceTo(Q.want);
}
function judge(ms) {
  // the two longest frames are left out: one hiccup is not a slow picture, and drawing less would not cure it
  const n = ms.length - 2, a = ms.sort((x, y) => x - y).slice(0, n).reduce((x, y) => x + y) / n, s = Q.t / 1000, one = BEAT.half ? BEAT.tick * 2 : BEAT.tick, late = one > 12 && one < 18 ? ms.filter(x => x > one * 1.5).length / ms.length : 0, near = Q.near; Q.ms = []; Q.t = 0; Q.near = false;
  // the average can look fine while every tenth picture comes late, and that is what the hand feels
  const slow = a > 20.5 || late > .08;
  // the mist is the heaviest thing to draw, but a crossing is over before it can be answered. So stutters there are counted up, and the
  // answer comes in the next calm air and lasts for this visit
  if (near && slow && ++Q.mist >= 3 && Q.want === Q.level && Q.level < 3) { Q.mist = 0; Q.keep = true; Q.want = Q.floor = Q.level + 1; Q.wait = 0; Q.good = 0; grassTo = grassFull * LEVELS[Q.want][1]; return; }
  if (slow) {
    Q.good = 0; Q.bad += a > 28 ? 2 : 1; Q.late = a > 28;
    if (Q.bad >= 4 && Q.want === Q.level && Q.level < LEVELS.length - 1) { Q.bad = 0; if (Q.up >= 0 && Q.since < 25) Q.hold = Math.min(640, Q.hold * 4); /* the finer picture was too much, so leave it longer before trying again */ Q.up = -1; Q.want = Q.level + 1; Q.wait = 0; grassTo = grassFull * LEVELS[Q.want][1]; }
  } else {
    Q.bad = 0; if (Q.want > Q.level && !Q.keep) { Q.want = Q.level; grassTo = grassFull * LEVELS[Q.level][1]; } // it passed before anything had to change
    if (a < 18.5 && late < .03) Q.good += s; else Q.good = 0;
    if (Q.good > Q.hold && Q.want === Q.level && Q.level > Q.floor) { Q.good = 0; Q.want = Q.level - 1; Q.wait = 0; }
  }
}
// calm flight: nearly straight, no gust, and never while crossing the mist
const crossing = () => S.wet > .04 || S.cloudCling > .04 || (U.uCamMist.value > .02 && U.uCamMist.value < .98);
const calmAir = () => !cine && !crossing() && Math.abs(P.turn || 0) < .12 && !input.gust && Math.abs(P.roll) < .15;
function paceTo(n) {
  const down = n > Q.level; Q.wait = (Q.wait || 0) + 1;
  if (!(paceCut || R.ph === 'sit' || S.stage === 'title' || (Q.wait > 20 && calmAir()) || (down && Q.late && Q.wait > 240 && !cine && !crossing()))) return; // badly slow for some seconds: do not wait any longer
  Q.keep = false; Q.up = down ? -1 : n; Q.since = 0; Q.bad = 0; Q.ms = []; Q.t = 0; setLevel(n); const s = snapCam; resize(); snapCam = s; try { localStorage.setItem('wind-pace', n); } catch { }
}
let paceCut = false; const _cam2 = cam, _pp = new V3(), _pd = new V3(), _pe = new V3();
cam = function (dt) { _pp.copy(camera.position); camera.getWorldDirection(_pd); _cam2(dt); paceCut = camera.position.distanceToSquared(_pp) > 400 || camera.getWorldDirection(_pe).dot(_pd) < .966; }; // the view jumped: a new shot
{ let n = 0; try { n = clamp(Math.floor(+localStorage.getItem('wind-pace') || 0), 0, 4); } catch { } setLevel(n); Q.want = n; grass = grassTo; }
function draw() { density(); const q = isTouch ? .8 : 1.1; updateChunks(q); updateTrees(q); lens.render(S.t); }
moodName = 'first'; updateMood(0, true); resize(); renderer.setRenderTarget(null); renderer.compile(scene, camera); cloth.forEach(([r]) => r.reset(P.p)); wake.forEach(([r]) => r.reset(P.p));
let last = 0, held = false;
function holdSim() { held = true; save(); letGo(); sound.pause(true); last = performance.now(); }
function releaseSim() { last = performance.now(); held = false; sound.pause(paused || document.hidden); }
/* ===== an even beat. A 120 Hz screen gives each picture 8 ms. When too many miss that, frames last one tick, then two, then one,
   which the eye reads as chop. Then every second tick is used instead: 60 even pictures a second, each with twice the time. */
const BEAT = { was: 0, raw: [], n: 0, late: 0, half: false, tick: 16.7, bad: 0, owed: 0 };
function beat(now) { // true: let this tick go by
  const ms = now - BEAT.was; BEAT.was = now; if (document.hidden || paused || held || ms > 400) { BEAT.raw = []; BEAT.n = BEAT.late = 0; return false; }
  if (BEAT.raw.push(ms) >= 60) { const r = BEAT.raw.sort((a, b) => a - b), one = r.filter(x => x <= r[12] * 1.3); BEAT.tick = clamp(one.reduce((a, b) => a + b) / one.length, 4, 34); BEAT.raw = []; } // how often this screen can change
  if (BEAT.half && BEAT.tick < 9.5) return now - last < BEAT.tick * 1.6;
  if (S.stage === 'title' || vis.fade < .9) return false;
  BEAT.n++; if (ms > BEAT.tick * 1.6) BEAT.late++;
  if (BEAT.n >= 120) { BEAT.bad = BEAT.tick < 9.5 && BEAT.late > 12 ? BEAT.bad + 1 : 0; BEAT.n = BEAT.late = 0; if (BEAT.bad >= 2) BEAT.half = true; }
  return false;
}
// how far to move the world for this picture: whole ticks of the screen. The browser's stamps wobble a little and that wobble is taken out,
// but a picture that really came two ticks late moves two ticks' worth, or everything would hang and then crawl
function stride(ms) {
  const n = Math.max(1, Math.round(ms / BEAT.tick)), near = Math.abs(ms - n * BEAT.tick) < Math.min(3, BEAT.tick * .3), go = near ? n * BEAT.tick : ms;
  BEAT.owed = clamp(BEAT.owed + ms - go, -8, 8); const pay = clamp(BEAT.owed, -.4, .4); BEAT.owed -= pay; return go + pay;
}
function frame(now) { requestAnimationFrame(frame); if (beat(now)) return; const ms = now - last; last = now; if (document.hidden || paused || held) return; const d = Math.min(.05, Math.max(.001, stride(ms) / 1000)), late = Math.min(.5, ms / 1000) - d; if (late > 0) { sayT -= late; if (hintT > .1) hintT = Math.max(.1, hintT - late); } step(d); measure(ms); clockFrame(ms); draw(); }
setInterval(keepAwake, 1500); document.addEventListener('visibilitychange', () => { keepAwake(); if (document.hidden) holdSim(); else releaseSim(); }); addEventListener('pagehide', save); setInterval(() => { if (!TEST) save(); }, 15000);
window.claude?.hot?.snapshot?.(() => (STAGES[S.stage] ? snapshot() : null));
if (TEST) { window.G = { sense: lens.sense, craftU, U, camera, BEAT, beat, stride, Q, judge, paceTo, setLevel, get scale() { return scale; }, get grass() { return grass; }, SEEN, AWAKE, keepAwake, BELLS, REEDS, HUTS, SPIRES, RIDE, BOATS, WHARF, FEST, CITY, groundAt, THINGS, AFFIRM, touch, spread, moonFull, nextLight, restoreSpread, saveSpread, DAYLEN, MOODS, pause, get paused() { return paused; }, get last() { return last; }, get held() { return held; }, HUSH, STAIR, TOWN, stairV, get invert() { return invert; }, teach, setInvert, cam: camera, snapshot, CITY, renderer, shotCam(e, l) { camera.position.copy(e); camera.up.set(0, 1, 0); camera.lookAt(l); camera.updateMatrixWorld(); draw(); }, yardScene, towerScene, RESTS, R, W, FOLK, YARD, startRest, endRest, startWalk, grow, snapMood: () => updateMood(0, true), G2, L, finishLesson, replayFirstFlight, JOURNAL, get mossa() { return mossa; }, SECRETS, RIVERS, S, P, U, vis, input, step, draw, go, begin, restore, STAGES, get cine() { return cine; }, bloomPct, skip, heightAt, BEASTS, moodWord, setMood, sound, MILLS, valleyBreeze, craft, puffs, info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls }), run(n, dt = 1 / 30) { for (let i = 0; i < n; i++) step(dt); draw(); } }; }
step(.016); draw(); body.classList.remove('loading'); body.classList.add('title');
if (!TEST) requestAnimationFrame(t => { last = t; frame(t); }); else vis.fade = 1;
window.__ready = true;
