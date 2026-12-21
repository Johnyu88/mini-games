// PROTOTYPE - NOT FOR PRODUCTION
// 冬至・點燈 — a pop-up storybook village on the longest night of the year.
// Built on the papercraft skill's 3D harness (harness.js, unchanged); every piece below is designed for this brief.
//
// PAPER SPEC
// BRIEF    a Jiangnan village, winter-solstice night (冬至), fresh snow; whitewashed walls, dark tiled roofs, red doors,
//          red lanterns, paper-cut flowers in the windows, plum blossom on bare branches; quiet, warm, a little magical
// SUBJECT  the whole village lies flat on the page and stands up around you as you walk; six homes are dark until you
//          bring your lantern to their door; the sixth lights the square, where a revolving lantern rises
// STOCK    cold cardstock (stock #eef1f6), quiet fibre
// PALETTE  snow #dde2ea / #c7cfdc, path #b8ab98, stone #9a9897, wall #ece3d2, plinth #8c8883, tile #4a5466/#3b4352,
//          door red #a3332b, lantern red #c8302a, gold #e2b24c, window paper #f2dba6, pine #2f5a4c, bamboo #6b8f55,
//          plum branch #3c2c2a, blossom #d8435a/#f4b3bf, ink #2a2330; shadow leak navy (night set)
// LIGHT    the harness night set: pale-blue moon 1.6, blue fill 0.7, navy leak; warmth only from windows and lamps
// LENS     harness defaults (pitch 47, long lens, tilt-shift band on the hero)
// GROUND   snow in two cool tones with drifts of blue ticks; a trodden earth path that winds up-left through the
//          village; a round flagstone square; a frozen pond
// LAYOUT   start bottom right, path up-left past six homes to the square, on to the far homes; woods at the edges
// MOTION   nothing stands at first: pieces rise on their creases when the hero comes within reach (flap curve, stagger
//          by distance); a lit home's door lantern rises; the square's revolving lantern rises last
// LIFE     falling snow, chimney smoke, a cat that wanders, rabbits that bound away
// SOUND    paper flaps + steps (harness), a slow felt-piano score; rewards are notes of the music
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { FeltPianoPlayer, scheduleWarmBell } from 'papercraft/lib/paper-music.js';
import { createHarness } from './harness.js';
import { SURFACES } from 'papercraft/lib/paper-sound.js';
SURFACES.snow = { ...SURFACES.grass, bedHz: 900, lpHz: 1400, gain: 0.7 };   // soft crunch: footsteps on snow

const C = {
  snow: '#dde2ea', snowB: '#c7cfdc', snowShade: '#aeb8cc', path: '#b8ab98', pathB: '#a29480', stone: '#9a9897',
  wall: '#ece3d2', plinth: '#8c8883', tile: '#4a5466', tileB: '#3b4352', door: '#a3332b', red: '#c8302a', gold: '#e2b24c',
  paperWin: '#f2dba6', wood: '#6e4630', woodB: '#8a5a3a', pine: '#2f5a4c', pineB: '#3d6b58', bamboo: '#6b8f55',
  branch: '#3c2c2a', bloom: '#d8435a', bloomB: '#f4b3bf', ink: '#2a2330', rock: '#7f8492', cream: '#f4f1ea',
};
const D = P2.draw2;
let rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);

// ---- layout ------------------------------------------------------------------------------------------------------
const PATH = P2.pathLine([[16, 10], [12, 4], [7, -1], [3, -7], [-1, -12], [-4, -16], [-9, -21], [-15, -26], [-22, -31], [-30, -35]], { step: 0.5 });
const SQUARE = { x: -3.6, z: -15.2, r: 5.2 };
const POND = { x: 13.5, z: -24, rx: 5.2, rz: 3.0 };
const HERO_AT = [13.2, 5.4];
// homes: x, z, yaw, roof seed; the door is on the front (+z) face, right of centre
const HOMES = [[19, -2.5, -0.35], [-6.5, -3.5, 0.3], [9.5, -15, -0.25], [-16.5, -13.5, 0.35], [3.5, -26.5, -0.1], [-25, -22.5, 0.3]];
const HOUSE = { w: 5.2, d: 4.0, wallH: 3.4, roofH: 2.3, doorX: 0.9 };

const H = createHarness({
  ground: C.snow, stock: '#eef1f6', mood: 'night', play: true, autoOpen: false,
  view: { pitch: 48, dist: 64, target: [4, 1.5, -6] },
  bounds: { x0: -72, x1: 66, z0: -74, z1: 40 },
  walkArea: { x0: -32, x1: 26, z0: -38, z1: 9 }, subject: HERO_AT,
});
const { walk, flags } = H;
const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;
const pondPts = (k) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w]; });

// ---- the printed ground: snow, the trodden path, the flagstone square, a frozen pond --------------------------------
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts, water }) => {
  washes([C.snow, C.snowB, C.snowB, '#d3d8e6', '#e6e6ea']);
  // the path: a torn strip of trodden snow and earth, a paler worn centre, footprints and grit
  torn(bandOf(PATH.pts, (t) => 1.45 + Math.sin(t * 19) * 0.12), C.path);
  line(PATH.pts, 0.9, P2.rgba('#cdbfa9', 0.45));
  for (const sd of [-1, 1]) line(PATH.pts.map(([x, z], i, a) => { const [bx, bz] = a[Math.min(a.length - 1, i + 1)], [ax, az] = a[Math.max(0, i - 1)], tx = bx - ax, tz = bz - az, n = Math.hypot(tx, tz) || 1; return [x - tz / n * 1.55 * sd, z + tx / n * 1.55 * sd]; }), 0.4, P2.rgba(C.snowShade, 0.35));
  for (let i = 0; i < PATH.pts.length; i += 2) {   // footprints and grit along the path
    const [x, z] = PATH.pts[i];
    for (let k = 0; k < 3; k++) {
      const px = x + (r() - 0.5) * 2.2, pz = z + (r() - 0.5) * 2.2, rr = (0.05 + r() * 0.07) * ppu;
      g.fillStyle = r() < 0.6 ? P2.rgba(C.pathB, 0.55) : P2.rgba('#efe7da', 0.7); g.beginPath(); g.ellipse(X(px), Z(pz), rr * 1.3, rr, r() * 3, 0, 7); g.fill();
    }
  }
  // the square: torn snow rim, flagstones with snow in the joints
  const ring = (rad, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, w = 1 + 0.03 * Math.sin(a * 5); return [SQUARE.x + Math.cos(a) * rad * w, SQUARE.z + Math.sin(a) * rad * w * 0.92]; });
  torn(ring(SQUARE.r + 0.5), '#e9ecf2');
  torn(ring(SQUARE.r), C.stone);
  for (let k = 0; k < 90; k++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (SQUARE.r - 0.5), x = SQUARE.x + Math.cos(a) * d, z = SQUARE.z + Math.sin(a) * d * 0.92, s = (0.5 + r() * 0.5) * ppu;
    g.fillStyle = P2.rgba(r() < 0.5 ? '#a9a7a6' : '#8f8d8c', 0.9); g.beginPath(); g.roundRect(X(x) - s / 2, Z(z) - s / 2, s, s * 0.8, s * 0.12); g.fill();
    if (r() < 0.45) { g.fillStyle = P2.rgba('#eef0f4', 0.75); g.beginPath(); g.ellipse(X(x) + s * 0.1, Z(z) - s * 0.1, s * 0.35, s * 0.22, r(), 0, 7); g.fill(); }
  }
  // the frozen pond
  water(pondPts(1), { colors: ['#9fb4cc', '#7f98b6'], rim: '#eef0f4', marks: 'cracks', markColor: 'rgba(240,246,252,0.75)', density: 1.2 });
  // snow drifts: small blue-grey ticks and pale lumps gathered in drifts
  drifts((x, y) => {
    if (r() < 0.7) { g.strokeStyle = P2.rgba(r() < 0.5 ? '#9aa6bd' : '#b3bdd0', 0.7); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3, y - 2, x + 6 + r() * 4, y); g.stroke(); }
    else { g.fillStyle = P2.rgba('#f2f3f6', 0.8); g.beginPath(); g.ellipse(x, y, 3 + r() * 3, 1.6 + r() * 1.4, 0, 0, 7); g.fill(); }
  });
});

