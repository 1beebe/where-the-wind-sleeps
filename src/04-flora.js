/* ===== grass and flowers that travel with you, trees that stay ===== */
const GRASS_VS = (L, far) => `
 attribute vec4 iO;varying float vT;varying float vB;varying vec3 vC;varying float vS;varying vec3 vG;`;
function patch(geo, count, L, body, frag, seed, size, rush, gather = '', ink = .22) { // rush: smears along the line of flight when you pass close and fast
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) { o[i * 4] = r() * L; o[i * 4 + 1] = r() * L; o[i * 4 + 2] = r(); o[i * 4 + 3] = r(); }
  g.setAttribute('iO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const m = mat({
    side: 2, vd: 'precision highp sampler2DShadow;uniform sampler2DShadow uSunMap;uniform mat4 uSunM;uniform float uSunOn;\n' + GRASS_VS(), fd: 'varying float vT;varying float vB;varying vec3 vC;varying float vS;varying vec3 vG;',
    v1: `vec2 q=iO.xy+floor((uFocus.xz-iO.xy)/${L.toFixed(1)}+.5)*${L.toFixed(1)};${gather}float h=hTex(q);vec4 bk=bake(q);
 float ny2=1.-dot(bk.rg*2.-1.,bk.rg*2.-1.);vec4 tn=texture2D(uNoise,q*.023);
 float bl=smoothstep(.12,.62,bloomAt(q)+(tn.r-.5)*.5);vB=bl;vS=min(landShade(bk.b),cloudShade(q));
 // blades stand in the same tower shadow as the ground under them, or the shadow fills with bright flecks
 if(uSunOn>.01){vec3 sq=(uSunM*vec4(q.x,h+.6,q.y,1.)).xyz;vec2 se=abs(sq.xy-.5);float sd=max(se.x,se.y);if(sd<.499&&sq.z<.999)vS*=mix(1.,mix(.06,1.,texture(uSunMap,vec3(sq.xy,sq.z-.0007))),smoothstep(.499,.40,sd)*uSunOn);}
 float d=length(q-uFocus.xz);float ed=smoothstep(${(L * .5).toFixed(1)},${(L * .34).toFixed(1)},d);
 float ok=smoothstep(1.2,2.6,h)*smoothstep(.70,.82,ny2)*smoothstep(235.,190.,h)*ed*(1.-step(abs(q.x-536.),13.)*step(abs(q.y-742.),39.))*smoothstep(.70,.56,pathOn(q));
 float ca=cos(iO.z*6.283),sa=sin(iO.z*6.283);vec3 lp=p;lp.xz=mat2(ca,sa,-sa,ca)*lp.xz;
 ${body}
 vec2 wd=vec2(.55,-.83);float wk=uBreeze;float gust=texture2D(uNoise,q*.006-wd*uTime*(.01+.06*uWind)*wk).r;float bend=((gust-.32)*(.22+1.7*uWind)+sin(uTime*2.3+iO.z*20.+q.x*.1)*(.015+.06*uBreeze))*wk;
 vec2 pd=q-uPlayer.xz;float pl=length(pd);float push=smoothstep(26.,2.,pl)*smoothstep(24.,4.,uPlayer.y-h)*(1.-uMow);{float wa=smoothstep(205.,150.,length(q-vec2(-590.,-385.)));bl=mix(bl,.62,wa);vB=bl;vS*=mix(1.,.34,wa);}vS*=1.-.75*gliderShade(vec3(q.x,h+.3,q.y));float pu=pulseAt(q);vS+=pu*.9;bend+=pu*1.1;
 lp.xz+=(wd*bend*1.3+normalize(pd+.001)*push*2.1)*lp.y*lp.y*${size};lp.y*=1.-push*.45;
 float cn=distance(vec3(q.x,h+1.,q.y),cameraPosition);lp*=smoothstep(${rush ? '5.,15.' : '4.,16.'},cn);${rush ? 'vec2 rd=normalize(uPlayer.xz-cameraPosition.xz+.001);lp.xz+=rd*dot(lp.xz,rd)*smoothstep(60.,12.,cn)*smoothstep(26.,64.,uSpeed)*2.2;' : ''}wp=vec3(q.x,h-.1,q.y)+lp;wn=normalize(vec3(bk.r*2.-1.,1.4,bk.g*2.-1.));`,
    f: frag + `al=${ink};`
  });
  const ms = new THREE.Mesh(g, m); ms.frustumCulled = false; scene.add(ms); ms.userData.max = count; return ms;
}
const tuft = (() => { // five blades
  const p = [], n = [], i = []; const r = rng(3);
  for (let b = 0; b < 5; b++) { const a = r() * TAU, d = r() * .5, x = Math.cos(a) * d, z = Math.sin(a) * d, w = .10 + r() * .06, h = .7 + r() * .5, lx = Math.cos(a) * .4, lz = Math.sin(a) * .4, px = -Math.sin(a) * w, pz = Math.cos(a) * w, k = p.length / 3; p.push(x - px, 0, z - pz, x + px, 0, z + pz, x - px * .8 + lx * .3, h * .55, z - pz * .8 + lz * .3, x + px * .8 + lx * .3, h * .55, z + pz * .8 + lz * .3, x + lx, h, z + lz); i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
  for (let q = 0; q < p.length; q++) n.push(q % 3 == 1 ? 1 : 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(i); return g;
})();
// grass wears the color of the ground it grows from and only its tips catch more light, so a hillside reads as one broad shape
const groundCol = `{vec4 g1=texture2D(uNoise,q*.0045);vec3 dy=mix(vec3(.78,.73,.60),vec3(.69,.665,.57),g1.r*1.5-.25);dy=mix(dy,vec3(.84,.785,.65),smoothstep(.5,.7,tn.r)*.4);
 vec3 lu=mix(vec3(.20,.40,.36),vec3(.38,.55,.36),smoothstep(.32,.68,g1.g));lu=mix(lu,vec3(.56,.65,.42),smoothstep(.52,.72,tn.r)*.4);lu=mix(lu,vec3(.80,.66,.58),smoothstep(.60,.70,g1.b)*.2*smoothstep(.4,.6,tn.b));lu=mix(vec3(dot(lu,vec3(.36))),lu,.86);vG=mix(dy,lu,bl);}`;
const grassFrag = `softEdge=.08;n=normalize(n);vec3 c=vG*mix(vec3(.97),mix(vec3(1.10,1.08,1.02),vec3(1.42,1.26,1.02),vC.x),vT);
 col=lit(c,n,vS);float bk=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),2.5);col+=c*uSunCol*bk*.38*vT*vS;if(uNight>.01)col+=mix(vec3(.05,.15,.14),vec3(.08,.22,.20),vT*vT)*vB*uNight*(.22+.8*smoothstep(.42,.66,texture2D(uNoise,vW.xz*.011+uTime*.006).r));`;
const lie = k => `lp.xz+=vec2(.83,.55)*lp.y*${k};vT=clamp(p.y*1.1,0.,1.);${groundCol}`;
const grassNear = patch(tuft, isTouch ? 7500 : 9000, 190, `float sw=sweepAt(q);float s=ok*mix(1.,smoothstep(30.,46.,length(q-uMowAt)),uMow)*(.9+iO.w*.7)*mix(.75,1.15,bl)*smoothstep(.10,.55,sw+(iO.z-.5)*.25);lp*=vec3(1.25,1.1,1.25)*s;vC=vec3(sw);${lie('.55')}`, grassFrag, 11, '.22', false, '', .05);
const grassFar = patch(tuft, isTouch ? 7000 : 9000, 560, `float sw=sweepAt(q);float s=ok*mix(1.,smoothstep(44.,80.,length(q-uMowAt)),uMow)*(1.3+iO.w*.8)*mix(.7,1.1,bl)*smoothstep(.25,.65,sw+(iO.z-.5)*.2)*smoothstep(50.,95.,d);lp*=vec3(2.6,1.05,2.6)*s;vC=vec3(sw);${lie('.7')}`, grassFrag, 12, '.12', false, '', .05);
const grassRest = patch(tuft, isTouch ? 6000 : 9000, 84, `float s=ok*uMow*(.42+iO.w*.5)*smoothstep(60.,40.,length(q-uMowAt))*mix(.75,1.15,bl);lp*=vec3(1.05,1.15,1.05)*s;vC=vec3(sweepAt(q));${lie('.2')}`, grassFrag, 13, '.30', false, '', .12); grassRest.visible = false;
const blossom = (() => { // stem and a cupped ring of petals
  const g = new GB(); const st = new THREE.CylinderGeometry(.03, .04, 1, 3, 1).translate(0, .5, 0); g.add(st, null, new V3(0, 0, 0));
  const pt = new THREE.BufferGeometry(); const p = [], ix = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, b = a + .52, c = a - .52, q = p.length / 3; p.push(0, .96, 0, Math.cos(c) * .3, 1.08, Math.sin(c) * .3, Math.cos(b) * .3, 1.08, Math.sin(b) * .3, Math.cos(a) * .52, 1.2, Math.sin(a) * .52); ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } pt.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); pt.setIndex(ix); pt.computeVertexNormals();
  g.add(pt, null, new V3(1, 0, 0), [0, 0], (x, y, z) => ({ c: new V3(1, Math.hypot(x, z) * 1.9, 0) })); return g.build();
})();
// flowers come up in drifts of one color with plain grass between them, never as confetti
// each square of land may hold one drift: its flowers are drawn in toward a middle, dense there and loose at the rim, all of one color
const flowers = patch(blossom, 4000, 330, `float gr=smoothstep(.35,.80,bl)*smoothstep(150.,205.,length(q-vec2(-590.,-385.)));float s=ok*gr*dk*(1.25+iO.w*1.15)*(1.-.75*openAt(q)*step(.5,iO.z))*mix(1.,mix(.36,1.,smoothstep(25.,60.,length(q-uMowAt))),uMow);lp*=vec3(s,s*1.15,s);vT=aC.x;float hu=dh.x;vC=hu<.3?vec3(.94,.48,.42):hu<.55?vec3(.96,.80,.42):hu<.8?vec3(.98,.93,.88):vec3(.64,.56,.86);vC=mix(vC*1.0,vec3(1.,.95,.7),(1.-aC.y)*.7*aC.x);`,
  `vec3 c=mix(vec3(.25,.5,.3),vC,vT);col=lit(c,n,vS)+c*.16;float bk=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),2.5);col+=c*uSunCol*bk*.5;`, 21, '.12', true,
  `vec2 dc=floor(q/55.),dh=fract(sin(vec2(dot(dc,vec2(12.9,78.2)),dot(dc,vec2(39.3,11.1))))*4375.5);vec2 dq=q-(dc+.5)*55.;float da=dh.y*3.14,dl=length(dq)/27.5;dq=vec2(cos(da)*dq.x-sin(da)*dq.y,sin(da)*dq.x+cos(da)*dq.y)*mix(.20,.50,min(dl,1.))*vec2(1.5,.60);q=(dc+.5)*55.+(dh-.5)*16.+dq+(texture2D(uNoise,q*.02).rg-.5)*14.;vec2 dw=abs(iO.xy+floor((uFocus.xz-iO.xy)/330.+.5)*330.-uFocus.xz);float dk=smoothstep(163.,125.,max(dw.x,dw.y))*step(.36,fract(dh.x*7.+dh.y*3.))*smoothstep(1.35,.7,dl);`, .14);
