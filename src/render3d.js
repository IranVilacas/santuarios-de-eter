// Santuários de Éter — renderização pseudo-3D original (Canvas 2D, sem assets externos).
// Arena em perspectiva sobre ilha flutuante, torres de pedra com cristais de éter e
// personagens vetoriais detalhados e animados, desenhados por código.
import { ARENA, CARDS } from './simulation.js';

// Projeção perspectiva: o topo da arena (inimigo) é mais estreito e menor que a base.
export function proj(x, y) {
  const d = y / ARENA.h, s = 0.72 + 0.26 * d;
  return { x: 180 + (x - 180) * s, y: 14 + y * 0.925, s };
}
export function unproj(sx, sy) {
  const y = (sy - 14) / 0.925, s = 0.72 + 0.26 * (y / ARENA.h);
  return { x: 180 + (sx - 180) / s, y };
}
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function poly(c, pts, fill, stroke) {
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } }
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } }
function line(c, x1, y1, x2, y2, stroke, w = 2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
function rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } }
function vgrad(c, x, y0, y1, stops) { const g = c.createLinearGradient(x, y0, x, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function hgrad(c, x0, x1, y, stops) { const g = c.createLinearGradient(x0, y, x1, y); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
export const TEAM = {
  player: { main: '#2563eb', light: '#38bdf8', dark: '#172554', banner: '#1d4ed8' },
  enemy: { main: '#e11d48', light: '#fb7185', dark: '#4c0519', banner: '#be123c' },
};

// ---------- Cenário estático (pré-renderizado) ----------
function tree(c, x, y, s, seed) {
  const p = proj(x, y); ell(c, p.x + 4 * s, p.y + 2, 13 * s * p.s, 4 * s * p.s, '#00000055');
  c.fillStyle = '#5b3a1e'; c.fillRect(p.x - 2 * s * p.s, p.y - 14 * s * p.s, 4 * s * p.s, 14 * s * p.s);
  const greens = ['#14532d', '#166534', '#15803d', '#22c55e'];
  for (let i = 0; i < 4; i++) {
    const r = (15 - i * 3) * s * p.s, cy = p.y - (16 + i * 8) * s * p.s;
    circ(c, p.x + (hash(seed + i) - .5) * 6 * s, cy, r, greens[i]);
    circ(c, p.x - r * .35, cy - r * .3, r * .45, '#4ade8055');
  }
}
function rock(c, x, y, s, seed) {
  const p = proj(x, y), w = 13 * s * p.s, h = 9 * s * p.s;
  poly(c, [{ x: p.x - w, y: p.y }, { x: p.x - w * .5, y: p.y - h }, { x: p.x + w * .3, y: p.y - h * 1.15 }, { x: p.x + w, y: p.y }], '#78716c');
  poly(c, [{ x: p.x - w * .5, y: p.y - h }, { x: p.x + w * .3, y: p.y - h * 1.15 }, { x: p.x + w * .1, y: p.y }], '#a8a29e');
  if (hash(seed) > .5) ell(c, p.x - w * .2, p.y - h * .75, w * .35, h * .22, '#65a30d99');
}
function crystalCluster(c, x, y, s, color) {
  const p = proj(x, y);
  for (const [dx, h, lean] of [[-7, 16, -.3], [0, 24, 0], [7, 13, .35]]) {
    const bx = p.x + dx * s * p.s, by = p.y, tx = bx + lean * h * s * p.s, ty = by - h * s * p.s, w = 4.5 * s * p.s;
    poly(c, [{ x: bx - w, y: by }, { x: tx, y: ty }, { x: bx + w, y: by }], color);
    poly(c, [{ x: bx, y: by }, { x: tx, y: ty }, { x: bx + w, y: by }], '#ffffff66');
  }
  const g = c.createRadialGradient(p.x, p.y - 10 * s, 2, p.x, p.y - 10 * s, 30 * s);
  g.addColorStop(0, color + '55'); g.addColorStop(1, color + '00'); c.fillStyle = g;
  c.beginPath(); c.arc(p.x, p.y - 10 * s, 30 * s, 0, 7); c.fill();
}
export function createBackground() {
  const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1120;
  const c = cv.getContext('2d'); c.scale(2, 2);
  // Céu e ilhas distantes
  c.fillStyle = vgrad(c, 0, 0, 560, [[0, '#1e1b4b'], [.45, '#312e81'], [.75, '#155e75'], [1, '#0f172a']]);
  c.fillRect(0, 0, 360, 560);
  for (let i = 0; i < 70; i++) circ(c, hash(i) * 360, hash(i + 99) * 200, hash(i + 7) * 1.3 + .4, '#e0f2fe' + (i % 3 ? 'aa' : '55'));
  for (const [ix, iy, iw] of [[38, 66, 46], [322, 48, 56], [300, 150, 34], [52, 170, 30]]) {
    ell(c, ix, iy, iw / 2, 7, '#1e293bcc');
    poly(c, [{ x: ix - iw / 2, y: iy }, { x: ix + iw / 2, y: iy }, { x: ix, y: iy + 26 }], '#0f172acc');
    poly(c, [{ x: ix - 3, y: iy - 4 }, { x: ix, y: iy - 18 }, { x: ix + 3, y: iy - 4 }], '#67e8f999');
  }
  for (const [cx, cy, cw] of [[70, 110, 70], [290, 96, 84], [180, 40, 90]]) {
    c.fillStyle = '#e2e8f022'; for (let i = 0; i < 4; i++) ell(c, cx + (i - 1.5) * cw / 4, cy + hash(cx + i) * 6, cw / 4, 9);
  }
  // Penhasco da ilha flutuante
  const tl = proj(0, 0), tr = proj(360, 0), br = proj(360, 560), bl = proj(0, 560);
  poly(c, [bl, br, { x: 268, y: 556 }, { x: 180, y: 566 }, { x: 92, y: 556 }], '#44403c');
  poly(c, [bl, { x: 92, y: 556 }, { x: 180, y: 566 }, { x: 150, y: 532 }], '#292524');
  for (let i = 0; i < 9; i++) line(c, 30 + i * 38, 536 + hash(i) * 8, 70 + i * 30, 556, '#1c1917', 2);
  poly(c, [tl, bl, { x: bl.x - 7, y: bl.y + 8 }, { x: tl.x - 5, y: tl.y + 16 }], '#57534e');
  poly(c, [tr, br, { x: br.x + 7, y: br.y + 8 }, { x: tr.x + 5, y: tr.y + 16 }], '#3f3a36');
  // Gramado em perspectiva, tile a tile com textura
  for (let ty = 0; ty < 14; ty++) for (let tx = 0; tx < 9; tx++) {
    const x0 = tx * 40, y0 = ty * 40;
    const pts = [proj(x0, y0), proj(x0 + 40, y0), proj(x0 + 40, y0 + 40), proj(x0, y0 + 40)];
    const base = (tx + ty) % 2 ? ['#1d7a3a', '#166534'] : ['#239647', '#1a7f3e'];
    poly(c, pts, vgrad(c, 0, pts[0].y, pts[2].y, [[0, base[0]], [1, base[1]]]), '#14532d66');
    for (let k = 0; k < 5; k++) {
      const gx = x0 + 5 + hash(tx * 31 + ty * 57 + k) * 30, gy = y0 + 6 + hash(tx * 17 + ty * 41 + k + 9) * 28;
      const p = proj(gx, gy);
      line(c, p.x, p.y, p.x + (hash(k + tx) - .5) * 3, p.y - 3.5 * p.s, k ? '#4ade8077' : '#bbf7d077', 1);
    }
    if (hash(tx * 13 + ty * 29) > .86) { const p = proj(x0 + 12 + hash(tx) * 16, y0 + 14 + hash(ty) * 14); circ(c, p.x, p.y, 1.8, ['#fda4af', '#fde68a', '#e9d5ff'][tx % 3]); }
  }
  // Tintura dos lados + linha central
  poly(c, [proj(0, 0), proj(360, 0), proj(360, 258), proj(0, 258)], '#e11d4812');
  poly(c, [proj(0, 302), proj(360, 302), proj(360, 560), proj(0, 560)], '#2563eb14');
  // Estradas de pedra das lanes
  for (const lx of [82, 278]) for (let y = 70; y < 500; y += 26) {
    if (y > 238 && y < 316) continue;
    const pts = [proj(lx - 23, y), proj(lx + 23, y), proj(lx + 23, y + 24), proj(lx - 23, y + 24)];
    poly(c, pts, vgrad(c, 0, pts[0].y, pts[2].y, [[0, '#a8a29e'], [1, '#78716c']]), '#57534e88');
    const m = proj(lx, y + 12); line(c, m.x - 14 * m.s, m.y, m.x + 12 * m.s, m.y + 2, '#d6d3d166', 1.4);
  }
  // Plataformas de pedra sob as torres
  for (const [tx, ty, r] of [[82, 92, 40], [278, 92, 40], [180, 58, 48], [82, 468, 40], [278, 468, 40], [180, 502, 48]]) {
    const p = proj(tx, ty);
    ell(c, p.x, p.y + 16 * p.s, r * p.s, r * .34 * p.s, '#57534e');
    ell(c, p.x, p.y + 12 * p.s, r * p.s, r * .34 * p.s, '#8a8378');
    ell(c, p.x, p.y + 11 * p.s, r * .82 * p.s, r * .27 * p.s, '#a39a8b');
    c.strokeStyle = '#57534e99'; c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(p.x, p.y + 11 * p.s, r * .6 * p.s, r * .19 * p.s, 0, 0, 7); c.stroke();
  }
  // Decoração: árvores, rochas, cristais, tochas (base)
  tree(c, 22, 52, 1.1, 3); tree(c, 340, 60, 1.2, 8); tree(c, 18, 210, .9, 5); tree(c, 344, 200, .95, 12);
  tree(c, 20, 420, 1.05, 21); tree(c, 342, 430, 1.1, 33); tree(c, 30, 540, 1.25, 44); tree(c, 332, 538, 1.3, 55);
  rock(c, 40, 150, .8, 4); rock(c, 322, 330, .9, 9); rock(c, 36, 340, .75, 14); rock(c, 326, 150, .7, 19);
  crystalCluster(c, 26, 300, .8, '#22d3ee'); crystalCluster(c, 336, 306, .85, '#c084fc');
  crystalCluster(c, 180, 548, .7, '#38bdf8');
  return cv;
}

// ---------- Rio e pontes (animados) ----------
export function drawRiver(c, t) {
  const pts = [proj(0, 256), proj(360, 256), proj(360, 304), proj(0, 304)];
  poly(c, [proj(0, 250), proj(360, 250), proj(360, 258), proj(0, 258)], '#a16207');
  poly(c, [proj(0, 302), proj(360, 302), proj(360, 310), proj(0, 310)], '#854d0e');
  poly(c, pts, vgrad(c, 0, pts[0].y, pts[2].y, [[0, '#0e7490'], [.45, '#06b6d4'], [.55, '#22d3ee'], [1, '#155e75']]));
  c.save(); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.clip();
  for (let i = 0; i < 16; i++) {
    const y = 262 + (i % 5) * 8, x = ((i * 67 + t * (26 + i * 3)) % 430) - 40, p = proj(x, y);
    c.strokeStyle = i % 3 ? '#a5f3fc88' : '#ecfeffcc'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(p.x - 14 * p.s, p.y);
    c.quadraticCurveTo(p.x, p.y - 3 * p.s, p.x + 14 * p.s, p.y); c.stroke();
  }
  for (let i = 0; i < 10; i++) { const p = proj((i * 83 + t * 40) % 380 - 10, 266 + hash(i) * 30); circ(c, p.x, p.y, 1.6, '#e0faff'); }
  c.restore();
  // Pontes de madeira com vigas, tábuas, postes e cordas
  for (const bx of [82, 278]) {
    const a = proj(bx - 27, 246), b = proj(bx + 27, 246), d = proj(bx + 27, 314), e = proj(bx - 27, 314);
    poly(c, [{ x: a.x, y: a.y + 9 }, { x: b.x, y: b.y + 9 }, { x: d.x, y: d.y + 9 }, { x: e.x, y: e.y + 9 }], '#00000066');
    poly(c, [a, b, d, e], vgrad(c, 0, a.y, e.y, [[0, '#b45309'], [.5, '#92400e'], [1, '#78350f']]));
    for (let y = 252; y <= 308; y += 8) {
      const l = proj(bx - 27, y), r = proj(bx + 27, y);
      line(c, l.x, l.y, r.x, r.y, '#451a03aa', 1.6);
      const m = proj(bx - 10 + hash(y + bx) * 20, y + 3); line(c, m.x, m.y, m.x + 9 * m.s, m.y, '#d9770655', 1.2);
    }
    for (const sx of [-27, 27]) {
      const l = proj(bx + sx, 246), r = proj(bx + sx, 314);
      line(c, l.x, l.y, r.x, r.y, '#451a03', 4);
      for (const py of [250, 280, 310]) {
        const p = proj(bx + sx, py);
        c.fillStyle = '#5b3a1e'; c.fillRect(p.x - 2.4 * p.s, p.y - 17 * p.s, 4.8 * p.s, 17 * p.s);
        circ(c, p.x, p.y - 18 * p.s, 3.2 * p.s, '#78350f');
      }
      c.strokeStyle = '#d6c39a'; c.lineWidth = 1.8; c.beginPath();
      const p1 = proj(bx + sx, 250), p2 = proj(bx + sx, 280), p3 = proj(bx + sx, 310);
      c.moveTo(p1.x, p1.y - 16 * p1.s);
      c.quadraticCurveTo((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 10 * p2.s, p2.x, p2.y - 16 * p2.s);
      c.quadraticCurveTo((p2.x + p3.x) / 2, (p2.y + p3.y) / 2 - 10 * p3.s, p3.x, p3.y - 16 * p3.s);
      c.stroke();
    }
    // Tochas nas cabeceiras
    for (const [tx, ty] of [[bx - 34, 244], [bx + 34, 244], [bx - 34, 318], [bx + 34, 318]]) {
      const p = proj(tx, ty), fl = 1 + Math.sin(t * 11 + tx) * .18;
      c.fillStyle = '#44403c'; c.fillRect(p.x - 1.6 * p.s, p.y - 13 * p.s, 3.2 * p.s, 13 * p.s);
      const g = c.createRadialGradient(p.x, p.y - 17 * p.s, 1, p.x, p.y - 17 * p.s, 17 * p.s);
      g.addColorStop(0, '#fde68acc'); g.addColorStop(1, '#f59e0b00'); c.fillStyle = g;
      c.beginPath(); c.arc(p.x, p.y - 17 * p.s, 17 * p.s, 0, 7); c.fill();
      poly(c, [{ x: p.x - 3.4 * p.s, y: p.y - 13 * p.s }, { x: p.x, y: p.y - (13 + 10 * fl) * p.s }, { x: p.x + 3.4 * p.s, y: p.y - 13 * p.s }], '#f97316');
      poly(c, [{ x: p.x - 1.7 * p.s, y: p.y - 13 * p.s }, { x: p.x, y: p.y - (13 + 6 * fl) * p.s }, { x: p.x + 1.7 * p.s, y: p.y - 13 * p.s }], '#fde68a');
    }
  }
}

// ---------- Torres-santuário ----------
export function drawTower(c, tw, t) {
  const p = proj(tw.x, tw.y), team = TEAM[tw.side], core = tw.kind === 'core';
  const s = p.s * (core ? 1.18 : 1), W = (core ? 34 : 28) * s, H = (core ? 86 : 70) * s;
  const baseY = p.y + 14 * s;
  if (!tw.alive) { // escombros
    ell(c, p.x, baseY, W * 1.15, 9 * s, '#00000055');
    for (let i = 0; i < 9; i++) {
      const rx = p.x + (hash(tw.x + i) - .5) * W * 1.7, ry = baseY - hash(i + tw.y) * 8 * s, rw = (6 + hash(i * 3) * 10) * s;
      poly(c, [{ x: rx - rw / 2, y: ry }, { x: rx - rw / 4, y: ry - rw * .55 }, { x: rx + rw / 3, y: ry - rw * .4 }, { x: rx + rw / 2, y: ry }], i % 2 ? '#78716c' : '#57534e');
    }
    poly(c, [{ x: p.x - W * .55, y: baseY }, { x: p.x - W * .5, y: baseY - 20 * s }, { x: p.x - W * .15, y: baseY - 12 * s }, { x: p.x + W * .2, y: baseY - 22 * s }, { x: p.x + W * .55, y: baseY }], '#8a8378');
    poly(c, [{ x: p.x - 3 * s, y: baseY - 4 * s }, { x: p.x + 2 * s, y: baseY - 16 * s }, { x: p.x + 6 * s, y: baseY - 3 * s }], team.light + 'aa');
    return;
  }
  ell(c, p.x + 5 * s, baseY + 2, W * 1.12, 10 * s, '#00000066');
  // Corpo cilíndrico de pedra afunilado
  const topY = baseY - H, tw2 = W * .8;
  const body = [{ x: p.x - W, y: baseY }, { x: p.x - tw2, y: topY }, { x: p.x + tw2, y: topY }, { x: p.x + W, y: baseY }];
  poly(c, body, hgrad(c, p.x - W, p.x + W, 0, [[0, '#57534e'], [.28, '#a39a8b'], [.5, '#c9c0ae'], [.78, '#8a8378'], [1, '#44403c']]));
  c.save(); c.beginPath(); body.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.closePath(); c.clip();
  for (let i = 1; i < 6; i++) { const yy = baseY - H * i / 6; line(c, p.x - W, yy, p.x + W, yy, '#57534e77', 1.4); }
  for (let i = 0; i < 14; i++) {
    const yy = baseY - (i % 6 + .5) * H / 6, xx = p.x + ((i * 37) % 5 - 2) * W * .34 + (i % 2) * 6 * s;
    line(c, xx, yy - H / 12, xx, yy + H / 12, '#57534e66', 1.2);
  }
  ell(c, p.x - W * .55, baseY - 6 * s, W * .3, 6 * s, '#65a30d66'); // musgo
  ell(c, p.x + W * .6, baseY - 18 * s, W * .22, 5 * s, '#65a30d55');
  const frac = tw.hp / tw.maxHp;
  if (frac < .65) { c.strokeStyle = '#1c1917'; c.lineWidth = 1.8; c.beginPath();
    c.moveTo(p.x - W * .3, topY + 8 * s); c.lineTo(p.x - W * .05, topY + H * .35); c.lineTo(p.x - W * .35, topY + H * .6); c.lineTo(p.x - W * .1, baseY - 4 * s); c.stroke(); }
  if (frac < .35) { c.beginPath(); c.moveTo(p.x + W * .45, topY + 6 * s); c.lineTo(p.x + W * .2, topY + H * .4); c.lineTo(p.x + W * .5, baseY - 8 * s); c.stroke(); }
  c.restore();
  // Porta em arco + janelas acesas
  c.fillStyle = '#292524'; c.beginPath();
  c.moveTo(p.x - 7 * s, baseY); c.lineTo(p.x - 7 * s, baseY - 15 * s);
  c.quadraticCurveTo(p.x, baseY - 23 * s, p.x + 7 * s, baseY - 15 * s);
  c.lineTo(p.x + 7 * s, baseY); c.closePath(); c.fill();
  c.strokeStyle = '#d6c39a'; c.lineWidth = 1.6; c.stroke();
  for (const wx of [-W * .48, W * .48]) {
    rr(c, p.x + wx - 3 * s, topY + H * .3, 6 * s, 10 * s, 3 * s, '#fbbf24');
    rr(c, p.x + wx - 3 * s, topY + H * .3, 6 * s, 10 * s, 3 * s, '#f59e0b66');
  }
  // Estandarte do time
  const sway = Math.sin(t * 2.4 + tw.x) * 2.4 * s, by = topY + 10 * s;
  poly(c, [{ x: p.x - 9 * s, y: by }, { x: p.x + 9 * s, y: by }, { x: p.x + 9 * s + sway, y: by + 24 * s }, { x: p.x + sway, y: by + 18 * s }, { x: p.x - 9 * s + sway, y: by + 24 * s }],
    vgrad(c, 0, by, by + 24 * s, [[0, team.main], [1, team.dark]]));
  poly(c, [{ x: p.x, y: by + 4 * s }, { x: p.x + 4.5 * s, y: by + 10 * s }, { x: p.x, y: by + 16 * s }, { x: p.x - 4.5 * s, y: by + 10 * s }], '#fde68a');
  // Ameias + piso do topo
  ell(c, p.x, topY, tw2 + 3 * s, 9 * s, '#8a8378');
  ell(c, p.x, topY - 2 * s, tw2 + 1 * s, 8 * s, '#b8ae9c');
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (i / 8), mx = p.x + Math.cos(a) * (tw2 + 1 * s), my = topY - 2 * s + Math.sin(a) * 7.5 * s;
    c.fillStyle = i % 2 ? '#a39a8b' : '#8a8378';
    c.fillRect(mx - 3.4 * s, my - 9 * s, 6.8 * s, 10 * s);
    c.fillStyle = '#c9c0ae'; c.fillRect(mx - 3.4 * s, my - 9 * s, 6.8 * s, 2.4 * s);
  }
  // Cristal de éter flutuante (o coração do santuário)
  const awake = tw.awake, bob = Math.sin(t * 2 + tw.x) * 2.4 * s, cy = topY - (core ? 30 : 24) * s + bob;
  const col = awake ? team.light : '#94a3b8';
  const glow = c.createRadialGradient(p.x, cy, 2, p.x, cy, (core ? 44 : 34) * s);
  glow.addColorStop(0, col + (awake ? '88' : '33')); glow.addColorStop(1, col + '00');
  c.fillStyle = glow; c.beginPath(); c.arc(p.x, cy, (core ? 44 : 34) * s, 0, 7); c.fill();
  c.strokeStyle = col + '99'; c.lineWidth = 1.8;
  c.beginPath(); c.ellipse(p.x, cy + 3 * s, (core ? 19 : 15) * s, 5.5 * s, Math.sin(t * 1.6) * .16, 0, 7); c.stroke();
  const cw = (core ? 11 : 8.5) * s, ch = (core ? 21 : 16) * s;
  poly(c, [{ x: p.x, y: cy - ch }, { x: p.x + cw, y: cy - ch * .15 }, { x: p.x, y: cy + ch * .85 }, { x: p.x - cw, y: cy - ch * .15 }],
    hgrad(c, p.x - cw, p.x + cw, 0, [[0, awake ? team.main : '#64748b'], [.5, awake ? '#e0faff' : '#cbd5e1'], [1, awake ? team.main : '#475569']]));
  line(c, p.x, cy - ch, p.x, cy + ch * .85, '#ffffffaa', 1.4);
  if (core && !awake) { c.fillStyle = '#e2e8f0'; c.font = `900 ${13 * s}px system-ui`; c.textAlign = 'center'; c.fillText('z', p.x + 16 * s, cy - 12 * s + Math.sin(t * 2) * 2); }
  // Fumaça quando muito ferida
  if (frac < .4) for (let i = 0; i < 4; i++) {
    const ph = (t * .35 + i * .27 + tw.x) % 1;
    circ(c, p.x + Math.sin(ph * 9 + i) * 8 * s, topY - 14 * s - ph * 42 * s, (4 + ph * 9) * s, `rgba(60,55,50,${.34 * (1 - ph)})`);
  }
  // Barra de vida
  const bw = (core ? 62 : 54) * s, bx = p.x - bw / 2, byy = cy - ch - 15 * s;
  rr(c, bx - 1.5, byy - 1.5, bw + 3, 9 * s + 3, 4, '#0f172add');
  rr(c, bx, byy, bw, 9 * s, 3.5, '#334155');
  rr(c, bx, byy, bw * Math.max(0, frac), 9 * s, 3.5, vgrad(c, 0, byy, byy + 9 * s, [[0, team.light], [1, team.main]]));
  c.fillStyle = '#fff'; c.font = `900 ${10.5 * s}px system-ui`; c.textAlign = 'center';
  c.shadowColor = '#000'; c.shadowBlur = 3; c.fillText(Math.ceil(tw.hp), p.x, byy + 8.6 * s); c.shadowBlur = 0;
}

// ---------- Personagens originais detalhados ----------
// Origem nos pés; dir=1 encara o espectador (inimigo descendo), dir=-1 de costas (jogador subindo).
export function drawCharacter(c, cardId, o) {
  const { x, y, s = 1, side = 'player', t = 0, attack = 0, seed = 0 } = o;
  const dir = side === 'enemy' ? 1 : -1, team = TEAM[side];
  const ph = t * 9 + seed * 1.7, bob = Math.abs(Math.sin(ph)) * 2.2 * s;
  const lunge = attack > 0 ? Math.sin(attack * Math.PI) * 5 * s * dir : 0;
  c.save(); c.translate(x, y + lunge * .4); c.scale(s, s);
  const skin = '#e8b08a', skinD = '#c98a5e';
  const legSwing = Math.sin(ph) * 5, armSwing = Math.sin(ph) * 4;
  const boots = (col, spread = 6, h = 13) => {
    for (const sd of [-1, 1]) {
      const fx = sd * spread + (sd > 0 ? legSwing : -legSwing) * .7, fy = -Math.max(0, Math.sin(ph + (sd > 0 ? 0 : Math.PI))) * 3;
      line(c, sd * spread * .7, -h, fx, fy - 2, col, 5.4);
      ell(c, fx + 1, fy - 1.4, 4.6, 2.6, '#292524');
    }
  };
  const cape = (col, w = 13, len = 30) => {
    const sway = Math.sin(t * 5 + seed) * 2.4;
    poly(c, [{ x: -w, y: -34 - bob }, { x: w, y: -34 - bob }, { x: w + sway, y: -34 - bob + len }, { x: sway * .4, y: -38 - bob + len }, { x: -w + sway, y: -34 - bob + len }],
      vgrad(c, 0, -36, 0, [[0, col], [1, '#0f172a']]));
  };
  const head = (hy, hairCol, hood) => {
    circ(c, 0, hy - bob, 7.6, dir > 0 ? skin : hairCol);
    if (dir > 0) {
      ell(c, 0, hy - bob - 3.4, 7.8, 5, hairCol);
      circ(c, -2.8, hy - bob + .6, 1.15, '#1c1917'); circ(c, 2.8, hy - bob + .6, 1.15, '#1c1917');
      c.strokeStyle = '#9a5b3c'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, hy - bob + 3.4, 2.4, .3, Math.PI - .3); c.stroke();
      ell(c, -5, hy - bob + 2.6, 1.8, 1.1, '#f59e0b55'); ell(c, 5, hy - bob + 2.6, 1.8, 1.1, '#f59e0b55');
    }
    if (hood) {
      c.strokeStyle = hood; c.lineWidth = 4.6; c.beginPath(); c.arc(0, hy - bob - .6, 8.6, Math.PI * .95, Math.PI * 2.05); c.stroke();
      poly(c, [{ x: -8, y: hy - bob - 4 }, { x: 0, y: hy - bob - 15 }, { x: 8, y: hy - bob - 4 }], hood);
    }
  };
  if (cardId === 'sentinela') {
    if (dir < 0) cape(team.banner, 14, 34);
    boots('#475569', 7, 15);
    poly(c, [{ x: -11, y: -14 - bob }, { x: 11, y: -14 - bob }, { x: 9, y: -36 - bob }, { x: -9, y: -36 - bob }],
      hgrad(c, -11, 11, 0, [[0, '#64748b'], [.45, '#e2e8f0'], [.7, '#94a3b8'], [1, '#475569']]));
    line(c, 0, -35 - bob, 0, -16 - bob, '#f59e0b', 2.2);
    rr(c, -11, -17 - bob, 22, 4.6, 2, '#78350f'); circ(c, 0, -14.6 - bob, 2.6, '#fbbf24');
    for (const sd of [-1, 1]) { circ(c, sd * 12, -34 - bob, 6.4, '#94a3b8'); circ(c, sd * 12, -36 - bob, 4.4, '#cbd5e1'); }
    // Escudo grande com emblema
    const shx = -17, shy = -24 - bob + armSwing * .3;
    poly(c, [{ x: shx - 9, y: shy - 13 }, { x: shx + 9, y: shy - 13 }, { x: shx + 8, y: shy + 6 }, { x: shx, y: shy + 15 }, { x: shx - 8, y: shy + 6 }],
      hgrad(c, shx - 9, shx + 9, 0, [[0, team.dark], [.5, team.main], [1, team.dark]]));
    c.strokeStyle = '#fbbf24'; c.lineWidth = 2; c.stroke();
    poly(c, [{ x: shx, y: shy - 8 }, { x: shx + 4.4, y: shy - 1 }, { x: shx, y: shy + 7 }, { x: shx - 4.4, y: shy - 1 }], '#fde68a');
    // Espada erguida / golpe
    const sw = attack > 0 ? -2.2 + attack * 2.6 : -.5 + Math.sin(ph) * .12;
    const hx = 15, hy = -26 - bob - armSwing * .3;
    line(c, 11, -32 - bob, hx, hy, '#64748b', 5.4); circ(c, hx, hy, 3, skinD);
    c.save(); c.translate(hx, hy); c.rotate(sw);
    poly(c, [{ x: -1.8, y: -4 }, { x: 0, y: -27 }, { x: 1.8, y: -4 }], '#e2e8f0');
    line(c, 0, -25, 0, -5, '#94a3b8', 1.2); line(c, -4.6, -3.4, 4.6, -3.4, '#f59e0b', 2.6);
    circ(c, 0, 1.6, 2, '#b45309'); c.restore();
    head(-43, '#334155');
    // Elmo com crista
    c.fillStyle = '#94a3b8'; c.beginPath(); c.arc(0, -44 - bob, 8.8, Math.PI, 0); c.fill();
    c.fillRect(-8.8, -45 - bob, 17.6, 3);
    if (dir > 0) { rr(c, -5.4, -42.6 - bob, 10.8, 2.6, 1.3, '#1e293b'); circ(c, -2.8, -41.3 - bob, 1, '#7dd3fc'); circ(c, 2.8, -41.3 - bob, 1, '#7dd3fc'); }
    for (let i = 0; i < 5; i++) poly(c, [{ x: -7 + i * 3.4, y: -51 - bob }, { x: -5.4 + i * 3.4, y: -59 - bob + Math.abs(i - 2) * 1.6 }, { x: -3.8 + i * 3.4, y: -51 - bob }], team.main);
  } else if (cardId === 'cacadora') {
    boots('#78350f', 5.4, 14);
    poly(c, [{ x: -9, y: -12 - bob }, { x: 9, y: -12 - bob }, { x: 6.4, y: -30 - bob }, { x: -6.4, y: -30 - bob }], '#9a3412');
    poly(c, [{ x: -6.4, y: -30 - bob }, { x: 6.4, y: -30 - bob }, { x: 5, y: -37 - bob }, { x: -5, y: -37 - bob }], '#c2410c');
    line(c, -6, -35 - bob, 6, -24 - bob, '#451a03', 3.4); // bandoleira
    if (dir < 0) { rr(c, 4, -40 - bob, 6, 15, 2.4, '#78350f'); for (let i = 0; i < 3; i++) line(c, 5.6 + i * 1.8, -40 - bob, 4.6 + i * 2, -47 - bob, '#d6c39a', 1.4); }
    head(-44, '#7c2d12', '#9a3412');
    if (dir > 0) { poly(c, [{ x: -8, y: -46 - bob }, { x: -10.6, y: -30 - bob }, { x: -5.4, y: -33 - bob }], '#7c2d12'); poly(c, [{ x: 8, y: -46 - bob }, { x: 10.6, y: -30 - bob }, { x: 5.4, y: -33 - bob }], '#7c2d12'); }
    // Arco + flecha
    const bx = -15, by = -28 - bob, pull = attack > 0 ? Math.sin(Math.min(1, attack) * Math.PI) * 5 : 0;
    line(c, -6, -34 - bob, bx + 2, by, skinD, 4.6);
    c.strokeStyle = '#5b3a1e'; c.lineWidth = 3; c.beginPath();
    c.arc(bx + 7, by, 15, Math.PI * .62, Math.PI * 1.38); c.stroke();
    const tipT = { x: bx + 7 + Math.cos(Math.PI * .62) * 15, y: by + Math.sin(Math.PI * .62) * 15 };
    const tipB = { x: bx + 7 + Math.cos(Math.PI * 1.38) * 15, y: by + Math.sin(Math.PI * 1.38) * 15 };
    line(c, tipT.x, tipT.y, bx + 2 + pull, by, '#e7e5e4', 1.1); line(c, tipB.x, tipB.y, bx + 2 + pull, by, '#e7e5e4', 1.1);
    line(c, bx + 2 + pull, by, bx - 12, by, '#d6c39a', 1.8);
    poly(c, [{ x: bx - 12, y: by }, { x: bx - 8, y: by - 2.2 }, { x: bx - 8, y: by + 2.2 }], '#e2e8f0');
    line(c, 6, -34 - bob, bx + 4 + pull, by + 1, skinD, 4.2);
  } else if (cardId === 'lamina') {
    const crouch = 4;
    boots('#312e81', 6, 11);
    if (dir < 0) cape('#4c1d95', 10, 26);
    poly(c, [{ x: -8, y: -11 - bob + crouch }, { x: 8, y: -11 - bob + crouch }, { x: 6, y: -31 - bob + crouch }, { x: -6, y: -31 - bob + crouch }],
      hgrad(c, -8, 8, 0, [[0, '#312e81'], [.5, '#6d28d9'], [1, '#2e1065']]));
    line(c, -6, -29 - bob + crouch, 6, -19 - bob + crouch, '#c084fc', 2.4);
    // Lenço fluindo
    const swy = Math.sin(t * 7 + seed) * 3;
    poly(c, [{ x: 4, y: -36 - bob + crouch }, { x: 17 + swy, y: -31 - bob + crouch }, { x: 19 + swy, y: -26 - bob + crouch }, { x: 5, y: -30 - bob + crouch }], team.main);
    head(-40 + crouch, '#1e1b4b', '#4c1d95');
    if (dir > 0) { rr(c, -6.4, -38.6 - bob + crouch, 12.8, 5.4, 2.6, '#1e1b4b'); circ(c, -2.8, -35.9 - bob + crouch, 1.2, '#c084fc'); circ(c, 2.8, -35.9 - bob + crouch, 1.2, '#c084fc'); }
    for (const sd of [-1, 1]) {
      const hx = sd * 13, hy = -20 - bob + crouch + (sd > 0 ? armSwing : -armSwing) * .5;
      line(c, sd * 6, -29 - bob + crouch, hx, hy, '#4c1d95', 4.6); circ(c, hx, hy, 2.6, skinD);
      const ang = sd * (attack > 0 ? 1.9 - attack * 1.6 : .8);
      c.save(); c.translate(hx, hy); c.rotate(ang);
      poly(c, [{ x: -1.5, y: -3 }, { x: 0, y: -16 }, { x: 1.5, y: -3 }], '#e9d5ff');
      line(c, -3.4, -2.4, 3.4, -2.4, '#7c3aed', 2); c.restore();
    }
  } else if (cardId === 'enxame') {
    const fl = 1 + Math.sin(t * 13 + seed * 3) * .14, fy = -13 - bob * 1.6;
    for (const sd of [-1, 1]) { // asas de faísca
      const flap = Math.sin(t * 22 + seed) * .5;
      c.save(); c.translate(sd * 5, fy - 2); c.rotate(sd * (-.7 - flap));
      ell(c, sd * 6, 0, 7.5, 3.2, '#fde68a99'); c.restore();
    }
    const g = c.createRadialGradient(0, fy, 1, 0, fy, 17);
    g.addColorStop(0, '#fef9c3'); g.addColorStop(.45, '#facc15'); g.addColorStop(.8, '#f97316'); g.addColorStop(1, '#ea580c00');
    c.fillStyle = g; c.beginPath();
    c.moveTo(0, fy - 17 * fl);
    c.quadraticCurveTo(10, fy - 4, 8.4, fy + 5);
    c.quadraticCurveTo(6, fy + 12, 0, fy + 12);
    c.quadraticCurveTo(-6, fy + 12, -8.4, fy + 5);
    c.quadraticCurveTo(-10, fy - 4, 0, fy - 17 * fl); c.fill();
    if (dir > 0) { circ(c, -3, fy + 1, 1.7, '#451a03'); circ(c, 3, fy + 1, 1.7, '#451a03');
      c.strokeStyle = '#9a3412'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, fy + 4.4, 2.6, .2, Math.PI - .2); c.stroke(); }
    for (let i = 0; i < 3; i++) circ(c, Math.sin(t * 6 + seed + i * 2) * 8, fy + 12 + ((t * 26 + i * 7 + seed) % 9), 1.3, '#fdba74');
  } else if (cardId === 'mortar') {
    ell(c, 0, -1, 19, 5.4, '#00000055');
    poly(c, [{ x: -18, y: 0 }, { x: -14, y: -15 }, { x: 14, y: -15 }, { x: 18, y: 0 }], hgrad(c, -18, 18, 0, [[0, '#57534e'], [.5, '#a39a8b'], [1, '#44403c']]));
    for (let i = 0; i < 4; i++) line(c, -16 + i * 2, -4 - i * 3.4, 16 - i * 2, -4 - i * 3.4, '#44403c88', 1.4);
    for (const sd of [-1, 1]) { circ(c, sd * 15, -3, 6, '#5b3a1e'); circ(c, sd * 15, -3, 2.4, '#d6c39a');
      for (let i = 0; i < 4; i++) line(c, sd * 15, -3, sd * 15 + Math.cos(i * 1.57) * 5.4, -3 + Math.sin(i * 1.57) * 5.4, '#78350f', 1.6); }
    // Cano inclinado para o inimigo
    c.save(); c.translate(0, -17); c.rotate(dir * .62 + (attack > 0 ? Math.sin(attack * Math.PI) * -.14 * dir : 0));
    const bg = hgrad(c, -7, 7, 0, [[0, '#292524'], [.4, '#78716c'], [.65, '#a8a29e'], [1, '#1c1917']]);
    poly(c, [{ x: -6.4, y: 6 }, { x: -8, y: -22 }, { x: 8, y: -22 }, { x: 6.4, y: 6 }], bg);
    ell(c, 0, -22, 8, 3.4, '#44403c'); ell(c, 0, -22.4, 5.6, 2.3, '#0c0a09');
    rr(c, -8.6, -15, 17.2, 4, 2, '#b45309'); rr(c, -7.6, -5, 15.2, 3.6, 2, '#92400e');
    c.restore();
    circ(c, -13, -17, 4.6, '#44403c'); circ(c, -9, -20.4, 4.2, '#57534e'); circ(c, -14.6, -13.4, 1.6, '#d6d3d1');
    line(c, 13, -15, 13, -34, '#5b3a1e', 2.6);
    poly(c, [{ x: 13, y: -34 }, { x: 24 + Math.sin(t * 4 + seed) * 1.6, y: -30.4 }, { x: 13, y: -26 }], team.main);
    head(-24, '#44403c'); rr(c, -8, -33.4 - bob, 16, 3.4, 1.7, '#78716c');
  } else if (cardId === 'colosso') {
    const stomp = Math.sin(ph * .62) * 3;
    for (const sd of [-1, 1]) {
      const fx = sd * 10 + (sd > 0 ? stomp : -stomp);
      poly(c, [{ x: sd * 6 - 6, y: -20 }, { x: sd * 6 + 6, y: -20 }, { x: fx + 7, y: -2 }, { x: fx - 7, y: -2 }], sd < 0 ? '#57534e' : '#6b6560');
      ell(c, fx, -1.6, 8.4, 3.4, '#44403c');
    }
    poly(c, [{ x: -17, y: -20 - bob * .5 }, { x: -20, y: -44 - bob * .5 }, { x: -8, y: -54 - bob * .5 }, { x: 9, y: -55 - bob * .5 }, { x: 20, y: -43 - bob * .5 }, { x: 17, y: -20 - bob * .5 }],
      hgrad(c, -20, 20, 0, [[0, '#57534e'], [.4, '#a39a8b'], [.65, '#8a8378'], [1, '#3f3a36']]));
    poly(c, [{ x: -17, y: -20 - bob * .5 }, { x: -4, y: -38 - bob * .5 }, { x: 2, y: -20 - bob * .5 }], '#78716c99');
    ell(c, -11, -47 - bob * .5, 7, 3.6, '#65a30d'); ell(c, 12, -30 - bob * .5, 6, 3.2, '#4d7c0f');
    // Núcleo brilhante + fissuras
    const pulse = .75 + Math.sin(t * 3.4 + seed) * .25;
    const cg = c.createRadialGradient(0, -36 - bob * .5, 1, 0, -36 - bob * .5, 15);
    cg.addColorStop(0, `rgba(190,242,100,${pulse})`); cg.addColorStop(1, 'rgba(132,204,22,0)');
    c.fillStyle = cg; c.beginPath(); c.arc(0, -36 - bob * .5, 15, 0, 7); c.fill();
    poly(c, [{ x: 0, y: -45 - bob * .5 }, { x: 5.4, y: -36 - bob * .5 }, { x: 0, y: -27 - bob * .5 }, { x: -5.4, y: -36 - bob * .5 }], '#bef264');
    c.strokeStyle = '#a3e635'; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(-4, -39 - bob * .5); c.lineTo(-13, -31 - bob * .5); c.lineTo(-16, -24 - bob * .5);
    c.moveTo(4, -33 - bob * .5); c.lineTo(13, -40 - bob * .5); c.stroke();
    for (const sd of [-1, 1]) { // braços gigantes
      const swing = Math.sin(ph * .62 + (sd > 0 ? Math.PI : 0)) * 3.4;
      const raise = attack > 0 && sd > 0 ? Math.sin(attack * Math.PI) * -13 : 0;
      poly(c, [{ x: sd * 17, y: -48 - bob * .5 }, { x: sd * 27, y: -42 - bob * .5 }, { x: sd * 26 + swing, y: -18 + raise }, { x: sd * 17 + swing, y: -20 + raise }], sd < 0 ? '#6b6560' : '#7d766c');
      circ(c, sd * 22 + swing, -15 + raise, 8.6, '#57534e');
      for (let i = 0; i < 3; i++) circ(c, sd * 22 + swing + (i - 1) * 5, -9.4 + raise, 3, '#78716c');
      poly(c, [{ x: sd * 14, y: -52 - bob * .5 }, { x: sd * 19, y: -63 - bob * .5 }, { x: sd * 24, y: -50 - bob * .5 }], '#84cc16');
    }
    poly(c, [{ x: -8, y: -54 - bob * .5 }, { x: -6, y: -66 - bob * .5 }, { x: 7, y: -67 - bob * .5 }, { x: 9, y: -54 - bob * .5 }], '#78716c');
    ell(c, 0, -66 - bob * .5, 8, 3, '#65a30d');
    if (dir > 0) { circ(c, -3.4, -60 - bob * .5, 1.7, '#bef264'); circ(c, 3.4, -60 - bob * .5, 1.7, '#bef264');
      line(c, -4, -55.4 - bob * .5, 4, -55.4 - bob * .5, '#292524', 2); }
  } else if (cardId === 'explosao') { // retrato do feitiço: sol de éter
    const cy = -30, pulse = 1 + Math.sin(t * 4 + seed) * .07;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + t * .5, r1 = 17 * pulse, r2 = (i % 2 ? 24 : 29) * pulse;
      poly(c, [{ x: Math.cos(a - .1) * r1, y: cy + Math.sin(a - .1) * r1 }, { x: Math.cos(a) * r2, y: cy + Math.sin(a) * r2 }, { x: Math.cos(a + .1) * r1, y: cy + Math.sin(a + .1) * r1 }], i % 2 ? '#f59e0b' : '#fbbf24');
    }
    const g = c.createRadialGradient(-5, cy - 6, 2, 0, cy, 19);
    g.addColorStop(0, '#fff7ed'); g.addColorStop(.5, '#fde68a'); g.addColorStop(1, '#ea580c');
    circ(c, 0, cy, 17 * pulse, g);
    if (dir > 0) { circ(c, -5, cy - 2, 1.9, '#9a3412'); circ(c, 5, cy - 2, 1.9, '#9a3412');
      c.strokeStyle = '#9a3412'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, cy + 3, 5, .25, Math.PI - .25); c.stroke(); }
  } else if (cardId === 'pulso') { // retrato do feitiço: orbe de éter com anéis rúnicos
    const cy = -30 + Math.sin(t * 2.6 + seed) * 2.4;
    for (const [r, rot] of [[21, t * .9], [26, -t * .6]]) {
      c.strokeStyle = '#22d3eeaa'; c.lineWidth = 2.2;
      c.beginPath(); c.ellipse(0, cy, r, r * .42, rot * .24, 0, 7); c.stroke();
      for (let i = 0; i < 6; i++) { const a = rot + i * 1.047; circ(c, Math.cos(a) * r, cy + Math.sin(a) * r * .42, 1.9, '#a5f3fc'); }
    }
    const g = c.createRadialGradient(-5, cy - 6, 2, 0, cy, 17);
    g.addColorStop(0, '#ecfeff'); g.addColorStop(.5, '#22d3ee'); g.addColorStop(1, '#155e75');
    circ(c, 0, cy, 15.4, g);
    poly(c, [{ x: 0, y: cy - 10 }, { x: 5, y: cy }, { x: 0, y: cy + 10 }, { x: -5, y: cy }], '#e0faffdd');
  }
  c.restore();
}