// ---- print helpers ------------------------------------------------------------------------------------------------
const shade = P2.shade;
const snowCap = (P, pts, color = C.cream) => P.layer((g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, color, { lip: 1, shadow: 0.8 });
// a paper-cut rosette (窗花), printed in red on a lit window
const rosette = (g, cx, cy, R) => {
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.moveTo(cx, cy); g.ellipse(cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5, R * 0.42, R * 0.17, a, 0, Math.PI * 2); }
  g.fill();
  g.beginPath(); g.arc(cx, cy, R * 0.22, 0, Math.PI * 2); g.fill();
};

// the house front: whitewash over a stone plinth, a lattice window with a red paper-cut, a red door with couplets
function paintFront(P) {
  const { box } = P, W = HOUSE.wallH;
  P.gradient(shade(C.wall, 0.05), shade(C.wall, -0.09), 0.5); P.felt(0.8);
  P.marks('dab', { color: shade(C.wall, -0.14), alpha: 0.3, size: 0.06, density: 0.45 });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, 0.55 + 1), C.plinth, { lip: 0.8, depth: 0.8 });
  P.marks('brick', { color: shade(C.plinth, -0.45), alpha: 0.5, size: 0.06, region: { x0: box.x0, x1: box.x1, y0: box.y0, y1: 0.55 } });
  P.layer((g) => g.fillRect(box.x0 - 1, W - 0.32, box.w + 2, 1), '#596071', { lip: 0.5 });          // the eave shadow band
  // window
  const wx = -1.35, wy = 1.35, ww = 1.45, wh = 1.15;
  P.layer((g) => g.fillRect(wx - ww / 2 - 0.12, wy - 0.12, ww + 0.24, wh + 0.24), C.wood, { lip: 0.8 });
  P.layer((g) => g.fillRect(wx - ww / 2, wy, ww, wh), C.paperWin, { lip: 0.5, shadow: 0.6 });
  P.draw((g) => {   // lattice and the red rosette, printed on the paper
    g.fillStyle = P2.rgba(C.wood, 0.85);
    for (let i = 1; i < 4; i++) g.fillRect(wx - ww / 2 + ww * i / 4 - 0.025, wy, 0.05, wh);
    for (let i = 1; i < 3; i++) g.fillRect(wx - ww / 2, wy + wh * i / 3 - 0.025, ww, 0.05);
    g.fillStyle = P2.rgba(C.red, 0.85); rosette(g, wx, wy + wh / 2, 0.42);
  });
  P.glow((g) => { g.fillRect(wx - ww / 2, wy, ww, wh); g.fillStyle = '#000'; rosette(g, wx, wy + wh / 2, 0.42); });
  P.layer((g) => g.fillRect(wx - ww / 2 - 0.18, wy - 0.22, ww + 0.36, 0.12), shade(C.wood, -0.2), { lip: 0.8 });   // sill
  // door, couplets, a 福 diamond
  const dx = HOUSE.doorX, dw = 1.35, dh = 2.25;
  P.layer((g) => g.fillRect(dx - dw / 2 - 0.14, 0.4, dw + 0.28, dh + 0.12), shade(C.wood, -0.25), { lip: 0.7 });
  P.layer((g) => g.fillRect(dx - dw / 2, 0.4, dw, dh - 0.02), C.door, { lip: 1, rim: 0.6 });
  P.draw((g) => { g.fillStyle = P2.rgba('#5a1712', 0.7); g.fillRect(dx - 0.02, 0.45, 0.04, dh - 0.1); g.fillStyle = C.gold; for (const s of [-1, 1]) { g.beginPath(); g.arc(dx + s * 0.2, 0.4 + dh * 0.5, 0.07, 0, 7); g.fill(); } });
  for (const s of [-1, 1]) {
    const cx = dx + s * (dw / 2 + 0.3);
    P.layer((g) => g.fillRect(cx - 0.14, 0.75, 0.28, 1.75), C.red, { lip: 0.8 });
    P.draw((g) => { g.fillStyle = P2.rgba(C.gold, 0.8); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx, 0.98 + k * 0.32, 0.05, 0, 7); g.fill(); } });
  }
  P.layer((g) => { g.save(); g.translate(dx, 0.4 + dh + 0.42); g.rotate(Math.PI / 4); g.fillRect(-0.22, -0.22, 0.44, 0.44); g.restore(); }, C.red, { lip: 0.8 });
  P.innerShade(shade(C.wall, -0.65), { alpha: 0.3, blurPx: 10 });
}
function paintGable(P) {
  const { box } = P;
  P.gradient(shade(C.wall, 0.02), shade(C.wall, -0.12), 0.5); P.felt(0.8);
  P.marks('dab', { color: shade(C.wall, -0.15), alpha: 0.28, size: 0.06, density: 0.4 });
  P.layer((g) => g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, 0.55 + 1), C.plinth, { lip: 0.8 });
  const cx = (box.x0 + box.x1) / 2, cy = HOUSE.wallH * 0.62;
  P.layer((g) => { g.beginPath(); g.arc(cx, cy, 0.42, 0, 7); g.fill(); }, C.wood, { lip: 0.8 });
  P.layer((g) => { g.beginPath(); g.arc(cx, cy, 0.32, 0, 7); g.fill(); }, C.paperWin, { lip: 0.4 });
  P.glow((g) => { g.beginPath(); g.arc(cx, cy, 0.32, 0, 7); g.fill(); });
  P.innerShade(shade(C.wall, -0.65), { alpha: 0.35, blurPx: 10 });
}
// dark tiles in channels with a snow blanket from the ridge, a wavy snow edge, icicle-free (keep it chunky)
function paintRoof(P) {
  const { box, r } = P, ridgeTop = box.y0 < -1e-6;
  P.gradient(shade(C.tile, 0.08), shade(C.tile, -0.1), 0.5); P.felt(0.6);
  P.layer((g) => { const n = Math.round(box.w / 0.42); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? shade(C.tileB, -0.05) : shade(C.tile, 0.06); g.fillRect(box.x0 + i * box.w / n + 0.03, box.y0 - 1, box.w / n - 0.06, box.h + 2); } }, C.tile, { lip: 0.7, depth: 0.8 });
  P.marks('scale', { color: shade(C.tileB, -0.2), alpha: 0.45, size: 0.1 });
  // snow: from the ridge down ~60 %, a scalloped lower edge
  const yEdge = ridgeTop ? box.y1 - box.h * 0.62 : box.y0 + box.h * 0.62, pts = [];
  const nW = 9;
  if (ridgeTop) { pts.push([box.x0 - 1, box.y1 + 1], [box.x1 + 1, box.y1 + 1]); for (let i = nW * 4; i >= 0; i--) { const x = box.x0 + box.w * i / (nW * 4); pts.push([x, yEdge - Math.abs(Math.sin(i / 4 * Math.PI)) * 0.22 - r() * 0.04]); } }
  else { pts.push([box.x0 - 1, box.y0 - 1], [box.x1 + 1, box.y0 - 1]); for (let i = nW * 4; i >= 0; i--) { const x = box.x0 + box.w * i / (nW * 4); pts.push([x, yEdge + Math.abs(Math.sin(i / 4 * Math.PI)) * 0.22 + r() * 0.04]); } }
  snowCap(P, pts);
  P.marks('dab', { color: '#ffffff', alpha: 0.35, size: 0.05, density: 0.35, region: ridgeTop ? { ...box, y0: yEdge } : { ...box, y1: yEdge } });
  P.innerShade(shade(C.tileB, -0.6), { alpha: 0.3, blurPx: 8 });
}

