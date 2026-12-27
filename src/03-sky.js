/* ===== sky, water, mist ===== */
const RING = /* glsl */`uniform sampler2D uRing;
vec4 ringAt(vec3 d,float fine){float el=asin(clamp(d.y,-1.,1.))/.7854;if(el<-.02||el>1.)return vec4(0.);
 vec2 uv=vec2(atan(d.x,d.z)/6.28318+.5+uTime*.00012,el);
 if(fine>.5){vec4 w=texture2D(uNoise,uv*vec2(34.,8.)+uTime*.0012);vec4 w2=texture2D(uNoise,uv*vec2(120.,28.));uv+=((w.rg-.5)*vec2(.0042,.018)+(w2.gb-.5)*vec2(.0012,.005));}
 vec4 t=texture2D(uRing,uv);float s=max(dot(d,uSun),0.);float l=t.r;
 vec3 c=mix(uCloudD,uCloudL,smoothstep(.22,.62,l));c=mix(c,uCloudD*vec3(.74,.86,1.08),smoothstep(.44,.02,l)*.68);
 c+=uSunCol*(pow(s,5.)*.34+.14*smoothstep(.70,1.,l));
 c=mix(c,mix(uHor,uMid,smoothstep(0.,.3,d.y)),clamp(t.b*.50+smoothstep(.20,.0,el)*.36,0.,.82));
 return vec4(c,smoothstep(.30,.50,t.g)*smoothstep(-.02,.05,el));}
`;
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 20), mat({
  side: THREE.BackSide, nofog: true, noclip: true, depthWrite: false, fd: RING,
  v1: 'wp=p+cameraPosition;', v2: 'gl_Position.z=gl_Position.w*.99999;',
  f: `vec3 d=normalize(vW-cameraPosition);col=skyCol(d);float s=max(dot(d,uSun),0.);
 float y=max(d.y,0.);
 // stars
 if(uNight>.01){vec2 q=d.xz/(d.y+.4)*5.;vec2 c=floor(q*9.);float r=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);vec2 f=fract(q*9.)-.5-.3*vec2(sin(r*40.),cos(r*70.));float st=step(.86,r)*smoothstep(.12,.0,length(f))*(.6+.4*sin(uTime*2.+r*90.));col+=vec3(1.,.95,.85)*st*uNight*smoothstep(.08,.4,d.y);
  float au=texture2D(uNoise,vec2(d.x*.6+uTime*.004,d.z*.25)).r;float cur=pow(texture2D(uNoise,vec2(d.x*1.3+au*.4,uTime*.006)).g,2.);col+=mix(vec3(.2,.9,.7),vec3(.9,.4,.6),y)*cur*smoothstep(.12,.35,d.y)*smoothstep(.95,.5,d.y)*uNight*.55;}
 // sun
 col+=uSunCol*(smoothstep(.99935,.9997,s)*1.6+pow(s,700.)*.8)*(1.-uCamMist)*(1.-uMoon.x);
 // the moon: uMoon.y runs from 1 (full) to -1 (dark), uMoon.z is the side the shadow comes from
 if(uMoon.x>.01&&s>.9){vec3 mr=normalize(cross(vec3(0.,1.,0.),uSun)),mu=cross(uSun,mr);vec2 q=vec2(dot(d,mr),dot(d,mu))/.050;float r=length(q);float full=uMoon.y*.5+.5;
  float disc=smoothstep(1.,.95,r),edge=uMoon.y*sqrt(max(1.-q.y*q.y,0.));float litm=smoothstep(-.05,.07,edge-q.x*uMoon.z);float sea=smoothstep(.42,.62,texture2D(uNoise,q*.10+.21).r);
  vec3 face=mix(vec3(.13,.17,.25),vec3(1.,.96,.84)*mix(1.,.80,sea),litm);col=mix(col,face,disc*uMoon.x*(1.-uCamMist));
  col+=vec3(.55,.66,.80)*(pow(max(1.-r*.16,0.),3.)*.30+pow(max(1.-r*.42,0.),2.)*.22)*(1.-disc)*full*uMoon.x*(1.-uCamMist);}
 // two decks of painted cloud
 vec2 uv=d.xz/(d.y+.10);float fade=smoothstep(.015,.16,d.y);
 vec2 o=uSun.xz*.018;
 float wv=texture2D(uNoise,uv*.021).g*.22;
 float a=texture2D(uNoise,uv*.047+uTime*.0011+wv).r*.68+texture2D(uNoise,uv*.17+uTime*.002).g*.32;
 float a2=texture2D(uNoise,(uv+o*8.)*.047+uTime*.0011+wv).r*.68+texture2D(uNoise,(uv+o*4.)*.17+uTime*.002).g*.32;
 float th=1.-uCover;float m=smoothstep(th,th+.08,a)*fade;float l=clamp(.62+(a-a2)*3.6-(a-th)*.9,0.,1.);
 vec3 cc=mix(uCloudD*vec3(.84,.90,1.05),uCloudL,smoothstep(.18,.78,l))+uSunCol*pow(s,8.)*.38*(1.-m*.5);
 col=mix(col,cc,m*.58*smoothstep(.10,.42,d.y));
 float ci=texture2D(uNoise,uv*vec2(.02,.09)+uTime*.0006).b*texture2D(uNoise,uv*.012+.3).r;col=mix(col,uCloudL,smoothstep(.26,.46,ci)*.15*fade*(1.-m));
 // the great painted clouds
 {vec4 g=ringAt(d,1.);col=mix(col,g.rgb,g.a);}
 if(uClipY>-900.)al=0.; // in the mirror, the sky marks itself, so that water can tell it from a lamp
 // rainbow after the rain
 if(uRain*(1.-uNight)>.01){float ang=acos(clamp(dot(d,-uSun*vec3(1.,-.05,1.)/length(uSun*vec3(1.,.05,1.))),-1.,1.));float q=(ang-.68)/.085;vec3 rb=clamp(vec3(1.-abs(q-.85)*2.2,1.-abs(q-.5)*2.4,1.-abs(q-.15)*2.4),0.,1.);col+=rb*.34*uRain*(1.-uNight)*smoothstep(-.02,.1,d.y);}
 vec3 mc=mix(uMistCol,uMistGlow,.45)+uSunCol*pow(s,4.)*.3;col=mix(col,mc,uCamMist*smoothstep(.9,-.1,d.y));col=mix(col,woodMist(d),uWoodA*smoothstep(.85,.05,d.y));col*=mix(vec3(1.),vec3(.13,.18,.23)*(.75+.6*smoothstep(-.3,.9,d.y)),uDeep);`
}));
sky.renderOrder = 3; /* last of the solid things, so hidden sky costs nothing */ sky.frustumCulled = false; scene.add(sky);

