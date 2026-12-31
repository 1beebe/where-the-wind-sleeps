/* ===== the shape of the valley ===== */
const PLACES = { sill: [0, -830], reeds: [690, -20], flats: [60, 800], arches: [-900, -60], mist: [0, 60] };
const CANYON = [[-330, 90], [-440, 70], [-520, 10], [-600, -40], [-690, -10], [-770, 40], [-850, 10], [-920, -60]];
// a hollow behind the red mesas, and the lane that runs through it, wider than any cart
const WOOD = { x: -590, z: -385, y: 19 }, LANE = [[-800, -325], [-735, -390], [-660, -425], [-590, -400], [-530, -350], [-465, -345], [-405, -362]];
// a warm hillside over the shallows, facing the afternoon: water, a landing, then up
const STAIR = { x: 532, z: 742, rise: u => u < 15 ? 2.6 : 2.6 + (Math.min(u, 95) - 15) * .7 };
// room to sail: wide, quiet country between the crowded places. [x, z, radius]; nothing tall grows here but one tree
const OPEN = [[-318, 545, 205], [335, 445, 120]], DOWNS = [[0, -640], [40, -575], [120, -505], [235, -400], [380, -300], [500, -215]];
const openAt = (x, z) => { let k = 0; for (const [a, b, R] of OPEN) k = Math.max(k, smooth(R, R * .72, Math.hypot(x - a, z - b))); return Math.max(k, smooth(78, 52, segDist(x, z, DOWNS))); };
function segDist(x, z, pts) {
  let best = 1e9; for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  } return best;
}
/* rivers: each bed only ever runs downhill */
const RIVERS = [[[300, -985], [255, -900], [215, -800], [262, -700], [205, -600], [232, -500], [150, -420], [120, -330], [80, -270]], [[-640, -640], [-560, -560], [-500, -500], [-420, -455], [-385, -370], [-300, -320], [-245, -255]], [[960, 330], [860, 300], [800, 360], [700, 420], [610, 520], [520, 610], [470, 700]]].map(p => { const c = new THREE.CatmullRomCurve3(p.map(q => new V3(q[0], 0, q[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / 8); return { P: c.getSpacedPoints(n), n }; });
function carveRivers() {
  for (const R of RIVERS) {
    let bed = 1e9; R.bed = R.P.map((q, i) => { let m = 1e9; for (let a = 0; a < 6; a++) m = Math.min(m, heightAt(q.x + Math.cos(a) * 7, q.z + Math.sin(a) * 7)); bed = Math.min(bed - .12, m - 3.5); return Math.max(bed, -5); });
    const near = new Map(); R.P.forEach((q, i) => { const cx = (q.x / SIZE + .5) * N, cz = (q.z / SIZE + .5) * N; for (let j = Math.floor(cz - 6); j <= cz + 6; j++) for (let k = Math.floor(cx - 6); k <= cx + 6; k++) { const x = (k / N - .5) * SIZE, z = (j / N - .5) * SIZE, d = Math.hypot(x - q.x, z - q.z), id = j * N + k, o = near.get(id); if (!o || d < o[0]) near.set(id, [d, R.bed[i]]); } });
    for (const [id, [d, b]] of near) { const w = smooth(26, 7, d); if (H[id] > b) H[id] = lerp(H[id], b, w); }
  }
}
function shape(x, z) {
  const r = Math.hypot(x, z) + 1e-3;
  const wx = x + 70 * noise(x * .0031, z * .0031), wz = z + 70 * noise(x * .0031 + 40, z * .0031 + 7);
  let h = 40 + 62 * fbm(wx * .0024, wz * .0024, 5);
  const south = smooth(.42, .86, z / r);
  // mountains hold the valley on three sides, the sea opens to the south
  const rr = r + 130 * noise(x * .0022 + 9, z * .0022), m = smooth(840, 1260, rr) * (1 - south);
  h += m * (70 + 360 * Math.pow(ridged(wx * .0021, wz * .0021, 5), 1.35));
  // reedspire hollows, east
  { const d = Math.hypot(x - PLACES.reeds[0], z - PLACES.reeds[1]), k = smooth(400, 210, d); h = lerp(h, 9 + 34 * fbm(x * .0062 + 3, z * .0062, 4), k); }
  // saltglass shallows, south
  { const d = Math.hypot((x - 60) * .72, z - 860), k = smooth(520, 330, d); h = lerp(h, -1.6 + 7.5 * fbm(x * .0085, z * .0085 + 50, 4), k); h = lerp(h, -16, south * smooth(1000, 1330, r)); }
  // mesas and the water canyon, west
  {
    const d = Math.hypot(x + 700, (z - 10) * 1.05), k = smooth(400, 240, d);
    const t = 62 + 85 * fbm(x * .0055 + 11, z * .0055 + 3, 4), st = Math.floor(t / 20) * 20 + 20 * smooth(.55, .95, (t / 20) % 1);
    h = lerp(h, st + 16, k);
    const c = segDist(x, z, CANYON) + 16 * noise(x * .014, z * .014); h = lerp(h, -9, smooth(74, 40, c));
    const pool = Math.hypot(x - PLACES.arches[0], z - PLACES.arches[1]) + 14 * noise(x * .02, z * .02); h = lerp(h, -7, smooth(150, 105, pool));
  }
  // the Hush, in its hollow
  { const k = smooth(265, 180, Math.hypot(x - WOOD.x, z - WOOD.z) + 26 * noise(x * .013, z * .013)); if (k > 0) h = lerp(h, WOOD.y + 7 * fbm(x * .016, z * .016 + 9, 3) - 3.5 * smooth(26, 8, segDist(x, z, LANE)), k); }
  // the Long Meadow and the downs: slow swells, no sudden hills
  { const m0 = Math.hypot(x - OPEN[0][0], z - OPEN[0][1]) < 260, k = m0 ? smooth(1, .5, Math.hypot(x - OPEN[0][0], z - OPEN[0][1]) / OPEN[0][2]) : openAt(x, z) * smooth(400, 520, Math.hypot(x - PLACES.reeds[0], z - PLACES.reeds[1])) * smooth(290, 200, z), w = k * smooth(2, 17, h); if (w > 0) { h = lerp(h, m0 ? 13 + 9 * noise(x * .0055, z * .0055) + 4 * noise(x * .013 + 5, z * .013) : 40 + 62 * fbm(wx * .0024, wz * .0024, 2), w * .92); } }
  // the lake that the mist hides
  {
    const d = Math.hypot(x, z - 60) + 60 * noise(x * .006 + 4, z * .006); const k = smooth(500, 330, d);
    let f = -22 + 12 * fbm(x * .006, z * .006, 3); for (const [ix, iz, ir, ih] of ISLES) {
      const e = Math.hypot(x - ix, z - iz); if (e > ir * 1.3) continue;
      // coves and headlands round the edge, and two worn ledges where the old hill shows through
      const u = Math.pow(smooth(ir, 0, e + ir * (.3 * noise(x * .021 + ix, z * .021) + .13 * noise(x * .055, z * .055 + iz))), 1.15) * 3.2, q = Math.floor(u); f += ih * 1.12 * lerp(u, q + smooth(.3, .8, u - q), .7) / 3.2;
    } h = lerp(h, f, k);
    const c = Math.abs(x - 40 - 50 * Math.sin(z * .008)); h = lerp(h, -6, smooth(70, 30, c) * smooth(330, 420, z) * smooth(760, 600, z));
  }
  // terraces of the Sill, north
  {
    const k = smooth(300, 170, Math.hypot(x * .8, z + 880)) , t = clamp((-z - 640) / 330) * 6, st = Math.floor(t) + smooth(.72, 1, t % 1);
    h = lerp(h, 62 + st * 24 + 3 * noise(x * .02, z * .02), k);
  }
  { const v = Math.abs(z - STAIR.z), u = x - STAIR.x; if (v < 110 && u > -60 && u < 230) { const k = smooth(104, 56, v) * smooth(-55, -20, u) * smooth(215, 118, u); h = lerp(h, u < 0 ? lerp(2.6, -8, smooth(0, -9, u)) : STAIR.rise(u), k); } }
  return h;
}
const ISLES = [[-255, 170, 95, 46], [262, -60, 90, 44], [150, 318, 80, 42], [-140, -205, 85, 42], [318, 170, 60, 38], [-318, -20, 66, 38]];
const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = shape((i / N - .5) * SIZE, (j / N - .5) * SIZE);
function heightAt(x, z) {
  const tx = clamp((x / SIZE + .5) * N, 0, N - 1.01), tz = clamp((z / SIZE + .5) * N, 0, N - 1.01), i = tx | 0, j = tz | 0, fx = tx - i, fz = tz - j, k = j * N + i;
  return lerp(lerp(H[k], H[k + 1], fx), lerp(H[k + N], H[k + N + 1], fx), fz);
}
carveRivers();
/* where something once lay down in the shallows: the hollow it left, and the sand it pushed up around it */
const PRINTAT = [205, 800, .5, 9];
function printQ(x, z) { const [px, pz, yaw, k] = PRINTAT, dx = (x - px) / k, dz = (z - pz) / k, c = Math.cos(yaw), s = Math.sin(yaw), X = Math.abs(dx * c - dz * s), Z = dx * s + dz * c, el = (a, b, rx, rz) => Math.hypot(a / rx, b / rz), seg = (ax, az, bx, bz, ra, rb) => { const qx = bx - ax, qz = bz - az, h = clamp(((X - ax) * qx + (Z - az) * qz) / (qx * qx + qz * qz)); return Math.hypot(X - ax - qx * h, Z - az - qz * h) / lerp(ra, rb, h); }; return Math.min(el(X, Z + 1.6, 5.1, 7.2), el(X, Z - 6.4, 2.2, 3.6), el(X, Z + 8, 1.3, 3.4), seg(3, 3.6, 12.2, -.8, 2.1, .9), seg(2, -5, 7, -7.8, 1.2, .7)); }
{ const [px, pz, , k] = PRINTAT, R = 17 * k; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i / N - .5) * SIZE, z = (j / N - .5) * SIZE; if (Math.abs(x - px) > R || Math.abs(z - pz) > R) continue; const q = printQ(x, z), o = j * N + i, rim = smooth(.98, 1.16, q) * smooth(1.75, 1.3, q); if (q > 1.75) continue; H[o] = lerp(H[o], q < 1.08 ? -6.5 : 2.2, q < 1.08 ? smooth(1.1, .9, q) : rim); } }
let town = null, sleeper = null; // a giant lying in the lake counts as ground until she wakes
const groundAt = (x, z) => Math.max(0, heightAt(x, z), sleeper ? sleeper(x, z) : 0, town ? town(x, z) : 0);
{ const t = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; U.uH.value = t; }

/* baked normals, long sun shadows, low heights */
const BAKE = new Uint8Array(N * N * 4), SHADOW = new Float32Array(N * N);
{
  const sx = U.uSun.value.x, sz = U.uSun.value.z, sl = Math.hypot(sx, sz), dx = sx / sl, dz = sz / sl, tan = .42;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, h = H[k]; let s = 1, x = i, z = j;
    for (let q = 1, st = 1.5; q < 30; q++) { x += dx * st; z += dz * st; if (x < 0 || z < 0 || x >= N - 1 || z >= N - 1) break; const d = Math.hypot(x - i, z - j) * CELL, hh = H[(z | 0) * N + (x | 0)] - (Math.max(h, 0) + d * tan); if (hh > 0) { s = Math.min(s, 1 - clamp(hh / (4 + d * .1))); if (s <= 0) break; } st *= 1.09; }
    SHADOW[k] = s;
  }
}
function stampShadow(x, z, r, a) { // soft tree shadow, stretched away from the sun
  const sl = Math.hypot(U.uSun.value.x, U.uSun.value.z), ox = -U.uSun.value.x / sl * r * .8, oz = -U.uSun.value.z / sl * r * .8;
  const cx = ((x + ox) / SIZE + .5) * N, cz = ((z + oz) / SIZE + .5) * N, R = r / CELL + .8;
  for (let j = Math.floor(cz - R); j <= cz + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const d = Math.hypot(i - cx, j - cz) / R; if (d < 1) SHADOW[j * N + i] *= 1 - a * (1 - d * d); }
}
function finishBake() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, a = H[j * N + Math.max(0, i - 1)], b = H[j * N + Math.min(N - 1, i + 1)], c = H[Math.max(0, j - 1) * N + i], d = H[Math.min(N - 1, j + 1) * N + i];
    let nx = (a - b) / (2 * CELL), nz = (c - d) / (2 * CELL); const l = Math.hypot(nx, 1, nz); nx /= l; nz /= l;
    BAKE[k * 4] = (nx * .5 + .5) * 255; BAKE[k * 4 + 1] = (nz * .5 + .5) * 255; BAKE[k * 4 + 2] = SHADOW[k] * 255; BAKE[k * 4 + 3] = clamp((H[k] + 40) / 80) * 255;
  }
  const t = new THREE.DataTexture(BAKE, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.uBake.value = t;
}

