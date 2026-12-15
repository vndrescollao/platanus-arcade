// Acabado de pixel art para retratos: sombreado por volumen con rampas de color con
// desplazamiento de tono (sombras hacia violeta, luces hacia amarillo), sombra proyectada
// bajo pelo y sombreros, y contorno selectivo (cada borde toma el tono oscuro de su color).
// Se dibuja con colores "base" planos y luego se llama a finish().

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const t = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + t(r) + t(g) + t(b);
}
// Gira el tono h hacia el tono objetivo t como máximo d grados.
function toward(h, t, d) {
  let diff = ((t - h + 540) % 360) - 180;
  return h + Math.sign(diff) * Math.min(Math.abs(diff), d);
}

// Rampa de 6 tonos: [-3, -2, -1, base, +1, +2]
export function ramp(hex) {
  // Sombras hacia un violeta frío y luces hacia un crema cálido (no saturan como en HSL).
  const SH = '#3c2a5c', LI = '#fff8dc';
  return [mix(hex, SH, 0.58), mix(hex, SH, 0.4), mix(hex, SH, 0.2), hex, mix(hex, LI, 0.3), mix(hex, LI, 0.58)];
}

// opts: { bases: [hex...], casters: [hex...] (proyectan sombra hacia abajo), receivers: [hex...],
//         flat: [hex...] (sin volumen, solo contorno), light: [lx, ly], soft: 0..1 }
export function shadeVolumes(px, opts) {
  const { w, h } = px;
  const bases = new Map(opts.bases.map((c) => [c, ramp(c)]));
  const src = px.p.slice();
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : src[y * w + x]);
  const casters = new Set(opts.casters || []);
  const receivers = new Set(opts.receivers || []);
  const [lx, ly] = opts.light || [-0.62, -0.78];
  const R = opts.radius || 3;

  // Desenfoque de la máscara de cada color (para estimar normales y oclusión).
  const blurOf = new Map();
  for (const c of bases.keys()) {
    let m = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) m[i] = src[i] === c ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {
      const t = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let k = -R; k <= R; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += m[y * w + xx]; } n++; }
        t[y * w + x] = s / n;
      }
      const u = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let k = -R; k <= R; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += t[yy * w + x]; } n++; }
        u[y * w + x] = s / n;
      }
      m = u;
    }
    blurOf.set(c, m);
  }

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = src[y * w + x];
    const rp = bases.get(c);
    if (!rp) continue;
    const B = blurOf.get(c);
    const b = (xx, yy) => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : B[yy * w + xx]);
    const gx = b(x + 1, y) - b(x - 1, y), gy = b(x, y + 1) - b(x, y - 1);
    const lit = (gx * -lx + gy * -ly) * 2.4; // >0 cara hacia la luz
    const ao = 1 - b(x, y);
    let v = lit - ao * 0.55 + (opts.bias || 0);
    // Sombra proyectada bajo pelo y sombreros
    if (receivers.has(c) && (casters.has(at(x, y - 1)) || casters.has(at(x, y - 2)) || casters.has(at(x + 1, y - 1)))) v -= 0.55;
    let k = v > 0.42 ? 5 : v > 0.17 ? 4 : v > -0.2 ? 3 : v > -0.45 ? 2 : v > -0.75 ? 1 : 0;
    if (opts.flat && opts.flat.includes(c)) k = 3;
    if (opts.soft && opts.soft.includes(c)) {
      // Piel: plana, con sombra solo bajo el pelo y en el borde derecho/inferior.
      const same = (xx, yy) => at(xx, yy) === c;
      const cs = (v2) => v2 !== c && casters.has(v2);
      const cast = receivers.has(c) && (cs(at(x, y - 1)) || cs(at(x, y - 2)) || cs(at(x + 1, y - 1)));
      const edgeR = !same(x + 1, y) || !same(x + 2, y);
      const edgeB = !same(x, y + 1);
      k = cast ? 2 : (edgeR && x > 24) || edgeB ? 2 : 3;
      if (cast && cs(at(x, y - 1)) && x > 26) k = 1;
      if (!same(x - 1, y) && x < 24 && !cast) k = 4;
    }
    px.p[y * w + x] = rp[k];
  }

  return px;
}

// Contorno selectivo: cada borde es el color vecino oscurecido; abajo/derecha usa tinta.
export function selout(px, ink = '#22121a') {
  const { w, h } = px;
  const src = px.p.slice();
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : src[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (src[y * w + x]) continue;
    const up = at(x, y - 1), lf = at(x - 1, y), dn = at(x, y + 1), rt = at(x + 1, y);
    const n = dn || rt || up || lf;
    if (!n) continue;
    const shadowSide = up || lf; // el objeto queda arriba/izquierda: borde en sombra
    px.p[y * w + x] = shadowSide ? ink : mix(n, ink, 0.62);
  }
  return px;
}

export function mix(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const r = (i) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, '0');
  return '#' + r(0) + r(1) + r(2);
}