// ---- pieces: [outline, print] -------------------------------------------------------------------------------------
// the plum's print: a dark crooked crown (lobes: [x, y, rx, ry] in crown units) packed with blossom, snow on top
function plumArt(h, w, seedF, lobes, blooms) {
    return P2.drawnPiece((g, ink) => {
      const rr = P2.rng(seedF);
      g.fillStyle = ink(C.branch);
      D.poly(g, [[-0.07 * w, 0], [0.07 * w, 0], [0.05 * w, 0.45 * h], [-0.05 * w, 0.45 * h]]);
      g.fillStyle = ink('#4a3634'); for (const [x, y, rx, ry] of lobes) D.ell(g, x * w, y * h, rx * w, ry * h);
      g.fillStyle = ink(C.branch, 'print'); g.strokeStyle = C.branch; g.lineWidth = 0.025 * w; g.lineCap = 'round';
      for (let k = 0; k < 7; k++) { const a = -0.9 + k * 0.3, L = 0.28 * w + rr() * 0.08 * w; g.beginPath(); g.moveTo(0, 0.45 * h); g.quadraticCurveTo(Math.sin(a) * L * 0.5, 0.55 * h, Math.sin(a) * L, 0.45 * h + Math.cos(a) * L); g.stroke(); }
      for (let k = 0; k < blooms; k++) {   // blossom: chunky five-petal flowers in two accents
        const [x, y, rx, ry] = lobes[Math.floor(rr() * lobes.length)], a = rr() * 6.283, d = Math.sqrt(rr()) * 0.92;
        const fx = x * w + Math.cos(a) * rx * w * d, fy = y * h + Math.sin(a) * ry * h * d, fr = 0.045 * w * (0.8 + rr() * 0.5);
        g.fillStyle = ink(rr() < 0.65 ? C.bloom : C.bloomB, 'print');
        for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; D.ell(g, fx + Math.cos(t) * fr * 0.6, fy + Math.sin(t) * fr * 0.6, fr * 0.55, fr * 0.55); }
        g.fillStyle = ink(C.gold, 'print'); D.ell(g, fx, fy, fr * 0.25, fr * 0.25);
      }
      g.fillStyle = ink(C.cream);   // snow on the upper lobes
      for (const [x, y, rx, ry] of lobes) { g.beginPath(); g.ellipse(x * w, y * h + ry * h * 0.45, rx * w * 0.9, ry * h * 0.5, 0, Math.PI * 0.05, Math.PI * 0.95); g.closePath(); g.fill(); }
    }, { w: w * 1.05, h: h * 1.02, name: 'plum' });
}
const PLUM_SIDES = { n: 0, h: 7.25 };   // the shared side views of the plums (see K.plum)
const K = {
  // a plum tree: a dark crooked crown packed with red and pink blossom, snow on its upper lobes.
  // Returns [pts, paint, side]: side is the second plane's own narrower, rounder view, so a cross seen from close by
  // (a tree right in front of the following camera) never reads as two identical wide crowns crossed into a flat X
  plum: () => {
    const h = between(6.5, 8), w = h * 0.86, seedF = Math.floor(rnd() * 1e6);
    const front = plumArt(h, w, seedF, [[0, 0.68, 0.34, 0.24], [-0.26, 0.58, 0.22, 0.17], [0.27, 0.6, 0.22, 0.18], [-0.12, 0.84, 0.22, 0.14], [0.15, 0.83, 0.2, 0.14]], 46);
    // the side views come from a pool of four, scaled to this tree: narrow and a step darker, a repeat never shows, and
    // the outline tracing is paid four times instead of once per tree
    const k = PLUM_SIDES.n++ % 4;
    PLUM_SIDES[k] ??= plumArt(PLUM_SIDES.h, PLUM_SIDES.h * 0.86 * 0.58, 9100 + k * 31, [[0, 0.7, 0.36, 0.26], [-0.14, 0.86, 0.26, 0.14], [0.16, 0.56, 0.26, 0.15]], 30);
    return [...front, [...PLUM_SIDES[k], h * 0.96 / PLUM_SIDES.h]];
  },
  // a pine in snow-laden tiers, laid from the bottom up
  pine: () => {
    const h = between(7.5, 10), w = h * 0.56;
    return P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(C.wood); D.rect(g, -0.06 * w, 0, 0.12 * w, 0.22 * h);
      for (let t = 0; t < 4; t++) {
        const y0 = 0.16 * h + t * 0.2 * h, tw = w * (0.5 - t * 0.1), th = 0.36 * h;
        g.fillStyle = ink(t % 2 ? C.pineB : C.pine); D.poly(g, [[-tw, y0], [tw, y0], [0, y0 + th]]);
        g.fillStyle = ink(C.cream); D.poly(g, [[-tw * 0.82, y0 + th * 0.12], [-tw * 0.3, y0 + th * 0.26], [0, y0 + th * 0.2], [tw * 0.35, y0 + th * 0.3], [tw * 0.75, y0 + th * 0.14], [tw * 0.45, y0 + th * 0.46], [0, y0 + th * 0.72], [-tw * 0.5, y0 + th * 0.42]]);
      }
    }, { w: w * 1.05, h: h * 1.02, name: 'pine' });
  },
  bamboo: () => {
    const h = between(5, 6.5);
    return P2.drawnPiece((g, ink) => {
      const xs = [-0.9, -0.3, 0.35, 0.95];
      xs.forEach((x, i) => { g.fillStyle = ink(i % 2 ? C.bamboo : shade(C.bamboo, -0.12)); D.rect(g, x - 0.13, 0, 0.26, h * (0.78 + 0.22 * ((i + 1) % 3) / 2), 0.08); });
      g.fillStyle = ink(shade(C.bamboo, -0.35), 'print'); xs.forEach((x) => { for (let y = 0.9; y < h * 0.95; y += 0.9) D.rect(g, x - 0.14, y, 0.28, 0.06); });
      for (let k = 0; k < 16; k++) { const x = between(-1.4, 1.4), y = between(h * 0.45, h), a = between(-0.8, 0.8); g.fillStyle = ink(k % 3 ? '#4f7a48' : '#7ea064'); D.ell(g, x, y, 0.5, 0.14, a); }
      g.fillStyle = ink(C.cream); for (let k = 0; k < 5; k++) D.ell(g, between(-1.2, 1.2), between(h * 0.6, h * 0.95), 0.32, 0.1, between(-0.4, 0.4));
    }, { w: 3.4, h: h + 0.4, name: 'bamboo' });
  },
  rock: () => {
    const w = between(2.6, 3.8), pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.6, lobes: 4, depth: 0.12 }), rnd);
    return [pts, (P) => {
      const { box } = P;
      P.gradient(shade(C.rock, 0.12), shade(C.rock, -0.12), 0.4); P.felt(0.6);
      P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.55, box.y0 - 1); g.lineTo(box.x1 + 1, box.y0 + box.h * 0.6); g.lineTo(box.x1 + 1, box.y0 - 1); g.closePath(); g.fill(); }, shade(C.rock, -0.2), { lip: 0.6 });
      snowCap(P, [[box.x0 - 1, box.y1 + 1], [box.x1 + 1, box.y1 + 1], [box.x1 + 1, box.y1 - box.h * 0.3], [box.x0 + box.w * 0.6, box.y1 - box.h * 0.42], [box.x0 + box.w * 0.3, box.y1 - box.h * 0.3], [box.x0 - 1, box.y1 - box.h * 0.45]]);
      P.innerShade('#2a3040', { alpha: 0.35, blurPx: 8 });
    }];
  },
  jar: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#4f3a33'); D.poly(g, [[-0.55, 0], [0.55, 0], [0.8, 0.9], [0.7, 1.35], [-0.7, 1.35], [-0.8, 0.9]]);
    g.fillStyle = ink('#6b4e42'); D.rect(g, -0.82, 1.25, 1.64, 0.2, 0.08);
    g.fillStyle = ink(C.cream); D.ell(g, 0, 1.47, 0.78, 0.14);
    g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.7, 0.7, 1.4, 0.06);
  }, { w: 1.8, h: 1.7, name: 'jar' }),
  firewood: () => P2.drawnPiece((g, ink) => {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
      const x = -0.75 + row * 0.25 + i * 0.5, y = 0.24 + row * 0.42;
      g.fillStyle = ink(C.woodB); D.ell(g, x, y, 0.24, 0.22); g.fillStyle = ink('#d9b07a', 'print'); D.ell(g, x, y, 0.13, 0.12);
    }
    g.fillStyle = ink(C.cream); D.ell(g, 0, 1.25, 0.62, 0.14);
  }, { w: 2.2, h: 1.5, name: 'firewood' }),
  // a drying rack of cured sausages and pork (臘味): the winter larder
  rack: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.wood); D.rect(g, -1.2, 0, 0.14, 2.2); D.rect(g, 1.06, 0, 0.14, 2.2); D.rect(g, -1.3, 2.05, 2.6, 0.14);
    for (let i = 0; i < 6; i++) { const x = -0.9 + i * 0.36; g.fillStyle = ink(i % 3 === 2 ? '#a0552e' : '#8e2a22'); i % 3 === 2 ? D.rect(g, x - 0.14, 1.15, 0.28, 0.85, 0.06) : D.rect(g, x - 0.06, 1.0, 0.12, 1.02, 0.06); }
    g.fillStyle = ink(C.cream); D.rect(g, -1.3, 2.17, 2.6, 0.09, 0.04);
  }, { w: 2.8, h: 2.4, name: 'rack' }),
  snowman: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#eef0f5'); D.ell(g, 0, 0.55, 0.6, 0.55); D.ell(g, 0, 1.38, 0.4, 0.38);
    g.fillStyle = ink(C.red); D.rect(g, -0.42, 1.02, 0.84, 0.16, 0.06); D.rect(g, 0.15, 0.7, 0.14, 0.36, 0.05);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.13, 1.45, 0.05, 0.05); D.ell(g, 0.13, 1.45, 0.05, 0.05);
    g.fillStyle = ink('#e0892f', 'print'); D.poly(g, [[0, 1.36], [0.24, 1.32], [0, 1.29]]);
    g.fillStyle = ink('#3c3a48'); D.rect(g, -0.28, 1.68, 0.56, 0.1, 0.03); D.rect(g, -0.2, 1.76, 0.4, 0.28, 0.04);
  }, { w: 1.4, h: 2.1, name: 'snowman' }),
  well: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.stone); D.rect(g, -0.75, 0, 1.5, 0.75, 0.1);
    g.fillStyle = ink(C.wood); D.rect(g, -0.68, 0.7, 0.1, 1.0); D.rect(g, 0.58, 0.7, 0.1, 1.0);
    g.fillStyle = ink(C.tile); D.poly(g, [[-1.0, 1.6], [0, 2.1], [1.0, 1.6]]);
    g.fillStyle = ink(C.cream); D.poly(g, [[-0.85, 1.72], [0, 2.12], [0.85, 1.72], [0, 1.95]]);
    g.fillStyle = ink(shade(C.stone, -0.4), 'print'); D.rect(g, -0.75, 0.35, 1.5, 0.05);
  }, { w: 2.1, h: 2.2, name: 'well' }),
  cat: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#d9893c'); D.rect(g, -0.55, 0.05, 1.0, 0.55, 0.25); D.ell(g, 0.55, 0.72, 0.28, 0.25);
    D.poly(g, [[0.38, 0.9], [0.45, 1.1], [0.55, 0.92]]); D.poly(g, [[0.6, 0.92], [0.72, 1.1], [0.78, 0.88]]);
    g.fillStyle = ink('#b5662a'); D.rect(g, -0.95, 0.3, 0.5, 0.12, 0.06);
    g.fillStyle = ink('#f3e6c8', 'print'); D.ell(g, 0.6, 0.62, 0.12, 0.08);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.5, 0.75, 0.03, 0.04); D.ell(g, 0.66, 0.75, 0.03, 0.04);
  }, { w: 2.0, h: 1.2, name: 'cat' }),
  rabbit: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#f1eee8'); D.ell(g, 0, 0.32, 0.4, 0.3); D.ell(g, 0.34, 0.6, 0.2, 0.18); D.ell(g, 0.3, 0.95, 0.06, 0.22); D.ell(g, 0.42, 0.95, 0.06, 0.22);
    g.fillStyle = ink('#e8a6b0', 'print'); D.ell(g, 0.3, 0.95, 0.025, 0.14);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.42, 0.63, 0.03, 0.035);
  }, { w: 1.1, h: 1.25, name: 'rabbit' }),
  // a lantern on a post: a red globe, gold caps, a tassel; its body glows when lit
  lantern: () => {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(C.wood); D.rect(g, -0.08, 0, 0.16, 2.6); D.rect(g, -0.08, 2.48, 0.72, 0.12);
      g.fillStyle = ink(C.gold); D.rect(g, 0.33, 2.0, 0.3, 0.1);
      g.fillStyle = ink(C.red); D.ell(g, 0.48, 1.62, 0.42, 0.4);
      g.fillStyle = ink(C.gold); D.rect(g, 0.28, 1.17, 0.4, 0.1); D.rect(g, 0.28, 2.0, 0.4, 0.1);
      g.fillStyle = ink(shade(C.red, -0.25), 'print'); for (const dx of [-0.2, 0, 0.2]) D.rect(g, 0.48 + dx - 0.015, 1.27, 0.03, 0.72);
      g.fillStyle = ink(C.red); D.rect(g, 0.44, 0.72, 0.08, 0.46);
      g.fillStyle = ink(C.cream); D.rect(g, -0.12, 2.58, 0.8, 0.08, 0.03);
    }, { w: 1.2, h: 2.8, name: 'lantern' });
    return [pts, (P) => { paint(P); P.glow((g) => { g.beginPath(); g.ellipse(0.48, 1.62, 0.38, 0.36, 0, 0, 7); g.fill(); }); }];
  },
  drift: (k) => [P2.roughen(P2.shape.mound(rnd, { w: 7 - k * 1.2, h: 2.4 - k * 0.5, lobes: 3, depth: 0.1 }), rnd), (P) => {
    const col = shade(C.snowB, -0.12 + k * 0.1); P.gradient(shade(col, 0.08), shade(col, -0.06), 0.5); P.felt(0.5);
    P.layer((g) => { const { box } = P; g.fillRect(box.x0 - 1, box.y1 - box.h * 0.25, box.w + 2, box.h); }, shade(col, 0.1), { lip: 0.8 });
    P.marks('tick', { color: shade(col, -0.3), alpha: 0.3, size: 0.05, angle: 1.2, density: 0.4 });
  }],
  hill: (k) => [P2.roughen(P2.shape.hill(rnd, { w: 26 - k * 4, h: 9 - k * 2, bumps: 3 }), rnd), (P) => {
    const col = shade('#6f7f9c', -0.12 + k * 0.14); P.gradient(shade(col, 0.06), shade(col, -0.08), 0.5); P.felt(0.6);
    P.layer((g) => { const { box } = P; g.fillRect(box.x0 - 1, box.y1 - box.h * 0.3, box.w + 2, box.h); }, '#e7eaf0', { lip: 0.8 });
    P.marks('tick', { color: shade(col, -0.3), alpha: 0.3, size: 0.04, angle: 1.0, density: 0.3 });
  }],
};

