// Декстер, 1 сезон — a ~2 min egg-head Short (Russian voice-over, ElevenLabs).
// Sets (x offsets): LAB 0 · KILL ROOM 100 · STUDY 200 · CONTAINER 300 · ROAD 400 · KITCHEN 500 · RESTAURANT 600 · FINALE 700.
// Every visual event is pinned to a word of voice/words.json: A(word, n) = start of the n-th match, Z(word, n) = its end.
// Light, per set (one visible key, warm against cool, real cast shadows):
//   lab        low Miami sun through the window (warm) against cold fluorescent fill (teal)
//   kill room  one cold-green lamp in front of Dexter: his own shadow fills the plastic wall behind him
//   study      a desk lamp in the foreground: the boy's shadow on the wall is bigger than the man's
//   container  the open door at the far end: a pale night light, the figure backlit; rust walls
//   road       sodium street lamps and the truck's headlights against a violet night
//   kitchen    afternoon window sun, a warm room
//   restaurant a candle and a string of bulbs
//   finale     one bare bulb over the table; red on one side, blue on the other, then warm
import * as THREE from 'three';
import { stoneTex, woodTex, painted, flat, rng, D } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow } from '/engine/src/fx.js';
import { holedWall, vistaMat } from '/engine/src/vista.js';

export const NAME = 'dexter-s1-v2';
export const FPS = 30;
export let DUR = 166.5;
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const DEG = Math.PI / 180;
let W, A, Z;
const cast = {}, sets = {}, smokes = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLocaleLowerCase('ru-RU').replace(/[^\p{L}\p{N}]/gu, '');
  const find = (w, n) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x; throw new Error('word not found: ' + w + ' #' + n); };
  return { start: (w, n = 1) => find(w, n).start, end: (w, n = 1) => find(w, n).end };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function keySpot(color, intensity, pos, target, angle, { size = 2048, near = 1, far = 60, penumbra = .35, decay = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3;
  return l;
}
const mk = (g, geo, mat, x, y, z, ry = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const box = (g, w, h, d, mat, x, y, z, ry = 0) => mk(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry);
const plane = (g, w, h, mat, x, y, z, ry = 0, rx = 0) => mk(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, ry, rx);
const cyl = (g, r0, r1, h, mat, x, y, z, seg = 16) => mk(g, new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const emis = (c, a = 1) => new THREE.MeshBasicMaterial({ color: c });
function room(g, { w, d, h, floor, back, left, right, ceil }) {
  plane(g, w, d, floor, 0, 0, 0, 0, -Math.PI / 2);
  if (back) plane(g, w, h, back, 0, h / 2, -d / 2);
  if (left) plane(g, d, h, left, -w / 2, h / 2, 0, Math.PI / 2);
  if (right) plane(g, d, h, right, w / 2, h / 2, 0, -Math.PI / 2);
  if (ceil) plane(g, w, d, ceil, 0, h, 0, 0, Math.PI / 2);
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// ---------------------------------------------------------------- painted panoramas / backdrops
function miamiPano(dusk = true) {              // az 90°, el [-10°, 35°]: sunset over Miami, water, a skyline, palms
  const w = 2048, h = 1024, R = rng(5);
  return canvasTex(w, h, (g) => {
    const X = r => w * (.5 + r / 90), Y = e => h * (1 - (e + 10) / 45), H0 = 3;
    let gr = g.createLinearGradient(0, 0, 0, Y(H0));
    gr.addColorStop(0, D('#4a3f9a')); gr.addColorStop(.45, D('#c8559a')); gr.addColorStop(.8, D('#ff9a52')); gr.addColorStop(1, D('#ffd486'));
    g.fillStyle = gr; g.fillRect(0, 0, w, Y(H0));
    g.fillStyle = D('#ffe9b0'); g.beginPath(); g.arc(X(8), Y(H0 + 5), 70, 0, 6.29); g.fill();
    for (const [r, e, k] of [[-30, 17, 1.2], [20, 21, 1], [-8, 12, .8], [38, 14, 1.4]]) { g.fillStyle = D('#ff9ac8'); g.globalAlpha = .6; g.beginPath(); g.ellipse(X(r), Y(e), 120 * k, 18 * k, 0, 0, 6.29); g.fill(); }
    g.globalAlpha = 1;
    gr = g.createLinearGradient(0, Y(H0), 0, h); gr.addColorStop(0, D('#ff9a62')); gr.addColorStop(.35, D('#c8508a')); gr.addColorStop(1, D('#2a3a9a')); g.fillStyle = gr; g.fillRect(0, Y(H0), w, h);
    g.fillStyle = D('#ffe0a0'); g.globalAlpha = .55; for (let i = 0; i < 40; i++) { g.fillRect(X(8) - 90 + R() * 180, Y(H0) + 10 + i * 10, 20 + R() * 90, 4); } g.globalAlpha = 1;
    g.lineWidth = 4; g.strokeStyle = 'rgba(30,18,60,.85)';
    for (let x = 0; x < w; x += 34) { const bh = 40 + R() * R() * 330 * (x > 200 && x < 900 ? 1.5 : .7), bw = 40 + R() * 40; g.fillStyle = D(R() < .5 ? '#5a3a7a' : '#6a4a8a'); g.fillRect(x, Y(H0) - bh, bw, bh + 6); g.strokeRect(x, Y(H0) - bh, bw, bh + 6);
      g.fillStyle = D('#ffd890'); for (let k = 0; k < bh / 26; k++) if (R() < .6) g.fillRect(x + 8 + R() * (bw - 20), Y(H0) - bh + 10 + k * 26, 7, 9); }
    for (const [r, hh] of [[-34, 8], [-40, 6], [34, 7]]) { const x = X(r); g.strokeStyle = D('#2a1a46'); g.lineWidth = 14; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 30, Y(H0 + hh * .5), x + 10, Y(H0 + hh * 2.4)); g.stroke(); g.fillStyle = D('#2a1a46');
      for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6; g.beginPath(); g.moveTo(x + 10, Y(H0 + hh * 2.4)); g.quadraticCurveTo(x + 10 + Math.cos(a) * 90, Y(H0 + hh * 2.4) + Math.sin(a) * 70 - 30, x + 10 + Math.cos(a) * 170, Y(H0 + hh * 2.4) + Math.sin(a) * 40 + 70); g.lineWidth = 12; g.stroke(); } }
  });
}
function skylineTex(w = 2048, h = 512, tones = ['#3a2a66', '#4a3a7a'], glowC = '#ff6aa8', lit = '#ffd890', seed = 8, top = '#17133a') {
  const R = rng(seed);
  return canvasTex(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D(top)); gr.addColorStop(.45, D(glowC === '#b8ccff' ? '#6a82d8' : '#4a2f7a')); gr.addColorStop(1, D(glowC)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = D('#ffffff'); g.globalAlpha = .3 + R() * .6; g.fillRect(R() * w, R() * h * .45, 2, 2); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(20,14,50,.9)'; g.lineWidth = 3;
    for (let x = -10; x < w; x += 30) { const bh = 70 + R() * R() * 300, bw = 36 + R() * 44; g.fillStyle = D(tones[(R() * 2) | 0]); g.fillRect(x, h - bh, bw, bh); g.strokeRect(x, h - bh, bw, bh);
      g.fillStyle = D(lit); for (let k = 0; k < bh / 22; k++) for (let j = 0; j < bw / 16; j++) if (R() < .35) g.fillRect(x + 5 + j * 14, h - bh + 8 + k * 22, 6, 9); }
  });
}
// ---------------------------------------------------------------- LAB (x = 0)
const LAB_WIN = [1.2, 1.0, 3.9, 2.75];
function buildLab(scene) {
  const g = new THREE.Group(); scene.add(g);
  room(g, { w: 9, d: 7, h: 3.4,
    floor: painted(stoneTex({ base: '#cfdbe0', seam: '#8fa4b2', bw: 128, bh: 128, rep: [5, 4], seed: 3 })),
    left: painted(stoneTex({ base: '#c9dfe6', seam: '#8fb0bc', bw: 64, bh: 32, rep: [3, 2], seed: 4 })),
    right: painted(stoneTex({ base: '#c9dfe6', seam: '#8fb0bc', bw: 64, bh: 32, rep: [3, 2], seed: 5 })),
    ceil: flat('#d8e4ea') });
  const bw = holedWall(9, 3.4, LAB_WIN, painted(stoneTex({ base: '#d2e4ea', seam: '#8fb0bc', bw: 64, bh: 32, rep: [1 / 2.2, 1 / 1.6], seed: 6 })));
  bw.position.set(0, 0, -3.5); bw.castShadow = true; g.add(bw);
  const wc = (LAB_WIN[0] + LAB_WIN[2]) / 2, wy = (LAB_WIN[1] + LAB_WIN[3]) / 2;
  const out = plane(g, LAB_WIN[2] - LAB_WIN[0] + .3, LAB_WIN[3] - LAB_WIN[1] + .3, vistaMat(miamiPano(), { yaw: Math.atan2(wc - .5, -3.6 - 1.5), az: Math.PI / 2, el: [-10 * DEG, 35 * DEG], gain: 1.15 }), wc, wy, -3.6);
  const fr = flat('#e8eef0'), gl = LAB_WIN;
  box(g, gl[2] - gl[0] + .24, .12, .3, fr, wc, gl[3] + .04, -3.42); box(g, gl[2] - gl[0] + .24, .12, .3, fr, wc, gl[1] - .04, -3.42);
  for (const x of [gl[0], gl[2]]) box(g, .12, gl[3] - gl[1], .3, fr, x + (x < wc ? -.04 : .04), wy, -3.42);
  box(g, .06, gl[3] - gl[1], .06, flat('#7a8c98'), wc, wy, -3.46);
  // bench, microscope, donut box, monitor
  const wood = painted(woodTex({ base: '#c9ae86', rep: [1, 1], seed: 8 })), steel = flat('#aebcc6'), dark = flat('#3a4656');
  box(g, 4.4, .9, .8, steel, -1.7, .45, -3.05); box(g, 4.5, .06, .9, wood, -1.7, .92, -3.05);
  cyl(g, .08, .1, .32, dark, -2.6, 1.1, -3.0); box(g, .09, .3, .09, dark, -2.6, 1.25, -3.0); box(g, .16, .1, .26, flat('#9aa8b4'), -2.6, 1.4, -2.95);
  box(g, .5, .32, .04, flat('#2a3440'), -1.2, 1.25, -3.2); box(g, .52, .34, .02, HDR_BASIC('#5ac8e8'), -1.2, 1.25, -3.17);
  box(g, .34, .1, .26, flat('#f4a6c0'), -.3, .99, -2.95);                            // the donut box on the bench
  // bloodstain-pattern board: white board, red strings from one point, red dots
  const board = canvasTex(1024, 700, (c, w, h) => {
    c.fillStyle = '#f3f6f6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5a6a76'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
    c.strokeStyle = '#c8202e'; c.lineWidth = 5; const R = rng(9); for (let k = 0; k < 13; k++) { const a = -2.9 + k * .22; c.beginPath(); c.moveTo(210, 420); c.lineTo(210 + Math.cos(a) * 760, 420 + Math.sin(a) * 760); c.stroke(); }
    c.fillStyle = '#c8202e'; for (let k = 0; k < 60; k++) { const a = -3 + R() * 1.4, r = 80 + R() * 600; c.beginPath(); c.ellipse(210 + Math.cos(a) * r, 420 + Math.sin(a) * r, 5 + R() * 9, 4 + R() * 5, a, 0, 6.29); c.fill(); }
    c.fillStyle = '#c8202e'; c.beginPath(); c.arc(210, 420, 24, 0, 6.29); c.fill(); c.fillStyle = '#2a3a4a'; c.font = '700 50px Inter, sans-serif'; c.fillText('A – 12', 760, 90); c.font = '700 34px Inter'; c.fillText('угол 38°', 780, 140);
  });
  plane(g, 2.6, 1.78, new THREE.MeshBasicMaterial({ map: board }), -2.75, 1.95, -3.47); box(g, 2.7, .05, .05, steel, -2.75, 1.05, -3.44);
  // window-side shelf and a wall clock on the right
  box(g, 1.8, .06, .3, wood, 3.9, 1.7, -2.2); plane(g, .6, .6, new THREE.MeshBasicMaterial({ color: HDR_C(.9, .95, 1) }), 4.48, 2.3, 0, -Math.PI / 2);
  // more detail: a second bench with glassware, evidence boxes, photos on a cork board, a door, a coat stand
  box(g, 3.2, .85, .7, steel, 2.6, .43, -.2, Math.PI / 2); box(g, .75, .06, 3.3, wood, 2.6, .88, -.2);
  for (const [z, c] of [[-1.1, '#8fd8e8'], [-.4, '#f2c85a'], [.3, '#e8708a'], [1.0, '#8fe8b0']]) { cyl(g, .07, .09, .22, flat(c), 2.6, 1.02, z); cyl(g, .025, .025, .12, flat(c), 2.6, 1.18, z); }
  for (const [x, z, w] of [[-3.6, 1.8, .6], [-3.0, 2.2, .5], [3.7, 1.9, .55]]) box(g, w, .4, .4, flat('#c9b48a'), x, .2, z);
  box(g, 1.3, .9, .04, flat('#b8885a'), .2, 2.05, -3.45); const R2 = rng(7); for (let k = 0; k < 7; k++) box(g, .22, .28, .02, flat(['#f2ead8', '#d8e8f2', '#f2d8d8'][k % 3]), -.25 + (k % 4) * .3, 1.82 + Math.floor(k / 4) * .38, -3.42, (R2() - .5) * .3);
  box(g, 1.1, 2.2, .08, flat('#6a7e8c'), -4.46, 1.1, -1.4); box(g, .06, .06, .06, flat('#d8c890'), -4.4, 1.1, -1.05);
  cyl(g, .03, .03, 1.7, flat('#3a4656'), 4.1, .85, 2.6); box(g, .5, .04, .04, flat('#3a4656'), 4.1, 1.7, 2.6);
  // fluorescent panels (cool) in the ceiling
  for (const [x, z] of [[-2, -1], [1.8, -1], [-2, 1.8], [1.8, 1.8]]) box(g, 1.6, .05, .35, new THREE.MeshBasicMaterial({ color: HDR_C(1.5, 1.9, 2.0) }), x, 3.38, z);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#c8ecf4', '#6a7e98', 1.9));
  const sun = keySpot('#ffa958', 4.4, [3.2, 2.5, -12], [1.2, .6, -.6], .3, { near: 6, far: 30 }); L.add(sun); L.add(sun.target); dyn.labSun = V(1.2 - 3.2, .6 - 2.5, -.6 + 12).normalize();
  const f1 = new THREE.PointLight('#bfeaff', 5, 9, 1.4); f1.position.set(-1.5, 3, 1); L.add(f1);
  scene.add(L); sets.lab = { g, L }; shadows(g);
  dyn.labBeam = beam(scene, [2.55, 1.9, -3.4], [1.3, .1, -.5], { r0: .6, r1: 1.0, color: '#ffd8a0', strength: .12 });
}
function HDR_C(r, g, b) { return new THREE.Color().setRGB(r, g, b); }
function HDR_BASIC(hex) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(1.5) }); }

