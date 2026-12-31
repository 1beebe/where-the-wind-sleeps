/* ===== the lens: bloom, sun shafts, colour ===== */
let paintOn = 1;
const lens = (() => {
  const half = renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float'); const type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const rt = (s) => new THREE.WebGLRenderTarget(4, 4, { type, samples: s || 0, depthBuffer: s !== undefined, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const main = rt(TEST || isTouch ? 0 : 4), a = rt(), b = rt(), c = rt(), d = rt(), ry = rt();
  main.depthTexture = new THREE.DepthTexture(4, 4);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); tri.frustumCulled = false; sc.add(tri);
  const pass = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 px;' + f });
  // the finished picture is drawn small on phones, then laid out large: each edge is found and followed, so slopes stay lines, not stairs
  const fin = isTouch ? new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false }) : null;
  const u = () => ({ t: { value: null }, px: { value: new THREE.Vector2() } });
  const bright = pass(`void main(){vec3 c=texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,1.)).rgb;c=min(c*.25,vec3(3.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.02,1.7,l),1.);}`, u());
  const blur = pass(`uniform vec2 dir;void main(){vec3 c=texture2D(t,v).rgb*.227;vec2 o=dir*px;c+=(texture2D(t,v+o*1.385).rgb+texture2D(t,v-o*1.385).rgb)*.316;c+=(texture2D(t,v+o*3.231).rgb+texture2D(t,v-o*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`, { ...u(), dir: { value: new THREE.Vector2() } });
  const rays = pass(`uniform vec3 sun;void main(){vec2 d=(sun.xy-v)/16.;vec2 p=v;vec3 s=vec3(0.);float w=1.;for(int i=0;i<16;i++){p+=d*.92;s+=texture2D(t,p).rgb*w;w*=.92;}gl_FragColor=vec4(s*.030*sun.z,1.);}`, { ...u(), sun: { value: new V3() } });
  const out = pass(`uniform sampler2D b1,b2,r,nz,dz;uniform float ink;uniform float time,fade,white,asp,paint,deep,soft;
 // a loaded brush: each touch takes the calmest of the four colours around it, so texture settles into strokes and edges stay clean
 vec3 g;float best;vec3 sum,s1,s2;void side(vec2 s,vec2 o){vec3 a=texture2D(t,v+o*s*vec2(.9,.9)).rgb,b=texture2D(t,v+o*s*vec2(2.7,.7)).rgb,c=texture2D(t,v+o*s*vec2(.7,2.7)).rgb,d=texture2D(t,v+o*s*vec2(2.3,2.3)).rgb;vec3 m=(a+b+c+d)*.25;vec3 e=(a-m)*(a-m)+(b-m)*(b-m)+(c-m)*(c-m)+(d-m)*(d-m);float w=1./(.00004+pow(dot(e,vec3(1.)),2.)*60.);sum+=m*w;best+=w;s1+=m;s2+=m*m;}
 void main(){vec3 c=texture2D(t,v).rgb;if(paint>.01){vec2 o=px*paint;sum=s1=s2=vec3(0.);best=0.;side(vec2(1.,1.),o);side(vec2(-1.,1.),o);side(vec2(1.,-1.),o);side(vec2(-1.,-1.),o);vec3 k=sum/best;float keep=.26+.6*smoothstep(1.1,1.6,max(c.r,max(c.g,c.b)));
  // the brush lifts off outlines (its four sides disagree) and off thin shapes it would paint away, so windows, reeds and leaves stay clean; far off it softens again
  vec3 h=c-k,n=c+k+.12;float nn=1./dot(n,n),edge=max(smoothstep(.001,.006,dot(s2*.25-s1*s1*.0625,vec3(1.))*nn),smoothstep(.015,.04,dot(h,h)*nn));
  c=mix(k,c,max(keep,edge*mix(.95,.55,smoothstep(500.,1500.,.5/max(1.-texture2D(dz,v).r,1e-5)))));}if(soft>.01){vec2 fp=(v-vec2(.5,.5))*vec2(mix(1.,asp,.6),1.);float bk=soft*smoothstep(.20,.62,length(fp));if(bk>.01){vec2 o=px*paint*bk*9.9;vec3 q=c;for(int i=0;i<10;i++){float a=float(i)*2.4,r=sqrt((float(i)+.6)/10.);q+=texture2D(t,v+vec2(cos(a),sin(a))*r*o).rgb;}c=mix(c,q/11.,min(1.,bk*2.5));}}
 // a thin brown pen line where one thing stands in front of another; flat surfaces have none, and it fades into the distance
 if(ink>.01){vec2 o=px*ink;float w=1.-texture2D(dz,v).r;float l=1.-texture2D(dz,v-vec2(o.x,0.)).r,rr=1.-texture2D(dz,v+vec2(o.x,0.)).r,u=1.-texture2D(dz,v+vec2(0.,o.y)).r,dd=1.-texture2D(dz,v-vec2(0.,o.y)).r;float nr=max(w,max(max(l,rr),max(u,dd)));float e=max(l+rr-2.*w,0.)+max(u+dd-2.*w,0.);float zz=.5/max(nr,1e-6);vec2 nb=l==nr?vec2(-o.x,0.):rr==nr?vec2(o.x,0.):u==nr?vec2(0.,o.y):dd==nr?vec2(0.,-o.y):vec2(0.);float iv=clamp(texture2D(t,v+nb).a,0.,1.);
  float depthInk=smoothstep(.07,.20,e/max(nr,1e-5));
  vec3 cx=texture2D(t,v+vec2(o.x,0.)).rgb,cxl=texture2D(t,v-vec2(o.x,0.)).rgb,cy=texture2D(t,v+vec2(0.,o.y)).rgb,cyl=texture2D(t,v-vec2(0.,o.y)).rgb;
  float colorInk=smoothstep(.14,.34,length(cx-cxl)+length(cy-cyl))*smoothstep(170.,46.,zz);
  float far=smoothstep(420.,88.,zz);float k=max(depthInk,colorInk*.50)*far*(1.-deep*.7)*mix(.22,1.,iv)*smoothstep(.04,.18,iv);
  c=mix(c,c*vec3(.22,.16,.18),k*.92);}
 vec3 bl=texture2D(b1,v).rgb*.36+texture2D(b2,v).rgb*.24+texture2D(r,v).rgb;c+=bl*(1.-clamp(c,0.,1.)*.75);
 vec3 x=max(c-.76,0.);c=min(c,vec3(.76))+.24*(1.-exp(-x/.34));
 float l=dot(c,vec3(.3,.59,.11));float hi=smoothstep(.82,1.18,max(c.r,max(c.g,c.b)));c=max(mix(vec3(l),c,mix(1.06,1.20,hi)),0.);c=mix(c,c*c*(3.-2.*c),.48)*vec3(.985,.975,.965);c=mix(c,c*vec3(.96,1.,1.03),(1.-l)*.35);
 // the deeper the story goes, the cooler and quieter the paint
 {float dl=dot(c,vec3(.3,.59,.11));vec3 dg=mix(vec3(dl),c,.62)*mix(vec3(.74,.90,1.04),vec3(1.02,.99,.93),smoothstep(.25,.85,dl));c=mix(c,dg,deep*.75);}
 vec2 q=v-.5;q.x*=mix(1.,asp,.35);c*=1.-smoothstep(.35,1.05,length(q)*1.25)*.20;
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;
 {vec2 pq=gl_FragCoord.xy/420.;float pp=texture2D(nz,pq).b*.6+texture2D(nz,pq*2.7).a*.4;c*=1.+(pp-.5)*.055;}
 c=mix(c,vec3(1.,.97,.9),white);gl_FragColor=vec4(c*fade,1.);}`, { ...u(), b1: { value: null }, b2: { value: null }, r: { value: null }, time: { value: 0 }, fade: { value: 0 }, white: { value: 0 }, dz: { value: main.depthTexture }, ink: { value: 1 }, deep: { value: 0 }, soft: { value: 0 }, paint: { value: 1 }, nz: U.uNoise, asp: { value: 1 } });
  const aa = pass(`float L(vec3 c){return dot(c,vec3(.3,.59,.11));}void main(){vec3 m=texture2D(t,v).rgb;float a=L(texture2D(t,v+px*vec2(-.75,-.75)).rgb),b=L(texture2D(t,v+px*vec2(.75,-.75)).rgb),c=L(texture2D(t,v+px*vec2(-.75,.75)).rgb),d=L(texture2D(t,v+px*vec2(.75,.75)).rgb),e=L(m);float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<.035){gl_FragColor=vec4(m,1.);return;}
 vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.004)),-7.,7.)*px;vec3 p=.5*(texture2D(t,v-g*.1667).rgb+texture2D(t,v+g*.1667).rgb),q=p*.5+.25*(texture2D(t,v-g*.5).rgb+texture2D(t,v+g*.5).rgb);float l=L(q);gl_FragColor=vec4(l<lo||l>hi?p:q,1.);}`, u());
  // how light or dark it is behind the craft: one dot of paint, mixed from the picture around it, read back a few times a second without waiting for it
  const eye = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), eyeBuf = new Uint8Array(4), look = pass(`uniform sampler2D dz;uniform vec4 at;void main(){float s=0.,w=0.;for(int i=0;i<28;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/28.);vec2 q=at.xy+vec2(cos(a)*1.25,sin(a)*.75)*r*at.z*vec2(px.x/px.y,1.);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;float k=step(at.w,texture2D(dz,q).r);s+=min(dot(texture2D(t,q).rgb,vec3(.3,.59,.11)),1.)*k;w+=k;}gl_FragColor=vec4(sqrt(s/max(w,1.)),w/28.,0.,1.);}`, { ...u(), dz: { value: main.depthTexture }, at: { value: new THREE.Vector4() } });
  const sense = { v: .6, ok: false, busy: false, next: 0 }, sv = new V3();
  function senseBehind(t) {
    if (sense.busy || t < sense.next && sense.next - t < 1 || !craft.visible) return; const d = camera.position.distanceTo(craft.position); if (d < 2 || d > 90) return;
    sv.copy(craft.position).project(camera); if (Math.abs(sv.x) > 1 || Math.abs(sv.y) > 1 || sv.z > 1) return; const n = camera.near, f = camera.far, z = d + 7;
    look.uniforms.at.value.set(sv.x * .5 + .5, sv.y * .5 + .5, 6 / (d * 2 * Math.tan(camera.fov * Math.PI / 360)), f * (z - n) / (z * (f - n))); go(look, main, eye, W, Hh); renderer.setRenderTarget(null);
    sense.busy = true; sense.next = t + .25; renderer.readRenderTargetPixelsAsync(eye, 0, 0, 1, 1, eyeBuf).then(() => { sense.busy = false; if (eyeBuf[1] > 50) { sense.v = eyeBuf[0] / 255; sense.ok = true; } }, () => { sense.next = Infinity; sense.busy = true; }); { const gl = renderer.getContext(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } // three leaves its buffer bound while it waits
  }
  let W = 4, Hh = 4; const go = (m, src, dst, w, h) => { m.uniforms.t.value = src.texture; m.uniforms.px.value.set(1 / w, 1 / h); tri.material = m; renderer.setRenderTarget(dst); renderer.render(sc, cam); };
  const sp = new V3();
  return {
    sense, out, size(w, h) { W = w; Hh = h; main.setSize(w, h); if (fin) fin.setSize(w, h); const q = (s) => [Math.max(2, w / s | 0), Math.max(2, h / s | 0)]; a.setSize(...q(4)); b.setSize(...q(4)); ry.setSize(...q(4)); c.setSize(...q(12)); d.setSize(...q(12)); out.uniforms.asp.value = w / h; out.uniforms.paint.value = QS.has('nopaint') ? 0 : paintOn * clamp(h / 1160, .6, 1.25); out.uniforms.ink.value = QS.has('noink') ? 0 : clamp(h / 900, .8, 1.8); glows.u.uPx.value = h / (2 * Math.tan(camera.fov * Math.PI / 360)); if (typeof sizeReflect === 'function') sizeReflect(w, h); },
    render(t) {
      renderer.info.reset(); scene.matrixWorldAutoUpdate = true; scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; /* once, for the mirror and the picture both */ renderSun(); if (typeof renderReflect === 'function') renderReflect(); renderer.setRenderTarget(main); renderer.render(scene, camera); scene.matrixWorldAutoUpdate = true;
      go(bright, main, a, W, Hh); sp.copy(U.uSun.value).multiplyScalar(1000).add(camera.position).project(camera); const front = camera.getWorldDirection(new V3()).dot(U.uSun.value); rays.uniforms.sun.value.set(sp.x * .5 + .5, sp.y * .5 + .5, smooth(.15, .75, front) * (1 - U.uCamMist.value * .8)); go(rays, a, ry, a.width, a.height);
      blur.uniforms.dir.value.set(1, 0); go(blur, a, b, a.width, a.height); blur.uniforms.dir.value.set(0, 1); go(blur, b, a, a.width, a.height);
      blur.uniforms.dir.value.set(1.4, 0); go(blur, a, c, c.width, c.height); blur.uniforms.dir.value.set(0, 1.4); go(blur, c, d, c.width, c.height); blur.uniforms.dir.value.set(2.6, 0); go(blur, d, c, c.width, c.height); blur.uniforms.dir.value.set(0, 2.6); go(blur, c, d, c.width, c.height);
      out.uniforms.b1.value = a.texture; out.uniforms.b2.value = d.texture; out.uniforms.r.value = ry.texture; out.uniforms.time.value = t; go(out, main, fin, W, Hh); if (fin) go(aa, fin, null, W, Hh); senseBehind(t);
    }
  };
})();
