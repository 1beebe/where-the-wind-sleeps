/* ===== music and wind, played live ===== */
const sound = (() => {
  let ac, master, muf, mufT = 0, wet, dry, windG, windF, windF2, on = true, layer = 0, next = 0, step = 0, padG, started = false, rainG, deepG, breathG, breathF, hush = 0, lite = false, upT = 0;
  // D lydian colours: four slow chords, voices given as midi notes
  const CH = [[38, 57, 61, 64, 66], [37, 57, 61, 64, 68], [35, 57, 59, 62, 66], [43, 55, 59, 61, 66], [40, 55, 59, 62, 66], [45, 57, 59, 62, 64]], ORDER = [0, 1, 2, 3, 0, 4, 3, 5];
  const SC = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86], f = m => 440 * Math.pow(2, (m - 69) / 12), BEAT = .62;
  const TUNE = [[0, 78, 3], [3, 76, 1], [4, 74, 2], [6, 69, 2], [8, 71, 3], [11, 74, 1], [12, 76, 4], [16, 81, 3], [19, 78, 1], [20, 76, 2], [22, 74, 2], [24, 71, 2], [26, 73, 2], [28, 69, 4]];
  function init() {
    if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC({ latencyHint: 'playback' }); lite = matchMedia('(pointer:coarse)').matches; master = ac.createGain(); master.gain.value = 0; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 12; cp.attack.value = .004; cp.release.value = .3; muf = ac.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 18000; muf.Q.value = .3; master.connect(muf).connect(cp).connect(ac.destination);
    const chs = lite ? 1 : 2, len = ac.sampleRate * (lite ? 1.7 : 3) | 0, ir = ac.createBuffer(chs, len, ac.sampleRate); for (let c = 0; c < chs; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.6 - .5 * t); d[i] = lp * Math.pow(1 - t, 2.6); } }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .9; wet.connect(cv).connect(master); dry = ac.createGain(); dry.gain.value = .8; dry.connect(master);
    const nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), nd = nb.getChannelData(0); let b = 0; for (let i = 0; i < nd.length; i++) { b = .97 * b + .03 * (Math.random() * 2 - 1); nd[i] = b * 6 + (Math.random() * 2 - 1) * .12; } for (let i = 0; i < 4000; i++) { const t = i / 4000; nd[i] = nd[i] * t + nd[nd.length - 4000 + i] * (1 - t); }
    const mk = (fr, q, rate) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.loopEnd = 4 - 4000 / ac.sampleRate; s.playbackRate.value = rate; const F = ac.createBiquadFilter(); F.type = 'bandpass'; F.frequency.value = fr; F.Q.value = q; s.connect(F); s.start(); return F; };
    windF = mk(300, .6, 1); windF2 = mk(900, 3.5, .83); windG = ac.createGain(); windG.gain.value = 0; const w2 = ac.createGain(); w2.gain.value = .22; windF.connect(windG); windF2.connect(w2).connect(windG); windG.connect(master);
    const rf = mk(4200, .4, 1.3); rainG = ac.createGain(); rainG.gain.value = 0; rf.connect(rainG).connect(master);
    deepG = ac.createGain(); deepG.gain.value = 0; const lpD = ac.createBiquadFilter(); lpD.type = 'lowpass'; lpD.frequency.value = 340; for (const [m, d, v] of [[33, -6, .5], [33, 7, .5], [40, 3, .28], [45.12, 0, .16]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f(m); o.detune.value = d; g.gain.value = v; o.connect(g).connect(lpD); o.start(); } lpD.connect(deepG); deepG.connect(master); deepG.connect(wet); // something large, under everything
    breathF = mk(240, 1.1, .6); breathG = ac.createGain(); breathG.gain.value = 0; breathF.connect(breathG); breathG.connect(master); breathG.connect(wet);
    padG = ac.createGain(); padG.gain.value = .9; padG.connect(dry); padG.connect(wet); next = ac.currentTime + .2;
  }
  function tone(m, t, dur, vol, type = 'sine', a = .01, dest = null, cut = 0, det = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f(m); o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + Math.max(a, dur * .5), dur * .28); let n = o; if (cut) { const F = ac.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = cut; n.connect(F); n = F; } n.connect(g); g.connect(dest || dry); if (!dest) g.connect(wet); o.start(t); o.stop(t + Math.max(a, dur * .5) + dur * 1.25 + .1); o.onended = () => { g.disconnect(); n.disconnect(); }; return o; }
  function harp(m, t, v = .1) { tone(m, t, 1.5, v, 'triangle', .004); tone(m + 12, t, .7, v * .35, 'sine', .003); if (!lite) tone(m + 19.02, t, .25, v * .12, 'sine', .002); }
  function chime(m, t, v = .1, d = 1.9) { tone(m, t, d, v, 'sine', .003); tone(m + 12.02, t, d * .55, v * .3, 'sine', .002); if (!lite) tone(m + 17.6, t, d * .22, v * .14, 'sine', .002); } /* small brass tubes: a clear note, its octave, and a glint above */
  function flute(m, t, d, v) { const o = tone(m, t, d, v, 'sine', .12); tone(m, t, d, v * .22, 'triangle', .16); const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 4.8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(9, t + .6); l.connect(g).connect(o.detune); l.start(t); l.stop(t + d * 1.8 + .2); }
  function sched() {
    if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - 1) next = ac.currentTime + .1;
    while (next < ac.currentTime + 1.3) {
      const bar = Math.floor(step / 8), c = CH[ORDER[bar % 8]], b = step % 8, t = next;
      if (b === 0) { c.forEach((m, i) => { tone(m, t, BEAT * 8.5, i ? .034 : .085, i ? 'sawtooth' : 'triangle', 1.7, padG, i ? 620 + layer * 210 : 400, (i % 2 ? 5 : -5)); if (i && !lite) tone(m, t, BEAT * 8.5, .03, 'sine', 1.4, padG, 0, 3); }); if (layer >= 3) c.slice(2).forEach(m => tone(m + 12, t, BEAT * 8, .017, 'sawtooth', 2.2, padG, 1500, 7)); }
      if (layer >= 1 && Math.random() < .28 + layer * .13) { const pool = [c[1] + 12, c[2] + 12, c[3] + 12, c[4] + 12, c[2] + 24, c[4]]; harp(pool[(step * 5 + (Math.random() * 2 | 0)) % 6], t + Math.random() * .02, .045 + .012 * layer); }
      if (layer >= 2 && hush < .5) { const q = step % 64; if (q >= 32 || layer >= 4) for (const [s, m, d] of TUNE) if (s === q % 32) flute(m - (layer >= 4 && q < 32 ? 0 : 0), t, d * BEAT * .8, .042 + layer * .006); }
      if (layer >= 3 && (b === 0 || b === 3 || (b === 6 && bar % 2))) { const o = tone(c[0] - 0, t, .5, .16, 'sine', .005); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + .13); }
      step++; next += BEAT;
    }
  }
  let run = 0, lastPick = 0;
  return {
    get tap() { return { ac, master }; },
    start() { init(); if (!ac) return; ac.resume(); started = true; master.gain.setTargetAtTime(on ? .68 : 0, ac.currentTime, 1.2); },
    toggle() { on = !on; if (ac) master.gain.setTargetAtTime(on ? .68 : 0, ac.currentTime, .15); return on; },
    pause(p) { if (ac && started) p ? ac.suspend() : ac.resume(); },
    layer(n) { layer = n; }, get isOn() { return on; }, set isOn(v) { on = v; },
    update(sp, gust, mist, rain, dp = 0, br = 0) { if (!ac) return; const t = ac.currentTime; if (t >= upT && t < upT + .1) { sched(); return; } upT = t; const inh = Math.max(0, br); hush = dp; deepG.gain.setTargetAtTime(dp * dp * (.055 + .05 * inh), t, .5); breathG.gain.setTargetAtTime(dp * (.03 + .30 * inh * inh) * (.35 + dp * .65), t, .4); breathF.frequency.setTargetAtTime(170 + 210 * inh, t, .4); padG.gain.setTargetAtTime(.9 * (1 - dp * .55), t, 1.5); windG.gain.setTargetAtTime(.05 + sp * .30 + gust * .16, t, .25); windF.frequency.setTargetAtTime((190 + sp * 620 + gust * 260) * (1 - mist * .45), t, .3); windF2.frequency.setTargetAtTime(600 + sp * 900 + Math.sin(t * .7) * 160, t, .4); rainG.gain.setTargetAtTime(rain * .05, t, .6); sched(); },
    muffle(k) { if (!ac || Math.abs(k - mufT) < .04) return; mufT = k; muf.frequency.setTargetAtTime(18000 * Math.pow(.045, k), ac.currentTime, k ? .12 : .05); }, // inside a cloud
    // each light is a small high chime, stepping up. Every fourth in a row rings the whole set
    pick(n = 1) { if (!ac) return; const t = ac.currentTime, set = [81, 85, 88, 93], k = (n - 1) % 4; if (k < 3) { chime(set[k], t, .13); lastPick = t; return; } const up = n % 8 === 0 ? [83, 86, 90, 95, 98] : [81, 85, 88, 93, 97]; up.forEach((m, i) => chime(m, t + i * .075, .125 - i * .012, 2.8)); lastPick = t; },
    chime(n = 5) { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < n; i++) chime([81, 83, 85, 88, 90, 93][(i * 5 + (Math.random() * 3 | 0)) % 6], t + i * .13 + Math.random() * .1, .06); },
    note(i) { if (!ac) return; const t = ac.currentTime, m = [66, 69, 71, 74, 78, 81][i % 6]; harp(m, t, .2); harp(m + 12, t + .12, .13); harp(m + 16, t + .24, .08); flute(m, t + .05, 1.4, .07); },
    chirp() { if (!ac) return; const t = ac.currentTime, b = 2100 + Math.random() * 1500, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), s = t + i * (.11 + Math.random() * .05); o.type = 'sine'; o.frequency.setValueAtTime(b * (1 + Math.random() * .2), s); o.frequency.exponentialRampToValueAtTime(b * (.75 + Math.random() * .6), s + .08); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.022, s + .015); g.gain.exponentialRampToValueAtTime(.0004, s + .1); o.connect(g); g.connect(wet); g.connect(dry); o.start(s); o.stop(s + .12); } },
    chord() { if (!ac) return; const t = ac.currentTime; [50, 57, 62, 66, 69, 73, 76, 78, 81, 85].forEach((m, i) => harp(m, t + i * .11, .13)); },
    song(base = 45, vol = .22) { // a tideback's call: slow gliding tones
      if (!ac) return; const t = ac.currentTime; for (const [k, v, ty] of [[1, vol, 'sine'], [2.003, vol * .35, 'sine'], [3.01, vol * .12, 'triangle']]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; const F = f(base) * k; o.frequency.setValueAtTime(F * .75, t); o.frequency.exponentialRampToValueAtTime(F * 1.335, t + 1.3); o.frequency.setTargetAtTime(F, t + 1.5, .5); o.frequency.setTargetAtTime(F * 1.5, t + 2.9, .3); o.frequency.setTargetAtTime(F * 1.125, t + 3.9, .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .7); g.gain.setTargetAtTime(v * .7, t + 1.6, .5); g.gain.setTargetAtTime(0, t + 4, .7); o.connect(g); g.connect(dry); g.connect(wet); o.start(t); o.stop(t + 8); }
    },
    // the thing under the mist, answering: a slow slide down, felt more than heard
    deep(i = 0, vol = .25) { if (!ac) return; const t = ac.currentTime, b = [45, 43, 42, 38, 36, 40][i % 6]; for (const [k, v, ty] of [[1, vol, 'triangle'], [2.01, vol * .5, 'sine'], [3.02, vol * .24, 'sine'], [4.03, vol * .16, 'sine'], [6.02, vol * .07, 'sine'], [.5, vol * .7, 'sine']]) { const o = ac.createOscillator(), g = ac.createGain(), F = f(b) * k; o.type = ty; o.frequency.setValueAtTime(F * 1.06, t); o.frequency.setTargetAtTime(F * .84, t + 1.2, 1.3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.3); g.gain.setTargetAtTime(0, t + 2.6, 1.1); o.connect(g); g.connect(dry); g.connect(wet); o.start(t); o.stop(t + 9); } },
    toll(v) { if (!ac) return; const t = ac.currentTime; tone(45, t, 4.2, .11 * v, 'sine', .004); tone(57.1, t, 2.8, .07 * v, 'triangle', .004); tone(60.2, t, 2, .03 * v, 'sine', .003); tone(69.4, t, 1.1, .022 * v, 'sine', .002); }, /* the one low bell */
    bells() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 26; i++) { const m = [50, 57, 58, 62, 64, 69][(i * 5 + (Math.random() * 3 | 0)) % 6], s = t + i * .27 + Math.random() * .08; tone(m, s, 1.6, .07, 'triangle', .004); tone(m + 15.3, s, .9, .035, 'sine', .003); if (!lite) tone(m + 24.2, s, .5, .02, 'sine', .002); } },
    breathe() { if (!ac) return; const t = ac.currentTime; windG.gain.cancelScheduledValues(t); windG.gain.setTargetAtTime(.75, t, .5); windG.gain.setTargetAtTime(.3, t + 3, 1.2); },
    gust() { if (!ac) return; windG.gain.setValueAtTime(Math.min(.8, windG.gain.value + .28), ac.currentTime); }
  };
})();
