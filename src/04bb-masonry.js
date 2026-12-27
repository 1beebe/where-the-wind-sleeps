/* ===== masonry: the hand that builds everything people made =====
   One material draws plaster, stone, tile, shingle, concrete, ivy and deep-set windows, and one low-cost
   shadow picture from the sun lets walls, eaves and washing throw real shade on each other. */
const TY = { plain: 0, plaster: 1, stone: 2, tile: 3, window: 4, arch: 5, door: 6, city: 7, ivy: 8, concrete: 9, shingle: 10, plank: 11, gate: 12 };
const ARCH_GLSL = /* glsl */`
varying vec4 vU;varying vec2 vO;
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
// distance outside an opening; ar rounds its head
float inA(vec2 q,vec2 h,float ar){vec2 d=abs(q)-h;float r=max(d.x,d.y);if(ar>.5&&q.y>h.y-h.x)r=length(vec2(q.x,q.y-h.y+h.x))-h.x;return r;}
// uneven courses of stone: x tone, y joint, zw place within the stone
vec4 ashlar(vec2 p,float s){float r=floor(p.y/s+.18*sin(p.x*.31+p.y));float w=s*(1.5+.9*hsh(vec2(r,3.1)));float x=p.x/w+r*.47+hsh(vec2(r,7.7));float c=floor(x);vec2 f=vec2(fract(x),fract(p.y/s+.18*sin(p.x*.31+p.y)));
 float cut=.5+.24*(hsh(vec2(c,r))-.5);float half2=step(.62,hsh(vec2(c+3.,r)));float id=c*2.+half2*step(cut,f.x);vec2 e=min(f,1.-f)*vec2(w,s);float j=min(e.x,e.y);if(half2>.5)j=min(j,abs(f.x-cut)*w);return vec4(hsh(vec2(id,r)),j,f);}
vec3 stoneCol(vec3 c,vec2 uv,float s,float px,inout vec3 n,vec3 T){vec4 a=ashlar(uv,s);float fd=smoothstep(s*.55,s*.16,px);vec3 k=c*mix(.86,1.12,a.x);k=mix(k,k*vec3(.92,.99,1.08),step(.72,fract(a.x*7.)));k=mix(k,k*vec3(1.10,.98,.86),step(.76,fract(a.x*13.)));
 float jt=smoothstep(s*.02,s*.11,a.y);k*=mix(1.,mix(.62,1.,jt),fd);k*=1.+.10*smoothstep(.72,.95,a.w)*jt*fd;n=normalize(n+(T*(a.z-.5)*.22+vec3(0.,(a.w-.5)*.35,0.))*fd*(1.-smoothstep(s*.10,s*.3,a.y)));return k;}
/* looking through a wall with real thickness: the ray is followed to the back of the opening, and the sun is asked whether it reaches there too */
void openingAt(inout vec3 c,inout vec3 n,inout float shk,inout float lamp,vec2 q,vec2 h,float ar,float D,float kd,float lt,float id,vec3 ng,vec3 T,vec3 wc,float aa){
 vec3 V=normalize(vW-cameraPosition);vec3 vt=vec3(dot(V,T),V.y,max(-dot(V,ng),.10));vec3 L=vec3(dot(uSun,T),uSun.y,max(dot(uSun,ng),.02));
 vec2 p=q+vt.xy/vt.z*D;float b=inA(p,h,ar);
 float sun=smoothstep(.04,-.04,inA(p+L.xy/L.z*D,h,ar))*step(.03,dot(uSun,ng));
 vec3 rv=wc*(p.y<-h.y?vec3(1.02):p.y>h.y?vec3(.42,.40,.46):vec3(.62,.60,.64));
 if(kd>2.5){ // an empty room: walk the ray to whichever wall it meets
  vec3 o=vec3(q+h,0.);vec2 rm=h*2.+vec2(.8,.9);o.xy+=vec2(.4,.35);float Z=5.5;vec3 iv=1./(vt+vec3(1e-4));vec3 t3=max((vec3(rm,Z)-o)*iv,(vec3(0.)-o)*iv);float tt=min(t3.x,min(t3.y,t3.z));vec3 hp=o+vt*tt;
  vec3 rc=tt==t3.y?(vt.y>0.?vec3(.24,.23,.27):vec3(.46,.42,.38)):tt==t3.z?vec3(.34,.35,.37):vec3(.29,.29,.33);rc*=mix(1.25,.30,clamp(hp.z/Z,0.,1.));
  float sp=smoothstep(.1,-.1,inA((hp+L*(hp.z/L.z)*vec3(1.,1.,-1.)).xy-h-vec2(.4,.35),h,ar))*step(.03,dot(uSun,ng));c=mix(wc,vec3(.75,.72,.70),.4)*rc*1.5;shk*=mix(.0,1.,sp);c=mix(c,vec3(.33,.45,.30),smoothstep(.5,.62,texture2D(uNoise,hp.xz*.13+id).r)*step(hp.y,.05)*.8);
  if(b>0.)c=mix(c,rv,smoothstep(0.,.05,b)*step(tt*vt.z,D+9.)*0.);lamp=lt*(.25+.6*smoothstep(rm.y,0.,hp.y))*(1.-.5*hp.z/Z);n=ng;return;}
 float ins=smoothstep(aa,-aa,b);vec3 bk;float gl=0.;
 if(kd<.5){ // glass, bars and sometimes a curtain
  vec2 w=vec2(.075+aa*.4);float br=max(smoothstep(w.x,w.x*.5,abs(p.x)),smoothstep(w.x,w.x*.5,abs(p.y-h.y*.22)));br=max(br,smoothstep(-.13,-.09,b));
  vec3 rf=skyCol(reflect(V,ng)*vec3(1.,.6,1.)+vec3(0.,.15,0.));float fr=.22+.6*pow(1.-max(-dot(V,ng),0.),3.);vec3 g=mix(vec3(.07,.12,.16),rf*.62,fr);
  float cu=step(.45,fract(id*7.3))*smoothstep(.36,.40,abs(p.x)/h.x+.06*sin(p.y*5.+id*9.))*step(-h.y*.7,p.y);g=mix(g,vec3(.62,.55,.47),cu*.75);
  gl=lt*(1.-br)*mix(1.,.55,cu)*(.72+.35*smoothstep(-h.y,h.y,p.y));g=mix(g,vec3(1.,.72,.38),lt*.62);bk=mix(g,c*.92,br);if(br<.5)sun*=.45;}
 else if(kd<1.5){float pl=fract(p.x/.34);bk=c*mix(.66,1.06,smoothstep(0.,.10+aa,pl)*smoothstep(1.,.92-aa,pl))*(.88+.24*hsh(vec2(floor(p.x/.34),id*9.)));bk*=mix(.55,1.,smoothstep(.05,.10,abs(abs(p.y+h.y*.1)-h.y*.55)));bk=mix(bk,vec3(.85,.66,.34),smoothstep(.10,.07,length(p-vec2(h.x*.55,-h.y*.08))));}
 else{bk=vec3(.10,.10,.13)*(1.+.8*smoothstep(-h.y,h.y,-p.y));gl=lt*.8;bk=mix(bk,vec3(1.,.70,.36),lt*.5);}
 c=mix(rv,bk,ins);shk*=mix(p.y<-h.y?1.:.30,sun,ins);lamp=gl*ins;n=ng;}
`;
const ARCH_F1 = /* glsl */`
 vec3 ng=normalize(vN);bool inn=dot(ng,vW-cameraPosition)>0.;float ty=floor(vU.z+.004),sd=floor((vU.z-ty)*64.+.5)/64.;float lamp=0.;
 vec3 q3=floor(vW*vec3(1.1,1.6,1.1))/1.6;float tr=vU.w<38.?texture2D(uNoise,q3.xz*.045+q3.y*.052).r*15.-6.2+hsh(q3.xy+q3.z)*1.3:-9.;if(ty!=8.&&vU.w<tr)discard;
 if(vK.x>.9){c=tones(c,(vK.x-.95)*10.+dot(n,uSun)*.1,1.);n=normalize(mix(n,uSun,.6));shk=mix(.55,1.,sunAt(vW,ng));al=.25;}
 else if(vK.x>.12){foliage(c,n,vW,1.);shk=mix(.55,1.,sunAt(vW,ng));al=.25;}
 else{
 if(inn){ng=-ng;n=-n;}
 shk=mix(1.,sunAt(vW,ng),smoothstep(.0,.14,dot(ng,uSun)));
 vec3 T=normalize(vec3(ng.z,0.,-ng.x)+vec3(1e-5,0.,0.));bool flat1=abs(ng.y)>.75;vec2 uv=vO.x>.5&&ty!=4.&&ty!=5.&&ty!=6.&&ty!=12.?vU.xy:flat1?vW.xz:vec2(dot(vW.xz,T.xz),vW.y);float px=max(fwidth(uv.x),fwidth(uv.y));
 vec4 ta=texture2D(uNoise,uv*.043+sd*3.1),tb=texture2D(uNoise,uv*.17+sd*1.7);
 if(ty==1.){ // lime plaster, laid on by hand and lost in places
  c*=mix(.93,1.07,smoothstep(.36,.64,ta.b))*(1.+(tb.g-.5)*.16);float st=texture2D(uNoise,vec2(uv.x*.21+sd,uv.y*.018)).g;c=mix(c,c*vec3(.74,.72,.72),smoothstep(.56,.74,st)*.75);
  float lo=ta.r*.8+tb.r*.34+.16*smoothstep(5.,0.,vO.y)-.80;float m=smoothstep(.0,.012+px*.1,lo);float rm=smoothstep(-.035,0.,lo)*(1.-m);if(m>.01){vec3 nn=n;vec3 s=stoneCol(mix(vec3(.66,.50,.42),c,.35),uv,.42,px,nn,T);c=mix(c,s*1.06,m);n=mix(n,nn,m);}c*=1.+rm*.16;c*=1.-.28*smoothstep(.05,.0,lo)*m;
  float dm=smoothstep(3.4,.0,vO.y+(ta.g-.5)*4.);c=mix(c,c*vec3(.64,.70,.66),dm*.75);c=mix(c,INK,texture2D(uLeaf,uv*.05+sd).b*.30*smoothstep(.12,.02,px));}
 else if(ty==2.){c=stoneCol(c,uv,flat1?.95:.62,px,n,T);c*=.90+.24*ta.b;float ms=smoothstep(.56,.70,tb.r*.5+ta.g*.6+(flat1?.04:0.)+.10*smoothstep(3.,0.,vO.y));c=mix(c,mix(vec3(.30,.42,.30),vec3(.52,.60,.33),tb.b),ms*.62);}
 else if(ty==3.||ty==10.){ // tiles: u runs along the eave, v down the slope
  float W=ty==3.?.78:.92,Hh=ty==3.?1.05:.98;float r=vU.y/Hh,ri=floor(r),fr=fract(r);float cu=vU.x/W+(ty==10.?mod(ri,2.)*.5:0.);float ci=floor(cu),fx=fract(cu)-.5;
  float lip=ty==3.?fx*fx*.9:fx*fx*2.2;if(vO.y>0.&&vU.y>vO.y-.05-lip*1.1)discard;float fd=smoothstep(.62,.18,px);float id=hsh(vec2(ci,ri)+sd*31.);
  float f2=fr+lip*.55;float ri2=ri+floor(f2);f2=fract(f2);id=hsh(vec2(ci,ri2)+sd*31.);vec3 t=c*mix(.80,1.17,id);t=mix(t,t*vec3(1.14,.95,.78),step(.80,fract(id*9.)));t=mix(t,t*vec3(.72,.76,.84),step(.86,fract(id*23.)));
  float sh1=smoothstep(.0,.20,f2);t*=mix(1.,mix(.50,1.,sh1)*(1.+.13*smoothstep(.7,1.,f2)),fd);
  if(ty==3.){float g=cos(fx*6.283);t*=mix(1.,.80+.24*g,fd);n=normalize(n+T*sin(fx*6.283)*.55*fd);}else t*=mix(1.,mix(.72,1.,smoothstep(.5,.42,abs(fx))),fd);
  c=t;float li=smoothstep(.58,.70,tb.r*.55+ta.r*.55);c=mix(c,mix(vec3(.56,.60,.40),vec3(.76,.74,.56),tb.g),li*.55);}
 else if(ty==4.||ty==5.||ty==6.||ty==12.){float ar=ty==5.||ty==12.?1.:0.;vec2 h=vO,q=vU.xy;float id=sd;float b=inA(q,h,ar);float aa=max(px,.004);
  if(b>.42)discard;if(b>0.){vec3 s=c;if(ar>.5){float an=q.y>h.y-h.x?atan(q.x,q.y-h.y+h.x)*2.6:q.y*1.45;float f=fract(an+.5);c=vec3(.80,.72,.62)*(.86+.24*hsh(vec2(floor(an+.5),sd)))*mix(.62,1.,smoothstep(.0,.12,min(f,1.-f)))*mix(.7,1.,smoothstep(.42,.34,b));}else c=mix(vec3(.86,.79,.69),c,.15)*mix(.75,1.,smoothstep(.42,.36,b));c*=.92+.2*tb.g;}
  else openingAt(c,n,shk,lamp,q,h,ar,ty==12.?1.1:ty==6.?.34:.40,ty==4.||ty==5.?0.:ty==6.?1.:2.,step(.62,sd)*(ty==6.?0.:1.),id,ng,T,vec3(.80,.72,.62),aa);}
 else if(ty==7.){ // storeys of the old city; vO.x picks the pattern, uv in metres
  float kd=vO.y;vec2 cs=kd<.5?vec2(4.2,3.8):kd<1.5?vec2(8.4,3.8):kd<2.5?vec2(2.8,3.8):vec2(4.6,5.7);vec2 g=vU.xy/cs,id=floor(g);vec2 q=(fract(g)-.5)*cs;vec2 h=kd<.5?vec2(1.35,1.15):kd<1.5?vec2(3.75,.95):kd<2.5?vec2(.72,1.45):vec2(1.35,2.1);q.y-=kd>2.5?-.2:.12;
  float hs=hsh(id+floor(sd*50.));float bl=step(.90,fract(hs*17.));float aa=max(px,.01);float b=inA(q,h,kd>2.5?1.:0.);
  // board marks, lost skin and rust under every sill
  c*=(1.+(tb.g-.5)*.24)*mix(.93,1.13,smoothstep(.34,.66,ta.b));float bd=fract(vU.y/.63);c*=mix(1.,.90+.12*smoothstep(.0,.12,bd),smoothstep(.3,.08,px));
  float stk=texture2D(uNoise,vec2(vU.x*.17+sd,vU.y*.012)).g;c=mix(c,c*vec3(.66,.68,.71),smoothstep(.54,.74,stk)*.62);float un=smoothstep(-h.y,-h.y-.1,q.y)*smoothstep(-h.y-2.2,-h.y,q.y)*smoothstep(h.x+.1,h.x-.2,abs(q.x));c=mix(c,vec3(.44,.36,.33),un*step(.55,fract(hs*5.))*smoothstep(.45,.62,texture2D(uNoise,vec2(vU.x*.6,vU.y*.04)).b)*.7);
  // where the last coat of paint is still holding on, in long pale runs along a storey
  float pt=texture2D(uNoise,vec2(vU.x*.021+sd*3.,floor(vU.y/3.8)*.23+sd)).r+(texture2D(uNoise,vec2(vU.x*.3,vU.y*.05+sd)).g-.5)*.34;c=mix(c,vec3(.80,.82,.83)*(.86+.24*tb.g),smoothstep(.565,.60,pt)*.5);
  float lo=ta.r*.8+tb.r*.34-.765;float m=smoothstep(0.,.012,lo);c=mix(c,mix(vec3(.52,.47,.46),vec3(.42,.43,.45),step(.86,fract(vU.x/.5)))*(.8+.4*tb.b),m*.9);c*=1.-.25*smoothstep(.04,0.,lo)*m;
  float rmA=smoothstep(.20,.12,b)*smoothstep(-.02,.02,b);c*=1.+.14*rmA;
  if(b<aa&&bl<.5){vec3 wc=c;vec3 cc=vec3(.50,.55,.55);float emp=step(.50,hs);float lt=step(mix(.955,.90,uNight),hs);float s0=shk;openingAt(cc,n,shk,lamp,q,h,kd>2.5?1.:0.,.75,emp>.5?3.:0.,lt,hs,ng,T,wc,aa);float k=smoothstep(aa,-aa,b);k=mix(k,.80,smoothstep(.9,2.4,px));c=mix(wc,cc,k);shk=mix(s0,shk,k);lamp*=k;}
  if(inn){c=vC*vec3(.45,.47,.51)*(.75+.5*tb.g);lamp=0.;shk=min(shk,.55);}
  }
 else if(ty==8.){vec4 l=texture2D(uLeaf,uv*.15+sd);vec4 l2=texture2D(uLeaf,uv*.041+sd);float cv=vU.w+(ta.r-.5)*1.1+(l.r-.5)*.55;if(cv<.42)discard;float t=.30+(l.r-.5)*.95+(ta.b-.5)*.7+dot(ng,uSun)*.26-.20*smoothstep(.62,.42,cv);c=tones(c,t,1.)*mix(.86,1.10,l.g);n=normalize(mix(ng,uSun,.45));shk=mix(.45,1.,shk);al=.25;}
 else if(ty==9.){c*=(1.+(tb.g-.5)*.34)*mix(.82,1.12,smoothstep(.34,.66,ta.b));float stk=texture2D(uNoise,vec2(uv.x*.2+sd,uv.y*.02)).g;c=mix(c,c*vec3(.62,.58,.57),smoothstep(.5,.7,stk)*.7*(flat1?0.:1.));}
 else if(ty==11.){float pl=vU.x/.36;if(vO.x<.5)pl=uv.x/.36;float f=fract(pl),i=floor(pl);c*=(.84+.30*hsh(vec2(i,sd*9.)))*mix(1.,mix(.60,1.,smoothstep(.0,.13,min(f,1.-f))),smoothstep(.2,.05,px));c*=1.+(texture2D(uNoise,vec2(uv.x*1.3,uv.y*.09)).g-.5)*.4;}
 // green comes in wherever the city was left alone
 if(ty==7.||ty==9.){float mv=ta.g*.72+texture2D(uNoise,vec2(uv.x*.11+sd,uv.y*.035)).r*.5+smoothstep(16.,0.,vU.w-tr)*.13+(flat1?.10*max(ng.y,0.):0.);float ms=smoothstep(.70,.80,mv);if(inn)ms*=.4;c=mix(c,mix(vec3(.20,.37,.28),vec3(.50,.60,.32),texture2D(uNoise,vW.xz*.09+vW.y*.13).b)*(.72+.55*tb.r),ms*.92);lamp*=1.-ms;
  float rim=smoothstep(1.1,.2,vU.w-tr);c=mix(c,vec3(.70,.70,.70)*(.8+.4*tb.b),rim*.6);c*=1.-.45*uDeep*smoothstep(25.,60.,distance(vW,uPlayer));c=mix(c,c*vec3(.45,.60,.56),smoothstep(7.,.5,vW.y+ta.r*3.));}
 if(ng.y>.2)shk*=mix(1.,.38,gliderShade(vW)*smoothstep(.2,.5,ng.y));}
`;
const ARCH_F2 = 'if(vK.x<.12)col*=mix(vec3(.80,.89,1.07),vec3(1.),shk);col+=vec3(1.,.70,.32)*lamp*(.42+uNight*(.55+2.*lampAt(vW.xz).r)+uDeep*1.9+uCamMist*.5);';
const archOf = o => objMat({ side: 2, bump: '.16', vd: 'attribute vec4 aU;attribute vec2 aO;varying vec4 vU;varying vec2 vO;', fd: ARCH_GLSL, v0: 'vU=aU;vO=aO;', f1: ARCH_F1, f2: ARCH_F2, ...o });
const archMat = archOf({ f2: '{float gy=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(gy)*vec3(1.03,1.,.95),.24*(1.-smoothstep(.02,.10,c.g-max(c.r,c.b))));}' + BELLGLOW + ARCH_F2 }), cityMat = archOf({ nosh: true, fill: '.24', f2: 'if(ty==7.||ty==9.){float gy=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(gy)*vec3(.97,1.,1.06),.52*(1.-smoothstep(.02,.10,c.g-max(c.r,c.b))));}' + ARCH_F2 }); // the city stands in mist, away from the hillside's own shade