// ---------------------------------------------------------------- KILL ROOM (x = 100)
function buildKill(scene) {
  const g = new THREE.Group(); g.position.x = 100; scene.add(g);
  room(g, { w: 6, d: 6, h: 3.2, floor: flat('#3d4c58'), back: flat('#52606c'), left: flat('#46566a'), right: flat('#46566a'), ceil: flat('#1c2430') });
  // sheets of plastic, hung from the ceiling in front of the walls (translucent, slightly crinkled)
  const pl = new THREE.MeshLambertMaterial({ color: '#d5f2ea', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 6; i++) plane(g, 1.05, 3.1, pl, -2.8 + i * 1.12, 1.6, -2.7 + (i % 2) * .05, (i % 3 - 1) * .05);
  for (let i = 0; i < 5; i++) plane(g, 1.05, 3.1, pl, -2.9 + (i % 2) * .05, 1.6, -2.2 + i * 1.1, Math.PI / 2 + (i % 3 - 1) * .04);
  for (let i = 0; i < 5; i++) plane(g, 1.05, 3.1, pl, 2.9 - (i % 2) * .05, 1.6, -2.2 + i * 1.1, -Math.PI / 2 + (i % 3 - 1) * .04);
  const floorPl = new THREE.MeshLambertMaterial({ color: '#9ec8bf', transparent: true, opacity: .28, depthWrite: false }); plane(g, 5.8, 5.8, floorPl, 0, .015, 0, 0, -Math.PI / 2);
  // the table and something under a sheet
  box(g, 2.2, .86, .95, flat('#8a9aa6'), -.6, .43, -1.2); box(g, 2.3, .04, 1.05, flat('#c4e6dc'), -.6, .88, -1.2);
  box(g, 1.5, .28, .5, flat('#bde0d4'), -.6, 1.04, -1.2);
  // the lamp: a cold-green panel above the table
  box(g, 1.2, .05, .5, new THREE.MeshBasicMaterial({ color: HDR_C(1.3, 2.2, 1.9) }), -.6, 2.8, -1.1);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7a92c8', '#2a3550', 1.3));
  const key = keySpot('#c0eee2', 4.0, [2.6, 1.9, 3.0], [-.2, 1.0, -2.0], .65, { near: .8, far: 14, penumbra: .45 }); L.add(key); L.add(key.target);
  const top = new THREE.PointLight('#8affd2', 3, 5, 1.2); top.position.set(-.6, 2.5, -1.0); L.add(top);
  const rim = new THREE.PointLight('#ff5a4a', 3.2, 6, 1.4); rim.position.set(-3, 1.2, -1.5); L.add(rim);
  L.position.x = 100; scene.add(L); sets.kill = { g, L }; shadows(g);
  dyn.killKey = V(102.6, 1.9, 3.0);
}

// ---------------------------------------------------------------- STUDY (x = 200)
function buildStudy(scene) {
  const g = new THREE.Group(); g.position.x = 200; scene.add(g);
  const paper = (b) => painted(stoneTex({ base: b, seam: '#3f6f7a', bw: 256, bh: 256, rep: [3, 1.5], seed: 11 }));
  room(g, { w: 6.4, d: 5.5, h: 2.9, floor: painted(woodTex({ base: '#98683a', rep: [2, 2], seed: 12 })), back: paper('#6e9aa4'), left: paper('#6a96a0'), right: paper('#6a96a0'), ceil: flat('#e6d6c0') });
  // wainscot + picture rail so the wall carries a pattern
  const wains = painted(woodTex({ base: '#6a4428', plank: 128, rep: [3, 1], vertical: true, seed: 13 }));
  plane(g, 6.4, 1.0, wains, 0, .5, -2.73); box(g, 6.4, .08, .12, flat('#c8a060'), 0, 1.03, -2.7); box(g, 6.4, .06, .1, flat('#c8a060'), 0, 2.45, -2.72);
  // a window with the night behind it, and a bookcase
  plane(g, 1.3, 1.4, new THREE.MeshBasicMaterial({ color: HDR_C(.35, .55, 1.15) }), 1.6, 1.7, -2.72); for (const k of [-1, 1]) box(g, .08, 1.5, .12, flat('#c8a060'), 1.6 + k * .7, 1.7, -2.68); box(g, 1.5, .08, .12, flat('#c8a060'), 1.6, 1.7, -2.68); box(g, 1.5, .1, .16, flat('#c8a060'), 1.6, 1.02, -2.66);
  box(g, 1.4, 2.0, .35, painted(woodTex({ base: '#5a3a22', seed: 14 })), -1.9, 1.0, -2.5);
  const R = rng(3); for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) box(g, .1, .32, .22, flat(['#b8323a', '#e0aa3e', '#3d6aa8', '#4a9a6a', '#e8e0d0'][(R() * 5) | 0]), -2.45 + k * .15, .35 + r * .45, -2.3);
  // a desk and the lamp that is the key of this set, in the foreground
  box(g, 1.3, .08, .7, painted(woodTex({ base: '#7a4a26', seed: 15 })), 1.4, .8, 1.2); for (const sx of [-1, 1]) box(g, .08, .8, .6, flat('#5a3a22'), 1.4 + sx * .56, .4, 1.2);
  cyl(g, .12, .14, .04, flat('#2a2630'), 1.4, .86, 1.2); cyl(g, .015, .015, .4, flat('#2a2630'), 1.4, 1.06, 1.2);
  const shade = mk(g, new THREE.CylinderGeometry(.14, .26, .22, 24, 1, true), new THREE.MeshBasicMaterial({ color: HDR_C(1.5, 1.1, .55), side: THREE.DoubleSide }), 1.4, 1.34, 1.2);
  mk(g, new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: HDR_C(4, 3.2, 1.8) }), 1.4, 1.28, 1.2);
  glow(scene, [201.4, 1.3, 1.2], '#ffb45a', .9, .5);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#8aa8e8', '#5a4668', 2.6));
  const lamp = keySpot('#ffc070', 12, [1.5, 1.25, 1.4], [-.4, .9, -2.4], .85, { near: .3, far: 12, penumbra: .5, decay: 1.2 }); L.add(lamp); L.add(lamp.target);
  const fill = new THREE.PointLight('#ffc888', 2.4, 6, 1.4); fill.position.set(1.0, 1.5, 0.6); L.add(fill);
  L.position.x = 200; scene.add(L); sets.study = { g, L }; shadows(g);
  dyn.lampPos = V(201.5, 1.25, 1.4);
}

