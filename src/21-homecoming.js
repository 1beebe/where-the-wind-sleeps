/* ===== the wind goes home: one long breath, seen from inside the wind ===== */
const RIDE = (() => { // [second of the scene, x, y, z]
  const Y = YARD.h, T = TOWER.y, st = u => [STAIR.x + u, STAIR.rise(u) + 5.4, STAIR.z + stairV(u)];
  const K = [[25, -70, 96, -170], [28, -30, 92, -400], [30.5, 60, 108, -590], [32.6, 112, Y + 22, -672], [34.4, 93, Y + 12, -703], [35.8, 60, Y + 9, -724], [37.2, 38, T - 24, -716], [38.6, 24, T + 1, -735], [40, -4, T + 4, -748], [41.6, -46, T + 2, -730], [43.4, -58, T - 22, -650],
    [45.6, 60, 142, -560], [47.4, 230, 112, -400], [49, 410, 80, -305], [50.3, 497, 57, -207], [51.5, 590, 48, -105], [52.6, 644, 54, 20], [53.7, 650, 60, 130], [54.8, 640, 68, 240], [56.2, 540, 84, 400], [57.8, 446, 48, 560], [59.2, 418, 14, 660], [60.6, 436, 8, 716],
    [62.4, 474, 7, 729], [64, 512, 7.6, 734], [65.2, 537, 8.6, 743], [66.2, ...st(26)], [67.3, ...st(42)], [68.4, ...st(58)], [69.5, ...st(74)], [70.5, 618, STAIR.rise(86) + 11, STAIR.z + stairV(86)], [71.5, 645, 76, 720], [72.4, 645, 78, 680], [73.4, 608, 78, 645], [74.6, 560, 67, 662], [75.8, 528, 54, 722], [77.1, 500, 43, 800], [78.6, 462, 46, 872]];
  const END = { x: 330, y: 80, z: 700, yaw: -2.66, t: 85 }, fx = Math.sin(END.yaw), fz = Math.cos(END.yaw), D = innerWidth < innerHeight ? 25 : 17; K.push([80.4, END.x - fx * 122, 74, END.z - fz * 122], [END.t, END.x - fx * D, END.y + 5.6, END.z - fz * D]);
  const c = new THREE.CatmullRomCurve3(K.map(q => new V3(q[1], q[2], q[3])), false, 'centripetal'); c.arcLengthDivisions = 1400; const L = c.getLengths(), n = K.length, at = K.map((_, i) => L[Math.round(i / (n - 1) * 1400)]), len = at[n - 1];
  // speed eased through every mark, so the wind swells and slackens and never jerks
  const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((at[i + 1] - at[i]) / (K[i + 1][0] - K[i][0])); m[0] = d[0]; m[n - 1] = 34; for (let i = 1; i < n - 1; i++) m[i] = 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  const dist = t => { t = clamp(t, K[0][0], END.t); let i = 0; while (i < n - 2 && K[i + 1][0] < t) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * at[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * at[i + 1] + (u3 - u2) * h * m[i + 1]; };
  const at3 = (s, v) => c.getPointAt(clamp(s / len), v), t0 = K[0][0];
  /* the whole camera move is worked out once, ahead of time, then smoothed like a hand on a heavy camera:
     place, aim and bank are blurred over neighboring moments, so nothing can snap however close a thing goes by */
  const HZ = 20; let B = null; // n x [x, y, z, yaw, pitch, roll]
  const blur = (a, k, sec) => { const r = Math.ceil(sec * 3 * HZ), n = a.length, w = [], o = new Float32Array(n); let W = 0; for (let i = -r; i <= r; i++) { const g = Math.exp(-.5 * (i / HZ / sec) ** 2); w.push(g); W += g; } for (let i = 0; i < n; i++) { let q = 0; for (let j = -r; j <= r; j++) { const m = i + j; q += w[j + r] * (m < 0 ? 2 * a[0] - a[Math.min(n - 1, -m)] : m >= n ? 2 * a[n - 1] - a[Math.max(0, 2 * n - 2 - m)] : a[m]); } o[i] = q / W; } return o; };
  const sm = blur(Float32Array.from({ length: Math.round((END.t - t0) * HZ) + 1 }, (_, i) => dist(t0 + i / HZ)), 1, .55), lin = (a, t) => { const x = clamp((t - t0) * HZ, 0, a.length - 1.001), i = x | 0; return a[i] + (a[i + 1] - a[i]) * (x - i); };
  /* a smooth curve through the kept moments, so there is no corner between one and the next */
  const cub = (a, t) => { const n = a.length, x = clamp((t - t0) * HZ, 0, n - 1.001), i = x | 0, f = x - i, p1 = a[i], p2 = a[i + 1], p0 = i ? a[i - 1] : 2 * p1 - p2, p3 = i + 2 < n ? a[i + 2] : 2 * p2 - p1; return p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); };
  const run = t => cub(sm, t);
  // what is worth turning toward on the way: [from, full, still full, gone, how much, where]
  const SEE = () => [[35, 36.4, 38, 39.6, .85, [TOWER.x, TOWER.y + 3, TOWER.z]], [58.8, 60.4, 61.6, 63.4, .5, [484, 7, WHARF.z]], [70.8, 72.2, 73.4, 75, .55, [590, 60, 678]], [75, 76.6, 77.4, 79.2, .8, [448, 3, 860]]];
  function bake() {
    const n = sm.length, X = [0, 1, 2, 3, 4].map(() => new Float32Array(n)), p = new V3(), q = new V3(), g = new V3(), see = SEE(), tall = camera.aspect < 1, fx = Math.sin(END.yaw), fz = Math.cos(END.yaw), land = new V3(END.x + fx * 34, END.y + (tall ? 8.6 : 3.6), END.z + fz * 34);
    for (let i = 0; i < n; i++) { at3(sm[i], p); X[0][i] = p.x; X[1][i] = p.y; X[2][i] = p.z; } for (let k = 0; k < 3; k++) X[k] = blur(X[k], 1, .22);
    for (let i = 0; i < n; i++) {
      const t = t0 + i / HZ, v = clamp((lin(sm, t + .1) - lin(sm, t - .1)) / .2, 8, 170); p.set(X[0][i], X[1][i], X[2][i]); at3(sm[i] + 14 + v * .34, q); q.sub(p); if (t > 79 || q.lengthSq() < 60) q.set(fx, 0, fz); q.normalize();
      for (const [a, b, c1, d1, w, at] of see) { const k = w * smooth(a, b, t) * smooth(d1, c1, t); if (k > 0) q.lerp(g.set(...at).sub(p).normalize(), k).normalize(); }
      const k = smooth(78.4, 81.6, t); if (k) q.lerp(g.copy(land).sub(p).normalize(), k).normalize();
      let y = Math.atan2(q.x, q.z); if (i) { const o = X[3][i - 1]; y = o + Math.atan2(Math.sin(y - o), Math.cos(y - o)); } X[3][i] = y; X[4][i] = Math.asin(clamp(q.y, -1, 1));
    }
    X[3] = blur(X[3], 1, .62); X[4] = blur(X[4], 1, .55); X[5] = blur(X[3].map((y, i) => clamp(-(X[3][Math.min(n - 1, i + 2)] - X[3][Math.max(0, i - 2)]) * HZ / 4 * .30, -.30, .30) * smooth(82, 79, t0 + i / HZ)), 1, .5); B = X; B.tall = tall;
  }
  /* the scene's own clock slows where there is most to see: among the bells, the reedspires, and round the mill */
  const rate = t => 1 - .30 * smooth(35, 37, t) * smooth(43, 41, t) - .42 * smooth(47, 49.5, t) * smooth(58, 55.5, t) - .30 * smooth(70, 71.5, t) * smooth(78, 76, t);
  return { END, len, t0, dist: run, rate, at: at3, eye(t, pos, look) { if (!B || B.tall !== camera.aspect < 1) bake(); pos.set(cub(B[0], t), cub(B[1], t), cub(B[2], t)); const y = cub(B[3], t), a = cub(B[4], t), c = Math.cos(a) * 60; look.set(pos.x + Math.sin(y) * c, pos.y + Math.sin(a) * 60, pos.z + Math.cos(y) * c); return cub(B[5], t); } };
})();
const gusts = [1, 2, 3].map(i => new Ribbon(46, .15, new V3(1, .97, .86), new V3(.72, .96, .94), { light: true, rate: .035, sd: i % 2 ? 1 : -1 })); gusts.forEach(r => { r.fat = .5; r.mesh.visible = false; });
const _r1 = new V3(), _r2 = new V3(), _r3 = new V3(), _r4 = new V3(); let ridePol = 0;
const riding = () => S.stage === 'great' && !!cine && S.gt >= RIDE.t0;
/* where the camera is, and where the front of the wind is just ahead of it. Everything that already answers to a passing craft answers to that */
function ride(t, dt, pos, look) {
  const E = RIDE.END, still = CALM && (t < 32 || (t > 43 && t < 57.5)), T = !still ? t : t < 32 ? 32 - (32 - t) * .1 : 57.5 - (57.5 - t) * .05; if (still !== S.rideStill) { S.rideStill = still; cine.cut = true; } // for anyone who asked for less motion, the long rushes become quiet shots
  const s = RIDE.dist(T), v = clamp((RIDE.dist(T + .15) - RIDE.dist(T - .15)) / .3, 8, 170), landing = smooth(78.6, 82.6, t), bank = RIDE.eye(T, pos, look);
  cine.hard = true; cine.roll = CALM ? 0 : bank; cine.fov = camera.aspect < 1 ? lerp(72 + smooth(30, 130, v) * 9, 76, landing) : lerp(56 + smooth(30, 130, v) * 13, 62, landing);
  U.uWisp.value = t < 78.6 ? 1 : 0; if (t < 78.6) { P.yaw = Math.atan2(_r2.x, _r2.z); RIDE.at(s + 9 + v * .14, _r3); RIDE.at(s + 14 + v * .16, _r2).sub(_r3); P.yaw = Math.atan2(_r2.x, _r2.z); P.p.copy(_r3); P.sp = Math.max(36, v); fwd.copy(_r2).normalize(); P.gust = 1; }
  else { if (!S.caught) { S.caught = 1; P.kick = 0; } P.yaw = E.yaw; P.gust = 0; P.sp = lerp(22, 34, smooth(81, 85, t)); P.pitch = .05 * Math.sin(t * .8); P.roll = Math.sin(t * .9) * .07; const back = (E.t - t) * 12; P.p.set(E.x - Math.sin(E.yaw) * back, E.y + Math.sin(t * 1.1) * .5 - back * .05, E.z - Math.cos(E.yaw) * back); fwd.set(Math.sin(E.yaw), 0, Math.cos(E.yaw)); if (t > 82.4) first('caught', () => { P.kick = .9; sound.gust(); vis.white = .06; }); }
  // what you can see of the wind itself: three pale threads winding ahead, and a little pollen
  const on = t < 79 && !still; right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); gusts.forEach((r, i) => { const q = t * (1.5 + i * .23) + i * 2.1, R = 4.5 + 2.4 * Math.sin(t * .7 + i * 1.7); RIDE.at(s + 26 + v * .30 + i * 9, _r4); _r4.addScaledVector(right, Math.cos(q) * R); _r4.y += Math.sin(q) * R * .6 + .6; _r4.y = Math.max(_r4.y, groundAt(_r4.x, _r4.z) + 1); if (cine.cut || !r.at) { r.at = (r.at || new V3()).copy(_r4); r.reset(_r4); } else _r4.copy(r.at.lerp(_r4, 1 - Math.exp(-dt * 2))); /* eased, so a thread never kinks where the way bends */ r.u.uO.value = damp(r.u.uO.value, on ? .6 : 0, 2, dt); r.mesh.visible = r.u.uO.value > .02; if (r.mesh.visible) r.update(_r4, fwd, dt, S.t); });
  ridePol += on ? dt * 7 : 0; while (ridePol > 1 && sparks.length < 200) { ridePol--; const w = 14 + v * .5; sparks.push({ p: new V3(P.p.x + fwd.x * w + (Math.random() - .5) * 34, P.p.y + (Math.random() - .5) * 13, P.p.z + fwd.z * w + (Math.random() - .5) * 34), v: new V3(fwd.x * v * .35, 1 + Math.random() * 2, fwd.z * v * .35), c: [1, .86, .5], t: 0, l: 1.6 + Math.random(), s: .55 }); }
}
/* what the wind sets going as it passes */
function homecoming(t, dt) {
  const at = (k, s, f) => { if (t > s) first('ride-' + k, f); };
  at('go', 24.8, () => { sound.breathe(); sound.song(33, .16); }); at('y', 34, () => { sound.gust(); sound.chime(5); }); at('t', 35.4, () => { sound.bells(); sayNow('They are taking the bells down.', 'No. They are tuning them, to her.'); }); for (const [k, s, p] of [['k1', 35.7, 1], ['k2', 37.3, .5]]) at(k, s, () => { for (const b of BELLS) if (b.y > TOWER.y && Math.hypot(b.x - TOWER.x, b.z - TOWER.z) < 12) { b.va += fwd.x * b.give * b.w * p * .95; b.vb += fwd.z * b.give * b.w * p * .95; } }); /* the first of the wind reaches the belfry a little ahead of us */ at('r', 47, () => sound.gust());
  at('w', 60.4, () => { sound.gust(); sound.chime(7); }); at('w2', 61, () => sayNow('Look. The boats.')); at('w3', 63.6, () => sound.chord()); at('s', 66, () => sound.gust()); at('m', 71.6, () => { sound.gust(); sound.chime(4); }); at('b', 74.8, () => sound.chord()); at('g3', 77, () => sayNow('You can let that small breeze out of your sails now. It knows the way home.'));
  if (t > RIDE.t0 && t < 79 && (S.rideG = (S.rideG || 0) - dt) <= 0) { S.rideG = .3; grow(P.p.x, P.p.z, 74, 2.4); } // the land wakes along the whole length of it
}
function rideOver() { gusts.forEach(r => { r.mesh.visible = false; r.u.uO.value = 0; }); U.uWisp.value = 0; for (const b of BOATS) b.hit = 1; }
/* the wind has no wings: the craft is out of sight until it is caught up with */
function showCraft() { const v = !(riding() && S.gt < 78.6); if (craft.visible !== v) { craft.visible = v; for (const [r] of cloth) { r.mesh.visible = v; } if (v) for (const [r, o] of [...cloth, ...wake]) { craft.position.copy(P.p); craft.rotation.set(-P.pitch, P.yaw, P.roll); craft.updateMatrixWorld(); r.reset(craft.localToWorld(_r4.copy(o))); } } if (!v) for (const [r] of wake) r.mesh.visible = false; }