/* a builder that knows what each part is made of. tag(type, seed) sets it; fn may return u:[u, v, tear] and o:[a, b] for single corners */
const lean = b => { const m = new THREE.Matrix4(); m.elements[6] = -b; return m; };
class AB extends GB {
  constructor(warp = 0) { super(); this.u = []; this.o = []; this.warp = warp; this.ty = 0; this.sd = 0; this.lim = null; }
  tag(ty, sd = this.sd) { this.ty = ty; this.sd = clamp(sd, 0, .99); return this; }
  add(g, m, col, k, fn) {
    // round things carry their own measure along the curve, so stones and boards bend with them
    if (!fn && this.ty && /Cylinder|Torus/.test(g.type)) { const uv = g.attributes.uv, N1 = g.attributes.normal, q = g.parameters, R = q.radiusBottom || q.radius, w = new V3(), kc = Math.max(.4, Math.round(TAU * R / .39) * .39); fn = (x, y, z, i) => { w.set(x, y, z); if (m) w.applyMatrix4(m); return { u: g.type[0] === 'C' && Math.abs(N1.getY(i)) > .9 ? [w.x, w.z] : [uv.getX(i) * kc, w.y] }; }; }
    const b = this.p.length / 3, out = []; super.add(g, m, col, k, fn && ((x, y, z, i) => { const r = fn(x, y, z, i); out[i] = r; return r; }));
    const n = this.p.length / 3 - b; for (let i = 0; i < n; i++) {
      const j = (b + i) * 3, q = out[i], u = q && q.u, o = q && q.o; let w = u && u[2] !== undefined ? u[2] : 99; if (this.lim && !(u && u[2] !== undefined)) w = this.lim(this.p[j], this.p[j + 1], this.p[j + 2]);
      this.u.push(u ? u[0] : 0, u ? u[1] : 0, this.ty + Math.round(this.sd * 62) / 64, w); this.o.push(o ? o[0] : u ? 1 : 0, o ? o[1] : 9);
      if (this.warp) { const X = this.p[j], Y = this.p[j + 1], Z = this.p[j + 2], a = this.warp; this.p[j] += noise(Z * .16 + Y * .11 + 5, Y * .13 - X * .05) * a; this.p[j + 2] += noise(X * .16 - Y * .12 + 41, Y * .12 + Z * .05) * a; this.p[j + 1] += noise(X * .14 + 9, Z * .14 + 77) * a * .8; }
    } return this;
  }
  // a wall in the frame F: x along it, y up, z out of it
  wall(F, x0, x1, y0, y1, col, o = {}) {
    const nx = o.nx || Math.max(1, Math.round((x1 - x0) / 2.6)), ny = o.ny || Math.max(1, Math.round((y1 - y0) / 3)), g = new THREE.PlaneGeometry(1, 1, nx, ny), w = x1 - x0, h = y1 - y0, bt = o.batter || 0, base = o.base ?? y0;
    return this.add(g, F.clone().multiply(M4((x0 + x1) / 2, (y0 + y1) / 2, 0, w, h, 1)).multiply(lean(bt)), col, [0, 0], (x, y) => { const Y = (y + .5) * h, X = (x + .5) * w; return { c: col.clone().multiplyScalar((.80 + .22 * smooth(-.5, 3.5, y0 + Y - base)) * (1 - .22 * smooth(1.5, 0, h - Y))), u: [x0 + X, y0 + Y], o: [1, y0 + Y - base] }; });
  }
  box(F, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) { return this.add(BOX1, F.clone().multiply(M4(x, y, z, w, h, d, rx, ry, rz)), col, [0, 0], (X, Y) => ({ c: Y < 0 ? col.clone().multiplyScalar(.84) : col })); }
  cyl(F, x, y, z, r0, r1, h, col, n = 8, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), F.clone().multiply(M4(x, y, z, 1, 1, 1, rx, ry, rz)), col); }
  // a hole in the wall with real depth behind it
  hole(F, x, y, hw, hh, ty, col, sd, z = .05) { const a = this.ty, b = this.sd, m = .4; this.tag(ty, sd); this.add(new THREE.PlaneGeometry(1, 1), F.clone().multiply(M4(x, y, z, (hw + m) * 2, (hh + m) * 2, 1)), col, [0, 0], (X, Y) => ({ u: [X * 2 * (hw + m), Y * 2 * (hh + m)], o: [hw, hh] })); return this.tag(a, b); }
  // hanging leaves over a wall edge: thick at the top, giving out raggedly below
  ivy(F, x, y, w, h, col, sd = .5, o = {}) {
    const a = this.ty, b = this.sd, nx = Math.max(2, Math.round(w / 1.8)), ny = Math.max(3, Math.round(h / 2)); this.tag(TY.ivy, sd); const g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position, dep = o.d || .5;
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i); P.setZ(i, .14 + dep * (.35 + noise(X * w * .33 + sd * 90, Y * h * .30 + sd * 50) * 1.1) * (1 - .8 * Math.pow(Math.abs(X * 2), 4)) * (.55 + .45 * Math.sin((Y + .5) * Math.PI))); if (Y > .49 && o.over !== 0) { P.setZ(i, -(o.over ?? .9)); P.setY(i, Y + .25 / h); } } g.computeVertexNormals();
    this.add(g, F.clone().multiply(M4(x, y - h / 2, 0, w, h, 1)), col, [.03, 0], (X, Y) => ({ u: [(X + .5) * w, (Y + .5) * h, clamp(1.15 - Math.pow(Math.abs(X * 2), 3) * .75 - Math.pow(.5 - Y, 1.4) * 1.05 * (o.thin || 1), 0, 1.2)] })); return this.tag(a, b);
  }
  // a pitched sheet of roof between four corners: a, b along the eave, c, d along the ridge above them
  slope(F, a, b, c, d, col, o = {}) {
    const nx = o.nx || 5, ny = o.ny || 3, sag = o.sag || 0, pos = [], uv = [], ix = [], A = new V3(...a), B = new V3(...b), C = new V3(...c), D = new V3(...d), L = A.distanceTo(B), S = (A.distanceTo(C) + B.distanceTo(D)) / 2, m = A.clone().lerp(C, .5).distanceTo(A);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, p = A.clone().lerp(B, u).lerp(C.clone().lerp(D, u), v); p.y -= sag * Math.sin(u * Math.PI) * (.3 + .7 * v) + (o.dish || 0) * Math.sin(v * Math.PI); if (o.flare) p.y += o.flare * Math.pow(Math.abs(u * 2 - 1), 3) * (1 - v); pos.push(p.x, p.y, p.z); const e = A.clone().lerp(B, u), al = B.clone().sub(A).normalize(); uv.push(p.clone().sub(A).dot(al), S * (1 - v)); if (i < nx && j < ny) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const N1 = g.attributes.normal; if (N1.getY(0) < 0) for (let i = 0; i < N1.count; i++) N1.setXYZ(i, -N1.getX(i), -N1.getY(i), -N1.getZ(i));
    return this.add(g, F, col, [0, 0], (x, y, z, i) => ({ c: col.clone().multiplyScalar(.86 + .2 * (1 - uv[i * 2 + 1] / S)), u: [uv[i * 2] + 40, uv[i * 2 + 1]], o: [1, o.eave === false ? 0 : S] }));
  }
  build() { const g = super.build(); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 4)); g.setAttribute('aO', new THREE.Float32BufferAttribute(this.o, 2)); g.computeBoundingSphere(); g.boundingSphere.radius += 3; return g; }
}
const BOX1 = new THREE.BoxGeometry(1, 1, 1);