const waterMat = mat({
  transparent: true, depthWrite: true, fd: RING,
  f: `float h=bake(vW.xz).a*80.-40.;if(abs(vW.x)>SIZE*.495||abs(vW.z)>SIZE*.495)h=-16.;float dep=max(-h,0.);
 vec3 v=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
 vec2 q=vW.xz;vec4 w1=texture2D(uNoise,q*.011+vec2(uTime*.008,uTime*.005));vec4 w2=texture2D(uNoise,q*.043-vec2(uTime*.012,-uTime*.009));vec4 w3=texture2D(uNoise,q*.16+vec2(-uTime*.03,uTime*.02));
 float ch=mix(.10,.035,smoothstep(50.,900.,dist))*(.6+uWind);
 vec2 wv=(w1.rg-.5)*.9+(w2.rg-.5)*.8+(w3.rg-.5)*.6*smoothstep(260.,20.,dist);
 vec2 pd=q-uPlayer.xz;float pl=length(pd);
 vec2 fwdW=vec2(sin(uYaw),cos(uYaw)),sideW=vec2(fwdW.y,-fwdW.x);float along=dot(pd,fwdW),lat=dot(pd,sideW),behind=max(-along,0.);
 float skim=smoothstep(14.,3.2,uPlayer.y)*smoothstep(8.,22.,uSpeed);float vArm=exp(-pow(abs(abs(lat)-behind*.37)-.08,2.)*3.4)*smoothstep(.4,4.6,behind)*exp(-behind*.028);
 float tipW=exp(-pow(abs(lat)-5.2,2.)*.34)*smoothstep(.12,3.2,behind)*exp(-behind*.032);float hull=exp(-pl*pl*.048)*smoothstep(18.,4.,uPlayer.y);
 float wake=skim*(vArm*1.05+tipW*.88)+hull*.36;
 wv+=sideW*sign(lat+.0001)*sin(behind*.64-uTime*8.6)*wake*3.1;wv+=fwdW*cos(behind*.50-uTime*7.2)*wake*1.25;wv+=normalize(pd+.001)*sin(pl*1.05-uTime*8.)*hull*.55;
 // still water: long glassy reaches that hold the sky, broken by breeze ribbons stretched along the wind
 vec2 wd=vec2(.55,-.83);vec2 bq=vec2(dot(q,wd)*.0025,dot(q,vec2(-wd.y,wd.x))*.011)+wd*uTime*.006;
 float band=texture2D(uNoise,bq).b*.64+texture2D(uNoise,bq*vec2(1.65,.52)+.37).g*.36;
 float calm=smoothstep(.76,.24,band+(uWind-.3)*.08);
 // when the wind is home the sea answers: short seas running before it, darker where a gust leans, a few white crests. Glassy reaches stay between, and the harbor is sheltered
 float sea=smoothstep(.60,1.,uBreeze)*(1.-.62*smoothstep(95.,45.,distance(q,vec2(505.,738.))));float paw=0.,cap=0.,swell=0.;
 if(sea>.01){float gp=texture2D(uNoise,q*.0036-wd*uTime*.010).r;paw=smoothstep(.44,.66,gp);sea*=mix(.55,1.,paw)*mix(1.,.72,calm);calm*=1.-.8*sea;
  vec2 ws=vec2(-wd.y,wd.x);float dn=dot(q,wd),ac=dot(q,ws);float wr=(w1.b-.5)*9.+(w2.r-.5)*5.;float nr1=smoothstep(520.,90.,dist),nr2=smoothstep(210.,30.,dist);
  float p1=dn*.42-uTime*2.0+wr+ac*.05,p2=dn*.83-uTime*2.9-wr*1.3-ac*.16;float s1=sin(p1),s2=sin(p2);wv+=wd*(cos(p1)*nr1*.62+cos(p2)*nr2*.50)*sea+ws*cos(ac*.5+dn*.33-uTime*1.6+wr)*nr2*.24*sea;ch*=1.+1.25*sea;
  float br=texture2D(uNoise,vec2(ac*.020,dn*.052-uTime*.030)).g;float hgt=s1*.62+s2*.38;swell=(smoothstep(-.25,.75,hgt)-.45)*mix(nr1,nr2,.4)*sea;
  cap=smoothstep(.60,.80,hgt+(w3.r-.5)*.5)*smoothstep(.50,.60,br)*smoothstep(.40,.75,sea)*smoothstep(.8,3.,dep)*smoothstep(560.,140.,dist);}
 ch*=mix(1.,.20,calm);n=normalize(vec3(wv.x*ch*2.,1.,wv.y*ch*2.));
 float fr=mix(.20,.33,calm)+.62*pow(1.-max(dot(n,v),0.),mix(3.0,1.85,calm));fr=mix(fr,max(fr,.42+.08*calm),uNight);
 vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 rc=skyCol(r);float skyL=dot(rc,vec3(.30,.59,.11)),skyC=0.;
 vec2 cu=r.xz/(r.y+.10);float ca=texture2D(uNoise,cu*.047+uTime*.0011).r*.68+texture2D(uNoise,cu*.17).g*.32;rc=mix(rc,uCloudL,smoothstep(1.-uCover,1.13-uCover,ca)*.45*smoothstep(.015,.16,r.y));{vec4 g=ringAt(r,0.);skyL=max(skyL,dot(g.rgb,vec3(.30,.59,.11))*g.a);skyC=g.a;rc=mix(rc*.70,g.rgb,g.a*.95);}
 vec3 sh=vec3(.31,.61,.58),dp=vec3(.07,.23,.33);vec3 body=mix(sh,dp,smoothstep(0.,13.,dep));
 float lum=dot(uSunCol+uAmbS,vec3(.33));body*=mix(.55,1.,clamp(lum,0.,1.2))*(.6+.4*cloudShade(q));body*=mix(vec3(1.),vec3(.66,.90,1.30),uNight*.75); // blue at night, not gray-green
float nr=smoothstep(320.,30.,dist);{vec2 cq=q*.055+(w2.rg-.5)*.5;float c1=texture2D(uNoise,cq+uTime*.006).r,c2=texture2D(uNoise,cq*1.27-uTime*.007+.37).g;float lace=smoothstep(.045,.0,abs(c1-c2))*smoothstep(11.,1.5,dep)*nr;body+=vec3(.78,.94,.86)*lace*.34*lum;
 float bed=smoothstep(.28,.80,texture2D(uNoise,q*.013+3.1).g);body=mix(body,body*vec3(.80,.92,.90),bed*smoothstep(14.,1.2,dep)*.36);}
 if(uReflectOn>0.){vec4 tw=uTexMat*vec4(vW,1.);vec2 ruv=tw.xy/max(tw.w,1e-4);ruv+=n.xz*mix(.072,.022,calm)*mix(1.15,.55,smoothstep(40.,420.,dist));ruv+=sideW*sin(behind*.72-uTime*8.2)*wake*.020+fwdW*cos(behind*.46-uTime*6.8)*wake*.010;
  float edge=smoothstep(0.,.04,ruv.x)*smoothstep(1.,.96,ruv.x)*smoothstep(0.,.04,ruv.y)*smoothstep(1.,.96,ruv.y);
  vec4 mir=texture2D(uReflect,clamp(ruv,vec2(.002),vec2(.998)));vec3 pr=mir.rgb;pr=mix(pr,pr*vec3(.84,1.03,1.05),.20);
  // only lamps are made brighter in the water: what outshines the sky, never the sky itself, or a pale evening turns the sea white
  float prl=dot(pr,vec3(.30,.59,.11));float glow=smoothstep(.18,.70,prl)*smoothstep(.02,.24,prl-skyL)*smoothstep(.05,.24,pr.r-pr.b)*smoothstep(900.,450.,dist)*mir.a;pr+=pr*glow*(.18+uNight*1.48);pr+=pr*skyC*(1.-mir.a)*uNight*.42*smoothstep(1100.,250.,dist); // moonlit cloud shines softly in the water; the pale horizon does not
  rc=mix(rc,pr,clamp((.80+.08*calm)*edge+uNight*.24,0.,.98)*uReflectOn);}
 body*=1.-.24*paw*sea;col=mix(body,rc,clamp(fr,0.,1.)*.92*(1.-.30*sea));col*=1.+swell*.46;
 float sp=pow(max(dot(r,uSun),0.),220.);float gl=smoothstep(.55,.75,w3.b)*pow(max(dot(r,uSun),0.),18.);
 float spark=step(.84,w3.b)*step(.52,w2.r)*pow(max(dot(r,uSun),0.),8.)*smoothstep(340.,16.,dist);
 col+=uSunCol*(sp*2.15+gl*.95+spark*1.85);
 float fo=smoothstep(1.7,.0,dep+mix((texture2D(uNoise,q*.0062).g-.5)*3.,(w2.g-.5)*2.2,smoothstep(420.,110.,dist))+sin(uTime*.9+w1.r*22.)*.35*smoothstep(420.,110.,dist));col=mix(col,vec3(1.,.97,.9)*(uAmbS+uSunCol*.6),fo*.6);
 col=mix(col,vec3(1.,.985,.94)*(uAmbS+uSunCol*.62),cap*mix(.80,.42,uNight));
 float foamW=smoothstep(.28,.78,wake)*(.38+.62*smoothstep(.40,.78,w3.r+w2.g*.18));col=mix(col,vec3(1.,.98,.93)*(uAmbS+uSunCol*.72),foamW*skim*.52);col+=vec3(.92,1.,.96)*foamW*skim*.18;
 al=mix(smoothstep(-.1,1.6,dep)*.62+fo*.3,1.,smoothstep(1.,8.,dep));al=max(al,smoothstep(200.,900.,dist)*.95);col*=1.-.45*gliderShade(vW);if(uEye>.01){vec3 te=uEyeP-vW;float dl=length(te);vec3 rr=normalize(vec3(r.x*.55-v.x*.45,r.y,r.z*.55-v.z*.45));float gd=max(dot(rr,te/dl),0.);col+=vec3(1.,.50,.14)*uEye*(pow(gd,60.)*1.5+pow(gd,9.)*.30)*(.35+1.3*smoothstep(.42,.62,w3.r));}`
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 24, 24).rotateX(-Math.PI / 2), waterMat); water.renderOrder = 1; scene.add(water);

