/* ===== the screen stays on while there is something to watch =====
   A phone dims when nobody touches it, and the long scenes ask for no touch. Hold it awake during scenes and
   while someone is flying; let it sleep again when they pause, leave, or have plainly put it down. */
const AWAKE = { lock: null, vid: null, busy: false, at: performance.now(), no: false };
for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { AWAKE.at = performance.now(); }, { passive: true, capture: true });
/* where the page may not ask directly (inside another page, or an older browser): phones also stay on for a playing film, so play a blank one behind the picture */
function blankFilm(on) {
  if (!isTouch) return; if (!on) { if (AWAKE.vid) { AWAKE.vid.pause(); clearInterval(AWAKE.tick); AWAKE.tick = 0; } return; }
  try {
    if (!AWAKE.vid) { const c = document.createElement('canvas'), v = document.createElement('video'); c.width = c.height = 16; AWAKE.pen = c.getContext('2d'); v.muted = v.playsInline = true; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:fill;z-index:-1;pointer-events:none'; v.srcObject = c.captureStream(2); document.body.prepend(v); AWAKE.vid = v; }
    if (!AWAKE.tick) { let n = 0; AWAKE.tick = setInterval(() => { AWAKE.pen.fillStyle = n++ & 1 ? '#0b1f24' : '#0b1f25'; AWAKE.pen.fillRect(0, 0, 16, 16); }, 500); } if (AWAKE.vid.paused) AWAKE.vid.play().catch(() => { });
  } catch { }
}
async function keepAwake() {
  const want = !document.hidden && !paused && S.stage !== 'title' && (!!cine || performance.now() - AWAKE.at < 6e5); // ten minutes without a touch, outside a scene, means the phone was put down
  if (AWAKE.busy) return; if (!want) { if (AWAKE.lock) { const l = AWAKE.lock; AWAKE.lock = null; l.release().catch(() => { }); } blankFilm(false); return; }
  if (AWAKE.lock && !AWAKE.lock.released) return; if (AWAKE.no || !navigator.wakeLock) { blankFilm(true); return; }
  AWAKE.busy = true; try { AWAKE.lock = await navigator.wakeLock.request('screen'); } catch (e) { AWAKE.lock = null; if (!document.hidden) { AWAKE.fails = (AWAKE.fails || 0) + 1; if (AWAKE.fails > 1) AWAKE.no = true; blankFilm(true); } } AWAKE.busy = false;
}