/* ===== the sun's own view of the built places ===== */
const TRIMS = [], CAST = new THREE.Scene(), SITES = [];
const castMat = (cut) => new THREE.ShaderMaterial({ side: 2, uniforms: U, vertexShader: (cut ? 'attribute vec4 aU;varying vec4 vU;' : '') + 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;' + (cut ? 'vU=aU;' : '') + 'gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'precision highp float;varying vec3 vW;uniform sampler2D uNoise,uLeaf;' + (cut ? `varying vec4 vU;float hsh(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}` : '') + `void main(){${cut ? 'float ty=floor(vU.z+.001);if(ty==8.){if(vU.w+(texture2D(uNoise,vU.xy*.043+fract(vU.z)*3.1).r-.5)*1.1<.42)discard;}else if(vU.w<38.){vec3 q3=floor(vW*vec3(1.1,1.6,1.1))/1.6;if(vU.w<texture2D(uNoise,q3.xz*.045+q3.y*.052).r*15.-6.2+hsh(q3.xy+q3.z)*1.3)discard;}' : ''}gl_FragColor=vec4(1.);}` });
const castCut = castMat(true), castPlain = castMat(false);
/* put a finished part of a place in the world. far: only drawn closer than this (small things nobody could see from there) */
function place(g, o = {}) {
  const geo = g.build ? g.build() : g, m = new THREE.Mesh(geo, o.mat || archMat); m.matrixAutoUpdate = false; scene.add(m); if (o.cast !== false) { const c = new THREE.Mesh(geo, castCut); CAST.add(c); m.userData.cast = c; } if (o.far) TRIMS.push({ mesh: m, far: o.far * (LITE ? .62 : 1), c: geo.boundingSphere.center, r: geo.boundingSphere.radius }); return m;
}
const castCloth = m => { if (m) { const c = new THREE.Mesh(m.geometry, castPlain); CAST.add(c); } return m; };
const SUNR = LITE ? 105 : 170, SUNPX = LITE ? 1024 : 2048;
const sunRT = new THREE.WebGLRenderTarget(SUNPX, SUNPX, { depthBuffer: true, generateMipmaps: false }); sunRT.depthTexture = new THREE.DepthTexture(SUNPX, SUNPX, THREE.UnsignedIntType); sunRT.depthTexture.compareFunction = THREE.LessEqualCompare; sunRT.depthTexture.magFilter = sunRT.depthTexture.minFilter = THREE.LinearFilter;
renderer.initRenderTarget(sunRT); U.uSunMap.value = sunRT.depthTexture; // always there, even before the first look: a missing one would blank the whole land
const sunCam = new THREE.OrthographicCamera(-SUNR, SUNR, SUNR, -SUNR, 10, 1100), sunAtt = { c: new V3(1e9, 0, 0), el: 0, n: 0 }, _sd = new V3(), _sc = new V3(), _sx = new V3(), _sy = new V3();
function renderSun() {
  for (const t of TRIMS) t.mesh.visible = camera.position.distanceTo(t.c) < t.far + t.r;
  let near = 1e9; for (const s of SITES) near = Math.min(near, Math.hypot(camera.position.x - s.x, camera.position.z - s.z) - s.r); const on = QS.has('nosun') ? 0 : smooth(SUNR * 2.2, SUNR * 1.5, near) * (1 - U.uDeep.value); if (on < .01) { U.uSunOn.value = 0; return; }
  camera.getWorldDirection(_sd); _sd.y = 0; _sd.normalize(); _sc.copy(camera.position).addScaledVector(_sd, SUNR * .55); let g = 0; for (const s of SITES) if (Math.hypot(_sc.x - s.x, _sc.z - s.z) < s.r + SUNR) g = s.y; _sc.y = g;
  const S = U.uSun.value; if (_sc.distanceTo(sunAtt.c) > SUNR * .26 || Math.abs(S.y - sunAtt.el) > .012) {
    sunCam.position.copy(_sc).addScaledVector(S, 520); sunCam.up.set(0, 1, 0); sunCam.lookAt(_sc); sunCam.updateMatrixWorld(); // held to whole texels, so edges never crawl
    sunAtt.c.copy(_sc); sunAtt.el = S.y; _sx.setFromMatrixColumn(sunCam.matrixWorld, 0); _sy.setFromMatrixColumn(sunCam.matrixWorld, 1); const q = 2 * SUNR / SUNPX, a = sunCam.position.dot(_sx), b = sunCam.position.dot(_sy); sunCam.position.addScaledVector(_sx, Math.round(a / q) * q - a).addScaledVector(_sy, Math.round(b / q) * q - b); sunCam.updateMatrixWorld();
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(sunRT); renderer.clear(); renderer.render(CAST, sunCam); renderer.setRenderTarget(prev); sunAtt.n++;
    U.uSunM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(sunCam.projectionMatrix).multiply(sunCam.matrixWorldInverse);
  }
  U.uSunOn.value = on;
}