/* the furrow you cut in the mist, which slowly heals */
const FN = 256, FUR = new Uint8Array(FN * FN), furTex = new THREE.DataTexture(FUR, FN, FN, THREE.RedFormat); furTex.magFilter = furTex.minFilter = THREE.LinearFilter; furTex.needsUpdate = true; U.uFurrow.value = furTex; let furLive = 0, furT = 0, furA = FN, furB = -1;
function cutMist(x, z, r, a) { const cx = (x / 1240 + .5) * FN - .5, cz = ((z - 60) / 1240 + .5) * FN - .5, R = r / 1240 * FN; if (cx < R || cz < R || cx > FN - R - 1 || cz > FN - R - 1) return; furA = Math.min(furA, Math.ceil(cz - R)); furB = Math.max(furB, Math.floor(cz + R)); for (let j = Math.ceil(cz - R); j <= cz + R; j++) for (let i = Math.ceil(cx - R); i <= cx + R; i++) { const d = Math.hypot(i - cx, j - cz) / R; if (d < 1) { const v = 255 * a * Math.pow(1 - d, .8); if (v > FUR[j * FN + i]) FUR[j * FN + i] = v; } } furLive = 12; }
function healMist(dt) { if (furLive <= 0) return; furLive -= dt; furT += dt; if (furT < .066) return; const k = Math.exp(-furT * .30), s = furT > .05 ? 1 : 0; let a = FN, b = -1; for (let j = furA; j <= furB; j++) { let some = 0; for (let i = j * FN, e = i + FN; i < e; i++) if (FUR[i]) some |= FUR[i] = Math.max(0, FUR[i] * k - s | 0); if (some) { a = Math.min(a, j); b = j; } } furA = a; furB = b; furT = 0; furTex.needsUpdate = true; }