/* ===== the bloom mask: where life has come back ===== */
const MASK = new Uint8Array(MASKN * MASKN), maskTex = new THREE.DataTexture(MASK, MASKN, MASKN, THREE.RedFormat);
maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; U.uMask.value = maskTex; let maskDirty = true, maskSum = 0;
// the six islands in the drowned city never dried out: moss and a few trees all year. They do not count as woken land
function mossIsles() { for (const [ix, iz, ir] of ISLES) { const n = Math.ceil(ir * 1.1 / SIZE * MASKN), ci = Math.round((ix / SIZE + .5) * MASKN), cj = Math.round((iz / SIZE + .5) * MASKN); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const q = (cj + j) * MASKN + ci + i; MASK[q] = Math.max(MASK[q], 204 * smooth(1.1, .7, Math.hypot(i, j) * SIZE / MASKN / ir)); } } maskDirty = true; }
mossIsles();
const LANDOK = new Uint8Array(MASKN * MASKN); let LANDTOTAL = 0;
for (let j = 0; j < MASKN; j++) for (let i = 0; i < MASKN; i++) { const x = (i / MASKN - .5) * SIZE, z = (j / MASKN - .5) * SIZE; if (Math.hypot(x, z) < 1080 && heightAt(x, z) > 0 && heightAt(x, z) < 190) { LANDOK[j * MASKN + i] = 1; LANDTOTAL++; } }
function paintBloom(x, z, r, amt = 1) {
  const k = MASKN / SIZE, cx = (x / SIZE + .5) * MASKN - .5, cz = (z / SIZE + .5) * MASKN - .5, R = r * k + .5;
  for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(MASKN - 1, cz + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(MASKN - 1, cx + R); i++) {
    const d = Math.hypot(i - cx, j - cz) / R; if (d >= 1) continue; const q = j * MASKN + i, v = 255 * clamp((1 - d) * 2.2) * amt;
    if (v > MASK[q]) { if (LANDOK[q]) maskSum += (v - MASK[q]) / 255; MASK[q] = v; maskDirty = true; }
  }
}
const bloomPct = () => clamp(maskSum / LANDTOTAL);