// ---- placement --------------------------------------------------------------------------------------------------
const risers = [];   // everything that waits flat on the page until the hero comes near
const popup = (pts, paint, o = {}) => { const h = H.popup(pts, paint, o); if (!o.manual) risers.push(h); return h; };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => PATH.dist(x, z) > 2.2 + m && !inPond(x, z, 1.2) && Math.hypot(x - SQUARE.x, (z - SQUARE.z) / 0.92) > SQUARE.r + 0.8 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const LIFE = { chimneys: [], creatures: [] };
// a plum as a slotted cross whose second plane carries its own narrower side view (see K.plum)
// (its side print is coarser: it is seen turned and darker, and a full-res second print doubled every plum's cost)
const PLUMS = [];
// It is a half cross (a T, the side plane only behind the crown): seen from the high camera a full cross of a wide crown
// reads as a flat X whichever way it turns; a T keeps the crown facing the view and the depth hidden behind it.
// Its yaw faces the WALKING camera (it looks straight up the page, +-12 deg): the default turns a piece toward the far
// overview camera, which swings trees near the village's edges 40-60 deg, and the follow camera then sees their crowns
// at a grazing angle. A fixed per-place jitter (+-14 deg, no rnd: the layout stream stays as it was)
const plumTree = (x, z, o = {}) => {
  const [pts, paint, [sPts, sPaint, sScale]] = K.plum(); PLUMS.push([x, z]);
  const yaw = (((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5) * 0.5;
  return popup(pts, paint, { x, z, yaw, cross: 'half', second: { pts: sPts, paint: sPaint, scale: sScale, pxPerUnit: 16 }, ...o });
};

// the homes
const homes = [];
const houseNode = (seed) => {
  const g = boxFold({ w: HOUSE.w, d: HOUSE.d, wallH: HOUSE.wallH, roofH: HOUSE.roofH, overhang: 0.35, paper: H.paper, seed, paints: { front: paintFront, gable: paintGable, roof: paintRoof } });
  const cw = 0.6, chH = 1.3;   // a chimney on the ridge, off-centre, for the smoke
  const ch = makeCard(P2.shape.rect(cw, chH), { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', seed: seed + 11, folds: ['bottom'], pxPerUnit: 48,
    paint: (P) => { P.gradient('#8f8a86', '#6e6a68', 0.5); P.marks('brick', { color: '#3a3636', alpha: 0.5, size: 0.12 }); snowCap(P, [[P.box.x0 - 1, P.box.y1 + 1], [P.box.x1 + 1, P.box.y1 + 1], [P.box.x1 + 1, P.box.y1 - 0.2], [P.box.x0 - 1, P.box.y1 - 0.2]]); } });
  ch.position.set(-HOUSE.w * 0.26, -HOUSE.roofH * 0.2, 0); g.userData.ridge.add(ch);
  g.userData.chimneyTop = { object: ch, offset: [0, chH * 1.02, 0] };
  return g;
};
const setGlow = (group, v) => group.traverse((o) => o.userData.setGlow?.(v));
function buildHomes() {
  HOMES.forEach(([x, z, yaw], i) => {
    const node = houseNode(71 + i * 7), nx = Math.sin(yaw), nz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const h = popup(null, null, { node, height: HOUSE.wallH + HOUSE.roofH, x, z, yaw, solid: 2.4, wx: x - nx * HOUSE.d / 2, wz: z - nz * HOUSE.d / 2 });
    LIFE.chimneys.push(node.userData.chimneyTop);
    const door = [x + rx * HOUSE.doorX + nx * 1.5, z + rz * HOUSE.doorX + nz * 1.5];
    const lx = x + rx * (HOUSE.w / 2 + 0.7) + nx * 0.9, lz = z + rz * (HOUSE.w / 2 + 0.7) + nz * 0.9;
    const [lp, lpaint] = K.lantern();
    const lantern = popup(lp, lpaint, { x: lx, z: lz, yaw, scale: 1.35, manual: true });
    const lampIdx = H.lamp(door[0], 2.4, door[1], 1, 11) - 1;
    homes.push({ i, h, node, door, lantern, lampIdx, lit: false, glow: 0.05, glowTo: 0.05 });
    mark(x - nx * 1.5, z - nz * 1.5, 4.4); mark(door[0], door[1], 1.6); mark(lx, lz, 1.2);
    // a little scene beside each home, never the same set twice
    const sets = [['jar', 'firewood'], ['rack', 'cat'], ['firewood', 'snowman'], ['jar', 'rack'], ['well', 'firewood'], ['jar', 'snowman']];
    const sx = x - rx * (HOUSE.w / 2 + 1.8) + nx * 0.6, sz = z - rz * (HOUSE.w / 2 + 1.8) + nz * 0.6;
    sets[i].forEach((k, j) => { const px = sx - rx * j * 1.6 + nx * j * 0.5, pz = sz - rz * j * 1.6 + nz * j * 0.5; const ph = popup(...K[k](), { x: px, z: pz, yaw: yaw + (rnd() - 0.5) * 0.4 }); if (k === 'cat') LIFE.creatures.push([ph, 'pet']); mark(px, pz, 1.2); });
  });
}

// the hero: a child in a red padded jacket and an ear-flap hat, carrying a lantern on a stick (a 3D paper model: a
// frontal card and a profile card per part, limbs on hip and shoulder pivots, construction after mechanisms.md 12)
const heroDoll = () => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(shade(c, 0.08), shade(c, -0.1), 0.5); P.felt(); P.innerShade(shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const jacket = '#c23a2e', jacketSide = '#a8322a', trim = '#f1e6cf', hat = '#5a4a6e', trousers = '#3b3f5c', skin = '#f3dcc0', hair = '#2c2230';
  const Z = { hat: 0.16, face: 0.08, jacket: 0, legs: -0.16 };
  const jacketFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacket); D.rect(gg, -0.42, 0, 0.84, 1.3, 0.26);
    gg.fillStyle = ink(trim); D.rect(gg, -0.42, 0, 0.84, 0.12, 0.06); D.poly(gg, [[-0.24, 1.3], [0.24, 1.3], [0.08, 1.12], [-0.08, 1.12]]);
    gg.fillStyle = ink(C.gold, 'print'); for (const y of [0.95, 0.72, 0.49]) { D.rect(gg, -0.12, y, 0.24, 0.035); D.ell(gg, 0, y + 0.017, 0.04, 0.04); }
    gg.fillStyle = ink('#e3a03a', 'print'); for (let k = 0; k < 5; k++) D.ell(gg, -0.3 + (k % 2) * 0.55, 0.3 + k * 0.17, 0.05, 0.05);
  }, { w: 0.9, h: 1.32, name: 'jacket' });
  const jacketY = 0.78, jx = ext(jacketFront), jacketTop = jacketY + jx.y1;
  card(jacketFront, 301, { y: jacketY, z: Z.jacket, back: plain(shade(jacket, -0.06)), name: 'jacket' });
  const jacketSidePiece = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(jacketSide); D.rect(gg, -0.26, 0, 0.52, 1.26, 0.2); gg.fillStyle = ink(trim); D.rect(gg, -0.26, 0, 0.52, 0.12, 0.05); }, { w: 0.56, h: 1.3, name: 'jacket side' });
  const TORSO = 0.34, jacketSideZ = behind(jacketSidePiece, Z.jacket), jacketBack = Z.jacket - T / 2 - GAP - TORSO;
  card(jacketSidePiece, 302, { y: 0.8, z: jacketSideZ, ry: PROFILE, name: 'jacket side', cut: band(jacketSidePiece[0], jacketBack - jacketSideZ, 9, 0) });
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.11, 0.18, 0.22, 0.8, 0.06); gg.fillStyle = ink('#2a1f1c'); D.rect(gg, -0.13, 0, 0.26, 0.22, 0.08); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink('#2a1f1c'); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 310 + i, { y: -0.97, parent: hip, name: `leg ${i}` });
    card(side, 320 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.37, 0.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.3, 0.52, 0.6, 0.12, 0.06);
    gg.fillStyle = ink('#241410', 'print'); D.ell(gg, -0.12, 0.36, 0.045, 0.055); D.ell(gg, 0.12, 0.36, 0.045, 0.055);
    gg.fillStyle = ink('#e8908a', 'print'); D.ell(gg, -0.21, 0.24, 0.07, 0.045); D.ell(gg, 0.21, 0.24, 0.07, 0.045);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.06, 0.17, 0.12, 0.03, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 304, { y: 1.88, z: Z.face, back: plain(hair), name: 'face' });
  const hatY = 2.42, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    gg.fillStyle = ink('#241410', 'print'); D.ell(gg, 0.22, 0.36, 0.03, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face);
  card(headSide, 305, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side', cut: band(headSide[0], jacketTop + GAP - headY, hatY - GAP - headY) });
  // the ear-flap hat: a crown with fur trim and flaps, a red pompom
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.38, 0, 0.76, 0.4, 0.18);
    gg.fillStyle = ink('#efe4d0'); D.rect(gg, -0.42, -0.02, 0.84, 0.13, 0.06); D.rect(gg, -0.44, -0.28, 0.16, 0.3, 0.07); D.rect(gg, 0.28, -0.28, 0.16, 0.3, 0.07);
    gg.fillStyle = ink(C.red); D.ell(gg, 0, 0.46, 0.13, 0.12);
  }, { w: 0.92, h: 0.85, name: 'hat' });
  card(hatPiece(hat), 306, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(shade(hat, -0.06));
  card(hatSide, 307, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.11, 0.14, 0.22, 0.66, 0.1); gg.fillStyle = ink(trim); D.rect(gg, -0.11, 0.12, 0.22, 0.1, 0.04); gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(jacket, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.jacket); body.add(sh);
    const side = armArt(jacketSide, `arm ${i} side`);
    card(armArt(jacket, `arm ${i}`), 330 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 340 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });
  // the lantern on its stick, in profile, hanging forward of the right hand; its globe glows
  const stick = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.woodB); D.poly(gg, [[-0.04, 0.0], [0.04, 0.0], [0.62, 0.52], [0.56, 0.58]]);
    gg.fillStyle = ink(C.gold); D.rect(gg, 0.5, 0.08, 0.2, 0.06); D.rect(gg, 0.5, -0.42, 0.2, 0.06);
    gg.fillStyle = ink(C.red); D.ell(gg, 0.6, -0.17, 0.22, 0.22);
    gg.fillStyle = ink(C.gold); D.rect(gg, 0.5, -0.42, 0.2, 0.06); D.rect(gg, 0.5, 0.06, 0.2, 0.06);
    gg.fillStyle = ink(shade(C.red, -0.3), 'print'); D.rect(gg, 0.585, -0.36, 0.03, 0.4);
    gg.fillStyle = ink(C.red); D.rect(gg, 0.57, -0.66, 0.06, 0.24);
  }, { w: 0.9, h: 1.3, name: 'lantern stick' });
  const stickCard = [stick[0], (P) => { stick[1](P); P.glow((gc) => { gc.beginPath(); gc.ellipse(0.6, -0.17, 0.2, 0.2, 0, 0, 7); gc.fill(); }); }];
  const held = card(stickCard, 350, { y: -0.72, ry: PROFILE, parent: arms[1], name: 'lantern stick' });
  held.userData.setGlow?.(1.6);
  g.userData.stride = (walked, gait) => {
    const legLen = 1.21, stepLen = 1.2, R = stepLen / (2 * legLen);
    const leg = (ph) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
    const ph = walked / stepLen * Math.PI, l0 = leg(ph), l1 = leg(ph + Math.PI);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.25;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  return g;
};

