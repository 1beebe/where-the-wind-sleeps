/* ===== string lights: small warm bulbs over the steps, the harbor front and the jetty. Dim by day, lit at dusk, and still until there is a wind to swing them ===== */
const STRINGS = { bulbs: 0, u: { uPx: glows.u.uPx } };
{
  const X0 = STAIR.x, Z0 = STAIR.z, rise = STAIR.rise, g = new GB(), swing = [], P0 = [], S0 = [], r = rng(1226), iron = hex(0x3c4a50), cord = hex(0x4a4a48), shell = hex(0xffd08a), up = new V3(0, 1, 0);
  const bulb = new THREE.SphereGeometry(.17, 6, 5), wire = new THREE.CylinderGeometry(.03, .03, 1, 3), mark = (from, w, ph) => { while (swing.length < g.p.length / 3 * 2) swing.push(w, ph); };
  /* one strand from a to b, sagging in the middle, with a bulb about every 1.7 meters */
  const hang = (a, b, sag) => {
    const A = new V3(...a), B = new V3(...b), L = A.distanceTo(B), n = Math.max(4, Math.round(L / 1.7)), ph = r() * TAU, at = t => A.clone().lerp(B, t).add(new V3(0, -4 * sag * t * (1 - t), 0)), w = t => 4 * t * (1 - t) * Math.min(1, sag / 1.6);
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), m = p.clone().lerp(q, .5), t = new THREE.Matrix4().compose(m, new THREE.Quaternion().setFromUnitVectors(up, q.clone().sub(p).normalize()), new V3(1, p.distanceTo(q), 1));
      g.add(wire, t, cord); mark(0, w((i + .5) / n), ph);
      const k = (i + .5) / n, c = at(k); c.y -= .24; g.add(bulb, M4(c.x, c.y, c.z, 1, 1.25, 1), shell, [0, .6]); mark(0, w(k), ph); P0.push(c.x, c.y, c.z); S0.push(w(k), ph); STRINGS.bulbs++;
    }
  };
  const pole = (x, y0, y1, z) => { if (y1 <= y0) return; g.add(new THREE.CylinderGeometry(.06, .08, y1 - y0, 5), M4(x, (y0 + y1) / 2, z), iron); mark(0, 0, 0); };
  /* over the steps, from the houses on one side to the houses on the other, between the washing lines */
  for (const u of [25.5, 37.5, 49.5, 62, 75]) {
    const c = stairV(u), row = TOWN.houses.filter(h => Math.abs(h.x - X0 - u) < 3 && h.top - rise(u) < 40), y = rise(u) + 10.6; let l = null, R = null;
    for (const h of row) { const v = h.z - Z0; if (v < c && (!l || v > l.z - Z0)) l = h; if (v > c && (!R || v < R.z - Z0)) R = h; }
    const za = l ? Math.max(l.z + l.hz - .3, Z0 + c - 10) : Z0 + c - 7, zb = R ? Math.min(R.z - R.hz + .3, Z0 + c + 10) : Z0 + c + 7, x = X0 + u;
    for (const [h, z] of [[l, za], [R, zb]]) pole(x, h ? Math.min(h.top - 4, y - .6) : rise(u) - 1, y + .1, z); hang([x, y, za], [x, y, zb], 1.3);
  }
  /* along the harbor front, lamp to lamp, and from the lamps up to the first row of houses. The middle stays open, where boats and the wind come in */
  const post = v => [X0 + 1.6, 10.2, Z0 + v], wall = v => { const h = TOWN.houses.filter(h => h.x - X0 < 30 && h.x - X0 > 18).sort((a, b) => Math.abs(a.z - Z0 - v) - Math.abs(b.z - Z0 - v))[0]; return [h.x - h.hx - .1, Math.min(h.top - 4.2, 14.4), h.z]; };
  hang(post(-31), post(-12), 1.7); hang(post(5), post(19), 1.4); hang(post(-31), wall(-28), 1.8); hang(post(-12), wall(-13), 1.8); hang(post(19), wall(21), 1.9);
  /* and out along the jetty, but not the last stretch: the opening looks at the town from there */
  const jet = WHARF.lamps.map(l => [l[0], l[1] + .75, l[2]]); hang(post(-31), jet[0], 1.1); for (let i = 1; i < jet.length - 1; i++) hang(jet[i - 1], jet[i], 1.5);
  const SWING = 'p+=vec3(.55,.10,-.83)*(sin(uTime*1.35+aL.y)*.34+sin(uTime*2.9+aL.y*2.)*.10+.16)*aL.x*uBreeze;', geo = g.build(); geo.setAttribute('aL', new THREE.Float32BufferAttribute(swing, 2));
  const m = new THREE.Mesh(geo, objMat({ side: 2, bump: '.02', nosh: true, vd: 'attribute vec2 aL;', v0: SWING })); scene.add(m);
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); hg.setAttribute('aL', new THREE.Float32BufferAttribute(S0, 2));
  const h = new THREE.Points(hg, mat({ transparent: true, add: true, nofog: true, uniforms: STRINGS.u, vd: 'attribute vec2 aL;uniform float uPx;varying float vG;', fd: 'varying float vG;', v0: 'n=vec3(0.,1.,0.);' + SWING, v2: 'vG=smoothstep(520.,240.,gl_Position.w);gl_PointSize=clamp((2.3+gl_Position.w*.012)*uPx/gl_Position.w,2.,90.);', f: 'float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;col=(vec3(1.,.60,.24)*pow(1.-r,2.4)*.55+vec3(1.,.86,.60)*smoothstep(.26,.0,r)*.8)*vG*(.10+.90*max(uNight,.75*smoothstep(.32,.12,uSun.y)))*(1.-uDeep);al=1.;' })); h.renderOrder = 9; scene.add(h);
  STRINGS.m = m; STRINGS.h = h;
}
