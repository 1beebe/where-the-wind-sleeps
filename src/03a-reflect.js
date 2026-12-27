/* ===== planar water reflections: mirror the camera across sea level ===== */
const WATER_Y = 0;
const reflectOn = !QS.has('noreflect');
const reflCam = new THREE.PerspectiveCamera(62, 1, .5, 6000);
const reflRT = new THREE.WebGLRenderTarget(4, 4, {
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
  depthBuffer: true, stencilBuffer: false, generateMipmaps: false
});
{
  const d = new Uint8Array([18, 72, 78, 255]);
  const t = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  U.uReflect.value = t;
}
const _rp = new V3(), _rl = new V3(), _ru = new V3(), _rt = new V3();
function sizeReflect(w, h) {
  const s = LITE ? .38 : .5;
  reflRT.setSize(Math.max(2, w * s | 0), Math.max(2, h * s | 0));
  U.uReflect.value = reflRT.texture;
}
let reflN = 0, sunN = 0;
// the mirror is only worth drawing when some of the sea shows. The graphics chip is asked, as it draws the water, whether any
// of it reached the picture; the answer comes a frame or two later. If the sea was hidden, its reflection eases in as it appears.
const SEEN = { q: null, busy: false, open: false, t: 0, k: 1, at: 0, p: new V3(1e9, 0, 0), d: new V3(), on: !QS.has('mirror') };
{
  const gl = renderer.getContext();
  water.onBeforeRender = (r, s, c) => { if (!SEEN.on || c !== camera || SEEN.busy) return; if (!SEEN.q) SEEN.q = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, SEEN.q); SEEN.open = true; };
  water.onAfterRender = () => { if (!SEEN.open) return; gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); SEEN.open = false; SEEN.busy = true; };
}
function seaSeen() {
  const gl = renderer.getContext(), now = performance.now(), dt = Math.min(.1, (now - SEEN.at) / 1000); SEEN.at = now;
  if (SEEN.busy && gl.getQueryParameter(SEEN.q, gl.QUERY_RESULT_AVAILABLE)) { SEEN.busy = false; if (gl.getQueryParameter(SEEN.q, gl.QUERY_RESULT)) SEEN.t = now; }
  camera.getWorldDirection(_rl); const cut = camera.position.distanceToSquared(SEEN.p) > 400 || _rl.dot(SEEN.d) < .966; SEEN.p.copy(camera.position); SEEN.d.copy(_rl);
  if (cut || !SEEN.on) { SEEN.t = now; SEEN.k = 1; } // a new shot starts with its reflection already there
  const on = now - SEEN.t < 600; SEEN.k = on ? Math.min(1, SEEN.k + dt * 3.5) : 0; return on;
}
function renderReflect() {
  const seen = seaSeen(), k = SEEN.k * SEEN.k * (3 - 2 * SEEN.k);
  if (!seen) { U.uReflectOn.value = 0; return; }
  // phones refresh the mirror every other frame, and never in a frame that also redraws the cast shadows; it is laid down where it was taken, so nothing slides
  const busy = sunAtt.n !== sunN; sunN = sunAtt.n;
  if (LITE && U.uReflectOn.value && (busy || (reflN++ & 1)) && camera.position.distanceToSquared(_rp) < 25) { U.uReflectOn.value = Math.max(k, .001); return; }
  _rp.copy(camera.position); U.uReflectOn.value = 0;
  if (!reflectOn || camera.position.y < WATER_Y + .28) return;
  // geometry bake already laid the sea in XZ, so mirror across world Y, not the mesh axes
  reflCam.position.set(camera.position.x, 2 * WATER_Y - camera.position.y, camera.position.z);
  camera.getWorldDirection(_rl); _rl.y *= -1;
  _ru.copy(camera.up); _ru.y *= -1;
  if (_ru.lengthSq() < 1e-6) _ru.set(0, -1, 0);
  reflCam.up.copy(_ru);
  reflCam.lookAt(_rt.copy(reflCam.position).add(_rl));
  reflCam.near = camera.near; reflCam.far = camera.far;
  reflCam.fov = camera.fov; reflCam.aspect = camera.aspect;
  reflCam.updateMatrixWorld();
  reflCam.projectionMatrix.copy(camera.projectionMatrix);
  reflCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  U.uTexMat.value.set(
    .5, 0, 0, .5,
    0, .5, 0, .5,
    0, 0, .5, .5,
    0, 0, 0, 1
  );
  U.uTexMat.value.multiply(reflCam.projectionMatrix);
  U.uTexMat.value.multiply(reflCam.matrixWorldInverse);
  const hid = [];
  const hide = (o) => { if (o && o.visible) { o.visible = false; hid.push(o); } };
  hide(water); for (const t of TRIMS) hide(t.mesh);
  if (typeof mistMats !== 'undefined') for (const m of mistMats) hide(m.mesh);
  if (LITE) { hide(grassNear); hide(grassFar); hide(flowers); } // blades too fine to see in the water, and half the work of the mirror on a phone
  if (typeof rainMesh !== 'undefined') hide(rainMesh);
  if (typeof STRINGS !== 'undefined') hide(STRINGS.h); // the bulbs are reflected, their halos would come out too big
  const clipWas = U.uClipY.value;
  U.uClipY.value = WATER_Y - .05;
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(reflRT);
  renderer.clear();
  renderer.render(scene, reflCam);
  renderer.setRenderTarget(prev);
  U.uClipY.value = clipWas;
  for (const o of hid) o.visible = true;
  U.uReflect.value = reflRT.texture;
  U.uReflectOn.value = Math.max(k, .001);
}