/* ===== terrain ===== */
const LAND_GLSL = /* glsl */`
float redRock(vec3 w){return smoothstep(-255.,-400.,w.x)*smoothstep(480.,300.,abs(w.z));}
vec3 rockCol(vec3 w,float n1){float y=w.y*.115+n1*3.2+sin(w.x*.011)*.6;float b=.5+.5*sin(y*2.);float b2=.5+.5*sin(y*5.3+1.);
 float west=redRock(w);
 vec3 g=mix(vec3(.46,.47,.55),vec3(.68,.63,.62),clamp(b*.22+b2*.10+n1*1.5-.42,0.,1.));
 vec3 c=mix(vec3(.60,.38,.38),vec3(.90,.64,.48),b);c=mix(c,vec3(.95,.84,.70),b2*b2*.55);
 return mix(g,c,west);}
`;
const terrainMat = mat({
  v0: `vec2 xz=(M*vec4(p,1.)).xz;float skirt=p.y;ivec2 ti=clamp(ivec2((xz/SIZE+.5)*N+.5),ivec2(0),ivec2(int(N)-1));p.y=texelFetch(uH,ti,0).r+skirt*14.;`,
  fd: LAND_GLSL,
  f: `if(drowned(vW)){gl_FragColor=vec4(uMistCol,0.);return;}vec4 bk=bake(vW.xz);vec2 nx=bk.rg*2.-1.;n=normalize(vec3(nx.x,sqrt(max(.02,1.-dot(nx,nx))),nx.y));
 float dist=length(vW-cameraPosition);vec2 cl=abs(n.x)>abs(n.z)?vW.zy:vW.xy;vec2 suv=mix(vW.xz,cl,step(.30,1.-n.y));
 // where the painted grain changes direction the two grains melt into each other, so no straight edge shows
 vec2 an=abs(n.xz);float e1=abs(.70-n.y)/.09,e2=n.y<.70?abs(an.x-an.y)/.24:9.;vec2 suv2=e2<e1?(an.x>an.y?vW.xy:vW.zy):(n.y<.70?vW.xz:cl);float sw=.5*max(0.,1.-min(e1,e2))*step(length(vW-cameraPosition),700.);
 vec4 t1=texture2D(uNoise,vW.xz*.0045);vec4 t2=texture2D(uNoise,suv*.023);vec4 t3=texture2D(uNoise,suv*.11);
 float near=smoothstep(260.,20.,dist);vec4 t4=texture2D(uNoise,suv*.53+t2.rg*.2);float near2=smoothstep(90.,8.,dist);if(sw>.01){t2=mix(t2,texture2D(uNoise,suv2*.023),sw);t3=mix(t3,texture2D(uNoise,suv2*.11),sw);t4=mix(t4,texture2D(uNoise,suv2*.53+t2.rg*.2),sw);}
 float b=smoothstep(.12,.62,bloomAt(vW.xz)+(t2.r-.5)*.5);
 float slope=1.-n.y;float h=vW.y;
 float rk=smoothstep(.16,.30,slope+(t2.g-.5)*.14);rk*=1.-.42*b*step(length(vW.xz-vec2(0.,60.)),425.)*smoothstep(3.,7.,vW.y);
 vec3 dry=mix(vec3(.78,.73,.60),vec3(.69,.665,.57),t1.r*1.5-.25);dry=mix(dry,vec3(.84,.785,.65),smoothstep(.5,.7,t2.r)*.4);
 vec3 lush=mix(vec3(.20,.40,.36),vec3(.38,.55,.36),smoothstep(.32,.68,t1.g));lush=mix(lush,vec3(.56,.65,.42),smoothstep(.52,.72,t2.r)*.4);
 lush=mix(lush,vec3(.80,.66,.58),smoothstep(.60,.70,t1.b)*.2*smoothstep(.4,.6,t2.b));
 lush=mix(vec3(dot(lush,vec3(.36))),lush,.86);vec3 g=mix(dry,lush,b);if(rk<.99&&dist<1100.){float sp=sweepAt(vW.xz);g*=mix(vec3(1.),mix(vec3(.92,.92,.95),vec3(1.24,1.12,.96),sp),smoothstep(1100.,500.,dist));}g*=1.+(t3.r-.5)*.14*near+(t3.b-.5)*.10*near;
 ${LITE ? '' : `if(near>0.){float brush=texture2D(uNoise,vec2(suv.x*.07+t2.r*.04,suv.y*.28)).g;g*=1.+(brush-.5)*.20*near;
 float blades=texture2D(uNoise,vec2(suv.x*.42,suv.y*.09+t3.g*.08)).r;g*=1.+(blades-.5)*.12*near2;}`}
 vec3 rc0=rockCol(vW,t1.r);rc0=mix(rc0,mix(vec3(.58,.56,.59),vec3(.78,.55,.46),smoothstep(-330.,-520.,vW.x)*smoothstep(480.,300.,abs(vW.z))),smoothstep(450.,1300.,dist)*.65);vec3 rc=rc0*(1.+(t2.b-.5)*.45);rc=mix(rc,rc*vec3(.84,.95,.88)+vec3(-.01,.04,.02),b*.35);
 float vil=smoothstep(262.,200.,length(vec2(vW.x*.8,vW.z+880.)))*step(vW.z,-640.)*smoothstep(.22,.4,slope);
 if(vil>.01){float al2=vW.x+vW.z*.35;float ry=vW.y*.42+(t2.r-.5)*.7;float row=floor(ry);float cx=al2*.24+row*.5+(fract(sin(row*7.7)*43.)-.5)*.6+(t2.b-.5)*.5;vec2 cell=vec2(floor(cx),row);float id=fract(sin(dot(cell,vec2(12.9,78.2)))*4375.5);vec2 e2=vec2(fract(cx),fract(ry));e2=min(e2,1.-e2);float jo=smoothstep(.0,.12,min(e2.x*2.4,e2.y));
  vec3 st=mix(vec3(.70,.62,.56),vec3(.90,.80,.66),id);st=mix(st,vec3(.72,.65,.66),step(.8,fract(id*7.)));st*=mix(1.,mix(.66,1.,jo),smoothstep(420.,120.,dist));
  float up=fract((h-60.)/24.);float hang=texture2D(uNoise,vec2(al2*.035,.3)).r+(texture2D(uNoise,vec2(al2*.16,.7)).g-.5)*.6;float vine=smoothstep(.0,.10,up-(1.12-hang*.9)+(t3.g-.5)*.3)+smoothstep(.16,.05,up+(t3.b-.5)*.12)*.8;
  st=mix(st,mix(vec3(.32,.43,.30),vec3(.55,.63,.36),t3.r*1.4-.2),clamp(vine,0.,1.)*.92);float fl=step(.71,t4.g)*step(.5,vine);st=mix(st,vec3(.90,.58,.53),fl*.8*near2);st*=mix(vec3(1.),vec3(.56,.58,.64),smoothstep(60.,240.,dist));rc=mix(rc,st,vil);}
 vec3 c=mix(g,rc,rk);
 // a worn footpath, one plain color with a clean edge
 if(dist<1100.&&rk<.9&&h>0.){float pa=smoothstep(.655,.70,pathOn(vW.xz)+(t3.g-.5)*.05*near)*(1.-rk);c=mix(c,mix(vec3(.74,.67,.56),vec3(.70,.64,.51),b)*(.92+.16*t3.g),pa*.8*smoothstep(1100.,700.,dist));}
 // once there is a wind, it crosses the open grass in broad pale bands
 if(uBreeze>.01){vec2 gw=vec2(dot(vW.xz,vec2(.55,-.83)),dot(vW.xz,vec2(.83,.55)));float gb=texture2D(uNoise,gw*vec2(.0062,.0016)-vec2(uTime*.045,0.)).r;c*=1.+(smoothstep(.47,.56,gb)-.35)*.17*uBreeze*(1.-rk)*smoothstep(700.,300.,dist);}
 vec3 sand=mix(vec3(.93,.85,.70),vec3(.88,.72,.63),t2.r);
 float sh0=smoothstep(4.5,1.2,h+(t2.r-.5)*4.);c=mix(c,sand,sh0*(1.-rk));
 c*=1.+((t4.b-.5)*.8+(t4.a-.5)*.35)*near2*mix(.45,1.,rk);c=mix(c,sand*vec3(.60,.72,.70),smoothstep(.6,-1.5,h));
 float snow=smoothstep(215.,270.,h+(t1.r-.5)*110.)*smoothstep(.62,.36,slope);c=mix(c,vec3(.97,.95,.93),snow);

 n=normalize(n+vec3(t2.b-.5,0.,t2.g-.5)*(.06+.89*rk*(1.-.55*smoothstep(350.,900.,dist)))+vec3(t4.b-.5,0.,t4.g-.5)*near2*(.3+.7*rk));
 // light falling through leaves: crisp cream patches where trees throw shade and across bare stone, and thin ink cracks in the rock
 vec4 lx=texture2D(uLeaf,suv*.030),ly=texture2D(uLeaf,suv*.0072+.3);if(sw>.01){lx=mix(lx,texture2D(uLeaf,suv2*.030),sw);ly=mix(ly,texture2D(uLeaf,suv2*.0072+.3),sw);}float dn=smoothstep(330.,120.,dist);float dp=mix(.42,smoothstep(.40,.60,lx.a),dn);dp=mix(.5,dp,(b*.8+.2*dn*b)*(1.-.9*rk)*(1.-.6*uNight));
 float ink=max(lx.b*smoothstep(170.,50.,dist)*.75,ly.b*smoothstep(900.,300.,dist)*.8)*rk*(1.-vil*.7)*(1.-snow)*(1.-sw*1.5);
 c*=mix(1.,mix(.93,1.07,smoothstep(.25,.75,mix(ly.a,lx.a,dn*.65))),rk*(1.-snow)*smoothstep(620.,160.,dist));c=mix(c,INK,ink*.72);
 float sk=sunAt(vW,n);float sh=min(mix(landShade(bk.b),1.,dp*.85),cloudShade(vW.xz))*sk;
 float wd=woodAt(vW.xz);if(wd>.01){c=mix(c,mix(vec3(.13,.19,.17),vec3(.24,.30,.20),smoothstep(.4,.65,t2.r))*(.8+t3.r*.4),wd*.9);sh*=mix(1.,mix(.10,1.5,dp*smoothstep(.45,.6,t2.b)),wd);}
 softEdge=.08*(1.-rk);col=lit(c,n,sh)*mix(vec3(.80,.88,1.02),vec3(1.),sk);
 // red walls hand the light on to each other, so their shade is warm
 {float rr=redRock(vW)*rk*(1.-uNight);if(rr>.01)col+=c*vec3(1.,.62,.44)*rr*(1.-sh)*(.30+.16*smoothstep(-5.,90.,h))*(.35+.65*max(dot(n,normalize(vec3(-uSun.x,.35,-uSun.z))),0.))*dot(uSunCol+uAmbS,vec3(.4));}if(uNight>.01)col+=vec3(.05,.15,.14)*b*(1.-rk)*uNight*(.2+.8*smoothstep(.42,.66,texture2D(uNoise,vW.xz*.011+uTime*.006).r))*smoothstep(2.,6.,h);
 // mountains step back from dark to light: the near ones deep blue-violet, each one behind it paler and bluer. Only the heights, so the valley floor stays clear
 if(h>95.&&dist>300.){float mt=smoothstep(95.,185.,h);float mf=smoothstep(300.,620.,dist)*mt;float lu=dot(col,vec3(.32,.52,.16));col=mix(col,lu*mix(vec3(.60,.64,.92),vec3(.86,.87,.98),smoothstep(.45,.95,lu)),mf*.85);
  float st=(smoothstep(700.,860.,dist)*.34+smoothstep(1080.,1300.,dist)*.33+smoothstep(1500.,1750.,dist)*.33)*mt;col=mix(col,mix(airCol(),uCloudL,smoothstep(.55,1.05,lu)*.55),st*.62*(1.-uCamMist));}
 float back=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),3.);col+=c*uSunCol*back*.28*sh*(1.-rk)*b;
 vec2 pd=vW.xz-uPlayer.xz;float alt=max(uPlayer.y-h,0.);col*=mix(vec3(1.),vec3(.44,.47,.60),gliderShade(vW));
 col+=mix(vec3(1.,.82,.45),vec3(.6,1.,.75),b)*pulseAt(vW.xz)*.30;
 float cau=0.;if(h<0.){vec4 k1=texture2D(uNoise,vW.xz*.03+uTime*.01);cau=pow(k1.a,6.)*smoothstep(-9.,-.5,h);col+=vec3(.52,.66,.60)*cau;}`
});
const chunks = [], chunkGeo = [];
{
  const C = 32;
  for (const st of [1, 2, 4, 8]) {
    const n = C / st, pos = [], idx = [], id = (i, j) => (j + 1) * (n + 3) + i + 1;
    for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const e = i < 0 || j < 0 || i > n || j > n; pos.push(clamp(i, 0, n) * st * CELL, e ? -1 : 0, clamp(j, 0, n) * st * CELL); }
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 == 1 ? 1 : 0), 3)); g.setIndex(idx); chunkGeo.push(g);
  }
  terrainMat.side = THREE.DoubleSide;
  for (let cj = 0; cj < N / C; cj++) for (let ci = 0; ci < N / C; ci++) {
    let lo = 1e9, hi = -1e9; for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) { const h = H[Math.min(N - 1, cj * C + j) * N + Math.min(N - 1, ci * C + i)]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const x = (ci * C / N - .5) * SIZE, z = (cj * C / N - .5) * SIZE, w = C * CELL; if (hi < -14) continue;
    const mesh = new THREE.Mesh(chunkGeo[3], terrainMat); mesh.position.set(x, 0, z); mesh.frustumCulled = false; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; scene.add(mesh);
    chunks.push({ mesh, box: new THREE.Box3(new V3(x, lo - 14, z), new V3(x + w, hi, z + w)), cx: x + w / 2, cz: z + w / 2 });
  }
}
const frustum = new THREE.Frustum(), pvm = new THREE.Matrix4();
function updateChunks(q) {
  pvm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pvm);
  for (const c of chunks) { c.mesh.visible = frustum.intersectsBox(c.box); if (!c.mesh.visible) continue; const d = Math.hypot(c.cx - camera.position.x, c.cz - camera.position.z) / q; c.mesh.geometry = chunkGeo[d < 330 ? 0 : d < 760 ? 1 : d < 1300 ? 2 : 3]; }
}
/* far ridges beyond the edge of the world */
for (const [R, hh, sd] of [[2100, 620, 1], [3100, 1080, 2]]) {
  const pos = [], idx = [], S = 420; for (let i = 0; i <= S; i++) { const a = i / S * TAU, x = Math.sin(a), z = Math.cos(a), open = smooth(.45, .8, z); const h = (hh * (.35 + .9 * ridged(x * 3.1 + sd * 9, z * 3.1, 5))) * (1 - open) - 30 * open - 20; pos.push(x * R, -60, z * R, x * R, h, z * R); if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat({ side: 2, nofog: true, f: `vec3 d=normalize(vW-cameraPosition);vec3 s=skyCol(vec3(d.x,.03,d.z));float t=texture2D(uNoise,vec2(atan(vW.x,vW.z)*3.,vW.y*.0016)).r;col=mix(s,airCol(),${sd == 1 ? '.84' : '.60'}+(t-.5)*.06);col=mix(mix(s,col,.55),col,smoothstep(-40.,${(hh * .5).toFixed(1)},vW.y));col*=mix(.93,1.05,smoothstep(.44,.52,texture2D(uNoise,vec2(atan(vW.x,vW.z)*1.6+vW.y*.0005,vW.y*.0004)).r));col=mix(col,mix(uMistCol,uMistGlow,.5),uCamMist);col=mix(col,woodMist(d),uWoodA);` }));
  m.renderOrder = -5; m.frustumCulled = false; scene.add(m);
}
