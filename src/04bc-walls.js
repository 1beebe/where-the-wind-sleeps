/* ===== low dry-stone walls beside the paths, broken where sheep and years have been through them ===== */
{
  const g = new AB(.10), r = rng(4141), stone = [hex(0xb9ab98), hex(0xa89c90), hex(0xc7b8a2)];
  TRACKS.forEach((L, n) => {
    let side = n % 2 ? 1 : -1, run = 20 + r() * 14, gap = 0;
    for (let i = 6; i < L.length - 6; i++) {
      if (gap > 0) { if (--gap < 1) { run = 14 + r() * 20; if (r() < .4) side = -side; } continue; } if (--run < 1) { gap = 12 + r() * 26; continue; }
      const a = L[i], b = L[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), X = (a.x + b.x) / 2 - dz / l * 6.4 * side, Z = (a.z + b.z) / 2 + dx / l * 6.4 * side;
      const h0 = heightAt(X - dx / 2, Z - dz / 2), h1 = heightAt(X + dx / 2, Z + dz / 2), h = Math.min(h0, h1); if (h < 3 || Math.abs(h1 - h0) > 2.2 || blocked(X, Z, 2) || trackAt(X, Z) > .55) continue;
      const end = run < 2 ? .55 : 1, F = M4(X, (h0 + h1) / 2, Z, 1, 1, 1, 0, -Math.atan2(dz, dx), Math.atan2(h1 - h0, l)); g.tag(TY.stone, r()).box(F, 0, .35 * end, 0, l + .5, 1.9 * end, .95, stone[(r() * 3) | 0]);
    }
  });
  const m = new THREE.Mesh(g.build(), archOf({ fill: '.55' })); m.frustumCulled = false; scene.add(m);
}
