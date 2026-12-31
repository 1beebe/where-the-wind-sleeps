import * as THREE from 'three';

/* ===== small maths helpers ===== */
const V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = h => new V3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);

/* gradient noise, with an optional repeat period */
const PERM = new Uint8Array(512); { const r = rng(7), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0;[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GX = [], GY = []; for (let i = 0; i < 16; i++) { GX.push(Math.cos(i / 16 * TAU)); GY.push(Math.sin(i / 16 * TAU)); }
function noise(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const m = v => ((v % per) + per) % per;
  const X0 = m(xi), X1 = m(xi + 1), Y0 = m(yi), Y1 = m(yi + 1);
  const g = (X, Y, dx, dy) => { const k = PERM[PERM[X] + Y] & 15; return GX[k] * dx + GY[k] * dy; };
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  return 1.5 * lerp(lerp(g(X0, Y0, xf, yf), g(X1, Y0, xf - 1, yf), u), lerp(g(X0, Y1, xf, yf - 1), g(X1, Y1, xf - 1, yf - 1), u), v);
}
function fbm(x, y, oct = 4) { let a = .5, s = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; }
function ridged(x, y, oct = 4) { let a = .5, s = 0; for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(noise(x, y)); s += a * n * n; x = x * 2.05 + 31.7; y = y * 2.05 + 11.3; a *= .5; } return s; }

/* ===== renderer ===== */
const QS = new URLSearchParams(location.search);
const TEST = QS.has('test');
const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
const LITE = isTouch; // phones get the lighter mist and city
THREE.ColorManagement.enabled = false;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.info.autoReset = false;
const scene = new THREE.Scene(); scene.matrixAutoUpdate = false; // it never moves; if it were placed again every picture, everything in it would be too
const VIEW = { w: innerWidth, h: innerHeight }; // kept by resize(): asking the window for its size can make the page lay itself out
const camera = new THREE.PerspectiveCamera(62, 1, .5, 6000);

/* ===== uniforms every material shares ===== */
const U = {
  uTime: { value: 0 }, uSun: { value: new V3(-.5, .4, .75).normalize() }, uSunCol: { value: new V3(1, .8, .6) },
  uTop: { value: new V3() }, uMid: { value: new V3() }, uHor: { value: new V3() },
  uAmbS: { value: new V3() }, uAmbG: { value: new V3() }, uFogTint: { value: new V3() }, uFog: { value: .0006 },
  uCloudL: { value: new V3() }, uCloudD: { value: new V3() }, uCover: { value: .5 },
  uMistCol: { value: new V3() }, uMistGlow: { value: new V3() },
  uMist: { value: new THREE.Vector4(0, 60, 510, 24) }, uMistAmt: { value: 1 }, uCamMist: { value: 0 }, uMistHole: { value: 0 }, uDome: { value: 72 }, uHump: { value: new THREE.Vector4(0, 60, 120, 0) }, uHumpS: { value: new THREE.Vector2(1.5, 0) }, uDeep: { value: 0 }, uEye: { value: 0 }, uEyeP: { value: new THREE.Vector3() }, uBlow: { value: 0 }, uShade: { value: new THREE.Vector4(0, 60, 2.9, 0) },
  uNight: { value: 0 }, uRain: { value: 0 }, uMoon: { value: new THREE.Vector3(0, 1, 1) }, uLamp: { value: null }, uWisp: { value: 0 },
  uH: { value: null }, uBake: { value: null }, uMask: { value: null }, uNoise: { value: null }, uLeaf: { value: null }, uYaw: { value: 0 }, uWoodA: { value: 0 },
  uPlayer: { value: new V3() }, uSpeed: { value: 0 }, uFocus: { value: new V3() }, uWind: { value: 0 }, uBreeze: { value: 0 }, uPGust: { value: 0 }, uPulse: { value: new THREE.Vector4(0, 0, 0, 0) }, uFurrow: { value: null }, uPath: { value: null }, uMow: { value: 0 }, uMowAt: { value: new THREE.Vector2() },
  uSunMap: { value: null }, uSunM: { value: new THREE.Matrix4() }, uSunOn: { value: 0 },
  uClipY: { value: -9999 }, uReflectOn: { value: 0 }, uReflect: { value: null }, uTexMat: { value: new THREE.Matrix4() }
};
const SIZE = 2816, N = 512, CELL = SIZE / N, MASKN = 256;

const GLSL = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform float uYaw,uWoodA;uniform vec4 uShade,uHump;uniform vec2 uHumpS;uniform float uBlow,uDome,uDeep,uEye;uniform vec3 uEyeP;uniform float uTime,uFog,uCover,uMistAmt,uCamMist,uNight,uSpeed,uWind,uBreeze,uPGust,uRain,uMistHole,uMow;
uniform vec3 uSun,uSunCol,uTop,uMid,uHor,uAmbS,uAmbG,uFogTint,uCloudL,uCloudD,uMistCol,uMistGlow,uPlayer,uFocus;
uniform vec4 uMist,uPulse;uniform vec2 uMowAt;
uniform sampler2D uH,uBake,uMask,uNoise,uFurrow,uLeaf,uReflect,uLamp,uPath;uniform vec3 uMoon;uniform float uWisp;
uniform float uClipY,uReflectOn;uniform mat4 uTexMat;
// uHump: one real hill of mist (x, z, radius, height) with a lower shoulder beside it
// while the hill is being shown, the sunken roofs at its foot stay under: one near tower is enough, and small boxes spoil the great shape
bool aside(vec3 w){return w.y>16.&&w.y<92.&&distance(w.xz,cameraPosition.xz)>70.&&distance(w.xz,uMist.xy)<430.&&distance(w.xz,uHump.xy)<uHump.z*1.7;}
// not a ball: a high back, a shoulder on one side and something smaller laid down on the other, the way a sleeper lifts a blanket
float humpY(vec2 a,vec2 b){vec2 c=a+uHumpS*1.32;return max(exp(-pow(dot(a,a)*1.25,1.12)),0.)+.50*exp(-dot(b,b)*4.6)+.30*exp(-dot(c,c)*8.);}
float domeY(vec2 p){float y=uDome*smoothstep(480.,40.,length(p-uMist.xy));if(uHump.w>.5){vec2 a=(p-uHump.xy)/uHump.z,b=a-uHumpS;y+=uHump.w*humpY(a,b);}return y;}
// the outline of something very large, seen from above; 1 inside, 0 outside
float seg(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 q=b-a;float h=clamp(dot(p-a,q)/dot(q,q),0.,1.);return length(p-a-q*h)/mix(ra,rb,h);}
float bodyS(vec2 p,vec2 o,float yaw,float k,float soft){vec2 d=(p-o)/k;float c=cos(yaw),s=sin(yaw);vec2 l=vec2(abs(d.x*c-d.y*s),d.x*s+d.y*c);
 float q=min(length(vec2(l.x/5.1,(l.y+1.6)/7.2)),length(vec2(l.x/2.2,(l.y-6.4)/3.6)));q=min(q,length(vec2(l.x/1.3,(l.y+8.)/3.4)));q=min(q,seg(l,vec2(3.,3.6),vec2(12.2,-.8),2.1,.8));q=min(q,seg(l,vec2(2.,-5.),vec2(7.,-7.8),1.2,.5));return 1.-smoothstep(1.-soft,1.+soft,q);}
float furrow(vec2 p){return texture2D(uFurrow,(p-uMist.xy)/1240.+.5).r;}
float furrowH(vec2 p){float w=furrow(p);return -17.*smoothstep(.2,1.,w)+5.*smoothstep(.02,.18,w)*(1.-smoothstep(.2,.55,w));}
const float SIZE=${SIZE}.0, N=${N}.0;
vec2 wuv(vec2 p){return p/SIZE+.5+.5/N;}
vec4 bake(vec2 p){return texture2D(uBake,wuv(p));}
// great slow cloud shadows with a clean edge: pools of shade with sun between them. The blurred small copy of the noise keeps their outline broad.
// They start where the opening scenes, the laundry and the harbor, lie in the sun
float cloudShade(vec2 p){float n=textureLod(uNoise,p*.00060+uTime*.0014+vec2(.453,.547),2.2).r;return mix(.34,1.,smoothstep(.415,.440,n));}
// hill and tree shadows drawn with a firmer edge than they are baked with
float landShade(float s){return smoothstep(.20,.72,s);}
// where the country is kept open for sailing, the ground cover stays low as well
float openAt(vec2 p){return max(smoothstep(205.,140.,length(p-vec2(-318.,545.))),smoothstep(120.,80.,length(p-vec2(335.,445.))));}
// the lie of the grass: long broad sweeps, taller and paler, with short plain green between them
float sweepAt(vec2 p){return smoothstep(.40,.60,textureLod(uNoise,vec2(dot(p,vec2(.83,.55))*.0021,dot(p,vec2(-.55,.83))*.0074)+.21,1.5).g);}
float pathOn(vec2 p){return texture2D(uPath,p/SIZE+.5).r;}
float bloomAt(vec2 p){return texture2D(uMask,p/SIZE+.5).r;}
// the light and love you have spread, as pools of color lying on the land. Only seen at night
vec3 lampAt(vec2 p){return texture2D(uLamp,p/SIZE+.5).rgb;}
// the craft's own shadow, cut out along the sun: two seed-shaped wings and a hull
float gliderShade(vec3 w){float up=uPlayer.y-w.y;if(uWisp>.5||up<-.5||up>130.)return 0.;
 // it leans a little with the sun, but mostly runs just ahead, where the one flying can see it
 vec2 d=w.xz+uSun.xz*min(up,14.)*.7-vec2(sin(uYaw),cos(uYaw))*max(up-3.,0.)*1.6-uPlayer.xz;float gr=1.+up*.02;if(dot(d,d)>90.*gr*gr)return 0.;d/=gr;
 float c=cos(uYaw),n=sin(uYaw);vec2 l=vec2(abs(d.x*c-d.y*n),d.x*n+d.y*c)/1.2;float sf=.06+up*.012,a=clamp((l.x-.25)/5.5,0.,1.);
 float wd=4.3*mix(.17,1.,smoothstep(.02,.66,a))*sqrt(max(.0,1.-pow(max((a-.66)/.34,0.),2.3))),z0=.75+.55*sin(a*2.6)-wd*.5;
 float wing=smoothstep(sf,-sf,abs(l.y-z0)-wd*.5)*smoothstep(5.75+sf,5.75-sf,l.x),hull=smoothstep(sf*2.,-sf*2.,length(l/vec2(.55,3.4))-1.);
 return max(wing,hull)*smoothstep(130.,50.,up);}
float pulseAt(vec2 p){float d=(length(p-uPulse.xy)-uPulse.z)/(9.+uPulse.z*.06);return exp(-d*d)*uPulse.w;}
float hTex(vec2 p){vec2 t=clamp((p/SIZE+.5)*N,vec2(0.),vec2(N-2.));ivec2 i=ivec2(t);vec2 f=t-vec2(i);
 float a=texelFetch(uH,i,0).r,b=texelFetch(uH,i+ivec2(1,0),0).r,c=texelFetch(uH,i+ivec2(0,1),0).r,d=texelFetch(uH,i+ivec2(1,1),0).r;
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
`;
const FRAG = /* glsl */`
// true sunlight on built things: a small depth picture taken from the sun, refreshed only when you move on
precision highp sampler2DShadow;uniform sampler2DShadow uSunMap;uniform mat4 uSunM;uniform float uSunOn;
float sunAt(vec3 w,vec3 n){if(uSunOn<.01)return 1.;vec3 q=(uSunM*vec4(w+n*.32,1.)).xyz;vec2 e=abs(q.xy-.5);float ed=max(e.x,e.y);if(ed>.499||q.z>.999)return 1.;q.z-=.0007;
 ${LITE ? 'float s=texture(uSunMap,q);' : 'const float t=.00042;float s=(texture(uSunMap,q+vec3(t,t*.4,0.))+texture(uSunMap,q+vec3(-t*.4,t,0.))+texture(uSunMap,q+vec3(-t,-t*.4,0.))+texture(uSunMap,q+vec3(t*.4,-t,0.)))*.25;'}
 return mix(1.,s,smoothstep(.499,.40,ed)*uSunOn);}
vec3 skyCol(vec3 d){float h=max(d.y,0.);float s=max(dot(d,uSun),0.);
 vec3 c=mix(uHor,uMid,smoothstep(0.,.20,h));c=mix(c,uTop,smoothstep(.08,.68,h));
 c=mix(c,c*vec3(.92,1.02,1.09),smoothstep(.16,.88,h)*.38);
 float low=1.-smoothstep(0.,.5,h);
 c+=uSunCol*(pow(s,6.)*.14*low+pow(s,40.)*.22);return c;}
// the color of a lot of air: what far mountains fade toward, one step at a time
vec3 airCol(){return mix(uMid,uAmbS*1.25,.58)*vec3(.98,.98,1.06);}
float softEdge=0.; // open ground sets this: broad slopes turn from sun to shade gently, built things keep their crisp steps
vec3 lit(vec3 alb,vec3 n,float sh){
 float nl=dot(n,uSun);
 // stepped toon bands on top of the existing wrap, so dusk and night keep their fill
 float wrap=smoothstep(-.35,1.,nl);
 float t0=smoothstep(-.08-softEdge,softEdge,nl),t1=smoothstep(.16-softEdge,.22+softEdge,nl),t2=smoothstep(.46-softEdge,.52+softEdge,nl);
 float w=mix(wrap,t0*.16+t1*.40+t2*.44,.80);
 vec3 amb=mix(uAmbG,uAmbS,n.y*.5+.5);
 float shd=mix(sh,mix(.42,1.,sh),.62);
 vec3 light=amb*.84+uSunCol*w*shd*1.10;
 // warm sunlight against a blue-violet shade, on slopes turned away and in every cast shadow alike; night keeps the moonlit fill
 float shade=max(1.-smoothstep(-.02-softEdge,.20+softEdge,nl),1.-smoothstep(.40,.88,sh))*mix(1.,.38,uNight);
 vec3 tint=mix(vec3(1.07,1.02,.93),vec3(.75,.78,1.17),shade);
 return alb*light*tint*(1.-.74*uDeep);}
vec4 cut(vec3 w,vec3 n,float s){vec3 a=abs(n);return texture2D(uLeaf,(a.y>max(a.x,a.z)?w.xz:a.x>a.z?w.zy:w.xy)*s);}
const vec3 INK=vec3(.20,.12,.11);
vec3 tones(vec3 c,float t,float fresh){vec3 st=smoothstep(vec3(.27,.50,.76),vec3(.30,.53,.79),vec3(t));
 float g=smoothstep(-.02,.10,c.g-c.r);
 vec3 a=mix(c*vec3(.44,.32,.50),vec3(.08,.22,.30),g),b=mix(c*vec3(.70,.56,.64),vec3(.14,.38,.38)+c*.08,g),m=mix(c,vec3(.30,.46,.30)+c*.12,g),h=mix(c*vec3(1.10,1.10,.99)+vec3(.05,.05,.0),vec3(.52,.62,.36)+c*.08,g);
 vec3 q=mix(mix(mix(a,b,st.x),m,st.y),h,st.z);return mix(mix(vec3(dot(q,vec3(.35)))*vec3(.99,.96,.84),q,.42),q,fresh);}
// leaves as flat paper shapes in four tones, from sunlit yellow-green down to deep teal; coral and gold trees step down to plum
void foliage(inout vec3 c,inout vec3 n,vec3 w,float fresh){
 vec3 v=cameraPosition-w;float d=length(v);v/=d;float far=smoothstep(70.,130.,d);
 vec4 l=far<1.?cut(w,n,.088):vec4(0.);if(far>0.)l=mix(l,cut(w,n,.036),far);
 float lf=l.r-.5;if(1.-abs(dot(n,v))+lf*.62>.96)discard;
 float t=.37+dot(n,uSun)*.24+n.y*.20+lf*.55;c=tones(c,t,fresh)*mix(.90,1.07,l.g);n=normalize(mix(n,uSun,.55));}
float mistR(vec2 p);
// true where the sea of mist lies thick over this point and you are looking down on it: nothing there will be seen
const vec2 WOODC=vec2(-590.,-385.);
float woodAt(vec2 p){return smoothstep(205.,150.,length(p-WOODC));}
vec3 woodMist(vec3 d){return mix(uMistCol,uMistGlow,.38)*(.50+.44*smoothstep(-.10,.03,d.y)*smoothstep(.42,.06,d.y))+uSunCol*pow(max(dot(d,uSun),0.),5.)*.35;}
bool drowned(vec3 w){return uMistAmt>.98&&uCamMist<.002&&uShade.w<.01&&w.y<uMist.w-42.&&cameraPosition.y>uMist.w+uDome+14.&&mistR(w.xz)>.995&&mistR(w.xz+(cameraPosition.xz-w.xz)*clamp((uMist.w+20.-w.y)/(cameraPosition.y-w.y),0.,1.))>.995;}
float mistR(vec2 p){vec2 q=p-uMist.xy;float r=length(q);return smoothstep(uMist.z,uMist.z*.72,r)*smoothstep(uMistHole-90.,uMistHole+60.,r)*uMistAmt;}
vec3 fogged(vec3 c,vec3 wp){
 vec3 v=wp-cameraPosition;float d=length(v);vec3 dir=v/max(d,.001);
 // clear air close by: the haze only gathers in the far distance
 float f=1.-exp(-pow(max(d-260.,0.)*uFog*.80,1.35));f*=mix(1.,.5,clamp(wp.y/420.,0.,1.));
 vec3 fc=mix(skyCol(normalize(vec3(dir.x,max(dir.y,0.)*.4+.03,dir.z))),uFogTint,.35);
 c=mix(c,fc,f);
 float m=0.;if(wp.y<uMist.w+8.+uDome)m=mistR(wp.xz)*smoothstep(uMist.w+6.,uMist.w-22.,wp.y-domeY(wp.xz))*(1.-exp(-d*.012));
 c=mix(c,uMistCol,m*.8);
 if(uWoodA>.01){float hh=wp.y-19.;float g=1.-exp(-max(d-70.,0.)*.0078);g*=mix(.30,1.,smoothstep(74.,14.,hh));g=max(g,smoothstep(8.,-1.,hh)*.40*(1.-exp(-d*.02))*woodAt(wp.xz));c=mix(c,woodMist(dir),g*uWoodA);}
 if(uCamMist>.001){if(uDeep>.01)c+=c*vec3(1.,.72,.40)*uDeep*(4.2-4.*uEye)*exp(-distance(wp,uPlayer)*.045);float g=1.-exp(-d*(.0052+.0042*uDeep));vec3 mc=mix(uMistCol,uMistGlow,.45+.4*texture2D(uNoise,wp.xz*.002+uTime*.004).g);
  mc+=uSunCol*pow(max(dot(dir,uSun),0.),4.)*.25;mc*=mix(vec3(1.),vec3(.15,.20,.25)*(.75+.6*smoothstep(-.3,.9,dir.y)),uDeep);c=mix(c,mc,g*uCamMist);}
 return c;}
`;
/* one factory for all world materials */
function mat(o) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, ...(o.uniforms || {}) },
    vertexShader: GLSL + 'varying vec3 vW;varying vec3 vN;\n' + (o.vd || '') + `void main(){
 vec3 p=position;vec3 n=normal;mat4 M=modelMatrix;
 #ifdef USE_INSTANCING
 M=modelMatrix*instanceMatrix;
 #endif
 ${o.v0 || ''}
 vec3 wp=(M*vec4(p,1.)).xyz;vec3 wn=normalize(mat3(M)*n);
 ${o.v1 || ''}
 vW=wp;vN=wn;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);${o.v2 || ''}}`,
    fragmentShader: GLSL + 'varying vec3 vW;varying vec3 vN;\n' + FRAG + (o.fd || '') + `void main(){${o.noclip ? '' : 'if(uClipY>-900.&&vW.y<uClipY)discard;'}${o.transparent ? '' : 'if(uHump.w>.01&&aside(vW))discard;'}vec3 n=normalize(vN);vec3 col=vec3(1.);float al=1.;${o.f}
 ${o.transparent || o.nofog ? '' : 'if(uNight>.01)col+=(col*2.1+.022)*lampAt(vW.xz)*uNight;'}${o.nofog ? '' : 'col=fogged(col,vW);'}gl_FragColor=vec4(col,al);}`,
    side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, ...(o.transparent && !o.add ? { blending: THREE.CustomBlending, blendSrc: 204, blendDst: 205, blendSrcAlpha: 200, blendDstAlpha: 205 } : {}), depthWrite: o.depthWrite ?? !o.transparent,
    ...(o.add ? { blending: THREE.AdditiveBlending } : {}), vertexColors: false
  });
  if (o.offset) { m.polygonOffset = true; m.polygonOffsetFactor = o.offset; m.polygonOffsetUnits = o.offset; }
  return m;
}

/* ===== shared noise texture (tiles) ===== */
{
  const S = 256, d = new Uint8Array(S * S * 4);
  const tf = (x, y, base, oct, sx) => { let a = .5, s = 0, p = base; for (let o = 0; o < oct; o++) { s += a * noise(x * p + sx * 37 * 0, y * p, p) * (1); a *= .5; p *= 2; x += .37 * 0; } return s; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i / S, y = j / S, k = (j * S + i) * 4;
    const wrap = v => v - Math.floor(v);
    d[k] = clamp(.5 + .62 * tf(x, y, 4, 6, 0)) * 255;
    d[k + 1] = clamp(.5 + .62 * tf(wrap(x + .37), wrap(y + .61), 6, 5, 0)) * 255;
    d[k + 2] = clamp(.5 + .62 * tf(wrap(x + .13), wrap(y + .21), 16, 4, 0)) * 255;
    let r = 0, a = .55, p = 8; for (let o = 0; o < 3; o++) { r += a * (1 - Math.abs(noise(x * p, y * p, p)) * 1.6); a *= .5; p *= 2; }
    d[k + 3] = clamp(r) * 255;
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  U.uNoise.value = t;
}
/* the paper cut-outs: R leaf tone, G lit half of each leaf, B ink cracks, A dappled light. Drawn once, tiles in both directions */
{
  const S = 512, r = rng(77), layer = (bg, draw) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = bg; x.fillRect(0, 0, S, S); x.lineCap = x.lineJoin = 'round'; draw(x); return x.getImageData(0, 0, S, S).data; };
  const tile = (x, px, py, m, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) { const X = px + a, Y = py + b; if (X < -m || Y < -m || X > S + m || Y > S + m) continue; x.save(); x.translate(X, Y); f(); x.restore(); } };
  const blade = (x, l, w, side) => { x.beginPath(); x.moveTo(-l / 2, 0); if (side >= 0) x.bezierCurveTo(-l * .22, -w, l * .18, -w * .8, l / 2, 0); else x.lineTo(l / 2, 0); if (side <= 0) x.bezierCurveTo(l * .18, w * .8, -l * .22, w, -l / 2, 0); x.closePath(); x.fill(); };
  const leaves = layer('rgb(70,120,0)', x => { const L = []; for (let i = 0; i < 620; i++) { const px = r() * S, py = r() * S; L.push([px, py, clamp(.5 + noise(px / S * 5, py / S * 5, 5) * .75 + (r() - .5) * .55), r()]); }
    L.sort((a, b) => a[2] + a[3] * .35 - b[2] - b[3] * .35); for (const [px, py, t, q] of L) { const a = q * 40, l = 46 + (q * 97 % 1) * 30, w = l * .36, R = t * 255 | 0; tile(x, px, py, 50, () => { x.rotate(a); x.fillStyle = `rgb(${R},215,0)`; blade(x, l, w, 1); x.fillStyle = `rgb(${Math.max(0, R - 16)},70,0)`; blade(x, l, w, -1); }); } });
  const cracks = layer('#000', x => { x.strokeStyle = '#fff'; const walk = (px, py, a, n, w) => { const P = [[0, 0]]; let X = 0, Y = 0; for (let i = 0; i < n; i++) { a += (r() - .5) * 1.5; const s = 8 + r() * 15; X += Math.cos(a) * s; Y += Math.sin(a) * s; P.push([X, Y]); if (n > 4 && r() < .22) walk(px + X, py + Y, a + (r() < .5 ? 1 : -1), 3, w * .6); }
    tile(x, px, py, 260, () => { for (let i = 1; i < P.length; i++) { x.lineWidth = w * (1.15 - i / P.length); x.beginPath(); x.moveTo(...P[i - 1]); x.lineTo(...P[i]); x.stroke(); } }); }; for (let i = 0; i < 17; i++) walk(r() * S, r() * S, r() * TAU, 6 + r() * 7 | 0, 3.6); });
  const light = layer('#000', x => { const spot = (px, py, s) => { const P = [], n = 7 + r() * 4 | 0, a = r() * TAU, st = .45 + r() * .5; for (let i = 0; i < n; i++) { const b = i / n * TAU, q = s * (.62 + r() * .6), u = Math.cos(b) * q, v = Math.sin(b) * q * st; P.push([u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]); } tile(x, px, py, 60, () => { x.beginPath(); P.forEach((p, i) => { const e = P[(i + 1) % n]; const m = [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2]; i ? x.quadraticCurveTo(p[0], p[1], ...m) : x.moveTo(...m); }); x.closePath(); x.fill(); }); };
    x.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const px = r() * S, py = r() * S; for (let k = 0; k < 6; k++) spot(px + (r() - .5) * 90, py + (r() - .5) * 60, 6 + r() * r() * 34); }
    x.fillStyle = '#000'; for (let i = 0; i < 130; i++) { const a = r() * TAU, l = 20 + r() * 26; tile(x, r() * S, r() * S, 40, () => { x.rotate(a); blade(x, l, l * .3, 0); }); } });
  const d = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { d[i * 4] = leaves[i * 4]; d[i * 4 + 1] = leaves[i * 4 + 1]; d[i * 4 + 2] = cracks[i * 4]; d[i * 4 + 3] = light[i * 4]; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.uLeaf.value = t;
}

/* ===== geometry builder: merges parts with a colour and (sway, glow) per vertex ===== */
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  add(g, m, col, k = [0, 0], fn) {
    const P = g.attributes.position, Nn = g.attributes.normal, base = this.p.length / 3, v = new V3(), nm = new THREE.Matrix3().getNormalMatrix(m || new THREE.Matrix4());
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const lx = v.x, ly = v.y, lz = v.z; if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      const r = fn ? fn(lx, ly, lz, i) : null, c = (r && r.c) || col, kk = (r && r.k) || k; this.c.push(c.x, c.y, c.z); this.k.push(kk[0], kk[1]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(g.index.array[i] + base); else for (let i = 0; i < P.count; i++) this.i.push(i + base);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aC', f(this.c, 3)); g.setAttribute('aK', f(this.k, 2));
    g.setIndex(this.i); return g;
  }
}
const M4 = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