flowers.material.vertexShader = flowers.material.vertexShader.replace('varying vec3 vC;', 'varying vec3 vC;attribute vec3 aC;');

/* sprays of big two-tone leaves on dark stems, close to you */
const spray = (() => {
  const g = new GB(), r = rng(41); for (let b = 0; b < 3; b++) { const a = b * 2.1 + r(), dx = Math.cos(a), dz = Math.sin(a), at = u => [dx * u * .75, u * 1.7 - u * u * .45, dz * u * .75];
    for (let q = 0; q < 6; q++) { const u = .22 + q * .15, [x, y, z] = at(Math.min(1, u)), sd = q == 5 ? 0 : q & 1 ? 1 : -1, la = a + sd * 1.0, L = .46 - q * .02, W = .13, ux = Math.cos(la), uz = Math.sin(la), p = new THREE.BufferGeometry();
      const P = (k, w, h) => [x + ux * L * k - uz * w, y + h + k * .10, z + uz * L * k + ux * w]; p.setAttribute('position', new THREE.Float32BufferAttribute([...P(0, 0, 0), ...P(.45, W, .06), ...P(1, 0, -.05), ...P(0, 0, 0), ...P(1, 0, -.05), ...P(.45, -W, .06)], 3)); p.setIndex([0, 1, 2, 3, 4, 5]); p.computeVertexNormals(); g.add(p, null, new V3(1, 1, 0), [0, 0], (X, Y, Z, i) => ({ c: new V3(1, i < 3 ? 1 : 0, r() < .0 ? 1 : (b * 5 + q) % 7 / 6) })); }
    const s = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 3; i++) { const p = at(i / 3), q = at((i + 1) / 3); sp.push(p[0] - dz * .02, p[1], p[2] + dx * .02, p[0] + dz * .02, p[1], p[2] - dx * .02, ...q); } s.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); s.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]); s.computeVertexNormals(); g.add(s, null, new V3(0, 0, 0)); }
  return g.build();
})();
const sprays = patch(spray, isTouch ? 150 : 210, 150, `float s=ok*(1.-openAt(q))*smoothstep(.3,.6,bl)*smoothstep(.54,.64,tn.r+iO.w*.10)*mix(1.,smoothstep(16.,30.,length(q-uMowAt)),uMow)*(2.8+iO.w*2.6);lp*=s;vT=aC.x;vC=vec3(aC.y,aC.z,iO.z);`,
  `float t=vC.y*.6+vC.z*.5;vec3 hi=mix(vec3(.20,.40,.34),mix(vec3(.36,.55,.34),vec3(.50,.64,.36),step(.72,t)),step(.34,t));vec3 c=mix(hi*vec3(.62,.74,.86),hi,step(.5,vC.x));c=mix(INK*1.3,c,step(.5,vT));col=lit(c,normalize(n+uSun),vS);`, 31, '.12');
