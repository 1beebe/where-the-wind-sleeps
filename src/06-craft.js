/* ===== the samara: a seed with sails, and its pilot ===== */
/* what the mender of the washing lines wears: a flat reed hat with a long back brim, a rain cape of split reeds, a braid, and a roll of linen across the shoulders.
   x, y, z is the middle of the head. */
function mender(g, x, y, z, k) {
  const straw = hex(0xc0a878), straw2 = hex(0x8f7850), v2 = a => a.map(q => new THREE.Vector2(...q)), at = (dx, dy, dz, ...q) => M4(x + dx * k, y + dy * k, z + dz * k, ...q);
  g.add(new THREE.SphereGeometry(.262 * k, 14, 12), at(0, .04, -.05, 1.04, 1, 1), hex(0x4a2f26));
  g.add(new THREE.LatheGeometry(v2([[.74, -.24], [.73, -.19], [.6, -.08], [.44, .02], [.33, .10], [.26, .21], [.14, .28], [.0, .30]]), 22), at(0, .15, -.09, k, k, k * 1.14, -.13), straw, [0, 0], (X, Y, Z) => ({ c: Y > .09 && Y < .15 ? hex(0xefe3c8) : straw.clone().lerp(straw2, .5 + .5 * Math.sin(Math.hypot(X, Z) * 34)) }));
  for (let i = 0; i < 7; i++) g.add(new THREE.SphereGeometry((.085 - i * .006) * k, 8, 6), at(.17 + i * .012, -.12 - i * .105, -.2 - i * .03, 1, 1.15, 1), hex(0x4a2f26)); g.add(new THREE.TorusGeometry(.06 * k, .025 * k, 5, 10), at(.25, -.82, -.38, 1, 1, 1, Math.PI / 2), PAL.cream);
  for (const [r0, r1, y0, h, n] of [[.27, .52, -.62, .46, 26], [.17, .43, -.42, .36, 22]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, L = h * (1 + .18 * Math.sin(i * 5.3)), m = (r0 + r1) / 2; g.add(new THREE.BoxGeometry(.105 * k, L * k, .025 * k), at(Math.sin(a) * m, y0 + h / 2 - L / 2, Math.cos(a) * m * .86).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(r1 - r0, h))), (i * 7 % 3 ? straw : straw2).clone().multiplyScalar(.82 + .12 * (i % 2))); }
  g.add(new THREE.CapsuleGeometry(.125 * k, .86 * k, 4, 10), at(0, -.42, -.46, 1, 1, 1, 0, 0, Math.PI / 2 - .12), hex(0xf1e6cf)); for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(.132 * k, .025 * k, 5, 12), at(s * .26, -.42 + s * .03, -.46, 1, 1, 1, 0, Math.PI / 2), hex(0x3a3f78));
}
let pilot = null; const craft = new THREE.Group(); craft.rotation.order = 'YXZ'; scene.add(craft);
const craftU = { uFlex: { value: 0 }, uTurn: { value: 0 }, uGust: { value: 0 }, uLift: { value: 0 } };
{
  // sails: two leaf-shaped wings, ribbed cloth
  const p = [], c = [], k = [], ix = [], S = 22, C = 9; const sand = hex(0xffd27a), coral = hex(0xf2664e), rose = hex(0xc93f5a), cream = hex(0xfff0d4), teal = hex(0x1f8f8c);
  // each side is one winged seed: a narrow stem, a heavy leading vein, a broad round end, patched from old washing
  const cloths = [hex(0x5a4358), hex(0x4a4058), hex(0xd9ccb2), hex(0x444a62), hex(0x674a62), hex(0x51445a)], len = 5.5, ch = 4.3;
  for (const sd of [-1, 1]) {
    const b = p.length / 3; for (let i = 0; i <= S; i++) { const s = i / S, w = ch * lerp(.17, 1, smooth(.02, .66, s)) * Math.sqrt(Math.max(.004, 1 - Math.pow(clamp((s - .66) / .34), 2.3)));
      for (let j = 0; j <= C; j++) { const t = j / C; p.push(sd * (.25 + s * len), .3 + 2.05 * Math.pow(s, 1.25) - t * w * .16 + .34 * Math.sin(Math.PI * t) * smooth(0, .5, s), .75 + .55 * Math.sin(s * 2.6) - w * t * (1 + .035 * Math.sin(s * 40)));
        let col = cloths[(Math.floor(s * 4.2 + (t > .5 ? .45 : 0)) * 2 + (t > .5 ? 1 : 0) + (sd > 0 ? 3 : 0)) % 6].clone(); if (t < .1) col = hex(0x3a2c44); c.push(col.x, col.y, col.z); k.push(s, t); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < C; j++) { const a = b + i * (C + 1) + j, d = a + C + 1; ix.push(a, d, a + 1, d, d + 1, a + 1); }
  }
  { const b = p.length / 3; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) { const u = i / 6, v = j / 3; p.push(0, .2 + v * 1.5 * Math.sin(Math.PI * (.18 + u * .72)), -2.1 - u * 1.9 - v * .5); const q = cloths[(i >> 1) % 3 * 2]; c.push(q.x, q.y, q.z); k.push(.02, v); } for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = b + i * 4 + j; ix.push(a, a + 4, a + 1, a + 4, a + 5, a + 1); } }
  const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s); g.setAttribute('position', f(p, 3)); g.setAttribute('aC', f(c, 3)); g.setAttribute('aK', f(k, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = mat({
    side: 2, uniforms: craftU, vd: 'attribute vec3 aC;attribute vec2 aK;varying vec3 vC;varying vec2 vK;uniform float uFlex,uTurn,uGust;', fd: 'varying vec3 vC;varying vec2 vK;uniform float uLift;',
    v0: `vC=aC;vK=aK;float s=aK.x;float sg=sign(p.x);p.y+=uFlex*s*s*1.5+sg*uTurn*s*s*.7+sin(uTime*7.-s*5.-aK.y*4.)*.05*s*(.5+uGust)*(.3+aK.y);p.y+=sin(uTime*1.5)*.09*s*s;p.z-=uGust*s*s*1.1;`,
    f: `if(!gl_FrontFacing)n=-n;vec3 c=vC;float rib=abs(fract(vK.x*5.+vK.y*vK.y*1.5)-.5);float seam=smoothstep(.03,.0,abs(vK.y-.5))*step(.05,vK.x);c*=1.-seam*.22;float r1=smoothstep(.44,.49,rib);c*=1.-r1*.28;c*=1.+.10*smoothstep(.2,.0,rib);c*=1.+(texture2D(uNoise,vK*vec2(1.3,.5)).b-.5)*.3;
 col=lit(c,n,1.);vec3 v=normalize(vW-cameraPosition);float tr=max(dot(-n,uSun),0.)*.5+.5*pow(max(dot(v,uSun),0.),2.);
 // the dye holds sunlight back but does not stop it: with the sun behind them the panels light up each in its own dye, rose, violet or amber, the ribs and seams stay dark
 vec3 hu=c/max(max(c.r,max(c.g,c.b)),.01);vec3 th=mix(hu*vec3(.66,.34,.44)+vec3(.05,.01,.0),vec3(1.05,.62,.27),smoothstep(.22,.45,c.g))*(.75+.5*texture2D(uNoise,vK*vec2(.9,.35)+.3).r);float vein=(1.-r1*.75)*(1.-seam*.6)*mix(.35,1.,smoothstep(.06,.16,vK.y));
 tr=max(tr,pow(max(dot(v,uSun),0.),3.)*.95);col+=th*uSunCol*tr*1.02*mix(.6,1.25,vK.y*.6+vK.x*.4)*vein*(1.-uNight*.6)*(1.-.55*uCamMist);
 // over dark country a little more light finds them: along the rim first, then through the cloth. At night it is the lantern's
 float rim=max(smoothstep(.12,.0,vK.y),smoothstep(.86,1.,vK.y))*.8+smoothstep(.86,1.,vK.x)*.6;vec3 ll=mix(uSunCol*.55+uAmbS*.45,vec3(1.,.62,.30)*exp(-vK.x*1.9)*1.1+uAmbS*.5,uNight);
 col+=uLift*ll*(th*.42*vein+c*.35+vec3(.80,.62,.46)*min(rim,1.)*.36);col+=c*.05+(c*.9+vec3(.03,.02,.045))*(uAmbS*.6+uHor*.4)*.34*(1.-smoothstep(-.05,.35,dot(n,uSun)))*(1.-uNight*.7)*(1.-uDeep); /* sky light in the shaded sail */{float L=max(col.r,max(col.g,col.b));col*=1./(1.+max(L-.66,0.)*1.0);col=mix(col,col*vec3(1.,.94,.82),smoothstep(.55,.95,L)*.6);col*=mix(vec3(.74,.71,.77),vec3(1.),max(uNight,uLift*.6));}` // the medium shape: a little darker than the day behind it
  });
  const wing = new THREE.Mesh(g, m); wing.frustumCulled = false; craft.add(wing);
  // hull, pilot, lantern
  const b = new GB(), wood = hex(0xb08f78), wood2 = hex(0xe0c9ab), skin = hex(0xa86b4c), coat = hex(0x6e4560), coat2 = hex(0x835773), hair = hex(0x2d2028), rope = hex(0xf3ddb0);
  const pr = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pr.push(new THREE.Vector2(.015 + .56 * Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .85), t * 6 - 3.6)); }
  b.add(new THREE.LatheGeometry(pr, 14), M4(0, 0, 0, 1, 1, .82, Math.PI / 2), wood, [0, 0], (x, y, z) => ({ c: (Math.floor((Math.atan2(z, x) / TAU + .5) * 14) % 2 ? wood : wood2).clone().multiplyScalar(z > 0 ? .85 : 1.05) }));
  b.add(new THREE.TorusGeometry(.5, .07, 6, 18), M4(0, .33, .1, 1, 1.35, 1, Math.PI / 2), rope);
  b.add(new THREE.ConeGeometry(.16, 1.1, 8), M4(0, .05, 2.75, 1, 1, 1, Math.PI / 2 - .18), hex(0x8f9a6a));
  for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(.035, .035, 2.1, 5), M4(s * .42, .95, .55, 1, 1, 1, .25, 0, s * .42), rope); }
  const pb = new GB(); // pilot, sitting upright and leaning into the wind
  pb.add(new THREE.CapsuleGeometry(.25, .42, 4, 10), M4(0, .72, .02, 1.08, 1, .82, .2), coat, [0, 0], (x, y) => ({ c: y > .3 ? PAL.cream : y < -.1 ? coat : coat2 }));
  pb.add(new THREE.SphereGeometry(.21, 14, 12), M4(0, 1.36, .15, 1, 1.12, 1.02), skin);
  mender(pb, 0, 1.36, .12, .92);
  for (const s of [-1, 1]) { pb.add(new THREE.CapsuleGeometry(.075, .42, 3, 7), M4(s * .33, .82, .2, 1, 1, 1, -.95, 0, s * .5), coat2); pb.add(new THREE.CapsuleGeometry(.06, .3, 3, 7), M4(s * .4, .78, .52, 1, 1, 1, -1.5, s * .3, 0), coat); pb.add(new THREE.SphereGeometry(.075, 8, 6), M4(s * .37, .8, .75), skin); }
  b.add(new THREE.TorusGeometry(1.02, .045, 6, 26, Math.PI), M4(0, .12, -.55, 1, 1.75, 1, -.2), hex(0x8f9a6a));
  b.add(new THREE.CylinderGeometry(.03, .03, .95, 5), M4(0, .8, .76, 1, 1, 1, 0, 0, Math.PI / 2), rope);
  b.add(new THREE.CylinderGeometry(.03, .03, .7, 5), M4(0, .35, -2.7, 1, 1, 1, -.6), rope); b.add(new THREE.SphereGeometry(.17, 10, 8), M4(0, .42, -3.05, 1, 1.25, 1), hex(0xffd68a), [0, 1.0]);
  const body = new THREE.Mesh(b.build(), objMat({ nosh: true, bump: '.12' })); body.frustumCulled = false; craft.add(body); pilot = new THREE.Mesh(pb.build(), body.material); pilot.frustumCulled = false; craft.add(pilot);
}
/* cloth and light trails that remember where you have been */
const P_YAW = () => U.uYaw.value;
class Ribbon {
  constructor(n, w, colA, colB, o = {}) {
    this.n = n; this.pts = Array.from({ length: n }, () => new V3()); this.w = w; this.o = o; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); const k = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { k[i * 4] = i / (n - 1); k[i * 4 + 1] = 0; k[i * 4 + 2] = i / (n - 1); k[i * 4 + 3] = 1; if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6).fill(.577), 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2)); g.setIndex(idx);
    this.u = { uA: { value: colA }, uB: { value: colB }, uO: { value: o.light ? 0 : 1 } };
    this.mesh = new THREE.Mesh(g, mat({ side: 2, transparent: !!o.light, add: o.light, nofog: o.light, uniforms: this.u, vd: 'attribute vec2 aK;varying vec2 vK;', fd: 'varying vec2 vK;uniform vec3 uA,uB;uniform float uO;', v1: 'vK=aK;', f: o.light ? 'col=mix(uA,uB,vK.x);al=pow(1.-vK.x,1.4)*smoothstep(0.,.08,vK.x)*(1.-abs(vK.y*2.-1.))*uO*smoothstep(5.,17.,length(vW-cameraPosition));' : 'vec3 c=mix(uA,uB,smoothstep(.2,1.,vK.x))*(1.+.2*step(.5,fract(vK.x*6.)));n=vec3(0.,1.,0.);col=lit(c,n,.9)+c*uSunCol*.25*pow(max(dot(normalize(vW-cameraPosition),uSun),0.),2.);' }));
    this.mesh.frustumCulled = false; if (o.light) this.mesh.renderOrder = 8; scene.add(this.mesh); this.side = new V3(1, 0, 0);
  }
  reset(p) { this.pts.forEach(q => q.copy(p)); }
  update(head, back, dt, t) {
    const L = this.o.len || .3, P = this.pts, v = new V3(), v2 = new V3();
    if (this.o.light) { this.acc = (this.acc || 0) + dt; P[0].copy(head); if (this.acc > (this.o.rate || .03)) { this.acc = 0; for (let i = this.n - 1; i > 0; i--) P[i].copy(P[i - 1]); } }
    else { P[0].copy(head); for (let i = 1; i < this.n; i++) { const q = P[i], f = i / this.n; q.addScaledVector(back, dt * 14); q.y += Math.sin(t * 5 - i * .55 + (this.o.ph || 0)) * dt * 1.7 * f - dt * .6 * f; q.x += Math.cos(t * 4.1 - i * .5 + (this.o.ph || 0)) * dt * 1.5 * f; v.subVectors(q, P[i - 1]); const l = v.length() || 1; q.copy(P[i - 1]).addScaledVector(v, L / l); } }
    for (let i = 0; i < this.n; i++) { v.subVectors(P[Math.min(this.n - 1, i + 1)], P[Math.max(0, i - 1)]); v2.subVectors(camera.position, P[i]); if (this.o.light) v.cross(v2); else v.cross(new V3(.2, 1, .1)); v.normalize().multiplyScalar(this.w * (this.o.light ? 1.2 + (this.fat || 0) * (1.6 + 5 * i / this.n) : (1 - .75 * i / this.n))); const k = i * 6, q = this.o.light ? v2.copy(P[i]) : P[i]; if (this.o.light) { const f = i / this.n, a = i * .42 * this.o.sd - t * 5 * this.o.sd, r = .34 * f * (1.2 - f) * (.5 + (this.fat || 0)); q.x += Math.cos(P_YAW()) * Math.cos(a) * r; q.z -= Math.sin(P_YAW()) * Math.cos(a) * r; q.y += Math.sin(a) * r; } /* the air rolls up behind each tip */ this.pos[k] = q.x - v.x; this.pos[k + 1] = q.y - v.y; this.pos[k + 2] = q.z - v.z; this.pos[k + 3] = q.x + v.x; this.pos[k + 4] = q.y + v.y; this.pos[k + 5] = q.z + v.z; }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
const cloth = [
  [new Ribbon(18, .085, hex(0xefe3c8), hex(0xcdbf9c), { len: .13, ph: 1 }), new V3(.05, 1.12, -.08)],
  [new Ribbon(16, .075, hex(0xd9bfa0), hex(0xefe3c8), { len: .12, ph: 2.4 }), new V3(-.06, 1.1, -.08)],
  [new Ribbon(24, .07, hex(0x7f9a86), hex(0xe6d6ae), { len: .2, ph: 0 }), new V3(.5, .4, -3.1)],
  [new Ribbon(24, .07, hex(0xc9b083), hex(0xd9765c), { len: .2, ph: 3 }), new V3(-.5, .4, -3.1)]];
const wake = [[new Ribbon(40, .06, new V3(1, .95, .8), new V3(.7, .95, .95), { light: true, rate: .035, sd: 1 }), new V3(5.4, 2.1, -.6)], [new Ribbon(40, .06, new V3(1, .95, .8), new V3(.7, .95, .95), { light: true, rate: .035, sd: -1 }), new V3(-5.4, 2.1, -.6)]];