/* ===== the lantern festival: every full moon, theirs or yours, the villagers let paper lanterns go ===== */
const realFull = () => { if (QS.has('fullmoon')) return true; const p = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return Math.abs(p - .5) * 29.53 < 1.1; }; // the moon outside the player's own window
const FEST = { on: false, t: 0, a: 0, n: isTouch ? 100 : 170 };
{
  const n = FEST.n, r = rng(2828), A = new Float32Array(n * 4), B = new Float32Array(n * 2), P0 = new Float32Array(n * 3); let i = 0; const put = (x, y, z) => { if (i >= n) return; A.set([x, y, z, 1 + r() * 46], i * 4); B.set([r(), r()], i * 2); P0.set([x, y, z], i * 3); i++; };
  while (i < n) { const k = r(); if (k < .30) put(STAIR.x + 1 + r() * 11, 4, STAIR.z - 34 + r() * 68); else if (k < .44) put(STAIR.x - 4 - r() * 60, 4, WHARF.z + (r() - .5) * 3); else if (k < .58) { const u = 16 + r() * 72; put(STAIR.x + u, STAIR.rise(u) + 9, STAIR.z + stairV(u) + (r() - .5) * 4); } else if (k < .72) { const b = BOATS[(r() * 9) | 0], q = b.lp(r() * TAU); put(q[0], 3, q[1]); } else { const h = HUTS[(r() * HUTS.length) | 0], a = r() * TAU, x = h[0] + Math.cos(a) * (h[2] + 2), z = h[1] + Math.sin(a) * (h[2] + 2); put(x, heightAt(x, z) + 2.5, z); } }
  const u = { uFt: { value: -1 }, uFa: { value: 0 }, uPx: glows.u.uPx }, RISE = `float age=uFt-iA.w;float up=max(age,0.);float gr=smoothstep(0.,3.,age)*smoothstep(74.,60.,age)*uFa;vec3 c0=iA.xyz+vec3(.55,0.,-.83)*up*(.35+.35*iB.x)+vec3(sin(up*.35+iB.y*20.)*2.2,up*(1.9+1.1*iB.y)*smoothstep(-1.,7.,up),cos(up*.3+iB.x*20.)*2.2);`;
  const lan = new THREE.InstancedBufferGeometry(), base = new THREE.LatheGeometry([[.50, 0], [.62, .12], [.86, .95], [.84, 1.45], [.5, 1.82], [.02, 1.95]].map(q => new THREE.Vector2(...q)), 9); lan.index = base.index; lan.attributes.position = base.attributes.position; lan.attributes.normal = base.attributes.normal; lan.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); lan.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 2)); lan.instanceCount = n;
  FEST.m = new THREE.Mesh(lan, mat({ side: 2, nofog: true, uniforms: u, vd: 'attribute vec4 iA;attribute vec2 iB;uniform float uFt,uFa;varying float vY;varying float vS;', fd: 'varying float vY;varying float vS;', v1: RISE + 'vY=p.y/1.95;vS=iB.x;float tw=sin(up*.8+iB.y*9.)*.10;wp=c0+(p*1.25+vec3(tw*p.y,0.,tw*p.y*.6))*gr;', f: 'vec3 hue=vS<.55?vec3(1.,.66,.30):vS<.85?vec3(1.,.50,.36):vec3(1.,.82,.56);col=hue*mix(1.35,.52,smoothstep(0.,.95,vY))+vec3(.35,.22,.08)*smoothstep(.35,0.,vY);' }));
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(P0, 3)); hg.setAttribute('iA', new THREE.BufferAttribute(A, 4)); hg.setAttribute('iB', new THREE.BufferAttribute(B, 2));
  FEST.h = new THREE.Points(hg, mat({ transparent: true, add: true, nofog: true, uniforms: u, vd: 'attribute vec4 iA;attribute vec2 iB;uniform float uFt,uFa,uPx;varying float vG;', fd: 'varying float vG;', v0: 'n=vec3(0.,1.,0.);', v1: RISE + 'vG=gr*(.86+.14*sin(uTime*3.+iB.x*40.));wp=c0+vec3(0.,1.,0.);', v2: 'gl_PointSize=clamp((8.+gl_Position.w*.012)*uPx/gl_Position.w,3.,150.);', f: 'float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;col=vec3(1.,.58,.24)*pow(1.-r,2.4)*.62*vG;al=1.;' }));
  for (const o of [FEST.m, FEST.h]) { o.frustumCulled = false; o.visible = false; scene.add(o); } FEST.h.renderOrder = 9; FEST.u = u;
}
function festival(dt) {
  const u = S.clock / DAYLEN, full = S.stage === 'free' && S.done && moonFull() > .98, on = full && u > .79 && u < .99; if (on && !FEST.on) FEST.t = Math.max(0, (u - .79) * DAYLEN - 1); FEST.on = on; FEST.t += dt; FEST.a = damp(FEST.a, on && u < .975 ? 1 : 0, .6, dt); FEST.u.uFt.value = FEST.t; FEST.u.uFa.value = FEST.a; FEST.m.visible = FEST.h.visible = FEST.a > .01;
  if (on && FEST.t > 6 && !cine) { if (S.fest !== S.day) { S.fest = S.day; sound.chord(); aside('fest', 'Full moon. They send up a light for everyone who is far from home.'); } }
  FEST.far = on && FEST.t < 50 && !cine && Math.min(Math.hypot(P.p.x - 500, P.p.z - 760), Math.hypot(P.p.x, P.p.z + 770)) > 330;
}
const FESTAT = new V3(500, 40, 760);

/* Most of the valley has never been drawn when the flight begins, and handing it all to the graphics chip on first sight is what makes a flight stutter.
   So while the picture is one still, dark eye, look once at each stretch of the way into a postage stamp nobody sees. */
const warmRT = new THREE.WebGLRenderTarget(32, 32), warmCam = new THREE.PerspectiveCamera(95, 1, .5, 6000); let warmed = 0;
function warmUp(t) {
  const N = 22; if (warmed >= N || t < 1.5 + warmed * .5) return; const T = RIDE.t0 + (RIDE.END.t - RIDE.t0) * warmed++ / (N - 1), h = []; RIDE.eye(T, _r1, _r2); warmCam.position.copy(_r1); warmCam.lookAt(_r2); warmCam.updateMatrixWorld();
  for (const o of [...gusts.map(r => r.mesh), ...BELLS.map(b => b.m), streaks]) { h.push([o, o.visible]); o.visible = true; }
  const old = renderer.getRenderTarget(); renderer.setRenderTarget(warmRT); renderer.render(scene, warmCam); renderer.setRenderTarget(old); for (const [o, v] of h) o.visible = v;
}