/* sea of mist: a rolling surface with a softer veil above it */
const mistMats = [];
for (const [lvl, sc, ro] of [[0, 1, 4], [7, 1.7, 5]]) {
  const m = mat({
    transparent: true, side: 2,
    vd: 'varying float vH,vA;', fd: 'varying float vH,vA;',
    v1: `vec2 gu=p.xz/620.;gu=gu*(.24+.76*abs(gu));wp.xz=clamp(uPlayer.xz,uMist.xy-520.,uMist.xy+520.)+gu*1100.;vec2 q=wp.xz;float lo=log2(1.+length(gu)*9.);float h1=textureLod(uNoise,q*.0011*${sc.toFixed(1)}+uTime*.0022,${lvl ? '2.5' : '1.6'}+lo*.7).r;float h2=textureLod(uNoise,q*.0043+vec2(-uTime*.004,uTime*.003),${lvl ? '4.' : '3.2'}+lo*.7).g;
  float hh=(h1-.5)*52.+(h2-.5)*20.;vec2 pd=q-uPlayer.xz;hh+=furrowH(q)+domeY(q);wp.y=uMist.w+${lvl}.+hh;vH=hh;${LITE ? `
  // phones shape the swell per corner of the net, and leave only the fine ripple to each pixel
  float ee=5.+length(gu)*26.;vec2 oo=vec2(ee,0.);
  #define HV(P) (textureLod(uNoise,(P)*.0011*${sc.toFixed(1)}+uTime*.0022,1.).r*52.+textureLod(uNoise,(P)*.0043+vec2(-uTime*.004,uTime*.003),1.5).g*20.+textureLod(uNoise,(P)*.013+uTime*.004,2.).r*8.+furrowH(P)*1.5+domeY(P))
  float h0=HV(q);vA=h0;wn=vec3(h0-HV(q+oo),ee*.9,h0-HV(q+oo.yx));` : ''}`,
    f: `vec2 q=vW.xz;float dist=length(vW-cameraPosition);if(dist<${lvl ? '31.' : '6.5'})discard;
  // how much mist there is comes first: where it is too thin to see, none of the light on it is worked out
  float g=bake(q).a*80.-40.;float thick=smoothstep(-2.,16.,vW.y-max(g,-39.));
  al=thick*${lvl ? 'smoothstep(-3.,13.,vH)*.5' : '.97'}*smoothstep(${lvl ? '30.,130.' : '6.,60.'},dist);if(al<.003)discard;
  al*=mistR(q+(texture2D(uNoise,q*.006).rg-.5)*120.);if(al<.003)discard;
  float e=6.;vec2 o=vec2(e,0.);
  #define HM(P) (texture2D(uNoise,(P)*.0011*${sc.toFixed(1)}+uTime*.0022).r*52.+texture2D(uNoise,(P)*.0043+vec2(-uTime*.004,uTime*.003)).g*20.+texture2D(uNoise,(P)*.013+uTime*.004).r*8.+texture2D(uNoise,(P)*.034-uTime*.006).g*2.6+furrowH(P)*1.5+domeY(P))
  ${LITE ? 'vec4 rp=texture2D(uNoise,q*.021+uTime*.004);float a=vA+(rp.g-.5)*5.;n=normalize(normalize(vN)+vec3(rp.b-.5,0.,rp.r-.5)*.8*smoothstep(700.,60.,dist));' : 'float a=HM(q);n=normalize(vec3(a-HM(q+o),e*.9,a-HM(q+o.yx)));'}
  float nl=clamp(dot(n,uSun)*.5+.5,0.,1.);vec3 v=normalize(vW-cameraPosition);
  float big=smoothstep(-20.,16.,vH);float ton=smoothstep(.30,.92,nl)*.62+big*.38+(texture2D(uNoise,q*.0027+.4).g-.5)*.35;ton=mix(ton,.55+(ton-.55)*.30+(vH-uDome*.5)*.002,smoothstep(220.,620.,dist));vec3 shd=mix(uMistCol,uCloudD,.72)*.72+uMistGlow*.06;col=mix(shd,uMistCol*1.05+uSunCol*.07,smoothstep(.28,.74,ton));col=mix(col,uMistCol*1.04,smoothstep(500.,1100.,dist)*.5);col+=uSunCol*pow(max(dot(v,uSun),0.),6.)*.15*nl;
  if(dist<420.${LITE && lvl ? '&&false' : ''}){float nr=smoothstep(420.,60.,dist);vec4 sw=texture2D(uNoise,q*.0125+vec2(uTime*.003,0.));float lv=a*.115+(sw.r-.5)*3.;float fr=fract(lv);float br=smoothstep(.42,.6,sw.g);float cr=smoothstep(.0,.08,fr)*smoothstep(.62,.10,fr);
  col=mix(col,shd*1.02,(1.-smoothstep(.0,.55,1.-fr))*.38*nr*br);col+=(uMistCol*.20+uSunCol*.10)*cr*cr*nr*br;}
  // slow cloud shadows lie across the white, so it never reads as an empty page
  {float cs=smoothstep(.46,.53,texture2D(uNoise,q*vec2(.00085,.00125)+vec2(uTime*.0011,.37)).r+(texture2D(uNoise,q*.0075).g-.5)*.05);col=mix(col*vec3(.62,.68,.86),col,mix(1.,cs,smoothstep(15.,110.,dist)*(1.-uCamMist)));}
  if(uShade.w>.01){float rr=length(q-uShade.xy)+(texture2D(uNoise,q*.006).r-.5)*46.;float wv=sin(rr*.058-uTime*1.5),rf=smoothstep(110.,190.,rr)*smoothstep(520.,300.,rr)*uShade.w;col=mix(col,col*vec3(.70,.77,.90),smoothstep(.15,.65,-wv)*rf*.75);col+=(uSunCol*.16+.05)*smoothstep(.55,.95,wv)*rf;
  float bs=bodyS(q+(texture2D(uNoise,q*.004+uTime*.004).rg-.5)*40.,uShade.xy,uShade.z,17.,.32)*uShade.w;col=mix(col,shd*vec3(.34,.44,.56),bs*.92);}
  // the hill that rises: lit from behind, so its face lies in blue shade, its edge burns, and the mist pours off it in long folds
  if(uHump.w>1.){vec2 ha=(q-uHump.xy)/uHump.z,hb=ha-uHumpS;float hk=smoothstep(.10,.55,humpY(ha,hb))*smoothstep(5.,40.,uHump.w),fold0=smoothstep(.42,.58,texture2D(uNoise,q*vec2(.0016,.0030)+uTime*.001).r);
  if(hk>.01){float hy=domeY(q);vec3 hn=normalize(vec3(hy-domeY(q+vec2(5.,0.)),5.,hy-domeY(q+vec2(0.,5.))));vec2 sd=normalize(uHumpS+1e-4);float side=dot(ha,sd),up=clamp(hy/(uHump.w+uDome),0.,1.);
  float fo=texture2D(uNoise,vec2(side*.55+hn.x*.10,length(ha)*.16-uTime*.006)).r,fi=texture2D(uNoise,vec2(side*1.9+3.,length(ha)*.34-uTime*.012)).g;float fold=smoothstep(.40,.60,fo*.65+fi*.35);
  float edge=1.-clamp(dot(hn,-v),0.,1.),lt=smoothstep(.84,1.,up+side*.12+(fold-.5)*.12)*smoothstep(-.6,.2,side);
  vec3 dk=mix(shd*vec3(.26,.32,.52),shd*vec3(.70,.78,.96),smoothstep(.80,.30,up)),hc=mix(dk,uMistCol,fold*.05);hc=mix(hc,uMistCol*1.02+uSunCol*.12,lt*(.62+.38*fold));hc+=(uSunCol*.40+uMistCol*.10)*smoothstep(.86,1.,edge);col=mix(col,hc,hk);}col*=mix(vec3(1.),vec3(.66,.72,.88),smoothstep(1.,20.,uHump.w)*smoothstep(60.,170.,dist)*(1.-hk)*(.55+.45*fold0));}
  float fw=furrow(q);col=mix(col,uMistCol*.74+uMistGlow*.22,smoothstep(.25,.9,fw)*.75);col+=(uSunCol*.22+.06)*smoothstep(.02,.16,fw)*(1.-smoothstep(.18,.42,fw))*(.5+nl);col+=uMistGlow*smoothstep(8.,-16.,vH)*.20;
  col*=mix(vec3(1.),vec3(.52,.62,.80),gliderShade(vW));
  // a small clearing between the eye and the craft, so you never lose sight of yourself
  {vec3 cp=uPlayer-cameraPosition;float cl=length(cp);if(cl<45.&&dist<cl+16.)al*=mix(mix(.28,1.,smoothstep(cl+2.,cl+16.,dist)),1.,smoothstep(2.5,9.,length(cross(cp,v))));}`
  });
  m.forceSinglePass = true; mistMats.push(m);
  const g = new THREE.PlaneGeometry(1240, 1240, lvl ? 80 : isTouch ? 128 : 184, lvl ? 80 : isTouch ? 128 : 184).rotateX(-Math.PI / 2), ms = new THREE.Mesh(g, m); ms.position.set(0, 0, 60); ms.renderOrder = ro; ms.frustumCulled = false; scene.add(ms); mistMats[mistMats.length - 1].mesh = ms;
}