// the square's surprise: a tall revolving lantern (走馬燈) under a red gate frame, flat on the flagstones until the end
let bigLantern = null, gate = null;
function buildSquare() {
  const [gp, gpaint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.door); D.rect(g, -3.2, 0, 0.4, 7.2); D.rect(g, 2.8, 0, 0.4, 7.2);
    g.fillStyle = ink(C.tileB); D.poly(g, [[-4.2, 7.0], [4.2, 7.0], [3.6, 7.8], [-3.6, 7.8]]);
    g.fillStyle = ink(C.cream); D.poly(g, [[-3.9, 7.55], [3.9, 7.55], [3.5, 7.95], [-3.5, 7.95]]);
    g.fillStyle = ink(C.gold); D.rect(g, -3.0, 6.4, 6.0, 0.32);
    g.fillStyle = ink(C.red); D.rect(g, -1.1, 6.75, 2.2, 0.5, 0.06);
  }, { w: 8.6, h: 8.1, name: 'gate' });
  gate = popup(gp, gpaint, { x: SQUARE.x, z: SQUARE.z - 1.2, yaw: 0, manual: true });
  const R = 1.9, HH = 3.6;
  const [lp, lpaint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.gold); D.rect(g, -0.05, HH + 0.9, 0.1, 1.6);
    g.fillStyle = ink(C.tileB); D.poly(g, [[-R - 0.45, HH + 0.2], [R + 0.45, HH + 0.2], [R * 0.4, HH + 1.0], [-R * 0.4, HH + 1.0]]);
    g.fillStyle = ink(C.gold); D.rect(g, -R - 0.5, HH + 0.05, 2 * R + 1.0, 0.22, 0.05);
    g.fillStyle = ink(C.red); D.rect(g, -R, 0.5, 2 * R, HH - 0.4, 0.3);
    g.fillStyle = ink(C.gold); D.rect(g, -R - 0.3, 0.3, 2 * R + 0.6, 0.25, 0.05);
    g.fillStyle = ink(C.tileB); D.poly(g, [[-R * 0.8, 0.32], [R * 0.8, 0.32], [R * 0.3, -0.2 + 0.2], [-R * 0.3, 0.0]]);
    g.fillStyle = ink(C.red); for (let i = -3; i <= 3; i++) D.rect(g, i * 0.22 - 0.05, -0.9 + 0.9, 0.1, 0.01);
    g.fillStyle = ink(C.paperWin); D.rect(g, -R + 0.3, 1.0, 2 * R - 0.6, HH - 1.4, 0.15);
    // the riders are not printed: they turn on a drum inside (see the rider layer below)
    g.fillStyle = ink(C.gold, 'print'); for (const fx of [-0.66, 0, 0.66]) D.rect(g, fx * R - 0.04, 0.55, 0.08, HH - 0.5);
    g.fillStyle = ink(C.red); for (let i = -4; i <= 4; i++) D.rect(g, i * 0.3 - 0.05, -0.6 + 0.55, 0.1, 0.01);
  }, { w: 2 * R + 1.2, h: HH + 2.6, name: 'revolving lantern' });
  bigLantern = popup(lp, (P) => {
    lpaint(P);
    P.glow((g) => { g.fillRect(-R + 0.3, 1.0, 2 * R - 0.6, HH - 1.4); });
  }, { x: SQUARE.x, z: SQUARE.z - 0.4, yaw: 0, scale: 1.25, manual: true });
  // the riders: paper horsemen on a drum turned by the lamp's heat, their shadows chasing across the lit pane. Drawn
  // each frame on a clear layer just in front of the pane: those on the far side of the drum fade out, those near its
  // edges narrow (foreshortened), so they really go round
  const pane = { x0: -R + 0.3, x1: R - 0.3, y0: 1.0, y1: HH - 0.4 }, pw = pane.x1 - pane.x0, ph = pane.y1 - pane.y0;
  const rc = document.createElement('canvas'); rc.width = 512; rc.height = Math.round(512 * ph / pw);
  const rg = rc.getContext('2d'), ppu = rc.width / pw;
  const riderTex = new H.THREE.CanvasTexture(rc); riderTex.colorSpace = H.THREE.SRGBColorSpace;
  const riderLayer = new H.THREE.Mesh(new H.THREE.PlaneGeometry(pw, ph), new H.THREE.MeshBasicMaterial({ map: riderTex, transparent: true, depthWrite: false }));
  riderLayer.position.set((pane.x0 + pane.x1) / 2, (pane.y0 + pane.y1) / 2, 0.055);   // the card's front face is at +0.04
  bigLantern.pivot.children[0].add(riderLayer);
  const RIDERS = 5, BIG = 1.4;   // riders on the drum, and their size against the pane
  let drum = 0;
  const drawRiders = (t) => {
    rg.clearRect(0, 0, rc.width, rc.height);
    for (let k = 0; k < RIDERS; k++) {
      const a = drum + k * 2 * Math.PI / RIDERS, facing = Math.cos(a);
      if (facing < 0.05) continue;                                   // round the back of the drum
      const cx = pw / 2 + Math.sin(a) * pw * 0.42, bob = Math.abs(Math.sin(t * 7 + k * 1.7)) * 0.06;
      rg.save(); rg.globalAlpha = 0.85 * Math.min(1, facing * 1.6);
      rg.fillStyle = '#3a1a14';
      rg.translate(cx * ppu, rc.height - (0.35 + bob) * ppu); rg.scale(BIG * ppu * (0.35 + 0.65 * facing), -BIG * ppu);   // y up, from the rider's feet
      const ell = (x, y, rx, ry) => { rg.beginPath(); rg.ellipse(x, y, rx, ry, 0, 0, 7); rg.fill(); };
      const gallop = Math.sin(t * 7 + k * 1.7) * 0.12;
      ell(0, 0.32, 0.34, 0.16);                                                    // the horse
      rg.save(); rg.translate(-0.27, 0.3); rg.rotate(gallop); rg.fillRect(-0.03, -0.3, 0.06, 0.32); rg.restore();
      rg.save(); rg.translate(0.25, 0.3); rg.rotate(-gallop); rg.fillRect(-0.03, -0.3, 0.06, 0.32); rg.restore();
      rg.beginPath(); rg.moveTo(0.26, 0.36); rg.lineTo(0.5, 0.66); rg.lineTo(0.38, 0.7); rg.lineTo(0.18, 0.42); rg.fill();   // neck and head
      rg.beginPath(); rg.moveTo(-0.32, 0.38); rg.quadraticCurveTo(-0.5, 0.4, -0.52, 0.18); rg.lineTo(-0.44, 0.2); rg.quadraticCurveTo(-0.42, 0.32, -0.3, 0.3); rg.fill();   // tail
      ell(-0.02, 0.66, 0.1, 0.16); ell(-0.02, 0.88, 0.07, 0.07);                    // the rider
      rg.fillRect(0.02, 0.62, 0.32, 0.03);                                          // a lance, raised forward
      rg.restore();
    }
    riderTex.needsUpdate = true;
  };
  drawRiders(0);
  H.onStep((t, dt) => { if (!bigLantern.group.visible) return; drum += dt * 0.55; drawRiders(t); });
  H.lamp(SQUARE.x, 4.5, SQUARE.z + 1.5, 1, 16);
  walk.solid(SQUARE.x, SQUARE.z - 0.6, 2.6);
  mark(SQUARE.x, SQUARE.z, SQUARE.r + 1);
}