// ---------------------------------------------------------------- CONTAINER (x = 300)
function buildContainer(scene) {
  const g = new THREE.Group(); g.position.x = 300; scene.add(g);
  const rust = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#b2542c'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = '#8c3e22'; c.fillRect(x, 0, 14, h); c.fillStyle = '#d0724a'; c.fillRect(x + 14, 0, 4, h); }
    const R = rng(4); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(60,24,16,${.1 + R() * .15})`; c.beginPath(); c.ellipse(R() * w, R() * h, 20 + R() * 40, 8 + R() * 16, 0, 0, 6.29); c.fill(); } });
  const wallM = painted(rust); rust.wrapS = rust.wrapT = THREE.RepeatWrapping; rust.repeat.set(3, 1);
  const T = 3.2, Hh = 2.5, Dd = 9.0, z0 = -5.5;
  plane(g, T, Dd, painted(canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4a3434'; c.fillRect(0, 0, w, h); c.fillStyle = '#382626'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 12); })), 0, 0, z0 + Dd / 2, 0, -Math.PI / 2);
  plane(g, Dd, Hh, wallM, -T / 2, Hh / 2, z0 + Dd / 2, Math.PI / 2); plane(g, Dd, Hh, wallM, T / 2, Hh / 2, z0 + Dd / 2, -Math.PI / 2);
  plane(g, T, Dd, flat('#6a3a2a'), 0, Hh, z0 + Dd / 2, 0, Math.PI / 2); plane(g, T, Hh, wallM, 0, Hh / 2, z0);
  // the open end: night, a street lamp, and the pale light that comes in
  plane(g, 14, 7, new THREE.MeshBasicMaterial({ map: skylineTex(1024, 512, ['#4a5aa8', '#5a6ab8'], '#b8ccff', '#e8f0ff', 4, '#2a3a8a'), color: HDR_C(1, 1, 1), side: THREE.DoubleSide }), 0, 2.6, 5.4);
  box(g, .18, 4.2, .18, flat('#3a3a50'), 1.8, 2.1, 4.4); box(g, 1.2, .1, .1, flat('#3a3a50'), 1.3, 4.2, 4.4); box(g, .5, .14, .3, new THREE.MeshBasicMaterial({ color: HDR_C(3, 3.4, 4.2) }), .8, 4.12, 4.4);
  plane(g, 3.2, 2.5, new THREE.MeshBasicMaterial({ color: HDR_C(.5, .62, .92), side: THREE.DoubleSide }), 0, 1.25, 3.45);
  // a stylised dark-red stain on the floor (flat shape, no detail)
  plane(g, 1.1, .8, new THREE.MeshLambertMaterial({ color: '#8a1830' }), -.4, .012, -.3, 0, -Math.PI / 2);
  box(g, .5, .5, .5, flat('#7a5236'), 1.0, .25, -3.4); box(g, .6, .35, .6, flat('#5a3a28'), -1.0, .17, -4.2);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#8aa2e8', '#a8604a', 4.2));
  const door = keySpot('#d8e8ff', 14, [0.4, 1.9, 6.0], [0, .6, -1.6], .6, { near: 1, far: 20, penumbra: .5 }); L.add(door); L.add(door.target);
  const warm = new THREE.PointLight('#ff9a58', 2.4, 7, 1.3); warm.position.set(-.8, 1.6, -3); L.add(warm);
  dyn.contBeam = beam(scene, [300.4, 1.9, 3.8], [300.0, .05, -2.2], { r0: .7, r1: 1.3, color: '#cfe0ff', strength: .1 });
  L.position.x = 300; scene.add(L); sets.cont = { g, L }; shadows(g);
  dyn.doorLight = door; dyn.doorPos = V(300.4, 1.9, 6.0);
}

// ---------------------------------------------------------------- ROAD (x = 400)
function buildRoad(scene) {
  const g = new THREE.Group(); g.position.x = 400; scene.add(g);
  plane(g, 60, 30, painted(stoneTex({ base: '#4a4a66', seam: '#32324a', bw: 512, bh: 512, rep: [4, 2], seed: 21 })), 0, 0, 0, 0, -Math.PI / 2);
  for (let x = -28; x < 28; x += 3) box(g, 1.4, .02, .18, flat('#e8e2d2'), x, .012, -.4);
  box(g, 60, .16, 3, flat('#6a6a8a'), 0, .08, -6.5);
  plane(g, 120, 30, new THREE.MeshBasicMaterial({ map: skylineTex(2048, 512, ['#3a2a66', '#4a3a7a'], '#ff6aa8', '#ffd890', 12) }), 0, 14, -26);
  const palm = (x, z, h) => { const tk = flat('#7a5a3a'); const t = cyl(g, .12, .2, h, tk, x, h / 2, z, 8); t.rotation.z = .06; const lf = flat('#2a7a4a'); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; const l = mk(g, new THREE.SphereGeometry(.5, 8, 6), lf, x + Math.cos(a) * .5, h - .1, z + Math.sin(a) * .5); l.scale.set(1.5, .14, .4); l.rotation.y = -a; l.rotation.z = -.35; l.userData.noShadow = true; } };
  for (const x of [-9, -3, 4, 11, 17]) palm(x, -7.5, 5 + (x % 3) * .3);
  const sodium = new THREE.MeshBasicMaterial({ color: HDR_C(3.2, 2.0, .7) });
  for (const x of [-7, 3, 13]) { cyl(g, .06, .08, 4.6, flat('#4a4a60'), x, 2.3, -5.2, 8); box(g, .9, .09, .09, flat('#4a4a60'), x + .4, 4.6, -5.2); box(g, .4, .1, .22, sodium, x + .8, 4.52, -5.2); glow(scene, [400 + x + .8, 4.45, -5.2], '#ffb45a', 2.2, .7); }
  // the refrigerated truck: a white box with a blue band and a snowflake; drives along x, then stands with its back to us
  const T = new THREE.Group(); g.add(T); dyn.truck = T;
  const logo = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#c4d2e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f80d8'; c.fillRect(0, h * .72, w, h * .14); c.strokeStyle = '#2f80d8'; c.lineWidth = 12; c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; c.beginPath(); c.moveTo(w / 2 - Math.cos(a) * 70, h * .36 - Math.sin(a) * 70); c.lineTo(w / 2 + Math.cos(a) * 70, h * .36 + Math.sin(a) * 70); c.stroke(); }
    c.fillStyle = '#d02a2a'; c.fillRect(0, h * .9, w, h * .03); });
  const side = painted(logo);
  box(T, 2.3, 2.5, 5.0, side, 0, 1.9, -2.4); box(T, 2.2, 1.7, 1.5, flat('#e8eef4'), 0, 1.4, .8); box(T, 1.6, .8, .06, flat('#7aa8d0'), 0, 1.9, 1.58);
  for (const sx of [-1, 1]) { cyl(T, .5, .5, .3, flat('#2a2a36'), sx * 1.05, .5, -3.4, 16).rotation.z = Math.PI / 2; cyl(T, .5, .5, .3, flat('#2a2a36'), sx * 1.05, .5, .6, 16).rotation.z = Math.PI / 2; }
  for (const sx of [-1, 1]) { box(T, .34, .2, .06, new THREE.MeshBasicMaterial({ color: HDR_C(4, 3.6, 2.4) }), sx * .7, .95, 1.6); }
  // rear doors (hinged), and the glowing cold inside
  const inside = box(T, 2.1, 2.3, .1, new THREE.MeshBasicMaterial({ color: HDR_C(.16, .38, .62) }), 0, 1.9, -4.9); dyn.inside = inside;
  dyn.doors = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 1.15, 1.9, -4.93); T.add(p); const d = box(p, 1.15, 2.4, .06, side, -s * .575, 0, 0); return { p, s }; });
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7a78d8', '#3a2a66', 1.1));
  const hl = keySpot('#ffd8a0', 3.4, [0, 3.0, 3.0], [0, 1, -3], .9, { near: .5, far: 24, penumbra: .5 }); L.add(hl); L.add(hl.target);
  const st = new THREE.PointLight('#ffb460', 5, 14, 1.3); st.position.set(2, 4.3, -4); L.add(st);
  const ice = new THREE.PointLight('#6ac8ff', 0, 8, 1.2); ice.position.set(0, 1.6, 1.6); L.add(ice); dyn.ice = ice;
  L.position.x = 400; scene.add(L); sets.road = { g, L }; shadows(g);
  dyn.truckLight = hl;
}

// ---------------------------------------------------------------- KITCHEN (x = 500)
const KIT_WIN = [.6, .95, 2.0, 2.25];
function buildKitchen(scene) {
  const g = new THREE.Group(); g.position.x = 500; scene.add(g);
  const wall = painted(stoneTex({ base: '#f2d58a', seam: '#d8b360', bw: 256, bh: 128, rep: [2.5, 1.5], seed: 31 }));
  room(g, { w: 6.4, d: 5.6, h: 3.0, floor: painted(woodTex({ base: '#b88650', rep: [2, 2], seed: 32 })), left: painted(stoneTex({ base: '#f2d58a', seam: '#d8b360', bw: 256, bh: 128, rep: [2.5, 1.5], seed: 33 })), right: wall, ceil: flat('#f4ecdc') });
  const bw = holedWall(6.4, 3.0, [KIT_WIN[0], KIT_WIN[1], KIT_WIN[2], KIT_WIN[3]], painted(stoneTex({ base: '#78b0b8', seam: '#5a949e', bw: 128, bh: 64, rep: [1 / 1.6, 1 / 1.0], seed: 34 }))); bw.position.set(0, 0, -2.8); bw.castShadow = true; g.add(bw);
  const wc = (KIT_WIN[0] + KIT_WIN[2]) / 2, wy = (KIT_WIN[1] + KIT_WIN[3]) / 2;
  plane(g, KIT_WIN[2] - KIT_WIN[0] + .3, KIT_WIN[3] - KIT_WIN[1] + .3, new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#4a9ae8')); gr.addColorStop(1, D('#c8ecff')); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = D('#3aa05a'); c.fillRect(0, h * .7, w, h * .3); c.fillStyle = D('#ffffff'); c.beginPath(); c.ellipse(80, 80, 50, 18, 0, 0, 6.29); c.ellipse(190, 60, 40, 14, 0, 0, 6.29); c.fill(); }) }), wc, wy, -2.9);
  const fr = flat('#f8f2e4'); box(g, KIT_WIN[2] - KIT_WIN[0] + .2, .1, .2, fr, wc, KIT_WIN[3] + .04, -2.72); box(g, KIT_WIN[2] - KIT_WIN[0] + .3, .08, .34, fr, wc, KIT_WIN[1] - .04, -2.68); for (const x of [KIT_WIN[0], KIT_WIN[2]]) box(g, .1, KIT_WIN[3] - KIT_WIN[1], .2, fr, x, wy, -2.72);
  // the mirror (left of the window), a table with chairs, a fruit bowl
  const frame = flat('#8a5a2a'); box(g, 1.2, 2.3, .08, frame, -1.2, 1.2, -2.74); plane(g, 1.04, 2.14, new THREE.MeshBasicMaterial({ color: new THREE.Color('#c8e4f0').multiplyScalar(1.05) }), -1.2, 1.2, -2.69);
  box(g, 1.6, .06, .9, painted(woodTex({ base: '#7a4a26', seed: 35 })), 2.0, .8, .6); for (const [x, z] of [[1.3, .2], [2.7, .2], [1.3, 1.0], [2.7, 1.0]]) box(g, .06, .8, .06, flat('#5a3a22'), x, .4, z);
  mk(g, new THREE.SphereGeometry(.14, 12, 8), flat('#e8603a'), 1.9, .96, .6); mk(g, new THREE.SphereGeometry(.12, 12, 8), flat('#e8c43a'), 2.1, .94, .62);
  box(g, 1.2, .9, .6, flat('#d8c8a8'), -2.5, .45, -2.2); box(g, 1.3, .05, .65, wallM('#7a5a3a'), -2.5, .92, -2.2);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#d8e8ff', '#a8805a', 2.1));
  const sun = keySpot('#ffd28a', 4.4, [1.8, 2.0, -12], [-.4, .6, 1.4], .28, { near: 6, far: 30 }); L.add(sun); L.add(sun.target);
  const f = new THREE.PointLight('#ffe2b0', 3, 9, 1.3); f.position.set(.4, 2.6, 1.4); L.add(f);
  L.position.x = 500; scene.add(L); sets.kitchen = { g, L }; shadows(g);
  dyn.kitSun = V(-2.2, -1.4, 10.4).normalize();
  dyn.kitBeam = beam(scene, [501.3, 1.7, -2.7], [499.6, .1, 1.0], { r0: .6, r1: .9, color: '#ffe4b0', strength: .11 });
}
function wallM(c) { return flat(c); }

// ---------------------------------------------------------------- RESTAURANT (x = 600)
function buildRestaurant(scene) {
  const g = new THREE.Group(); g.position.x = 600; scene.add(g);
  plane(g, 14, 10, painted(woodTex({ base: '#6a4a3a', plank: 96, rep: [6, 4], seed: 41 })), 0, 0, 0, 0, -Math.PI / 2);
  plane(g, 40, 14, new THREE.MeshBasicMaterial({ map: skylineTex(2048, 512, ['#2a2058', '#3a2c70'], '#ff5a98', '#ffc878', 17) }), 0, 6, -10);
  box(g, 14, .14, .2, flat('#4a3a5a'), 0, 1.1, -4);                                                   // a balustrade
  for (let i = -6; i <= 6; i++) box(g, .08, 1.1, .08, flat('#5a4a6a'), i * 1.05, .55, -4);
  for (const x of [-4, 4]) { cyl(g, .12, .16, 3.4, flat('#4a3a2a'), x, 1.7, -5, 10); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; const l = mk(g, new THREE.SphereGeometry(.5, 8, 6), flat('#2a7a4a'), x + Math.cos(a) * .6, 3.4, -5 + Math.sin(a) * .6); l.scale.set(1.9, .14, .45); l.rotation.y = -a; l.rotation.z = -.4; l.userData.noShadow = true; } }
  box(g, 1.7, .08, 1.0, flat('#e8d8c0'), 0, .8, 0); cyl(g, .06, .08, .8, flat('#4a3a2a'), 0, .4, 0);        // the table with a cloth
  box(g, 1.72, .5, 1.02, flat('#e8d8c0'), 0, .55, 0);
  cyl(g, .05, .05, .12, flat('#f4ecd8'), 0, .9, 0.1, 10); mk(g, new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshBasicMaterial({ color: HDR_C(4.2, 2.8, .9) }), 0, .985, .1);
  glow(scene, [600, 1.0, .1], '#ffb45a', .9, .6);
  // a string of bulbs over the table
  const bulbs = new THREE.MeshBasicMaterial({ color: HDR_C(3.2, 2.4, 1.0) });
  for (let i = -7; i <= 7; i++) { const x = i * .7, y = 3.0 - .35 * Math.cos(i / 7 * 1.4) ; mk(g, new THREE.SphereGeometry(.07, 8, 6), bulbs, x, y, -1.8); if (i % 2 === 0) glow(scene, [600 + x, y, -1.8], '#ffc070', .7, .5); }
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7a78e8', '#3a2c6a', 1.5));
  const c = keySpot('#ffb25a', 14, [0, 1.4, .9], [0, .9, -3.2], .9, { near: .3, far: 14, penumbra: .5, decay: 1.3 }); L.add(c); L.add(c.target);
  const bl = new THREE.PointLight('#ffc888', 3, 9, 1.3); bl.position.set(0, 2.9, -1.8); L.add(bl);
  const cold = new THREE.PointLight('#5aa8ff', 0, 8, 1.2); cold.position.set(1.5, 1.8, 1.5); L.add(cold); dyn.restCold = cold;
  L.position.x = 600; scene.add(L); sets.rest = { g, L }; shadows(g);
  dyn.candle = V(600, 1.0, .1);
}

// ---------------------------------------------------------------- FINALE (x = 700)
function buildFinale(scene) {
  const g = new THREE.Group(); g.position.x = 700; scene.add(g);
  const conc = painted(stoneTex({ base: '#8896a4', seam: '#5a6674', bw: 256, bh: 128, rep: [2.5, 1.5], seed: 51 }));
  room(g, { w: 8, d: 7, h: 3.6, floor: painted(stoneTex({ base: '#6e7a88', seam: '#4a5662', bw: 256, bh: 256, rep: [3, 3], seed: 52 })), back: conc, left: conc, right: conc, ceil: flat('#2a3040') });
  box(g, 2.6, .72, 1.0, painted(woodTex({ base: '#6a4a30', seed: 53 })), .2, .36, -1.2); box(g, 2.7, .05, 1.1, flat('#d8d0c8'), .2, .745, -1.2);   // the table
  for (const x of [-3.1, 3.1]) box(g, .35, 3.6, .35, flat('#7a8896'), x, 1.8, -3.2);                                                      // pillars
  cyl(g, .008, .008, 1.6, flat('#2a2a36'), 0, 2.8, -1.2, 4); mk(g, new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshBasicMaterial({ color: HDR_C(4.5, 4.0, 3.0) }), 0, 2.0, -1.2);
  glow(scene, [700, 2.0, -1.2], '#ffe0a8', 1.1, .55);
  // two coloured pools of light on the floor, the choice
  dyn.poolR = plane(g, 2.4, 2.4, new THREE.MeshBasicMaterial({ map: pool('#ff3a46'), transparent: true, depthWrite: false, opacity: .75 }), -1.15, .02, -.2, 0, -Math.PI / 2);
  dyn.poolB = plane(g, 2.6, 2.0, new THREE.MeshBasicMaterial({ map: pool('#5ab0ff'), transparent: true, depthWrite: false, opacity: .75 }), .3, .76, -1.15, 0, -Math.PI / 2);
  dyn.poolW = plane(g, 3.4, 3.4, new THREE.MeshBasicMaterial({ map: pool('#ffc878'), transparent: true, depthWrite: false, opacity: 0 }), .2, .025, -.9, 0, -Math.PI / 2);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#6a7ab8', '#3a3048', 1.2));
  const key = keySpot('#ffe0a8', 9, [0, 2.9, -1.2], [.2, 0, -.6], 1.0, { near: .5, far: 12, penumbra: .6, decay: .8 }); L.add(key); L.add(key.target); dyn.fKey = key;
  const red = new THREE.PointLight('#ff3a46', 7, 6, 1.3); red.position.set(-1.6, 1.4, .4); L.add(red); dyn.fRed = red;
  const blue = new THREE.PointLight('#5aa8ff', 7, 6, 1.3); blue.position.set(.4, 1.7, -.3); L.add(blue); dyn.fBlue = blue;
  L.position.x = 700; scene.add(L); sets.fin = { g, L }; shadows(g);
  dyn.bulb = V(700, 2.0, -1.2);
}
function pool(hex) { return canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, hex); gr.addColorStop(.5, hex + '88'); gr.addColorStop(1, hex + '00'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }); }

// ---------------------------------------------------------------- CAST
export const LOOK = {
  dex:   { hat: 'hair', hairColor: '#2a1d18', cloth: '#2f86b0', trim: false, pattern: 'stripes', height: 1.76 },
  debra: { hat: 'hair', hairStyle: 'long', hairColor: '#5a3424', cloth: '#c85a3c', height: 1.68, headW: 268, headH: 252 },
  doakes:{ cloth: '#566a3e', height: 1.84, bodyW: 226, headW: 286, headH: 262, buttons: '#2a3320' },
  harry: { hat: 'hair', hairColor: '#b8b4b8', mustache: '#9a969c', cloth: '#8a6a4a', height: 1.8, buttons: '#3a2a1a' },
  kid:   { hat: 'hair', hairColor: '#2a1d18', cloth: '#e0aa3e', height: 1.0, headW: 290, headH: 268 },
  kid2:  { hat: 'hair', hairColor: '#3a2a24', cloth: '#5a7ac0', height: 1.04, headW: 290, headH: 268 },
  rita:  { hat: 'hair', hairStyle: 'long', hairColor: '#e8c068', cloth: '#9fc8e8', height: 1.66, headW: 270 },
  rkid1: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#f08fb4', height: 1.0, headW: 290, headH: 268 },
  rkid2: { hat: 'hair', hairColor: '#4a3a2a', cloth: '#6aba6a', height: 1.1, headW: 290, headH: 268 },
  rudy:  { hat: 'hair', hairColor: '#1f1a18', cloth: '#3a4a78', height: 1.82, bodyW: 196 },
};
const GRADE = { lab: [1, 1, 1.02], kill: [.92, 1.02, 1], study: [1.02, 1, .96], cont: [.96, .96, 1.06], road: [1, .96, 1.06], kitchen: [1.04, 1.0, .94], rest: [1.02, .96, 1.02], fin: [1, .98, 1.02] };
const FACE = { lab: [1, 1, 1], kill: [.9, 1, .96], study: [1, .98, .93], cont: [.86, .92, 1], road: [.94, .92, 1], kitchen: [1, 1, .97], rest: [1, .95, .92], fin: [.94, .95, 1] };
const SETN = ['lab', 'kill', 'study', 'cont', 'road', 'kitchen', 'rest', 'fin'];
const SHADE = { lab: '#dfe6f2', kill: '#c8dcdc', study: '#ecdcd0', cont: '#c0c8ec', road: '#d0c8ee', kitchen: '#efe2d6', rest: '#e8d4d8', fin: '#d0d4ec' };
const WARM = '#ffb45a', COLD = '#9fe8d8';

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const a = A, keys = [];
  const k = (t, pos, look, fov, o = {}) => keys.push({ t, pos, look, fov, creep: .26, ...o });
  const wp = .26, KW = [100.3, 1.25, 3.2], KL = [100.15, 1.3, -1.2];
  // HOOK 0 - 7: the room with the plastic, dark / the lab, bright, and one person staring
  k(0, KW, KL, 54, { creep: .3, drift: .02 });
  k(a('убьёт') + .1, [100.3, 1.25, 2.3], [100.15, 1.3, -1.0], 44, { dur: .9, creep: .3 });
  k(a('А') - .02, [.05, 1.3, 2.3], [.05, 1.45, -1.4], 54, { move: 'whip', dur: wp, creep: .22 });
  k(a('принесёт') + .25, [.05, 1.3, 1.6], [.05, 1.5, -1.0], 42, { dur: .7, creep: .3 });
  // INTRO 7 - 19
  k(a('Знакомьтесь') + .05, [-2.2, 1.45, 1.0], [-.7, 1.25, -2.5], 52, { dur: 1.1, creep: .2 });
  k(a('Декстер') - .1, [-.7, 1.32, .5], [-.72, 1.45, -1.6], 38, { dur: .9, creep: .3 });
  k(a('Эксперт') - .1, [-2.25, 1.3, -.1], [-2.3, 1.5, -3.4], 48, { dur: 1.0, creep: .22 });
  k(a('Днём') - .2, [.9, 1.4, 2.4], [-.5, 1.45, -1.2], 58, { dur: 1.1, creep: .2 });
  k(a('читает') - .4, [-2.6, 1.4, .7], [-2.6, 1.2, -2.8], 46, { dur: 1.0, creep: .3 });
  k(a('ночью', 2) - .05, KW, KL, 54, { move: 'whip', dur: wp, creep: .28 });
  // THE DARK PASSENGER 19.5 - 25.4 (kill room)
  k(a('Тёмным') - .3, [100.3, 1.1, 2.4], [100.3, 1.5, -1.0], 46, { dur: 1.0, creep: .26 });
  k(a('Оно') - .1, [100.2, 1.0, 1.6], [100.3, 1.7, -1.4], 50, { dur: .9, creep: .3 });
  // HARRY 25.5 - 39
  k(a('Приёмный') - .05, [200.15, 1.2, 2.2], [200.15, 1.05, -1.0], 54, { move: 'whip', dur: wp, creep: .22 });
  k(a('понял') - .1, [200.15, .7, 1.4], [200.15, 1.0, -1.2], 52, { dur: 1.0, creep: .25 });
  k(a('вместо') - .2, [200.3, 1.0, .3], [200.0, 1.3, -2.6], 58, { dur: .9, creep: .3 });
  k(a('правила') - .2, [200.15, 1.15, 1.7], [200.15, 1.1, -1.0], 50, { dur: .9, creep: .24 });
  k(a('Кодекс') - .2, [200.15, 1.05, .9], [200.15, 1.1, -1.0], 50, { dur: 1.0, creep: .3 });
  // THE SLIDES 39 - 49 (lab bench)
  k(a('После') - .1, [-1.6, 1.3, -.7], [-1.3, 1.2, -3.0], 36, { move: 'whip', dur: wp, creep: .24 });
  k(a('открытки') - .3, [-1.2, 1.35, -1.0], [-1.3, 1.2, -3.0], 30, { dur: 1.2, creep: .3 });
  // CHILDHOOD 49 - 60
  k(a('началось') - .1, [300.0, .8, -3.6], [300.0, 1.0, .8], 46, { move: 'whip', dur: wp, creep: .2, drift: .02 });
  k(a('увидел') - .15, [300.0, .9, -2.6], [300.0, .95, -.6], 36, { dur: 1.0, creep: .32, drift: 0 });
  // MIRROR / FAMILY 60 - 76
  k(a('остальном') - .1, [499.4, 1.35, 1.5], [499.1, 1.3, -2.0], 50, { move: 'whip', dur: wp, creep: .18, drift: .03 });
  k(a('Ритой') - .25, [500.7, 1.3, 2.2], [500.85, 1.2, -1.6], 58, { move: 'cut', creep: .2 });
  k(a('улыбается') - .1, [500.2, 1.35, .9], [500.0, 1.4, -1.2], 40, { dur: 1.0, creep: .28 });
  k(a('чувствовать') - .05, [499.5, 1.35, 1.3], [499.2, 1.3, -2.0], 46, { move: 'cut', creep: .26, drift: .02 });
  k(a('копирует') - .3, [499.1, 1.3, -.5], [498.9, 1.3, -2.5], 32, { dur: 1.2, creep: .3 });
  // ROAD 75.7 - 91
  k(a('Но', 2) - .1, [399.2, 1.3, 6.0], [401.2, 1.7, -.2], 54, { move: 'whip', dur: wp, creep: .22 });
  k(a('безупречно') - .6, [400.6, 1.3, 7.4], [400.0, 1.5, -.8], 50, { move: 'cut', creep: .12 });
  k(a('безупречно') + .9, [400.3, 1.35, 5.6], [400.0, 1.6, -1.2], 46, { dur: 1.4, creep: .32 });
  k(a('играет', 2) - .3, [403.2, 1.25, 4.6], [401.6, 1.35, .6], 46, { dur: 1.0, creep: .26 });
  // DOAKES / DEBRA 91 - 107
  k(a('Сержант') - .1, [-.55, 1.35, 1.9], [-2.3, 1.4, -1.0], 50, { move: 'whip', dur: wp, creep: .22 });
  k(a('следит') - .4, [-1.5, 1.45, .9], [-3.1, 1.55, -1.6], 40, { dur: 1.4, creep: .3 });
  k(a('Единственный') - .2, [-2.0, 1.5, -.2], [-3.5, 1.55, -2.0], 34, { dur: 1.0, creep: .3 });
  k(a('Дебра') - .15, [600.0, 1.3, 2.7], [600.0, 1.25, -.8], 44, { move: 'whip', dur: wp, creep: .2 });
  // TWIST 107 - 124.5
  k(a('Руди', 2) - .3, [600.4, 1.35, 1.9], [600.7, 1.45, -.8], 36, { dur: 1.1, creep: .3 });
  k(a('брат') - .15, [600.0, 1.35, 1.5], [600.0, 1.4, -2.0], 50, { move: 'cut', creep: .22 });
  k(a('мальчик') - .15, [300.03, .8, -3.4], [300.03, 1.0, .6], 44, { move: 'whip', dur: wp, creep: .22, drift: 0 });
  k(a('помнит') - .2, [300.03, .9, -2.9], [300.03, 1.0, -.2], 40, { dur: 1.1, creep: .25, drift: 0 });
  k(a('хочет', 2) - .2, [300.03, .95, -2.2], [300.03, 1.0, -.2], 34, { dur: 1.0, creep: .3, drift: 0 });
  // FINALE 124.9 - 139
  k(a('финале') - .05, [700.2, 1.5, 3.8], [700.2, 1.0, -1.2], 62, { move: 'whip', dur: wp, creep: .18 });
  k(a('убить', 2) - .3, [700.3, 1.4, 2.6], [700.2, 1.2, -1.2], 54, { dur: 1.2, creep: .24 });
  k(a('выбирает') - .25, [700.5, 1.4, 2.0], [700.7, 1.3, -1.0], 50, { dur: .9, creep: .3 });
  k(a('Впервые') - .2, [700.3, 1.3, 1.9], [700.5, 1.1, -1.1], 52, { dur: 1.2, creep: .24 });
  // AFTERMATH 139 - 150.5
  k(a('Дебра', 2) - .1, [-.4, 1.3, 1.8], [.1, 1.4, -1.3], 52, { move: 'whip', dur: wp, creep: .2 });
  k(a('пончики', 3) - .6, [.3, 1.3, 1.2], [.0, 1.45, -1.0], 40, { dur: 1.0, creep: .28 });
  k(a('рядом') - .1, [-1.0, 1.35, 1.2], [-3.9, 1.55, -1.4], 46, { dur: 1.6, creep: .3 });
  // THE QUESTION 150.8 - end
  k(a('вопрос') - .25, [700.1, 1.5, 4.3], [700.1, 1.05, -.8], 66, { move: 'whip', dur: wp, creep: .12, drift: 0 });
  k(a('Ты') - .1, [700.1, 1.45, 4.1], [700.1, 1.05, -.8], 64, { dur: 1.4, creep: .1, drift: 0 });
  k(a('Кого', 2) - .2, [700.1, 1.45, 3.9], [700.1, 1.05, -.8], 62, { dur: 1.0, creep: .1, drift: 0 });
  keys.sort((p, q) => p.t - q.t);
  keys.forEach((kk, i) => { if (i && kk.move !== 'cut' && kk.t - (kk.dur ?? 1) < keys[i - 1].t - .001) console.warn('KEY OVERLAP at', kk.t.toFixed(2), 'dur', kk.dur, 'prev', keys[i - 1].t.toFixed(2)); });
  const cp = new CamPath(keys, { fps: FPS });
  for (const [w, n] of [['убьёт', 1], ['Оно', 1], ['вместо', 1], ['безупречно', 1], ['выбирает', 1], ['поворот', 1], ['Кого', 2]]) cp.kick(a(w, n) + .04, .9);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const wt = wordTimes(ctx.words); A = wt.start; Z = wt.end; W = A;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.8) * FPS) / FPS;     // the question stays on screen after the last word
  const { scene } = ctx;
  scene.background = new THREE.Color('#14142c');
  buildLab(scene); buildKill(scene); buildStudy(scene); buildContainer(scene); buildRoad(scene); buildKitchen(scene); buildRestaurant(scene); buildFinale(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.dexM = new Toon(LOOK.dex, scene);       // the reflection in the mirror
  cast.pass = new Toon(LOOK.dex, scene);       // the Dark Passenger: Dexter's own shape, black, with glowing eyes
  dyn.eyes = [glow(scene, [0, -9, 0], '#a8ffd8', .3, 1), glow(scene, [0, -9, 0], '#a8ffd8', .3, 1)];
  dyn.cam = cameraPath();
  smokes.mist = new Smoke(scene, { color: '#d8f0ff', maxPoints: 1500, H: ctx.H });
  smokes.mist.wisps.push({ n: 120, size: .55, alpha: .22, speed: .16, on: t => t >= A('безупречно') && t < A('Сержант') - 1, fade: t => ramp(t, A('безупречно') + .1, A('безупречно') + .9),
    path: (u, t, i) => { const s = (i % 2 ? 1 : -1); return [400 + s * (.2 + u * 1.2) + Math.sin(u * 7 + i) * .2, .3 + u * .9 + Math.sin(i) * .15, .3 + u * 3.4 + Math.cos(u * 5 + t) * .15]; } });
  smokes.motes = new Smoke(scene, { color: '#fff0d0', maxPoints: 500, H: ctx.H, additive: true, near: 2.6 });
  const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const motes = (n, c, sz, on) => smokes.motes.wisps.push({ n, size: .008, alpha: .5, speed: .05, on, path: (u, t, i) => [c[0] + (hash(i, 1) - .5) * sz[0] + Math.sin(t * .5 + i) * .06, c[1] + (hash(i, 2) - .5) * sz[1] + (u - .5) * .5, c[2] + (hash(i, 3) - .5) * sz[2] + Math.cos(t * .4 + i * 2) * .06] });
  motes(120, [1.4, 1.6, -1], [3, 2, 3], t => (t >= A('А') - .1 && t < A('ночью', 2)) || (t >= A('После') && t < A('началось')) || t >= A('Дебра', 2));
  motes(90, [200.3, 1.2, -.4], [3, 2, 3], t => t >= A('Приёмный') && t < A('После'));
  motes(90, [500.2, 1.4, 0], [3, 2, 4], t => t >= A('остальном') && t < A('Но', 2));
  // ---- sound cues
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  const whips = [A('А') - .02, A('ночью', 2) - .05, A('Приёмный') - .05, A('После') - .1, A('началось') - .1, A('остальном') - .1, A('Но', 2) - .1, A('Сержант') - .1, A('Дебра') - .15, A('мальчик') - .15, A('финале') - .05, A('Дебра', 2) - .1, A('вопрос') - .25];
  whips.forEach(t => cue(t - .12, 'whoosh'));
  for (const [w, n] of [['убьёт', 1], ['Оно', 1], ['вместо', 1], ['безупречно', 1], ['выбирает', 1], ['поворот', 1], ['Кого', 2]]) cue(A(w, n) + .04, 'boom');
  cue(0, 'heart', { dur: A('А') }); cue(A('Оно'), 'heart', { dur: 4 }); cue(A('помнит') - .5, 'heart', { dur: 3 }); cue(A('замолчало') - .2, 'heart', { dur: 3.2 }); cue(A('вопрос'), 'heart', { dur: 14 });
  for (const w of ['Декстер', 'Кодекс', 'попадись', 'заслужил', 'коллекция', 'Газеты', 'брат']) cue(A(w) + .1, 'stab');
  cue(A('Пиши') + .1, 'stab'); cue(A('сестра', 3), 'stab'); cue(A('брат', 3), 'stab');
  cue(A('поворот') - .3, 'rise', { dur: .9 }); cue(A('безупречно') + .1, 'wind', { dur: 3.6 }); cue(DUR - 2.4, 'shimmer');
  [[0, 'tense'], [A('Знакомьтесь'), 'dark'], [A('Внутри'), 'tense'], [A('Приёмный'), 'dark'], [A('началось'), 'quiet'], [A('остальном'), 'warm'], [A('чувствовать'), 'dark'], [A('Но', 2), 'tense'], [A('Сержант'), 'dark'],
    [A('поворот'), 'tense'], [A('мальчик'), 'quiet'], [A('финале'), 'tense'], [A('Впервые'), 'warm'], [A('рядом'), 'tense'], [A('вопрос'), 'tense']].forEach(([t, m]) => cue(t, 'mood', { mood: m }));
}

// ---------------------------------------------------------------- PER FRAME
const vis = (set, on) => { sets[set].g.visible = on; sets[set].L.visible = on; };
const seq = (t, list, def) => { let v = def; for (const [tt, e] of list) if (t >= tt) v = e; return v; };
export function frame(t, ctx) {
  const { cam } = ctx, a = A;
  const cp = dyn.cam.apply(cam, t);
  const where = SETN[Math.round(cam.position.x / 100)];
  for (const s of Object.keys(sets)) vis(s, s === where);
  dyn.labBeam.visible = where === 'lab'; dyn.kitBeam.visible = where === 'kitchen'; dyn.contBeam.visible = where === 'cont';
  const tint = FACE[where].map((v, i) => v / GRADE[where][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide(); dyn.eyes.forEach(e => { e.visible = false; });
  const base = { lit: 1, shade: SHADE[where] };
  const rimW = { color: WARM, a: .4 }, rimC = { color: COLD, a: .4 };
  const at = (c, x, y, z, s = 1, pitch = 0) => { c.show(); c.place(x, y, z, cam, tint, s, pitch); };
  const poll = t >= a('вопрос') - .4;

  // ================= LAB =================
  if (where === 'lab') {
    const hook = t < a('Знакомьтесь');
    const slides = t >= a('После') - .1 && t < a('началось');
    const crowd = (t >= a('Днём') - .2 && t < a('читает') - .4);
    const scope = t >= a('читает') - .4 && t < a('ночью', 2);
    const pointing = t >= a('Эксперт') && t < a('Днём') - .2;
    const watched = t >= a('Сержант') - .3 && t < a('Дебра');
    const endCrowd = t >= a('Дебра', 2) - .3;
    let dx = [0, 0, -1.2];
    if (t >= a('Знакомьтесь') && t < a('Эксперт') - .1) dx = [-.7, 0, -1.7];
    else if (pointing || (t >= a('Эксперт') - .1 && t < a('Днём') - .2)) dx = [-2.3, 0, -2.7];
    else if (crowd) dx = [-.8, 0, -1.4];
    else if (scope) dx = [-2.6, 0, -2.35];
    else if (slides) dx = [-1.3, 0, -2.3];
    else if (watched) dx = [-1.15, 0, .15];
    else if (endCrowd) dx = t >= a('пончики', 3) - 1.2 ? [-.05, 0, -1.2] : [-.2, 0, -1.2];
    const donut = hook || endCrowd;
    at(cast.dex, ...dx, 1, scope ? .22 : 0);
    cast.dex.draw({ ...base, expr: watched ? 'smile' : scope ? 'focused' : slides ? 'smug' : pointing ? 'focused' : 'smile', look: watched ? -.85 : pointing ? -.4 : scope ? -.2 : .25, lookY: scope ? .7 : 0, blink: bl(1, a('Декстер'), a('Эксперт')),
      brow: t > a('принесёт') - .3 && t < a('принесёт') + 1 ? .5 : 0,
      armR: pointing ? [150, -20] : donut && !slides ? [58, 52] : [14, 8], propR: donut && !pointing && !slides ? 'donuts' : null, armL: [14, 8], rim: rimW, shade: SHADE.lab });
    cast.dex.castFrom(dyn.labSun, true);
    if (hook || crowd || endCrowd) {
      at(cast.debra, endCrowd ? -1.2 : -1.05, 0, endCrowd ? -.5 : -.8);
      const hug = endCrowd && t < a('пончики', 3) - 1.3, laugh = endCrowd && t > a('пончики', 3) - 1;
      cast.debra.draw({ ...base, expr: hug ? 'proud' : laugh ? 'laugh' : 'smile', look: .5, blink: bl(2, a('принесёт')), laughMarks: laugh ? .8 : 0,
        armR: hug ? [150, 10] : hook && t > a('принесёт') - .3 ? [70, 40] : [14, 8], armL: [14, 8], rim: rimW, shade: SHADE.lab });
      cast.debra.castFrom(dyn.labSun, true);
      if (!endCrowd || t < a('рядом') + 4) {
        const stare = hook && t > a('принесёт') - .6;
        at(cast.doakes, endCrowd ? -3.6 : 1.1, 0, endCrowd ? -1.9 : -.8);
        cast.doakes.draw({ ...base, expr: (endCrowd && t >= a('рядом') - .6) || stare ? 'angry' : 'focused', look: endCrowd ? .6 : stare ? 0 : -.5, blink: bl(3), armL: [14, 8], armR: [24, 14], lit: 1, rim: rimC, shade: SHADE.lab });
        cast.doakes.castFrom(dyn.labSun, true);
      }
    }
    if (watched) {
      at(cast.doakes, -3.5, 0, -2.0);
      const peer = t > a('следит') - .6;
      cast.doakes.draw({ ...base, expr: 'angry', look: .85, lookY: 0, blink: bl(3, a('следит')), armL: [14, 8], armR: peer ? [150 + Math.sin(t * 4) * 6, -30] : [24, 14], rim: rimC, shade: SHADE.lab });
      cast.doakes.castFrom(dyn.labSun, true);
    }
  }
  // ================= KILL ROOM =================
  else if (where === 'kill') {
    at(cast.dex, 100.45, 0, -.5);
    cast.dex.draw({ ...base, expr: seq(t, [[0, 'neutral'], [a('убьёт'), 'focused']], 'focused'), look: -.35, lookY: .1, blink: bl(1, a('убьёт')),
      armR: [140 + Math.sin(t * 3) * 6, -14], armL: [30, 14], rim: { color: '#ff6a58', a: .5 }, shade: SHADE.kill });
    cast.dex.castFrom(dyn.killKey);
    if (t < a('А')) {                                          // hook: two eyes open in the dark, behind him, on "ночью"
      const eo = ramp(t, a('ночью') - .1, a('ночью') + .35) * (1 - ramp(t, a('А') - .3, a('А') - .05));
      dyn.eyes.forEach((e, i) => { e.position.set(99.72 + i * .42, 1.9, -1.3); e.scale.setScalar(.22 + .1 * Math.sin(t * 9)); e.material.opacity = eo; e.visible = eo > .02; });
    }
    const pa = ramp(t, a('Тёмным') - .1, a('Тёмным') + .8);
    if (pa > 0 && t > a('ночью', 2)) {
      const sc = 1.15 + .45 * ramp(t, a('Оно'), a('Оно') + 1.8);
      at(cast.pass, 100.05, 0, -1.0, sc);
      cast.pass.mat.color.setRGB(.05, .04, .09);
      cast.pass.draw({ lit: -1, shade: '#241838', expr: 'angry', look: .3, lookY: 0, blink: 0, armL: [24, 14], armR: [24, 14] });
      dyn.eyes.forEach((e, i) => { const p = cast.pass.toWorld((i ? 1 : -1) * 36 * (.9 + .1 * pa), 212, .08); e.position.copy(p); e.scale.setScalar(.12 + .16 * pa); e.material.opacity = pa; e.visible = true; });
    }
  }
  // ================= STUDY =================
  else if (where === 'study') {
    const gift = t > a('правила') - .2;
    at(cast.harry, 199.75, 0, -1.3);
    cast.harry.draw({ ...base, expr: seq(t, [[0, 'neutral'], [a('понял'), 'worried'], [a('вместо'), 'focused'], [a('правила') - .2, 'proud']], 'neutral'), look: .7, lookY: -.45, blink: bl(2, a('понял'), a('правила')),
      armR: gift ? [140 + Math.sin(t * 2) * 3, 18] : [14, 8], propR: gift ? 'notebook' : null, armL: [14, 8], rim: rimW, shade: SHADE.study, lit: 1 });
    at(cast.kid, 200.55, 0, -.9, 1);
    cast.kid.draw({ ...base, expr: seq(t, [[0, 'neutral'], [a('вместо'), 'surprised'], [a('правила'), 'neutral'], [a('Кодекс'), 'smile']], 'neutral'), look: -.8, lookY: .3, blink: bl(3, a('вместо')), armL: [14, 8], armR: gift ? [60, 40] : [14, 8], lit: -1, rim: rimW, shade: SHADE.study });
    cast.harry.castFrom(dyn.lampPos); cast.kid.castFrom(dyn.lampPos);
  }
  // ================= CONTAINER =================
  else if (where === 'cont') {
    const brian = t >= a('мальчик') - .3;
    const dark = ramp(t, a('замолчало') - .1, a('навсегда') + .1);
    at(cast.kid, brian ? 299.78 : 300.0, 0, -1.2);
    cast.kid.draw({ ...base, expr: brian ? 'worried' : seq(t, [[0, 'worried'], [a('увидел'), 'surprised'], [a('замолчало') - .1, 'neutral']], 'worried'), look: 0, lookY: -.2, lid: dark * .35, blink: bl(1, a('увидел'), a('замолчало')),
      armL: [14, 8], armR: [14, 8], lit: -1, shade: SHADE.cont, rim: { color: '#d0e0ff', a: .5 } });
    cast.kid.castFrom(dyn.doorPos);
    if (brian) { at(cast.kid2, 300.28, 0, -1.2); cast.kid2.draw({ ...base, expr: seq(t, [[0, 'worried'], [a('помнит') - .2, 'focused'], [a('хочет', 2), 'smile']], 'worried'), look: .2, lookY: -.1, blink: bl(2, a('помнит')), armL: [14, 8], armR: [14, 8], lit: -1, shade: SHADE.cont, rim: { color: '#d0e0ff', a: .5 } }); cast.kid2.castFrom(dyn.doorPos); }
  }
  // ================= ROAD =================
  else if (where === 'road') {
    const tr = dyn.truck, rear = t >= a('безупречно') - .8;
    if (!rear) { const u = lin(t, a('Но', 2), a('безупречно') - .8); tr.rotation.y = Math.PI / 2; tr.position.set(-18 + u * 36, 0, -.2); }
    else { tr.rotation.y = Math.PI; tr.position.set(0, 0, -4.9); }
    const open = rear ? ramp(t, a('безупречно') + .15, a('безупречно') + .9) : 0;
    dyn.doors.forEach(d => { d.p.rotation.y = -d.s * open * 1.9; });
    dyn.ice.intensity = open * 1.2; dyn.inside.visible = true;
    if (t >= a('играет', 2) - .5) { at(cast.dex, 401.7, 0, 2.5); cast.dex.draw({ ...base, expr: seq(t, [[0, 'focused'], [a('Декстером') - .2, 'surprised']], 'focused'), look: -.85, lookY: 0, blink: bl(1, a('Декстером')), armL: [14, 8], armR: [14, 8], lit: -1, shade: SHADE.road, rim: { color: '#7ac8ff', a: .5 } }); cast.dex.castFrom(V(400, 1.6, -3.5)); }
  }
  // ================= KITCHEN =================
  else if (where === 'kitchen') {
    const mirror = t < a('Ритой') - .2 || t >= a('чувствовать') - .1;
    if (mirror) {
      const flatE = t >= a('чувствовать') + .2;
      const ex = flatE ? 'neutral' : seq(t, [[0, 'neutral'], [a('остальном') + .5, 'smile'], [a('нормального') - .2, 'grin'], [a('нормального') + .5, 'smug'], [a('Ритой') - .4, 'smile']], 'smile');
      at(cast.dex, 499.9, 0, -1.9);
      cast.dex.draw({ ...base, expr: ex, look: -.9, lookY: 0, blink: bl(1, a('чувствовать')), armL: [14, 8], armR: [14, 8], rim: { color: '#ffe2a0', a: .4 }, shade: SHADE.kitchen });
      cast.dex.castFrom(dyn.kitSun, true);
      at(cast.dexM, 498.8, .1, -2.63, .93);
      const rx = t >= a('копирует') - .4 ? 'smile' : seq(t, [[0, 'neutral'], [a('остальном') + .5, 'smile'], [a('нормального') - .2, 'grin'], [a('нормального') + .5, 'smug'], [a('Ритой') - .4, 'smile'], [a('чувствовать') + .2, 'neutral']], 'smile');
      cast.dexM.draw({ ...base, expr: rx, look: .9, lookY: 0, blink: bl(2, a('копирует')), armL: [14, 8], armR: [14, 8], lit: -1, shade: SHADE.kitchen });
    } else {
      const give = t > a('приносит') - .3, W2 = { color: '#ffe2a0', a: .4 };
      at(cast.dex, 500.0, 0, -1.2);
      cast.dex.draw({ ...base, expr: 'smile', look: .7, blink: bl(1, a('улыбается')), armR: give ? [70, 50] : [14, 8], propR: give ? 'donuts' : null, armL: [14, 8], rim: W2, shade: SHADE.kitchen });
      at(cast.rita, 501.35, 0, -1.9);
      cast.rita.draw({ ...base, expr: seq(t, [[0, 'smile'], [a('приносит') - .2, 'laugh']], 'smile'), look: -.6, laughMarks: give ? .6 : 0, blink: bl(2, a('приносит')), armL: [14, 8], armR: [14, 8], rim: W2, shade: SHADE.kitchen });
      at(cast.rkid1, 502.0, 0, -1.5); cast.rkid1.draw({ ...base, expr: give ? 'laugh' : 'smile', look: -.7, bob: give ? Math.abs(Math.sin(t * 12)) * -14 : 0, armL: [give ? 150 : 14, 8], armR: [14, 8], blink: bl(3), rim: W2, shade: SHADE.kitchen });
      at(cast.rkid2, 501.0, 0, -1.0); cast.rkid2.draw({ ...base, expr: give ? 'grin' : 'smile', look: -.5, bob: give ? Math.abs(Math.sin(t * 11 + 1)) * -14 : 0, armL: [14, 8], armR: [give ? 150 : 14, 8], blink: bl(4), rim: W2, shade: SHADE.kitchen });
      for (const k of ['rita', 'rkid1', 'rkid2']) cast[k].castFrom(dyn.kitSun, true);
    }
  }
  // ================= RESTAURANT =================
  else if (where === 'rest') {
    const reveal = t >= a('Руди', 2) - .3, bro = t >= a('брат') - .2;
    if (!bro) {
      at(cast.debra, 599.4, 0, -.9);
      cast.debra.draw({ ...base, expr: reveal ? 'worried' : 'laugh', look: .7, laughMarks: reveal ? 0 : .7, bob: reveal ? 0 : Math.abs(Math.sin(t * 9)) * -6, blink: bl(1, a('поворот')), armL: [14, 8], armR: [14, 8], rim: rimW, shade: SHADE.rest });
      at(cast.rudy, 600.7, 0, -.9);
      cast.rudy.draw({ ...base, lit: -1, expr: reveal ? 'smug' : 'smile', look: -.7, brow: reveal ? .8 : 0, blink: bl(2, a('Руди', 2)), armL: [14, 8], armR: [14, 8], rim: reveal ? { color: '#6ab0ff', a: .5 } : rimW, shade: reveal ? '#c0c8f0' : SHADE.rest });
      cast.debra.castFrom(dyn.candle); cast.rudy.castFrom(dyn.candle);
    } else {
      at(cast.dex, 599.3, 0, -1.2); cast.dex.draw({ ...base, expr: 'neutral', look: .5, blink: bl(3, a('брат')), armL: [14, 8], armR: [14, 8], rim: rimW, shade: SHADE.rest });
      at(cast.rudy, 600.8, 0, -1.2); cast.rudy.draw({ ...base, lit: -1, expr: 'smug', look: -.5, blink: bl(4), armL: [14, 8], armR: [14, 8], rim: { color: '#6ab0ff', a: .45 }, shade: '#c0c8f0' });
      cast.dex.castFrom(dyn.candle); cast.rudy.castFrom(dyn.candle);
    }
    dyn.restCold.intensity = reveal ? 9 * ramp(t, a('Руди', 2) - .3, a('Руди', 2) + .3) : 0;
  }
  // ================= FINALE (and the question) =================
  else if (where === 'fin') {
    const choose = !poll && t >= a('выбирает'), warm = !poll && t >= a('Впервые') - .15;
    at(cast.debra, 699.0, .79, -1.1, 1, 0); cast.debra.mesh.rotation.z = -Math.PI / 2; cast.debra.shadow.visible = false; cast.debra.caster.visible = false;
    cast.debra.draw({ ...base, expr: poll ? 'worried' : 'neutral', look: 0, blink: poll ? bl(7) : 1, armL: [14, 8], armR: [14, 8], lit: -1, shade: SHADE.fin });
    at(cast.rudy, 699.2, 0, -.2);
    cast.rudy.draw({ ...base, lit: 1, expr: choose ? seq(t, [[0, 'smug'], [a('выбирает') + .6, 'worried']], 'smug') : 'smug', look: .7, lookY: 0, brow: .6, blink: bl(1, a('выбирает')), armL: [14, 8], armR: [14, 8], rim: { color: '#ff5a5a', a: .5 }, shade: '#c8c0e0' });
    cast.rudy.castFrom(dyn.bulb);
    const k = ramp(t, a('выбирает'), a('выбирает') + 1.1);
    at(cast.dex, poll ? 700.95 : choose ? lerpN(701.6, 700.7, k) : 701.6, 0, poll ? .35 : choose ? lerpN(-.1, -.5, k) : -.1);
    cast.dex.draw({ ...base, lit: -1, expr: poll ? 'worried' : warm ? 'smile' : choose ? 'focused' : 'worried', look: poll ? Math.sin(t * .9) * .5 : choose ? .6 - .2 * ramp(t, a('выбирает'), a('выбирает') + 1) : -.5, lookY: 0, blink: bl(2, a('выбирает'), a('Впервые')), armL: [14, 8], armR: [14, 8], rim: { color: warm ? '#ffc878' : '#7ab8ff', a: .5 }, shade: '#c8d0f0' });
    cast.dex.castFrom(dyn.bulb);
    const gone = choose ? ramp(t, a('выбирает'), a('выбирает') + .6) : 0;
    const pulse = .72 + .12 * Math.sin(t * 6);
    dyn.poolR.material.opacity = poll ? pulse * (t > a('брат', 3) - .2 ? 1 : .8) : (1 - gone) * .75; dyn.poolB.material.opacity = poll ? pulse * (t > a('сестра', 3) - .2 && t < a('Или', 2) ? 1 : .8) : (1 - gone) * .75;
    dyn.poolW.material.opacity = warm ? .8 * ramp(t, a('Впервые') - .2, a('Впервые') + .8) : 0;
    const kk = poll ? 1 : 1 - ramp(t, a('выбирает'), a('выбирает') + .8);
    dyn.fRed.intensity = 7 * kk; dyn.fBlue.intensity = 7 * kk;
    dyn.fKey.color.set(warm ? '#ffc878' : '#ffe0a8'); dyn.fKey.intensity = poll ? 3 : warm ? 11 : 6;
  }
  for (const s of Object.values(smokes)) s.update(t);
  // ---- look
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  const pt = (x, y, z) => V(x, y, z);
  let look;
  if (where === 'lab') look = { ...focusOn(pt(0, 1.4, -1.3), 6, 4), sat: 1.2, lift: [.09, .1, .15], bloom: .75, vignette: .2 };
  else if (where === 'kill') look = { ...focusOn(pt(100.4, 1.2, -.3), 7, 3), sat: 1.1, lift: [.07, .12, .13], bloom: .9, vignette: .38 };
  else if (where === 'study') look = { ...focusOn(pt(200.2, 1.0, -1.1), 6, 3), sat: 1.3, lift: [.12, .09, .14], bloom: .85, vignette: .3 };
  else if (where === 'cont') look = { ...focusOn(pt(300, 1.0, -1.2), 7, 3), sat: 1.15, lift: [.13, .09, .14], bloom: 1.1, vignette: .4 };
  else if (where === 'road') look = { ...focusOn(pt(400, 1.4, -.5), 5, 8), sat: 1.35, lift: [.12, .08, .18], bloom: 1.0, vignette: .3 };
  else if (where === 'kitchen') look = { ...focusOn(pt(500, 1.3, -1.4), 6, 3.5), sat: 1.5, lift: [.1, .09, .14], bloom: .7, vignette: .2 };
  else if (where === 'rest') look = { ...focusOn(pt(600, 1.3, -.9), 6, 3), sat: 1.35, lift: [.13, .08, .16], bloom: 1.0, vignette: .35 };
  else look = { ...focusOn(pt(700.2, 1.2, -1), 6, 3.5), sat: 1.2, lift: [.1, .09, .15], bloom: .9, vignette: .36 };
  look.tint = GRADE[where].map(v => v);
  // the hook is dark and nervous: the lamp stutters on "убьёт"
  if (t < a('А') - .05) {
    const strobe = t > a('убьёт') - .15 && t < a('убьёт') + .55 ? (Math.floor(t * 30) % 3 === 0 ? .25 : 1) : 1;
    const open = ramp(t, 0, .5);
    look.tint = look.tint.map(v => v * (.55 + .45 * open) * strobe); look.vignette += .15;
  }
  const dk = t < a('остальном') && t > a('началось') ? ramp(t, a('замолчало') - .1, a('навсегда') + .2) : 0;
  if (where === 'cont') { look.vignette += .35 * dk; look.tint = look.tint.map(v => v * (1 - .55 * dk)); }
  const end = ramp(t, DUR - 1.0, DUR - .05); look.tint = look.tint.map(v => v * (1 - .6 * end));
  look.blur = cp.moving > .15 ? 12 : 0;
  look.flash = t >= a('убьёт') && t < a('убьёт') + 2 / FPS ? .55 : 0;       // the hook's hit
  return look;
}

// ---------------------------------------------------------------- on-screen cards (drawn over the frame)
export function overlay(g, t, ctx) {
  const { W: Wd, H: Hd, cam } = ctx, a = A, s = Wd / 1080;
  const pop = (t0, t1) => { if (t < t0 || t > t1) return null; const k = Math.min(1, (t - t0) / .14), out = Math.min(1, (t1 - t) / .2); return { sc: .86 + .14 * (1 - Math.pow(1 - k, 3)), al: Math.min(k * 1.4, 1) * out }; };
  const label = (txt, y, size, fill, stroke, st, sub, x = .5) => {
    g.save(); g.globalAlpha = st.al; g.translate(Wd * x, Hd * y); g.scale(st.sc, st.sc);
    g.font = `900 ${size * s}px Inter, "Segoe UI Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = stroke; g.lineWidth = size * s * .22; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0);
    if (sub) { g.font = `800 ${size * .42 * s}px Inter, sans-serif`; g.lineWidth = size * s * .09; g.strokeText(sub, 0, size * s * .72); g.fillStyle = '#ffd774'; g.fillText(sub, 0, size * s * .72); }
    g.restore();
  };
  let p;
  if (p = pop(a('Декстер') + .15, a('Эксперт') - .1)) label('ДЕКСТЕР МОРГАН', .2, 92, '#ffffff', '#1a0f1c', p, 'эксперт-криминалист · Майами');
  if (p = pop(a('Тёмным') + .1, a('Оно') - .2)) label('ТЁМНЫЙ ПАССАЖИР', .17, 84, '#c8ffe8', '#0a1a14', p);
  if (p = pop(a('Кодекс') + .05, a('заслужил') + 1.6)) label('КОДЕКС ГАРРИ', .15, 84, '#ffd774', '#1a0f1c', p);
  if (p = pop(a('попадись') - .05, a('заслужил') + 1.6)) label('1 · НЕ ПОПАДИСЬ', .24, 70, '#ffffff', '#1a0f1c', p);
  if (p = pop(a('выбирай') - .05, a('заслужил') + 1.6)) label('2 · ТОЛЬКО ВИНОВНЫЕ', .32, 70, '#ffffff', '#1a0f1c', p);
  if (p = pop(a('Газеты') + .1, a('безупречно') - .5)) label('УБИЙЦА ИЗ', .17, 84, '#ffffff', '#6a1020', p), label('РЕФРИЖЕРАТОРА', .245, 84, '#ffe0e0', '#6a1020', p);
  if (p = pop(a('брат') - .05, a('мальчик') - .1)) label('БРАТЬЯ', .2, 110, '#ffffff', '#1a0f1c', p);
  if (p = pop(a('финале') + .6, a('выбирает') - .1)) label('ВЫБОР', .17, 100, '#ffffff', '#1a0f1c', p);
  // the collection: a tray of glass slides, one red drop more for every kill
  const s0 = a('После') + .3, s1 = a('коллекция') + 1.4;
  if (t > s0 && t < s1) {
    const fade = Math.min(1, (t - s0) / .25, (s1 - t) / .3), n = Math.min(7, Math.floor((t - s0) / (a('открытки') - s0) * 7) + 1);
    g.save(); g.globalAlpha = fade; g.translate(Wd / 2, Hd * .19);
    g.fillStyle = '#5a3a24'; g.strokeStyle = '#1a0f1c'; g.lineWidth = 8 * s; g.beginPath(); g.roundRect(-300 * s, -10 * s, 600 * s, 150 * s, 18 * s); g.fill(); g.stroke();
    for (let i = 0; i < 7; i++) {
      const x = (-258 + i * 86) * s; g.fillStyle = 'rgba(190,225,245,.85)'; g.strokeStyle = '#1a0f1c'; g.lineWidth = 5 * s; g.beginPath(); g.roundRect(x, -64 * s, 56 * s, 150 * s, 8 * s); g.fill(); g.stroke();
      if (i < n) { const k = Math.min(1, (t - s0 - i * ((a('открытки') - s0) / 7)) / .25 + 1); g.fillStyle = '#c8101e'; g.beginPath(); g.ellipse(x + 28 * s, -22 * s, 13 * s * k, 17 * s * k, 0, 0, 6.29); g.fill(); g.stroke(); }
    }
    g.restore();
    label('КОЛЛЕКЦИЯ', .295, 64, '#ffffff', '#1a0f1c', { sc: 1, al: fade });
  }
  // the question: A / B over the two people, and the call to answer in the comments
  if (t >= a('вопрос') - .1) {
    const proj = (x, y, z) => { const v = V(x, y, z).project(cam); return [(v.x * .5 + .5) * Wd, (-v.y * .5 + .5) * Hd]; };
    const pill = (txt, sub, [x, y], c1, c2, hi) => {
      const k = Math.min(1, (t - (a('вопрос') + .6)) / .25), pls = 1 + (hi ? .08 * Math.sin(t * 14) : 0);
      if (k <= 0) return;
      g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.translate(x, y); g.scale(pls * (.8 + .2 * k), pls * (.8 + .2 * k));
      const w = 420 * s, h = 150 * s; g.fillStyle = c1; g.strokeStyle = '#140c1c'; g.lineWidth = 10 * s; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 36 * s); g.fill(); g.stroke();
      g.fillStyle = c2; g.font = `900 ${86 * s}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, -12 * s);
      g.font = `800 ${36 * s}px Inter, sans-serif`; g.fillText(sub, 0, 44 * s); g.restore();
    };
    const hiA = t > a('сестра', 3) - .1 && t < a('Или', 2) - .1, hiB = t > a('брат', 3) - .1;
    const pa = proj(700.2, 1.45, -1.1), pb = proj(699.2, 2.35, -.2);
    pill('А', 'СЕСТРА', [Math.min(Wd * .78, pa[0]), Math.max(Hd * .17, pa[1] - 60 * s)], hiA ? '#7fc4ff' : '#3a78c8', '#ffffff', hiA);
    pill('Б', 'БРАТ', [Math.max(Wd * .22, pb[0]), Math.max(Hd * .17, pb[1] - 90 * s)], hiB ? '#ff7a82' : '#c8323e', '#ffffff', hiB);
    if (t >= a('Пиши') - .1) {
      const k = Math.min(1, (t - a('Пиши') + .1) / .3), bob = 1 + .03 * Math.sin(t * 7);
      g.save(); g.globalAlpha = k; g.translate(Wd / 2, Hd * .855); g.scale(bob, bob);
      g.font = `900 ${60 * s}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = '#140c1c'; g.lineWidth = 15 * s; g.strokeText('ПИШИ В КОММЕНТАРИЯХ:', 0, 0); g.fillStyle = '#ffd774'; g.fillText('ПИШИ В КОММЕНТАРИЯХ:', 0, 0);
      g.font = `900 ${104 * s}px Inter, sans-serif`; g.lineWidth = 20 * s; g.strokeText('А  или  Б ?', 0, 100 * s); g.fillStyle = '#ffffff'; g.fillText('А  или  Б ?', 0, 100 * s); g.restore();
    }
  }
}