sprays.material.vertexShader = sprays.material.vertexShader.replace('varying vec3 vC;', 'varying vec3 vC;attribute vec3 aC;');

/* after dark the lanterns in the bell tower light its posts, its floor and the bell */
const BELLGLOW = `if(uNight>.01){vec3 bt=vW-vec3(0.,${(heightAt(0, -770) + 69.5).toFixed(1)},-770.);float bd=dot(bt,bt);if(bd<420.){float ba=atan(bt.x,bt.z)-.985,bk=ba-1.5708*floor(ba/1.5708+.5);vec3 bl=vec3(sin(ba-bk+.985)*11.2,1.1,cos(ba-bk+.985)*11.2)-bt;float b2=dot(bl,bl);col+=c*vec3(1.,.60,.28)*uNight*((.35+.65*max(dot(n,bl/sqrt(b2)),0.))*1.15/(1.+b2*.06)+.13)*smoothstep(9.,2.,bt.y)*smoothstep(420.,240.,bd);}}`;
/* a plant that would come between you and the eye leans out of the way, like reeds parting */
const partAside = tall => `{vec2 rv=rt-cameraPosition.xz,rp=uPlayer.xz-cameraPosition.xz;float rl=length(rp),top=M[3].y+length(M[1].xyz)*${tall.toFixed(1)};
 if(rl>1.&&rl<40.&&uPlayer.y<top+6.){rp/=rl;float ra=dot(rv,rp),la=dot(rv,vec2(-rp.y,rp.x));float k=smoothstep(rl+9.,rl-3.,ra)*smoothstep(40.,34.,rl)*smoothstep(top+6.,top-3.,uPlayer.y);
  wp.xz+=vec2(-rp.y,rp.x)*(la<0.?-1.:1.)*max(0.,${tall > 100 ? '12.' : tall > 50 ? '13.' : '10.'}-abs(la))*k*smoothstep(0.,max(5.,(uPlayer.y-M[3].y)*.6),wp.y-M[3].y);}}`;