// ---- the world --------------------------------------------------------------------------------------------------
let heroH = null;
function buildWorld() {
  buildHomes();
  buildSquare();
  // lantern posts along the path, unlit until the end
  const posts = [];
  for (const [t, sd] of [[0.12, 1], [0.3, -1], [0.46, 1], [0.62, -1], [0.78, 1], [0.92, -1]]) {
    const i = Math.floor(t * (PATH.pts.length - 1)), [x, z] = PATH.pts[i], [bx, bz] = PATH.pts[i + 1], tx = bx - x, tz = bz - z, n = Math.hypot(tx, tz) || 1;
    const px = x - tz / n * 2.0 * sd, pz = z + tx / n * 2.0 * sd;
    if (!free(px, pz, -1.2)) continue;
    const [lp, lpaint] = K.lantern();
    const h = popup(lp, lpaint, { x: px, z: pz, scale: 1.2 });
    posts.push({ h, lamp: H.lamp(px, 3.2, pz + 0.4, 0.7, 9) - 1 }); mark(px, pz, 1);
  }
  H.posts = posts;
  // the frozen pond is not for walking on; reeds and a rock at its bank
  walk.block((x, z) => inPond(x, z, 0.95));
  mark(POND.x, POND.z, Math.max(POND.rx, POND.rz) * 1.1);
  for (const [a, k] of [[2.6, 1.08], [3.4, 1.12], [5.6, 1.1]]) { const x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k; popup(...K.rock(), { x, z, scale: 0.7 }); }
  // the hero
  const doll = heroDoll();
  heroH = H.popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.25 });
  H.setHero(heroH, { stride: doll.userData.stride, surface: (x, z) => (PATH.dist(x, z) < 1.6 ? 'path' : 'snow') });
  mark(HERO_AT[0], HERO_AT[1], 2.5);
  // rabbits on the snow, a cat by the square
  for (const [x, z] of [[2, 2], [-12, -6], [-10, -30], [20, -14]]) if (free(x, z)) { LIFE.creatures.push([popup(...K.rabbit(), { x, z, scale: 1.1 }), 'shy']); mark(x, z, 1.4); }
  // snow drifts in the mid-ground: nested sails
  for (const [x, z, yaw] of [[22, -20, -0.2], [-20, -2, 0.25], [-30, -14, 0.2], [14, 4, -0.1], [-8, -34, 0.1]]) if (free(x, z, 1)) { for (let k = 0; k < 3; k++) popup(...K.drift(k), { x: x + (k - 1) * 0.9, z: z + k * 0.7, yaw }); mark(x, z, 4.4); }
  // far ink-wash hills along the top edge
  for (const [hx, hz] of [[-34, -52], [0, -56], [32, -52]]) { for (let k = 0; k < 3; k++) popup(...K.hill(k), { x: hx + (k - 1) * 2, z: hz + k * 2.2 }); }
  // the fill: woods of pine, plum and bamboo where a slow noise is high, groups of small things in between
  rnd = P2.rng(202);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.11 + ph[0]) * Math.sin(z * 0.13 + ph[1]) + 0.18 * Math.sin(x * 0.2 + z * 0.16 + ph[2]);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const trees = [], placed = [];
  const SMALL = ['rock', 'bamboo', 'firewood', 'jar', 'rock', 'bamboo'];
  for (let gz = -50; gz <= 20; gz += 3.2) for (let gx = -50; gx <= 46; gx += 3.2) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (!H.inReach(x, z, 0.1, 4) || l < 0.3 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
    if (l > 0.52 && free(x, z, 1.4) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 4.4)) {
      trees.push([x, z]); placed.push([x, z]);
      const pick = rnd();
      if (pick < 0.45) popup(...K.pine(), { x, z, cross: true, sway: 0.4 });
      else if (pick < 0.85) plumTree(x, z, { sway: 0.5 });
      else popup(...K.bamboo(), { x, z, sway: 0.6 });
    } else if (free(x, z, 0.6) && rnd() < 0.7) {
      placed.push([x, z]);
      const k = SMALL[Math.floor(rnd() * SMALL.length)];
      popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.6, scale: 0.8 + rnd() * 0.4, sway: k === 'bamboo' ? 0.6 : 0 });
    }
  }
}