export function drawUnit(c, u, t) {
  const card = CARDS[u.cardId], p = proj(u.x, u.y);
  const s = p.s * (card.radius / 12.5);
  ell(c, p.x + 3 * s, p.y + 2, card.radius * 1.15 * p.s, card.radius * .36 * p.s, '#00000066');
  c.strokeStyle = TEAM[u.side].light; c.lineWidth = 2;
  c.beginPath(); c.ellipse(p.x, p.y + 1.6, card.radius * 1.05 * p.s, card.radius * .33 * p.s, 0, 0, 7); c.stroke();
  const attack = u.cool > card.atk - .22 ? 1 - Math.max(0, u.cool - (card.atk - .22)) / .22 : 0;
  drawCharacter(c, u.cardId, { x: p.x, y: p.y + 3 * p.s, s, side: u.side, t, attack, seed: u.uid });
  if (u.stun > 0) for (let i = 0; i < 3; i++) {
    const a = t * 6 + i * 2.1;
    circ(c, p.x + Math.cos(a) * 11 * p.s, p.y - (card.radius + 20) * p.s + Math.sin(a) * 3, 2.2, '#fde68a');
  }
  // Barra de vida + nível
  const bw = Math.max(30, card.radius * 2.3) * p.s, frac = Math.max(0, u.hp / u.maxHp);
  const bx = p.x - bw / 2, by = p.y - (card.radius + 34) * p.s - (u.cardId === 'colosso' ? 22 * p.s : 0);
  rr(c, bx - 1.2, by - 1.2, bw + 2.4, 7.4, 3.4, '#0f172acc');
  rr(c, bx, by, bw, 5, 2.6, '#334155');
  rr(c, bx, by, bw * frac, 5, 2.6, vgrad(c, 0, by, by + 5, [[0, TEAM[u.side].light], [1, TEAM[u.side].main]]));
  if (u.level > 1) { circ(c, bx - 5, by + 2.4, 6, '#b45309'); c.fillStyle = '#fff'; c.font = '900 8px system-ui'; c.textAlign = 'center'; c.fillText(u.level, bx - 5, by + 5.2); }
}

