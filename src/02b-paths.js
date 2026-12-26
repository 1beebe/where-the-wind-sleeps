/* ===== footpaths: worn by people going between the places, winding the way the ground lets them, so the eye has something to follow ===== */
const TRACKS = [
  [[640, 735], [672, 672], [592, 608], [528, 560], [512, 496], [608, 448]], // from the top of the Salt Stair
  [[608, 448], [672, 416], [640, 336], [570, 304], [576, 272], [608, 256], [672, 240], [688, 160], [688, 80], [704, 16], [704, -64], [672, -128], [624, -208], [560, -256], [496, -208]], // among the reedspires
  [[496, -208], [432, -224], [368, -208], [320, -288], [304, -352], [304, -400], [256, -496], [240, -576], [192, -640], [112, -672], [48, -656], [6, -660]], // over the downs to the Sill
  [[608, 448], [512, 432], [464, 400], [400, 464], [368, 480], [336, 464], [322, 520], [345, 585], [330, 640]], // through the open country to the water
  [[-290, 612], [-318, 588], [-352, 592], [-416, 512], [-400, 464], [-416, 432], [-464, 432], [-490, 408], [-560, 368], [-608, 336], [-624, 272], [-640, 240]] // the Long Meadow, up to the red stone
].map(p => { const c = new THREE.CatmullRomCurve3(p.map(q => new V3(q[0], 0, q[1])), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / 3)).map((q, i) => { q.x += 2.6 * noise(i * .045, 3.7); q.z += 2.6 * noise(i * .045, 9.1); return q; }); });
const PATHN = SIZE / 2, PATHMAP = new Uint8Array(PATHN * PATHN); // how near a path is: 255 on it, 0 from 10 meters away
for (const L of TRACKS) for (const q of L) {
  const cx = (q.x / SIZE + .5) * PATHN - .5, cz = (q.z / SIZE + .5) * PATHN - .5;
  for (let j = Math.ceil(cz - 5); j <= cz + 5; j++) for (let i = Math.ceil(cx - 5); i <= cx + 5; i++) { const v = 255 * (1 - Math.hypot(i - cx, j - cz) / 5), k = j * PATHN + i; if (v > PATHMAP[k]) PATHMAP[k] = v; }
}
{ const t = new THREE.DataTexture(PATHMAP, PATHN, PATHN, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.anisotropy = isTouch ? 1 : 4; t.needsUpdate = true; U.uPath.value = t; }
const trackAt = (x, z) => PATHMAP[Math.round((z / SIZE + .5) * PATHN - .5) * PATHN + Math.round((x / SIZE + .5) * PATHN - .5)] / 255;