if (flags.TEST) {
  const doll = heroDoll(); heroH = H.popup(null, null, { node: doll, height: 3.1, x: 2, z: -4, scale: 1.25 }); H.setHero(heroH, { stride: doll.userData.stride });
  plumTree(-3, -8); popup(...K.pine(), { x: 8, z: -9, cross: true }); popup(...K.rock(), { x: -1, z: -2.5 });
  const node = houseNode(5); popup(null, null, { node, height: 5.7, x: 9, z: -13, yaw: -0.3 });
} else buildWorld();

// ---- life: falling snow, chimney smoke, creatures -------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.6, 0.3] });
const snow = life.fallers({ count: 70, cut: 'flake', colors: ['#f4f6fa', '#e6ebf3'], size: [0.16, 0.26], fall: [0.35, 0.6], sway: 0.7, land: 6 });
life.puffs({ at: LIFE.chimneys, perEmitter: 2, life: 3.5, rise: 0.35, size: [0.14, 0.26], colors: ['#c3c9d6', '#b8bfce'], night: 1 });
for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.2 });
life.setNight(1);
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

// ---- music: a slow felt piano (music leads, paper punctuates) ------------------------------------------------------
const LH = (c, v = 0.15) => [[0, c[0], 0.28], [0.5, c[1], v], [1, c[2], v], [1.5, c[3], v], [2.5, c[2], v * 0.9], [3.5, c[1], v * 0.85]];
const music = new FeltPianoPlayer({ bpm: 62, gain: 0.5, wet: 0.4, reverbDuration: 3.6, seed: 23, bars: [
  { chord: [], bass: LH([36, 43, 52, 55]), melody: [[0, 64, 0.2], [2, 67, 0.16]] },
  { chord: [], bass: LH([35, 43, 50, 55]), melody: [[1, 62, 0.18]] },
  { chord: [], bass: LH([33, 40, 48, 52]), melody: [[0, 60, 0.2], [2.5, 64, 0.15]] },
  { chord: [], bass: LH([29, 41, 45, 52]), melody: [[0, 57, 0.18]] },
  { chord: [], bass: LH([29, 41, 45, 48]), melody: [[0, 60, 0.19], [2, 62, 0.15]] },
  { chord: [], bass: LH([28, 43, 48, 52]), melody: [[0, 64, 0.2], [2, 67, 0.15]] },
  { chord: [], bass: LH([26, 41, 45, 48]), melody: [[0, 69, 0.17], [2, 67, 0.14]] },
  { chord: [], bass: LH([31, 43, 47, 50]), melody: [[0, 62, 0.19]] },
] });
let musicOn = true;
const unlockMusic = () => { music.unlock(); if (musicOn && !music.running) music.start(); };
addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') { musicOn = !musicOn; music.setMuted(!musicOn); if (musicOn) unlockMusic(); UI.toast(musicOn ? '音樂：開' : '音樂：關（按 M 打開）'); }
});