export function drawProjectile(c, pr, t) {
  const p = proj(pr.x, pr.y), col = pr.splash ? '#fb923c' : TEAM[pr.side].light;
  const g = c.createRadialGradient(p.x, p.y - 12 * p.s, 1, p.x, p.y - 12 * p.s, 13 * p.s);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col); g.addColorStop(1, col + '00');
  c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y - 12 * p.s, 13 * p.s, 0, 7); c.fill();
  circ(c, p.x, p.y - 12 * p.s, (pr.splash ? 4.6 : 3.2) * p.s, '#fff7ed');
  ell(c, p.x, p.y + 2, 5 * p.s, 1.8 * p.s, '#00000044');
}

export function drawEffect(c, e, t) {
  const p = proj(e.x, e.y), k = Math.max(0, e.t);
  if (e.type === 'spell') {
    const R = (e.r || 40) * p.s * (1.12 - k * .5);
    const g = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, R);
    g.addColorStop(0, '#ffffff' + 'dd'); g.addColorStop(.35, e.color + 'bb'); g.addColorStop(1, e.color + '00');
    c.save(); c.translate(p.x, p.y); c.scale(1, .42); c.translate(-p.x, -p.y);
    c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, R, 0, 7); c.fill(); c.restore();
    c.strokeStyle = e.color; c.lineWidth = 3.4; c.globalAlpha = Math.min(1, k * 2.2);
    c.beginPath(); c.ellipse(p.x, p.y, R, R * .42, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + t * 3;
      circ(c, p.x + Math.cos(a) * R * .8, p.y + Math.sin(a) * R * .34 - (0.55 - k) * 26, 2.6, e.color);
    }
  } else { // impacto: faíscas em estrela
    c.strokeStyle = '#fef08a'; c.lineWidth = 2.2; c.globalAlpha = Math.min(1, k * 4);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + e.x;
      line(c, p.x + Math.cos(a) * 4, p.y - 16 * p.s + Math.sin(a) * 4, p.x + Math.cos(a) * 11, p.y - 16 * p.s + Math.sin(a) * 11, '#fef08a', 2.2);
    }
    c.globalAlpha = 1;
  }
}