/* moods of light. The story moves through them. */
const mood = (o) => { const r = { moon: 0, az: 0 }; for (const k in o) r[k] = typeof o[k] === 'number' && o[k] > 255 ? hex(o[k]) : o[k]; return r; };
const MOODS = {
  dawn: mood({ el: .23, sun: hex(0xffb070).multiplyScalar(1.0), top: 0x296687, mid: 0x85b7b7, hor: 0xf9c99c, ambS: 0x6b889c, ambG: 0x65505a, fogT: 0xe8c0a4, fog: .00044, cl: 0xffeccb, cd: 0xb8949f, cover: .5, mist: 0xeed5c4, glow: 0xa4d5ce, night: 0 }),
  morning: mood({ el: .52, sun: hex(0xfff0c8).multiplyScalar(.80), top: 0x266094, mid: 0x86c3d1, hor: 0xe6eed5, ambS: 0x7396a7, ambG: 0x5c6458, fogT: 0xaacdd9, fog: .00043, cl: 0xffffff, cd: 0x858fbb, cover: .5, mist: 0xeaf3ec, glow: 0x8ed8ca, night: 0 }),
  gold: mood({ el: .27, sun: hex(0xffb056).multiplyScalar(1.12), top: 0x2a5d8b, mid: 0xb8b4a6, hor: 0xf7bd80, ambS: 0x7084a3, ambG: 0x6d5049, fogT: 0xf0c098, fog: .00045, cl: 0xfff0cc, cd: 0xa38498, cover: .53, mist: 0xdcaa88, glow: 0xd89484, night: 0 }),
  dusk: mood({ el: .13, sun: hex(0xff7f62).multiplyScalar(.72), top: 0x20395d, mid: 0x616c91, hor: 0xed9d84, ambS: 0x596b94, ambG: 0x4a3f5c, fogT: 0xa88294, fog: .00052, cl: 0xffb59b, cd: 0x565a7c, cover: .47, mist: 0x8ea3c4, glow: 0x5ddacb, night: .9 }),
  clear: mood({ el: .46, sun: hex(0xffe6b0).multiplyScalar(.88), top: 0x1b5290, mid: 0x77c1d7, hor: 0xfdf0ce, ambS: 0x7da2b4, ambG: 0x64705a, fogT: 0xacd0db, fog: .00036, cl: 0xffffff, cd: 0x848fbc, cover: .46, mist: 0xeef4f5, glow: 0xacecdf, night: 0 })
};
// the very first light: a low sun, deep shadow, one great lit cloud
MOODS.first = mood({ el: .15, sun: hex(0xffa25c).multiplyScalar(1.18), top: 0x14395b, mid: 0x54909f, hor: 0xf7ba86, ambS: 0x516c88, ambG: 0x4a3c50, fogT: 0xd0a08e, fog: .00046, cl: 0xffe2b4, cd: 0x7f6a8c, cover: .45, mist: 0xd9b0a6, glow: 0x8fb8c4, night: .12 });
// moonlight through old trees: near-black teal, a pale green glow behind it
MOODS.wood = mood({ el: .34, sun: hex(0xc4ead2).multiplyScalar(.62), top: 0x0f2735, mid: 0x224e55, hor: 0x94bfa9, ambS: 0x34545c, ambG: 0x232c36, fogT: 0x679894, fog: .0006, cl: 0x9cc6bc, cd: 0x274850, cover: .5, mist: 0xa4ccb8, glow: 0x549890, night: .8, moon: 1 });
MOODS.night = mood({ el: .16, sun: hex(0x9fb4d8).multiplyScalar(.42), top: 0x11213b, mid: 0x2e4462, hor: 0x717f98, ambS: 0x44587a, ambG: 0x2f3348, fogT: 0x586c86, fog: .0007, cl: 0x9db0cc, cd: 0x33425e, cover: .5, mist: 0x5f7898, glow: 0x4a9aa0, night: 1, moon: 1 });
const moodNow = { el: .23, fog: .0005, cover: .5, night: 0, moon: 0, az: 0 }; let moodName = 'dawn';
const MU = { sun: 'uSunCol', top: 'uTop', mid: 'uMid', hor: 'uHor', ambS: 'uAmbS', ambG: 'uAmbG', fogT: 'uFogTint', cl: 'uCloudL', cd: 'uCloudD', mist: 'uMistCol', glow: 'uMistGlow' };
function updateMood(dt, snap) {
  const m = MOODS[moodName], k = snap ? 1 : 1 - Math.exp(-dt * .35);
  for (const q in MU) U[MU[q]].value.lerp(m[q], k);
  for (const q of ['el', 'fog', 'cover', 'night', 'moon', 'az']) moodNow[q] = lerp(moodNow[q], m[q], k);
  U.uFog.value = moodNow.fog; U.uCover.value = moodNow.cover; U.uNight.value = moodNow.night; U.uMoon.value.x = moodNow.moon;
  const a = Math.atan2(-.5, .75) + moodNow.az, e = moodNow.el; U.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
}