// ---- the game -------------------------------------------------------------------------------------------------------
const UI = window.UI || { toast() {}, count() {}, start() {}, finale() {} };
const REACH = 13;        // pieces within this distance of the hero stand up
let started = false, litCount = 0, finaleAt = -1, clock = 0;
const raised = new Set();
const lampSet = (idx, k) => { const L = H.lampLights?.[idx]; if (L) { L.userData.k = k; } };
function lightHome(home) {
  home.lit = true; home.glowTo = 1.5; litCount++;
  H.fold(home.lantern, true, 0.1);
  setTimeout(() => setGlow(home.lantern.group, 1.7), 500);
  home.lampTo = 1;
  music.chime([72, 76, 79], { vel: 0.12, step: 0.17 });
  UI.count(litCount, homes.length);
  if (litCount === homes.length) finaleAt = clock + 1.6;
  else UI.toast(['第一盞燈亮了。村裡還有五戶人家等著。', '兩盞了。窗花在燈下紅了起來。', '三盞。雪好像下得更溫柔了。', '四盞。還差兩戶。', '只剩最後一戶了，它在哪裡呢？'][litCount - 1]);
}
function finale() {
  UI.toast('');
  gate.group.visible = true; bigLantern.group.visible = true;
  H.fold(gate, true, 0); H.fold(bigLantern, true, 0.9);
  setTimeout(() => { setGlow(bigLantern.group, 2.0); }, 1500);
  H.posts.forEach((p, i) => setTimeout(() => { if (!raised.has(p.h)) { raised.add(p.h); H.fold(p.h, true); } setGlow(p.h.group, 1.6); p.lampTo = 1; }, 600 + i * 450));
  finaleLamp = true;
  if (music.ctx && music.chain) { const t = music.ctx.currentTime + 0.05; [60, 64, 67, 72, 76].forEach((m, i) => scheduleWarmBell(music.ctx, music.chain.bus, m, t + 1.6 + i * 0.22, { vel: 0.1 })); }
  setTimeout(() => UI.finale(), 4200);
}
let finaleLamp = false;
H.onStep((t, dt) => {
  clock = t;
  const hp = H.hero.group.position;
  if (started) {
    // the world stands up around the hero: nearest first, a small stagger with distance
    let n = 0;
    for (const h of risers) {
      if (raised.has(h)) continue;
      const d = Math.hypot(h.x - hp.x, h.z - hp.z);
      if (d < REACH) { raised.add(h); H.fold(h, true, 0.05 + d * 0.035 + (n++ % 5) * 0.03); }
    }
    for (const home of homes) if (!home.lit && raised.has(home.h) && Math.hypot(home.door[0] - hp.x, home.door[1] - hp.z) < 2.4) lightHome(home);
    if (finaleAt > 0 && t >= finaleAt) { finaleAt = -1; finale(); }
  }
  // lit windows and lamp pools ease up
  for (const home of homes) {
    home.glow += (home.glowTo - home.glow) * Math.min(1, dt * 2.5); setGlow(home.node, home.glow);
    if (home.lampTo) { const L = H.lampLights?.[home.lampIdx]; if (L) { L.userData.k += (1 - L.userData.k) * Math.min(1, dt * 2); L.intensity = 4.5 * L.userData.k * (0.96 + 0.04 * Math.sin(t * 9 + home.i)); } }
  }
  for (const p of H.posts || []) if (p.lampTo) { const L = H.lampLights?.[p.lamp]; if (L) { L.userData.k += (0.7 - L.userData.k) * Math.min(1, dt * 2); L.intensity = 4.5 * L.userData.k; } }
});
// after start: everything dark, all lamps out; the hero stands up first
H.cue(0.05, () => {
  for (const home of homes) { setGlow(home.node, 0.05); setGlow(home.lantern.group, 0.05); }
  if (H.lampLights) for (const L of H.lampLights) { L.userData.k = 0; L.intensity = 0; }
  for (const p of H.posts || []) setGlow(p.h.group, 0.05);
  if (bigLantern) { setGlow(bigLantern.group, 0.05); bigLantern.group.visible = false; gate.group.visible = false; }   // the surprise stays off the page until the end
  H.fold(heroH, true, 0.2);
});
// the square's own pool: the last lamp registered by buildSquare is found by position
H.onStep((t, dt) => {
  if (!finaleLamp || !H.lampLights) return;
  for (const L of H.lampLights) if (Math.abs(L.position.x - SQUARE.x) < 0.01 && Math.abs(L.position.z - (SQUARE.z + 1.5)) < 0.01) { L.userData.k += (2.2 - L.userData.k) * Math.min(1, dt * 1.2); L.intensity = 4.5 * L.userData.k; }
});

window.GAME = {
  start() { if (started) return; started = true; unlockMusic(); },
  unlockMusic,
  get lit() { return litCount; }, homes, H, plums: PLUMS,
  // test hooks: walk the hero to a home's door (used by the playtest)
  teleport(x, z) { return window.__papercraft.place(x, z); },   // through the harness: it owns the hero's position
};
H.start();
