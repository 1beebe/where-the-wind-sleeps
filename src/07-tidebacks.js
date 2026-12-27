/* ===== tidebacks: gentle giants with gardens on their backs ===== */
const curve = (T, Y) => t => { let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; const u = clamp((t - T[i]) / (T[i + 1] - T[i])), a = Y[Math.max(0, i - 1)], b = Y[i], c = Y[i + 1], d = Y[Math.min(Y.length - 1, i + 2)]; return Math.max(.01, .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u)); };
const TB_T = [0, .03, .08, .15, .22, .31, .45, .6, .75, .88, 1];
const tbW = curve(TB_T, [.02, 1.15, 1.85, 2.1, 2.15, 3.9, 5.3, 5.0, 3.3, 1.5, .3]), tbTop = curve(TB_T, [.02, .8, 1.35, 1.6, 1.65, 2.6, 3.7, 3.4, 2.1, .95, .16]), tbBot = curve(TB_T, [.02, .7, 1.15, 1.4, 1.5, 2.0, 2.4, 2.1, 1.35, .65, .16]);
const tbZ = t => 10 - 20 * t;
function tbSurf(t, a) { const w = tbW(t), c = Math.cos(a), s = Math.sin(a), shell = smooth(.22, .33, t) * smooth(.93, .8, t); const rim = 1 + .13 * shell * Math.pow(Math.abs(c), 14); return [c * w * rim, s > 0 ? tbTop(t) * Math.pow(s, .82) : tbBot(t) * s, tbZ(t)]; }
const TB_SKIN = hex(0x4a808a), TB_SKIN2 = hex(0x345e70), TB_BELLY = hex(0xf6d9b4), TB_CORAL = hex(0xe8907a);
const tbBodyGeo = (() => {
  const g = new GB(), n = 64, m = 36, p = [], ix = [], cs = [];
  for (let i = 0; i <= n; i++) { const t = i / n; for (let j = 0; j <= m; j++) { const a = j / m * TAU - Math.PI / 2, q = tbSurf(t, a), s = Math.sin(a), shell = smooth(.22, .30, t) * smooth(.95, .84, t); const nz = fbm(q[0] * .5 + 3, q[2] * .5 + 5, 3); if (s > .1 && shell > .1) q[1] += nz * .55 * shell; p.push(...q);
    let c = TB_SKIN.clone().lerp(TB_SKIN2, clamp(.5 + nz)).lerp(TB_BELLY, smooth(-.08, -.5, s)); if (s < -.2) c.multiplyScalar(1 - .16 * (Math.sin(q[0] * 7) > .3 ? 1 : 0)); const mo = shell * smooth(.10, .30, s + nz * .35); const moss = hex(0x2f8f72).lerp(hex(0x9cc860), clamp(.5 + nz * 1.6)).lerp(PAL.coral, smooth(.16, .32, noise(q[0] * .9, q[2] * .9)) * .7); c.lerp(moss, mo); const rimc = shell * Math.pow(Math.abs(Math.cos(a)), 20); c.lerp(hex(0xf0c08a), rimc * .75); cs.push(c); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); g.add(b, null, TB_SKIN, [0, 0], (x, y, z, i) => ({ c: cs[i] }));
  const fin = (sd, rx, ry, rz, len, ch, sweep, k0) => { const S = 16, R = 12, p = [], ix = [], c = [], kk = []; for (let i = 0; i <= S; i++) { const s = i / S, w = ch * (Math.pow(Math.sin(Math.PI * clamp(.22 + s * .78)), .7) + .05), th = .5 * (1 - s) * ch * .28 + .04; for (let j = 0; j <= R; j++) { const a = j / R * TAU; p.push(sd * (rx + s * len), ry + Math.sin(a) * th - s * s * 1.2, rz - sweep * Math.pow(s, 1.5) + Math.cos(a) * w * .5); c.push(TB_SKIN.clone().lerp(TB_SKIN2, s * .6).lerp(TB_BELLY, Math.sin(a) < -.2 ? .8 : 0).lerp(TB_CORAL, smooth(.62, 1, s) * .9)); kk.push([sd * (s * .98 + .02) * k0, 0]); } } for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; sd > 0 ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); g.add(f, null, TB_SKIN, [0, 0], (x, y, z, i) => ({ c: c[i], k: kk[i] })); };
  for (const s of [-1, 1]) { fin(s, 3.1, -.6, 3.6, 10.5, 4.2, 5.2, 1); fin(s, 2.4, -.5, -4.8, 5.6, 2.4, 3, .6); fin(s, .1, 0, -9.6, 4.6, 2.6, 3.6, .35); }
  return g.build();
})();
const tbEyeGeo = (() => { const g = new GB(); for (const s of [-1, 1]) g.add(new THREE.SphereGeometry(1, 44, 30), M4(s * 1.80, .25, 7.75, .36, .60, .60), TB_SKIN); return g.build(); })(); // one smooth dome a side; the lids and the iris are painted on it
const tbCrestGeo = (() => { const g = new GB(); // coral plumes sweeping back from the brow, and whiskers
  const strip = (pts, w, c1, c2, sw) => { const p = [], ix = [], n = pts.length - 1; pts.forEach((q, i) => { const t = i / n, ww = w * Math.sin(Math.PI * (t * .9 + .07)); p.push(q[0] - ww * .5, q[1], q[2], q[0], q[1] + ww * .55, q[2], q[0] + ww * .5, q[1], q[2]); if (i < n) { const k = i * 3; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } }); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); g.add(f, null, c1, [0, 0], (x, y, z, i) => { const t = Math.floor(i / 3) / n; return { c: c1.clone().lerp(c2, t), k: [t * sw, t * .12] }; }); };
  for (const s of [-1, 1]) { for (const [a, L, w] of [[.35, 5.2, 1.0], [.95, 4.4, .9], [1.5, 3.2, .75]]) { const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([s * (Math.sin(a) * 1.5 + Math.sin(a) * 1.6 * t), 1.15 * Math.cos(a) + .55 + (Math.cos(a) * 2.6 + 1.6) * t * (1 - .35 * t), 7.0 - L * t]); } strip(pts, w, TB_CORAL, PAL.gold, .7); } const wh = []; for (let i = 0; i <= 12; i++) { const t = i / 12; wh.push([s * (1.12 + 1.5 * Math.sin(t * 1.9)), -.42 - 1.0 * Math.sin(t * 3.3) - .25 * t, 8.9 - 4.4 * t]); } strip(wh, .10, TB_SKIN2, TB_SKIN, .5); }
  return g.build();
})();
function tbGarden(seed, dens, fine = 1) {
  const g = new GB(), r = rng(seed), lump = weld(new THREE.IcosahedronGeometry(1, 0)); const cols = [PAL.teal, PAL.jade, PAL.coral, PAL.gold, PAL.blush, hex(0xb5d67a)];
  for (let i = 0; i < dens; i++) { const t = .31 + r() * .48, a = .45 + r() * (Math.PI - .9), q = tbSurf(t, a), s = (.28 + r() * .42) * fine, c = cols[(r() * 6) | 0], hh = (1 + r() * 1.5) * fine; if (r() < (fine < 1 ? .9 : .7)) { g.add(new THREE.CylinderGeometry(.06 * fine, .1 * fine, hh, 4, 1), M4(q[0], q[1] + hh / 2 - .15, q[2]), PAL.bark, [.05, 0]); for (let k = 0; k < 3; k++) { const b = weld(new THREE.IcosahedronGeometry(1, 1)); g.add(b, M4(q[0] + (r() - .5) * s * 1.7, q[1] + hh + (k - 1) * s * .6, q[2] + (r() - .5) * s * 1.7, s * 1.25, s * .74, s * 1.1), c, [.12, 0], shadeBlob(c)); for (let l = 0; l < 3; l++) { const la = l * 2.1 + k, u = s * (.5 + .2 * r()); g.add(lump, M4(q[0] + Math.cos(la) * s * .9, q[1] + hh + (k - 1) * s * .6 + s * .25 * r(), q[2] + Math.sin(la) * s * .85, u, u * .8, u, 0, la), c, [.12, 0], shadeBlob(c, .72)); } } } else { g.add(new THREE.ConeGeometry(s * .6, hh * 1.7, 6), M4(q[0], q[1] + hh * .8, q[2], 1, 1, 1, -.1), c, [.1, 0]); } }
  for (let i = 0; i < 150; i++) { const t = .30 + r() * .5, a = .3 + r() * (Math.PI - .6), q = tbSurf(t, a), s = (.16 + r() * .2) * (fine < 1 ? .8 : 1), c = [hex(0x5fae5c), hex(0x9cc860), hex(0x3f9a70), hex(0xe8d27a)][(r() * 4) | 0]; for (let k = 0; k < 3; k++) g.add(new THREE.ConeGeometry(s * .3, s * (2.4 + r()), 3, 1, true), M4(q[0] + (k - 1) * s * .4, q[1] + s * .8, q[2] + (r() - .5) * s, 1, 1, 1, (r() - .5) * .7, 0, (k - 1) * -.35), c, [.14, 0]); }
  for (let i = 0; i < 46 / (fine * fine); i++) { const sd = i % 2 ? 1 : -1, t = .3 + r() * .5, q = tbSurf(t, 0), L = (.8 + r() * 2.2) * (fine < 1 ? .8 : 1), w = (.12 + r() * .1) * fine * fine, n = 5, p = [], ix = []; for (let k = 0; k <= n; k++) { const u = k / n; p.push(sd * q[0] * 1.01, -.05 - L * u, q[2] - w * (1 - u * .6), sd * q[0] * 1.01, -.05 - L * u, q[2] + w * (1 - u * .6)); if (k < n) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); const c = r() < .3 ? PAL.coral : r() < .5 ? PAL.jade : hex(0x9cc860); g.add(f, null, c, [0, 0], (x, y) => ({ c, k: [clamp(-y / 3) * .8, 0] })); }
  return g.build();
}
let cineNow = () => null;
class Tideback {
  constructor(scale, seed, dens, o = {}) {
    this.s = scale; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.g.scale.setScalar(scale); scene.add(this.g); this.wake = 0; this.wakeT = 0;
    const u = this.u = { uWake: { value: 0 }, uPh: { value: seed * 1.7 }, uGlow: { value: 0 }, uWave: { value: 0 }, uSc: { value: scale }, uSkin: { value: o.skin || TB_SKIN } };
    const vd = 'uniform float uWake,uPh,uSc;varying vec3 vP;', fd = 'uniform float uWake,uGlow,uWave,uSc;uniform vec3 uSkin;varying vec3 vP;';
    const swim = `float tt=uTime*(uSc>8.?.45:uSc<1.5?1.9:.9)+uPh;float bend=smoothstep(2.,-13.,p.z);p.y+=sin(tt-p.z*.22)*bend*bend*1.5*uWake;p.x+=sin(tt*.6-p.z*.16)*bend*bend*1.1*uWake;`;
    const stone = `float gy=dot(c,vec3(.33));c=mix(mix(vec3(gy)*vec3(1.1,.95,.86),vec3(.66,.55,.46),.45),c,uWake);`;
    this.body = new THREE.Mesh(tbBodyGeo, objMat({ uniforms: u, vd, fd, bump: '.35', nosh: true,
      v0: `vP=p;float s=abs(aK.x);if(s>0.){float sg=sign(aK.x);float ph=p.z<-2.?1.3:0.;float fl=sin(uTime*(uSc>8.?.45:uSc<1.5?1.9:.9)+uPh-s*1.5-ph)*uWake;p.y+=(fl*3.6+.6*uWake-1.2*(1.-uWake))*s*s*1.5;p.x-=sg*(abs(fl)*1.6)*s*s;p.z-=fl*.8*s;}` + swim,
      f1: `float sk=smoothstep(.02,.14,c.b-c.r);c=mix(c,uSkin*(dot(c,vec3(.33))*2.3),sk);float ff=step(abs(vK.x),.001);vec2 su=vec2(vP.z*.21,atan(vP.y+.3,abs(vP.x))*.34+vP.x*.02);vec4 k1=texture2D(uNoise,su*.55);vec4 k2=texture2D(uNoise,su*1.9+k1.rg*.12);vec4 k3=texture2D(uNoise,vP.xz*.23+vP.y*.11);
 c*=1.+(k1.r-.5)*.75+(k2.g-.5)*.5;float cr=1.-smoothstep(.0,.028,abs(k2.r-.5));c*=1.-.24*cr*sk;
 float li=smoothstep(.60,.63,k3.g+(k2.b-.5)*.25)*sk*smoothstep(-.6,.3,vP.y);c=mix(c,mix(vec3(.93,.80,.58),vec3(.55,.72,.50),step(.5,k1.b)),li*.6);
 vec2 e=vec2(vP.z-7.75,vP.y-.25);float ed=length(e*vec2(1.,1.15));float es=step(1.2,abs(vP.x))*ff;c*=1.-es*.42*smoothstep(1.05,.35,ed);
 float w1=abs(ed-.74-.05*sin(vP.z*9.)-k1.r*.1),w2=abs(ed-1.0-.09*k1.g-.05*sin(vP.z*7.));c*=1.-es*.22*(smoothstep(.05,.0,w1)+.7*smoothstep(.045,.0,w2))*smoothstep(-.35,.25,abs(e.y)-.1);
 n=normalize(n+vec3(k2.b-.5,k1.g-.5,k2.g-.5)*.55);` + stone + `float hd=smoothstep(6.2,7.2,vP.z)*step(abs(vP.x),2.6);float mz=(9.5-vP.z)*.33;float mo=-.52+.42*mz*mz;c*=1.-hd*.55*smoothstep(.075,.02,abs(vP.y-mo))*step(vP.z,9.7);`,
      f2: `vec2 q1=vec2(fract(vP.z*1.15)-.5,(vP.y-.55*sin(vP.z*.45)+.55)*1.0);float cid=floor(vP.z*1.15);float rr=.13+.13*fract(sin(cid*17.3)*43.7);float dots=(1.-.7*uDeep*uWake)*smoothstep(rr,rr*.55,length(q1))*step(abs(vK.x),.001)*step(1.,abs(vP.x));
 vec2 q2=vec2(fract(vP.z*1.9+.3)-.5,(vP.y-.55*sin(vP.z*.45)+1.1)*1.7);dots+=.8*smoothstep(.2,.1,length(q2))*step(abs(vK.x),.001)*step(1.2,abs(vP.x));
 vec2 q3=fract(vec2(vP.x*.9,vP.z*.9))-.5;dots+=.7*smoothstep(.17,.07,length(q3))*step(.001,abs(vK.x))*smoothstep(.2,.5,abs(vK.x));
 float pu=.65+.35*sin(uTime*1.6-vP.z*.5);col+=vec3(.45,1.,.86)*dots*pu*(uWake*(.38+uNight*.7+uCamMist*.5)+uGlow*.9);
 if(uDeep>.01){vec2 eq=vec2(vP.z-7.75,(vP.y-.25)*1.12);float eD=length(eq),eA=atan(eq.y,eq.x),side=step(1.,abs(vP.x))*step(abs(vK.x),.001);
  float ring=eD*3.1,ri=floor(ring),cnt=floor(7.+ri*4.5),ac=(eA/6.2831+.5+ri*.137)*cnt,ai=floor(ac);float h1=fract(sin(ri*41.3+ai*17.7)*437.5),h2=fract(h1*91.7);
  vec2 dq=vec2((fract(ac)-.5)*6.2831*eD/cnt,(fract(ring)-.5)/3.1);float sz=mix(.018,.062,h1*h1);float dd=length(dq-(vec2(h2,h1)-.5)*.10);float sp=smoothstep(sz,sz*.45,dd)+.30*exp(-dd*dd/(sz*sz*7.));
  float on=step(2.,ri)*step(.28,h2)*smoothstep(0.,.5,uWave-eD-h1*.35);sp*=on*(.55+.45*sin(uTime*(1.+h2)+h1*20.))+on*.35*exp(-pow((uWave-eD-.4)*2.,2.));
  col+=mix(vec3(.34,1.,.86),vec3(1.,.80,.48),step(.86,h1))*sp*side*uDeep*1.25;
  vec3 vv=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(n,vv),0.),3.);col+=vec3(.16,.50,.62)*fr*(.35+.65*smoothstep(-.3,.8,n.y))*uDeep*.9;
  float wl=smoothstep(.45,.97,uWake)*side*uDeep;col+=c*vec3(1.,.60,.26)*wl*2.2*exp(-pow(max(eD-.55,0.)*1.7,1.15))*(.75+.5*(k2.g-.5)*3.);}` }));
    this.eyes = new THREE.Mesh(tbEyeGeo, objMat({ uniforms: u, nosh: true, bump: '0.', vd: 'uniform float uWake;varying vec3 vE;', fd: 'uniform float uWake,uWave;uniform vec3 uSkin;varying vec3 vE;', v0: 'vE=p;',
      f1: `vec2 ep=vec2(vE.z-7.75,vE.y-.25)/.6;float er=length(ep),ea=atan(ep.y,ep.x);
 float op=smoothstep(.40,.97,uWake);op*=1.-.94*smoothstep(.988,.998,sin(uTime*.9+3.));float bow=sqrt(max(1.-ep.x*ep.x*1.12,0.));
 float up=mix(-.16,.64,op)*bow+.03*ep.x,lo=mix(-.20,-.80,op)*bow+.03*ep.x;float ball=smoothstep(-.012,.012,min(up-ep.y,ep.y-lo))*step(.001,bow)*step(.03,op);
 vec4 sk1=texture2D(uNoise,vE.zy*.55),sk2=texture2D(uNoise,vE.zy*1.6);
 float dl=min(abs(ep.y-up),abs(ep.y-lo));vec3 skin=uSkin*(.80+(sk1.r-.5)*.8+(sk2.g-.5)*.4);
 skin*=1.-.28*smoothstep(.035,.0,abs(dl-.13));skin*=1.-.4*smoothstep(.72,1.,er)*(1.-op*.5);skin*=mix(1.,.30,smoothstep(.045,.012,dl)*step(er,.99));
 float gy=dot(skin,vec3(.33));skin=mix(mix(vec3(gy)*vec3(1.1,.95,.86),vec3(.66,.55,.46),.45),skin*vec3(1.05,1.,.86),uWake);vec3 white=mix(vec3(.13,.12,.14),vec3(.42,.30,.20),smoothstep(.98,.74,er));c=mix(skin,white,ball);`,
      f2: `vec2 g1=ep-vec2(.0,.03);float r1=length(g1),wd=mix(.52,.45,smoothstep(.80,1.,uWake));
 float fib=texture2D(uNoise,vec2(ea*.955,r1*.22)).a,fi2=texture2D(uNoise,vec2(ea*.32,r1*.8+.3)).r;float t1=clamp((r1-wd)/(.70-wd),0.,1.);
 vec3 ir=mix(vec3(1.,.83,.42),vec3(.93,.42,.10),smoothstep(.05,.75,t1));ir=mix(ir,vec3(.20,.50,.44),smoothstep(.62,1.,t1)*.75);ir*=.50+fib*.75+(fi2-.5)*.7;ir=mix(ir,ir*.55+vec3(.42,.22,.05),.45);
 ir*=.62+.60*smoothstep(.45,-.6,ep.y);float im=smoothstep(.715,.69,r1);
 vec3 ec=mix(col,ir*mix(.92,1.12,uDeep),im);ec*=1.-.75*smoothstep(.075,.0,abs(r1-.70));
 vec3 pu=mix(vec3(.012,.035,.055),vec3(.03,.12,.16),smoothstep(.1,-.35,g1.y));
 vec2 bq=(g1-vec2(.02+.02*sin(uTime*.7),-.10+.012*sin(uTime*1.1)))/.135;float wing=smoothstep(.10,.03,abs(bq.y-.42*pow(abs(bq.x),1.4)+.08))*smoothstep(1.,.75,abs(bq.x));pu+=vec3(1.,.78,.46)*(wing*.85+.9*exp(-dot(bq,bq)*9.))*smoothstep(.8,.97,uWake)*uDeep;
 ec=mix(ec,pu,smoothstep(wd+.012,wd-.012,r1));
 vec2 h1=(ep-vec2(-.20,.27))/vec2(.17,.115),h2=(ep-vec2(.22,-.30))/vec2(.07,.045);ec+=vec3(.95,1.,.98)*smoothstep(1.05,.85,length(h1))*.92+vec3(.55,.85,.80)*smoothstep(1.1,.6,length(h2))*.45;
 ec*=mix(.42,1.,smoothstep(.0,.26,up-ep.y));col+=c*vec3(1.,.60,.26)*smoothstep(.45,.97,uWake)*uDeep*1.5*(1.-ball);col=mix(col,ec,ball);
 col+=vec3(1.,.55,.20)*(1.-ball)*smoothstep(.16,.02,dl)*step(.02,op)*op*uDeep*.55;` }));
    this.crest = new THREE.Mesh(tbCrestGeo, objMat({ uniforms: u, nosh: true, side: 2, bump: '.2', vd: 'uniform float uWake,uSc;', fd: 'uniform float uWake;', v0: `p.y-=(1.-uWake)*aK.x*1.6;`, v1: `wp.y+=sin(uTime*1.4+p.z)*aK.x*.35*uSc;`, f1: stone }));
    this.garden = new THREE.Mesh(tbGarden(seed, dens, o.fine || 1), objMat({ uniforms: u, nosh: true, side: 2, vd: 'uniform float uWake,uPh,uSc;', fd: 'uniform float uWake;', v0: swim, v1: `wp+=vec3(sin(uTime*1.5+p.z*2.),0.,cos(uTime*1.2+p.x*2.))*aK.x*.25*uSc;`, f1: `if(vK.x>.09&&vK.x<.13){foliage(c,n,vW,1.);}` + stone }));
    for (const m of [this.body, this.eyes, this.crest, this.garden]) { m.frustumCulled = false; this.g.add(m); }
    this.pos = this.g.position; this.yaw = 0; this.pitch = 0; this.roll = 0; this.vel = new V3();
  }
  place(x, y, z, yaw) { this.pos.set(x, y, z); this.yaw = yaw; this.home = new V3(x, y, z); return this; }
  // swim toward a point, turning slowly
  swim(tx, ty, tz, sp, dt, turn = .5) {
    const dx = tx - this.pos.x, dz = tz - this.pos.z, dy = ty - this.pos.y, d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - this.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const tr = clamp(a * 1.2, -turn, turn);
    this.tr = damp(this.tr || 0, tr, 1.2, dt); this.yaw += this.tr * dt; this.roll = damp(this.roll, -this.tr * .9, 1, dt); this.vy = damp(this.vy || 0, clamp(dy * .35, -sp * .5, sp * .5), .9, dt); this.sp = damp(this.sp || 0, sp, .8, dt);
    this.pos.x += Math.sin(this.yaw) * this.sp * dt; this.pos.z += Math.cos(this.yaw) * this.sp * dt; this.pos.y += this.vy * dt; this.pitch = damp(this.pitch, clamp(this.vy / Math.max(6, this.sp), -.6, .6), 1, dt); return d;
  }
  update(dt) { this.wake = damp(this.wake, this.wakeT, .55, dt); this.u.uWake.value = smooth(.02, .98, this.wake); this.g.rotation.set(-this.pitch, this.yaw, this.roll); this.sph = this.sph || new THREE.Sphere(); this.sph.center.copy(this.pos); this.sph.radius = 17 * this.s; this.g.visible = !this.hidden && (frustum.intersectsSphere(this.sph) || !!cineNow()); }
}
/* there is only one. The stories on the Sill have made her into several. */
const great = new Tideback(15, 5, 190, { fine: .52, skin: hex(0x5f7a94) }); great.place(0, 14, 60, 2.9); great.hidden = true; great.g.visible = false;
const BEASTS = [great];
/* where her near eye is, and which way it looks */
function eyeAt(out = 0, up = 0, along = 0) { const c = Math.cos(great.yaw), s = Math.sin(great.yaw), lx = -1.93 * 15 - out, lz = 7.75 * 15 + along; return new V3(great.pos.x + lx * c + lz * s, great.pos.y + 3.75 + up, great.pos.z - lx * s + lz * c); }
/* a bedsheet that has got away, with a little wind caught in it */
const sheet = Object.assign(Object.create(Tideback.prototype), { s: 1, yaw: 0, pitch: 0, roll: 0, vel: new V3() });
{ const g = new THREE.PlaneGeometry(13, 9, 26, 14).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat({ side: 2, vd: 'varying vec2 vQ;', fd: 'varying vec2 vQ;', v0: `vQ=p.xz;float a=smoothstep(4.5,-4.5,p.z);p.y+=sin(p.x*.55+uTime*3.1)*(.35+.6*a)+sin(p.z*.8+uTime*5.2)*(.25+.9*a)-p.x*p.x*.045;p.z+=sin(uTime*2.+p.x*.4)*.5*a;`,
  f: `n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,cameraPosition-vW)<0.)n=-n;vec3 c=vec3(1.,.95,.84);float st=smoothstep(.42,.5,abs(fract(vQ.x*.3)-.5));c=mix(c,vec3(.86,.45,.36),st*.8);c=mix(c,vec3(.72,.42,.35),step(6.25,abs(vQ.x))+step(4.3,abs(vQ.y)));c*=.94+.12*texture2D(uNoise,vQ*.13).r;col=lit(c,n,1.)+c*uSunCol*.28;` })); m.frustumCulled = false;
  sheet.g = new THREE.Group(); sheet.g.rotation.order = 'YXZ'; sheet.g.add(m); scene.add(sheet.g); sheet.pos = sheet.g.position; sheet.place(-60, 20, 760, 1); }