/* material for things built by GB: colour + (sway, glow). kind 'leaf' answers to the bloom. */
const objMat = (o = {}) => mat({
  side: o.side ?? 0, uniforms: o.uniforms,
  vd: 'attribute vec3 aC;attribute vec2 aK;varying vec3 vC;varying vec2 vK;varying float vL;varying float vB;varying float vSh;' + (o.vd || ''),
  fd: 'varying vec3 vC;varying vec2 vK;varying float vL;varying float vB;varying float vSh;' + (o.fd || ''),
  v0: o.v0, v1: `vC=aC;vK=aK;vL=p.y;vec2 rt=(M*vec4(0.,0.,0.,1.)).xz;${o.leaf ? `vB=smoothstep(.12,.5,bloomAt(rt));` : 'vB=1.;'}vSh=${o.nosh ? '1.' : 'mix(bake(wp.xz).b,1.,smoothstep(0.,40.,wp.y-hTex(wp.xz)))*.7+.3'};
 float wk=uBreeze;float gu=texture2D(uNoise,wp.xz*.004-vec2(.55,-.83)*uTime*(.008+.045*uWind)*wk).r-.3;float ph=wp.x*.13+wp.z*.11;
 ${o.cloth ? '' : `wp+=aK.x*wk*(vec3(.55,0.,-.83)*(gu*(1.+3.*uWind)+sin(uTime*1.7+ph)*.25*(.4+uWind))+vec3(0.,sin(uTime*2.6+ph*2.)*.12,0.));`}${o.cloth ? `float cL=floor(aK.x)*.25,ct=fract(aK.x)/.98,br=uBreeze;vec2 cpd=wp.xz-uPlayer.xz;float cpl=length(cpd);float cnear=smoothstep(44.,8.,cpl)*smoothstep(34.,5.,abs(uPlayer.y-wp.y));float cloc=max(cnear*smoothstep(8.,30.,uSpeed)*mix(.55,1.,smoothstep(40.,80.,uSpeed)),cnear*uPGust)+pulseAt(wp.xz)*.7;
 float str=clamp(max(br*(.72+.22*sin(uTime*.9+ph*.6)+gu*.7),cloc),0.,1.1);vec3 wd=normalize(mix(vec3(.552,0.,-.834),vec3(sin(uYaw),0.,cos(uYaw)),clamp(cloc,0.,1.)*.7)+vec3(.0001,0.,0.));
 float cth=1.38*str*(.6+.4*ct);float cw=uTime*(1.6+5.2*br+2.*cloc)-ct*4.6+ph*2.;float ca=cL*ct*(.012+.125*str)*smoothstep(0.,.05,str);vec3 cu=wd*cos(cth)+vec3(0.,sin(cth),0.);
 wp+=wd*(cL*ct*sin(cth));wp.y+=cL*ct*(1.-cos(cth));wp+=cu*(ca*(sin(cw)+.34*sin(cw*2.3+1.1)))+vec3(-wd.z,0.,wd.x)*(ca*.55*sin(cw*.71+2.));wn=normalize(wn+cu*(cos(cw)*.75*str*ct));` : ''}${o.v1 || ''}${o.leaf ? partAside(o.tall || 17) : ''}`,
  f: `if(drowned(vW)){gl_FragColor=vec4(uMistCol,0.);return;}` + (o.f0 || '') + `${o.leaf ? 'vec3 cv=vW-cameraPosition;float cd=length(cv);vec3 cp=uPlayer-cameraPosition;float cl=length(cp);if(cl<40.&&cd<cl+22.){cp/=cl;float ca=dot(cv,cp);float keep=1.;if(cd<5.)discard;if(vK.x>.1){keep=max(smoothstep(3.,8.,length(cv-cp*ca)*cl/max(ca,4.)),smoothstep(cl-1.,cl+3.,ca));if(keep<.98&&smoothstep(.30,.70,texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.8+vW.z*.3)*.06).r)>keep*1.04-.02)discard;}}' : ''}vec3 c=vC;${o.leaf ? 'float gy=dot(c,vec3(.35));c=mix(mix(vec3(gy)*vec3(1.02,.92,.88),c,.46)*.95,c,vB);' : ''}
 vec4 tn=texture2D(uNoise,vW.xz*.05+vW.y*.043);c*=1.+(tn.b-.5)*.45;float plaster=texture2D(uNoise,vec2(vW.x*.11+vW.z*.03,vW.y*.19)).r;c*=1.+(plaster-.5)*.24;n=normalize(n+(tn.rgb-.5)*${o.bump ?? '.5'});float shk=1.;${o.f1 || ''}
 col=lit(c,n,vSh*shk*cloudShade(vW.xz));vec3 v=normalize(vW-cameraPosition);float bs=pow(max(dot(v,uSun),0.),3.);
 col+=c*uSunCol*bs*(vK.x>0.?.55:.1);float rim=pow(1.-abs(dot(n,v)),3.);col+=mix(uAmbS,uSunCol,.5+.5*dot(v,uSun))*rim*.22;
${o.fill ? ` {float dn=dot(n,uSun),sd=max(1.-smoothstep(-.05,.30,dn),1.-smoothstep(.35,.95,vSh*shk*cloudShade(vW.xz))),ds=length(vW-cameraPosition);
  // shade is never a hole: light from the open sky and from the pale ground and mist below comes back into it, a little more with distance
  vec3 bl=uAmbS*(.55+.45*n.y)+uHor*(.34+.30*clamp(-n.y*.5+.5,0.,1.))+uMistCol*.45*smoothstep(75.,0.,vW.y-uMist.w-domeY(vW.xz)*.6)*mistR(vW.xz);
  col+=(c*1.15+vec3(.055,.045,.080))*bl*sd*${o.fill}*mix(.62,1.,smoothstep(60.,420.,ds))*mix(1.,.30,uNight)*(1.-uDeep)*(1.-.6*uCamMist);}` : ''}
 if(vK.y>.001){float gr=abs(dot(n,v));col+=mix(vC*vec3(1.,.60,.30),vC*vec3(1.,.90,.70),smoothstep(.25,.95,gr))*vK.y*(.76+uNight*.62);}${o.leaf || o.cloth ? '' : BELLGLOW}${o.f2 || ''}`
});
const [leafMat, woodMat] = [17, 80].map(tall => objMat({ leaf: true, tall, side: 2, bump: '0.', f1: `if(vK.x>.9){float t=(vK.x-.95)*10.;c=tones(c,t+dot(normalize(n),uSun)*.10,vB)*(gl_FrontFacing?1.:.86);n=normalize(mix(n,uSun,.6));al=.25;}else if(vK.x>.1){foliage(c,n,vW,vB);al=.25;}else{vec4 k=cut(vW,n,.16);c=mix(c*vec3(.80,.84,.92),vec3(.93,.82,.64),smoothstep(.4,.6,k.a)*.26*(1.-.6*uNight));c=mix(c,INK,k.b*.7);}` }));
/* how long a cloth is and how far down it a point lies, in one number: whole part length x 4, fraction the place */
const hangK = (L, t) => Math.max(1, Math.round(L * 4)) + clamp(t) * .98;
const clothMat = (o = {}) => objMat({ cloth: true, side: 2, bump: o.bump || '.16' });
function clothMesh(g, bump) { if (!g.p.length) return null; const m = new THREE.Mesh(g.build(), clothMat({ bump })); m.frustumCulled = false; scene.add(m); return m; }
function hangFlag(g, x, y, z, a, len, col, s = 1, glow = 0) {
  const strip = swap => {
    const p = [], ix = [], n = 8;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = .82 * s * (1 - t * .68);
      if (swap) p.push(0, -t * len * s, -w, 0, -t * len * s, w);
      else p.push(-w, -t * len * s, 0, w, -t * len * s, 0);
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals();
    g.add(f, M4(x, y, z, 1, 1, 1, 0, a, 0), col, [0, glow], (X, Y) => ({ c: Math.floor((-Y) / (len * s) * 5) % 2 ? col : PAL.cream, k: [hangK(len * s, -Y / (len * s)), glow] }));
  };
  strip(false); strip(true);
}
const PAL = { bark: hex(0x7d6a62), bark2: hex(0x8a6a5c), coral: hex(0xe58773), blush: hex(0xefb5a0), teal: hex(0x399789), jade: hex(0x70b381), gold: hex(0xf0c56a), cream: hex(0xfbe9cc), wine: hex(0x944960) };
function shadeBlob(col, lo = .62) { return (x, y) => ({ c: col.clone().multiplyScalar(lerp(lo, 1.12, clamp(y * .5 + .5))) }); }
function leafFringe(g, r, n, size, col, at) { // single leaves, each folded along its spine, breaking the outline of a crown
  const pos = [], nor = [], C = [], K = []; const o = new V3(), u = new V3(), w = new V3(), up = new V3();
  for (let i = 0; i < n; i++) { const a = r() * TAU, e = (r() - .32) * 2.1, [x, y, z] = at(a, clamp(e, -1.2, 1.5)); o.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize(); u.set(-Math.sin(a) * (r() - .5) * 2 + o.x * .8, (r() - .68) * 2.4 + o.y * .3, Math.cos(a) * (r() - .5) * 2 + o.z * .8).normalize(); up.copy(o).addScaledVector(u, -o.dot(u)).normalize(); w.crossVectors(u, up); const L = size * (.75 + r() * .7), W = L * .27, T = clamp(.34 + o.y * .30 + (r() - .5) * .75, 0, .98);
    const P = (k, q, h) => pos.push(x + u.x * L * k + w.x * q + up.x * h, y + u.y * L * k + w.y * q + up.y * h, z + u.z * L * k + w.z * q + up.z * h); const f = L * .10; P(-.5, 0, 0); P(-.02, W, f); P(.5, 0, 0); P(-.5, 0, 0); P(.5, 0, 0); P(-.02, -W, f);
    for (let q = 0; q < 6; q++) { nor.push(o.x, o.y, o.z); C.push(col); K.push(.95 + clamp(T + (q < 3 ? .05 : -.07), 0, 1) * .1); } }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setIndex([...Array(n * 6).keys()]); g.add(b, null, col, [.95, 0], (X, Y, Z, i) => ({ c: C[i], k: [K[i], 0] }));
}
function cloudTree(seed, cols, lod = 1) { // wind-shaped tree with drifting shelves of leaf
  const r = rng(seed), g = new GB(), bend = 1.6 + r();
  let px = 0, pz = 0; for (let i = 0; i < 4; i++) { const nx = px + bend * (.3 + i * .28), h = 2.6; const c = new THREE.CylinderGeometry(.34 - i * .06, .44 - i * .06, h * 1.12, 5, 1); g.add(c, M4((px + nx) / 2, h * (i + .5), pz, 1, 1, 1, 0, 0, -Math.atan2(nx - px, h)), PAL.bark); px = nx; }
  const sh = [[px, 10.6, 0, 4.2], [px - 3.4, 8.2, 1.6, 3.2], [px + 2.6, 8.9, -1.8, 3.1], [px - 1, 12.4, -.6, 2.9], [px - 4.6, 6.4, -1.4, 2.2]];
  const lump = weld(new THREE.IcosahedronGeometry(1, Math.max(0, lod - 1)));
  sh.forEach(([x, y, z, s], i) => { const b = new THREE.IcosahedronGeometry(1, lod), P = b.attributes.position; for (let q = 0; q < P.count; q++) { const X = P.getX(q), Y = P.getY(q), Z = P.getZ(q), k = 1 + .28 * noise(X * 2.1 + i * 7, Z * 2.1 + Y * 1.7 + seed); P.setXYZ(q, X * k, (Y < 0 ? Y * .45 : Y) * k, Z * k); } const bb = weld(b); g.add(bb, M4(x, y, z, s, s * .56, s * .9), cols[i % cols.length], [.55, 0], shadeBlob(cols[i % cols.length]));
    if (lod) leafFringe(g, r, lod > 1 ? 46 : 13, lod > 1 ? 1 : 1.55, cols[i % cols.length], (a, e) => { const R = .86 + r() * .22; return [x + Math.cos(a) * Math.cos(e) * s * R, y + Math.sin(e) * s * .56 * R * (e < 0 ? .45 : 1), z + Math.sin(a) * Math.cos(e) * s * .9 * R]; });
    if (lod) for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, u = s * (.36 + .12 * r()), c = cols[(i + (k & 1)) % cols.length].clone().multiplyScalar(1.04); g.add(lump, M4(x + Math.cos(a) * s * .62, y + s * (.12 + .22 * r()), z + Math.sin(a) * s * .55, u, u * .72, u, 0, a), c, [.6, 0], shadeBlob(c, .74)); } });
  return g.build();
}
function weld(g) { // smooth normals on a faceted sphere
  const P = g.attributes.position, m = new Map(), pos = [], idx = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(); let j = m.get(k); if (j === undefined) { j = pos.length / 3; m.set(k, j); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(j); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
}
function plumeTree(cols, seed, lod = 0) { // tall feather, leaning with the wind
  const g = new GB(), r = rng(seed); g.add(new THREE.CylinderGeometry(.22, .36, 4, 5, 1), M4(0, 2, 0), PAL.bark);
  const prof = []; for (let i = 0; i <= 9; i++) { const t = i / 9; prof.push(new THREE.Vector2(Math.max(.02, 1.9 * Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .9)), t * 15)); }
  const l = new THREE.LatheGeometry(prof, 9), P = l.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = y / 15, a = Math.atan2(P.getZ(i), P.getX(i)); const k = 1 + .22 * Math.sin(a * 3 + y * 1.3) + .1 * Math.sin(y * 3.1); P.setXYZ(i, P.getX(i) * k + 2.4 * t * t, y, P.getZ(i) * k); } l.computeVertexNormals();
  g.add(l, M4(0, 2.2, 0), cols[0], [.5, 0], (x, y) => ({ c: cols[0].clone().multiplyScalar(.62).lerp(cols[1], clamp(y / 15)), k: [.15 + y / 15 * .7, 0] })); if (lod) leafFringe(g, r, lod > 1 ? 150 : 46, lod > 1 ? .9 : 1.35, cols[0].clone().lerp(cols[1], .3), a => { const t = .06 + r() * .92, R = 1.85 * Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .9) + .1; return [Math.cos(a) * R + 2.4 * t * t, 2.2 + t * 15, Math.sin(a) * R]; }); return g.build();
}
const treeSet = l => [cloudTree(1, [PAL.teal, PAL.jade], l), cloudTree(5, [PAL.coral, PAL.blush], l), plumeTree([PAL.teal, hex(0xb7d384)], 3, l), cloudTree(9, [PAL.gold, hex(0xf3d89a)], l), plumeTree([PAL.wine, PAL.blush], 4, l)];
const CLEAR = [[STAIR.x + 45, STAIR.z, 74], [WOOD.x, WOOD.z, 196], [-545, 388, 46], [-645, 234, 52], [801, -271, 40]], blocked = (x, z, m) => CLEAR.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + m) || RIVERS.some(R => R.P.some(q => Math.abs(q.x - x) < 15 + m && Math.hypot(q.x - x, q.z - z) < 15 + m));
const TREES = treeSet(0), TREES1 = treeSet(1), TREES2 = treeSet(2), treeCells = [];
{
  const r = rng(99), cells = new Map(), Q = 14; let tries = 0, count = 0; const max = 1700;
  while (count < max && tries++ < 40000) {
    const x = (r() - .5) * 2300, z = (r() - .5) * 2300, h = heightAt(x, z); if (h < 3 || h > 170) continue; const h2 = heightAt(x + 5, z), h3 = heightAt(x, z + 5); if (Math.hypot(h2 - h, h3 - h) > 2.6) continue;
    const dn = fbm(x * .006 + 80, z * .006, 3); if (dn < .06 + r() * .1) continue; if (Math.hypot(x, z + 850) < 210) continue; if (Math.hypot(x - 690, z + 20) < 150) continue;
    if (openAt(x, z) > .08) { count += r() < .5 ? 1 : 0; continue; } if (blocked(x, z, 0)) continue; const pick = noise(x * .004 + 5, z * .004 + 60); let t = pick < -.18 ? 1 : pick < .12 ? 0 : pick < .3 ? 2 : 3; if (r() < .16) t = 4; if (r() < .1) t = 1;
    const s = .8 + r() * r() * 1.5, k = `${t}|${Math.floor((x + 1200) / 2400 * Q)}|${Math.floor((z + 1200) / 2400 * Q)}`; if (!cells.has(k)) cells.set(k, []);
    const M = M4(x, h - .5, z, s, s * (.9 + r() * .35), s, 0, (r() - .5) * 1.2 - .9, 0); if (trackAt(x, z) < .3) { cells.get(k).push(M); stampShadow(x, z, 6 * s, .5); } count++;
  }
  ISLES.forEach(([ix, iz, ir], n) => { for (let i = 0; i < 13; i++) { const a = r() * TAU, d = ir * (.06 + .46 * Math.sqrt(r())), x = ix + Math.cos(a) * d, z = iz + Math.sin(a) * d, h = heightAt(x, z); if (h < 3) continue; const t = i === 0 ? 1 : i % 3 ? 0 : 2, s = .55 + r() * .75, k = `${t}|isle${n}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(M4(x, h - .5, z, s, s * 1.05, s, 0, r() * TAU, 0)); stampShadow(x, z, 6 * s, .5); } });
  { const x = OPEN[0][0] - 62, z = OPEN[0][1] - 40, h = heightAt(x, z); cells.set('0|open|0', [M4(x, h - .8, z, 3.1, 2.7, 3.1, 0, 1.1, 0)]); stampShadow(x, z, 24, .5); } // the one tree everybody steers by
  for (const [k, a] of cells) { const t = +k.split('|')[0], im = new THREE.InstancedMesh(TREES[t], leafMat, a.length); a.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im); treeCells.push({ im, t, c: im.boundingSphere.center, r: im.boundingSphere.radius }); }
}
function updateTrees(q) { for (const o of treeCells) { const d = (o.c.distanceTo(camera.position) - o.r) / q; o.im.geometry = (d < 25 ? TREES2 : d < 270 ? TREES1 : TREES)[o.t]; } }
/* reedspires: hollow reeds as tall as cathedrals */
const SPIRES = [], REEDS = { im: null, L: [], a: null };
{
  const r = rng(5), g = new GB(), R0 = PLACES.reeds;
  const spire = new GB(); const H0 = 92, S = 74, rad = 9, pos = [], idx = [], R1 = 17;
  // the stem climbs, then furls into a crozier
  const path = t => { if (t < .5) { const q = t / .5; return [5 * Math.sin(q * 3.1) * q, q * H0, 5 * q * q]; } const u = (t - .5) / .5, th = Math.PI - u * Math.PI * 3.7, r = R1 * (1 - .84 * Math.pow(u, .82)); return [5 * Math.sin(3.1) + R1 + Math.cos(th) * r, H0 + Math.sin(th) * r, 5 + u * 5]; };
  const P0 = [], T0 = []; for (let i = 0; i <= S; i++) { const t = i / S; P0.push(new V3(...path(t))); T0.push(new V3(...path(Math.min(1, t + .004))).sub(new V3(...path(Math.max(0, t - .004)))).normalize()); }
  const rr = t => lerp(4.3, 1.0, Math.pow(t, .9)) + 3 * Math.pow(1 - t, 26) + (t > .97 ? 1.3 : 0);
  for (let i = 0; i <= S; i++) { const t = i / S, zz = new V3(0, 0, 1), xx = new V3().crossVectors(T0[i], zz).normalize(); zz.crossVectors(xx, T0[i]).normalize(); const q = rr(t) * (1 + .10 * Math.pow(Math.abs(Math.cos(t * 44)), 10)); for (let j = 0; j <= rad; j++) { const a = j / rad * TAU, fl = 1 + .13 * Math.cos(a * 3); pos.push(P0[i].x + (xx.x * Math.cos(a) + zz.x * Math.sin(a)) * q * fl, P0[i].y + (xx.y * Math.cos(a) + zz.y * Math.sin(a)) * q * fl, P0[i].z + (xx.z * Math.cos(a) + zz.z * Math.sin(a)) * q * fl); } }
  for (let i = 0; i < S; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const tube = new THREE.BufferGeometry(); tube.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tube.setIndex(idx); tube.computeVertexNormals();
  const cA = hex(0x347076), cB = hex(0x66aa88), cC = hex(0xeabc90), cD = hex(0xe68674);
  spire.add(tube, null, cA, [0, 0], (x, y, z, i) => { const t = Math.floor(i / (rad + 1)) / S, st = (i % (rad + 1)) % 3 == 0 ? 1.12 : .88; const c = cA.clone().lerp(cB, smooth(.05, .42, t)).lerp(cC, smooth(.42, .7, t)).lerp(cD, smooth(.75, 1, t)).multiplyScalar(st); return { c, k: [smooth(.1, 1, t) * 1.4, 0] }; });
  // a mane of leaflets on the outside of the curl, seed lanterns hanging beneath it
  for (let i = 30; i < 66; i++) for (const sd of [-1, 1]) { const t = i / S, c = new V3(5 * Math.sin(3.1) + R1, H0, 7), o = i < 38 ? new V3(-1, .1, 0) : P0[i].clone().sub(c).setZ(0).normalize(), L = 9 * Math.sin(Math.PI * smooth(28, 68, i)) + 2, w = 1.1, T = T0[i], b0 = P0[i], n = 4, p = [], ix = []; for (let q = 0; q <= n; q++) { const u = q / n, ww = w * Math.sin(Math.PI * (u * .9 + .08)), cv = b0.clone().addScaledVector(o, L * u * (1 - .25 * u)).addScaledVector(T, -L * .55 * u * u); cv.z += sd * L * .55 * u; p.push(cv.x - T.x * ww, cv.y - T.y * ww, cv.z, cv.x + T.x * ww, cv.y + T.y * ww, cv.z); if (q < n) ix.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); spire.add(f, null, PAL.teal, [1, 0], (x, y, z, q) => ({ c: PAL.teal.clone().lerp(t > .62 ? PAL.gold : hex(0xc9dd7c), (q >> 1) / n), k: [1.4 + (q >> 1) / n * 1.6, 0] })); }
  for (const i of [44, 47, 50, 53]) { const b0 = P0[i], l = 7 + (i % 3) * 3.5; spire.add(new THREE.CylinderGeometry(.09, .09, l, 3, 1), M4(b0.x, b0.y - l / 2, b0.z), PAL.teal, [1.5, 0]); spire.add(new THREE.SphereGeometry(1, 8, 7), M4(b0.x, b0.y - l - 1.4, b0.z, 1.25, 2, 1.25), hex(0xffc873), [1.7, .5], (x, y) => ({ c: hex(0xf0836c).lerp(hex(0xffdc8c), clamp(.5 - y * .6)), k: [1.7, clamp(.35 - y * .5)] })); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, p = [], ix = []; for (let q = 0; q <= 5; q++) { const u = q / 5, out = 4 + 15 * u, y = 9 * Math.sin(u * 2.5), w = 2.3 * Math.sin(Math.PI * (u * .92 + .05)); p.push(out, y + .4 * w, -w, out, y, 0, out, y + .4 * w, w); if (q < 5) { const k = q * 3; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setIndex(ix); f.computeVertexNormals(); spire.add(f, M4(0, 0, 0, 1, 1, 1, 0, a, 0), PAL.teal, [.3, 0], x => ({ c: PAL.teal.clone().lerp(PAL.jade, clamp(x / 19)), k: [.02 + x * .03, 0] })); }
  const sg = spire.build(), ms = []; let c = 0;
  for (let t = 0; t < 4000 && c < 54; t++) { const a = r() * TAU, d = 90 + 290 * Math.sqrt(r()), x = R0[0] + Math.cos(a) * d, z = R0[1] + Math.sin(a) * d; if (SPIRES.some(s => Math.hypot(s.x - x, s.z - z) < 34)) continue; const h = heightAt(x, z); if (h < -2 || blocked(x, z, 6)) continue; const s = .5 + r() * .95; SPIRES.push({ x, z, r: 6 * s + 3, top: h + 110 * s, s }); REEDS.L.push({ x, z, top: h + 110 * s, w: TAU / (2.6 + 1.5 * s), a: 0, b: 0, c: 0, d: 0, va: 0, vb: 0, vc: 0, vd: 0 }); ms.push(M4(x, h - 3, z, s, s * (.9 + r() * .4), s, 0, r() * TAU, 0)); stampShadow(x, z, 24 * s, .45); stampShadow(x, z, 8 * s, .5); c++; }
  // kept in eight wedges around the grove, so the reeds behind you are not drawn. Every wedge reads its own stretch of one list of bends
  const wedge = REEDS.L.map((q, i) => [Math.min(7, (Math.atan2(q.z - R0[1], q.x - R0[0]) + Math.PI) / TAU * 8 | 0), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), L0 = REEDS.L.slice(); REEDS.L = wedge.map(w => L0[w[1]]); REEDS.a = new Float32Array(c * 4); REEDS.at = []; REEDS.im = [];
  // the whole stem leans, the crown a beat later, and it stays as tall as it was: what goes sideways comes off the height
  const reedMat = objMat({ leaf: true, tall: 115, side: 2, bump: '.35', fill: '.30', vd: 'attribute vec4 aBend;', v1: 'float sH=length(M[1].xyz)*110.;float su=clamp((wp.y-M[3].y)/sH,0.,1.12);vec2 so=(aBend.xy*(.55*su*su)+aBend.zw*(.75*su*su*su))*sH;wp.xz+=so;wp.y-=dot(so,so)/(sH*max(su,.15)*1.7);' });
  for (let k = 0, i0 = 0; k < 8; k++) {
    const own = wedge.filter(w => w[0] === k), n = own.length; if (!n) continue; const g = new THREE.BufferGeometry(); g.setIndex(sg.index); for (const a in sg.attributes) g.setAttribute(a, sg.attributes[a]);
    const at = new THREE.InstancedBufferAttribute(REEDS.a.subarray(i0 * 4, (i0 + n) * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aBend', at); REEDS.at.push(at); i0 += n;
    const im = new THREE.InstancedMesh(g, reedMat, n); own.forEach((w, i) => im.setMatrixAt(i, ms[w[1]])); im.computeBoundingSphere(); im.boundingSphere.radius += 40; im.matrixAutoUpdate = false; scene.add(im); REEDS.im.push(im);
  }
}
/* great stone arches over the canyon */
const ARCHES = [];
{
  const g = new GB();
  for (const [i, s, tw] of [[1, 1, .2], [2, 1.2, -.1], [3, .95, .25], [4, 1.15, -.2], [5, 1.05, .1], [6, 1.25, 0]]) {
    const [x, z] = CANYON[i], [px, pz] = CANYON[i - 1], [nx, nz] = CANYON[Math.min(7, i + 1)], ang = Math.atan2(nx - px, nz - pz) + tw, R = 62 * s;
    const t = new THREE.TorusGeometry(R, 11 * s, isTouch ? 14 : 20, isTouch ? 48 : 72, Math.PI), P = t.attributes.position; for (let q = 0; q < P.count; q++) { const X = P.getX(q), Y = P.getY(q), Z = P.getZ(q), a = Math.atan2(Y, X), foot = 1 + 1.1 * Math.pow(Math.abs(Math.cos(a)), 6), c = Math.cos(a) * R, d = Math.sin(a) * R, k = foot * (1 + .5 * noise(a * 4 + i * 3, Z * .06 + i) + .13 * noise(a * 15 + i, Math.atan2(Z, Math.hypot(X, Y) - R) * 1.6 + 7)) * (1 + .12 * Math.sin(Y * .55)); P.setXYZ(q, c + (X - c) * k, (d + (Y - d) * k) * 1.05, Z * k * 1.15); } t.computeVertexNormals();
    const m = M4(x, -4, z, 1, 1, 1, 0, ang, 0); g.add(t, m, PAL.cream); ARCHES.push({ x, z, y: 34 * s, R, ang });
    for (let q = 0; q < 6; q++) stampShadow(x + Math.cos(ang) * R * Math.cos(q / 5 * Math.PI), z - Math.sin(ang) * R * Math.cos(q / 5 * Math.PI), 18, .4);
  }
  const am = objMat({ bump: '.9', fd: LAND_GLSL, f1: 'c=mix(rockCol(vW,texture2D(uNoise,vW.xz*.0045).r),vec3(.50,.49,.47),step(length(vW.xz-vec2(0.,60.)),425.))*(1.+(tn.b-.5)*.4);float mo=smoothstep(.45,.8,n.y+(tn.r-.5)*.7);c=mix(c,mix(vec3(.72,.6,.44),vec3(.35,.62,.38),bloomAt(vW.xz)),mo*.85);', f2: 'float rr=redRock(vW)*(1.-uNight);if(rr>.01)col+=c*vec3(1.,.62,.44)*rr*(.10+.24*smoothstep(.35,-.5,dot(n,uSun)))*(.55+.45*smoothstep(.6,-.6,n.y))*dot(uSunCol+uAmbS,vec3(.4));' });
  // boulders where the island shores have crumbled into the lake, big, medium, small, in a few clumps
  const r = rng(77);
  for (const [ix, iz, ir] of ISLES) for (let c = 0; c < 4; c++) {
    const a = c * 1.7 + r() * .9; let d = ir * 1.1; while (d > 8 && heightAt(ix + Math.cos(a) * d, iz + Math.sin(a) * d) < (c ? .5 : 13)) d -= 2;
    for (let i = 0; i < 5; i++) {
      const s = [6.5, 3.6, 2.4, 1.5, 1][i] * (.75 + r() * .5), o = i ? 5 + i * 2.4 : 0, b = r() * TAU, x = ix + Math.cos(a) * d + Math.cos(b) * o, z = iz + Math.sin(a) * d + Math.sin(b) * o, y = heightAt(x, z); if (y < -7) continue;
      const k = new THREE.IcosahedronGeometry(1, 1), P = k.attributes.position; for (let q = 0; q < P.count; q++) { const X = P.getX(q), Y = P.getY(q), Z = P.getZ(q), f = 1 + .5 * noise(X * 1.7 + c * 5 + i, Z * 1.7 + Y * 1.3 + ix); P.setXYZ(q, clamp(X * f, -.8, .66), Math.min(Y * f, .5 + X * .3), clamp(Z * f, -.7, .85)); } k.computeVertexNormals();
      g.add(k, M4(x, Math.max(y, -1.5) + s * .15, z, s * 1.25, s, s, 0, r() * TAU, (r() - .5) * .4), PAL.cream); if (i < 2) stampShadow(x, z, s * 1.8, .4);
    }
  }
  scene.add(new THREE.Mesh(g.build(), am));
}

/* water leaves: rafts of round pads with cup flowers, rocking in the shallows */
{
  const r = rng(808), g = new GB(), P = [], pad = (x, z, s, c) => { const f = new THREE.CircleGeometry(s, 9, .35, TAU - .7).rotateX(-Math.PI / 2); g.add(f, M4(x, .12 + r() * .05, z, 1, 1, 1, 0, r() * TAU), c, [0, .02]); };
  pad(0, 0, 2.1, hex(0x4fae72)); pad(3.1, .9, 1.5, hex(0x86bf5e)); pad(-1.2, 2.9, 1.7, hex(0x3b9478)); pad(1.6, -2.9, 1.2, hex(0xb7c765)); pad(-3.2, -.6, 1.1, hex(0xe08d6a));
  for (const [x, z, k] of [[.5, .3, 1], [3.2, .8, .7]]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.add(new THREE.ConeGeometry(.26 * k, 1.05 * k, 4), M4(x + Math.cos(a) * .34 * k, .55 * k, z + Math.sin(a) * .34 * k, 1, 1, 1, Math.sin(a) * .6, 0, -Math.cos(a) * .6), i % 2 ? hex(0xffe9d6) : hex(0xffb9a4), [0, .08]); }
  for (let t = 0; t < 26000 && P.length < 620; t++) { const x = (r() - .5) * 2200, z = (r() - .5) * 2200, h = heightAt(x, z); if (h > -.9 || h < -4.5 || noise(x * .021 + 9, z * .021) < .12 || Math.hypot(x - 130, z - 720) < 230) continue; for (let q = 0; q < 3 && P.length < 620; q++) { const X = x + (r() - .5) * 26, Z = z + (r() - .5) * 26; if (heightAt(X, Z) > -.7) continue; const s = .7 + r() * .9; P.push(M4(X, .05, Z, s, s, s, 0, r() * TAU, 0)); } }
  const pg = g.build(), pm = objMat({ side: 2, bump: '.25', v1: 'wp.y+=sin(uTime*1.1+wp.x*.2+wp.z*.17)*.10;' }), beds = new Map(); // by stretch of water, so only the rafts in view are drawn
  for (const m of P) { const k = Math.floor(m.elements[12] / 320) + '|' + Math.floor(m.elements[14] / 320); if (!beds.has(k)) beds.set(k, []); beds.get(k).push(m); }
  for (const a of beds.values()) { const im = new THREE.InstancedMesh(pg, pm, a.length); a.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.boundingSphere.radius += 1; im.renderOrder = 2; im.matrixAutoUpdate = false; scene.add(im); }
}
