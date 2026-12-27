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
let reflN = 0;
function renderReflect() {
  // phones refresh the mirror every other frame; it is laid down where it was taken, so nothing slides
  if (LITE && U.uReflectOn.value && (reflN++ & 1) && camera.position.distanceToSquared(_rp) < 25) return;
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
  U.uReflectOn.value = 1;
}
