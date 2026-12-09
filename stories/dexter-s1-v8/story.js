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

export const NAME = 'dexter-s1-v8';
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
  dyn.fCord = cyl(g, .008, .008, 1.6, flat('#2a2a36'), 0, 2.8, -1.2, 4); dyn.fBulbMesh = mk(g, new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshBasicMaterial({ color: HDR_C(4.5, 4.0, 3.0) }), 0, 2.0, -1.2);
  dyn.fBulbGlow = glow(scene, [700, 2.0, -1.2], '#ffe0a8', 1.1, .55);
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
  // Dexter: short dark hair, a patterned short-sleeved shirt over a tee, the kind he wears all through season 1
  dex:   { hat: 'hair', hairColor: '#2a1d18', cloth: '#3a8fb8', trim: false, pattern: 'stripes', shirt: '#e8f0f4', height: 1.76 },
  // the kill-room Dexter: the same man in a butcher's apron
  dexK:  { hat: 'hair', hairColor: '#2a1d18', cloth: '#3a8fb8', pattern: 'stripes', apron: true, apronColor: '#bfe8dc', apronAlpha: .5, height: 1.76 },
  // Debra: long dark hair, a leather jacket, her badge on the belt
  debra: { hat: 'hair', hairStyle: 'long', hairColor: '#4a2c20', cloth: '#6a3a2a', clothDark: '#3a1a12', shirt: '#e8e0d8', badge: true, belt: '#2a1a14', height: 1.68, headW: 268, headH: 252 },
  // Doakes: bald, broad, a heavy scowl, a dark short-sleeved uniform shirt and his badge
  doakes:{ cloth: '#3a4a5c', clothDark: '#1a2432', badge: true, belt: '#1a1a22', buttons: '#c8c8d0', browK: 1.5, height: 1.84, bodyW: 242, headW: 290, headH: 262 },
  // Harry: short grey hair, a dark suit jacket, a tie, his badge
  harry: { hat: 'hair', hairColor: '#b8b4b8', cloth: '#35405a', clothDark: '#1a2036', lapel: true, shirt: '#f0f0f4', tie: '#8a2a34', badge: true, height: 1.8 },
  kid:   { hat: 'hair', hairColor: '#2a1d18', cloth: '#e0aa3e', height: 1.0, headW: 290, headH: 268 },
  kid2:  { hat: 'hair', hairColor: '#3a2a24', cloth: '#5a7ac0', height: 1.04, headW: 290, headH: 268 },
  // Rita: shoulder-length light hair
  rita:  { hat: 'hair', hairStyle: 'long', hairColor: '#d8b068', cloth: '#a8c8e8', shirt: '#f4f0e8', height: 1.66, headW: 270 },
  rkid1: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#f08fb4', height: 1.0, headW: 290, headH: 268 },
  rkid2: { hat: 'hair', hairColor: '#4a3a2a', cloth: '#6aba6a', height: 1.1, headW: 290, headH: 268 },
  // Rudy / Brian: neat dark hair, a pale blue shirt and a tie
  rudy:  { hat: 'hair', hairColor: '#1f1a18', cloth: '#5a6a98', clothDark: '#2a3458', lapel: true, shirt: '#f0f0f6', tie: '#2a2a46', height: 1.82, bodyW: 196 },
  waiter: { hat: 'hair', hairColor: '#1a1410', cloth: '#2a2a3a', apron: true, height: 1.74 },
  // the rest of Miami Metro: Masuka (spiky hair, round glasses, lab coat), Batista (moustache, jacket and tie), LaGuerta (long dark hair, red blazer)
  masuka:  { hat: 'hair', hairStyle: 'spike', hairColor: '#1a1410', glasses: '#2a1a2c', cloth: '#f2f4f6', clothDark: '#c4ccd6', pocket: true, height: 1.62, bodyW: 200 },
  batista: { hat: 'hair', hairColor: '#2a1a14', mustache: '#2a1a14', cloth: '#4a5a7a', clothDark: '#2a3454', lapel: true, shirt: '#f0f0f4', tie: '#c8a040', badge: true, height: 1.78 },
  laguerta:{ hat: 'hair', hairStyle: 'long', hairColor: '#2a1a1a', cloth: '#9a2a3a', clothDark: '#5a1020', lapel: true, shirt: '#f4ece8', badge: true, height: 1.66, headW: 268 },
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
  k(a('убийца') + .1, [100.3, 1.25, 2.3], [100.15, 1.3, -1.0], 44, { dur: .9, creep: .3 });
  k(a('А') - .02, [.05, 1.3, 2.3], [.05, 1.45, -1.4], 54, { move: 'whip', dur: wp, creep: .22 });
  k(a('болеть') + .25, [.05, 1.3, 1.6], [.05, 1.5, -1.0], 42, { dur: .7, creep: .3 });
  // INTRO 7 - 19
  k(a('Знакомьтесь') + .05, [-2.2, 1.45, 1.0], [-.7, 1.25, -2.5], 52, { dur: 1.1, creep: .2 });
  k(a('Декстер') - .1, [-.7, 1.32, .5], [-.72, 1.45, -1.6], 38, { dur: .9, creep: .3 });
  k(a('Эксперт') - .1, [-2.25, 1.3, -.1], [-2.3, 1.5, -3.4], 48, { dur: 1.0, creep: .22 });
  k(a('Днём') - .2, [.9, 1.4, 2.4], [-.5, 1.45, -1.2], 58, { dur: 1.1, creep: .2 });
  k(a('читает') - .4, [-2.6, 1.4, .7], [-2.6, 1.2, -2.8], 46, { dur: 1.0, creep: .3 });
  k(a('ночью') - .05, KW, KL, 54, { move: 'whip', dur: wp, creep: .28 });
  // THE DARK PASSENGER 19.5 - 25.4 (kill room)
  k(a('Тёмным') - .3, [100.3, 1.1, 2.4], [100.3, 1.5, -1.0], 46, { dur: 1.0, creep: .26 });
  k(a('Оно') - .1, [100.2, 1.0, 1.6], [100.3, 1.7, -1.4], 50, { dur: .9, creep: .3 });
  // HARRY 25.5 - 39
  k(a('Приёмный') - .05, [200.25, 1.2, 2.4], [200.25, 1.05, -1.0], 60, { move: 'whip', dur: wp, creep: .22 });
  k(a('понял') - .1, [200.25, .75, 1.7], [200.25, 1.0, -1.2], 58, { dur: 1.0, creep: .25 });
  k(a('вместо') - .2, [200.3, 1.0, .3], [200.0, 1.3, -2.6], 58, { dur: .9, creep: .3 });
  k(a('правила') - .2, [200.25, 1.15, 2.0], [200.25, 1.1, -1.0], 56, { dur: .9, creep: .24 });
  k(a('Кодекс') - .2, [200.25, 1.05, 1.3], [200.25, 1.1, -1.0], 54, { dur: 1.0, creep: .3 });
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
  k(a('играет', 2) - .3, [403.4, 1.3, 4.8], [402.0, 1.4, .6], 48, { dur: 1.0, creep: .26 });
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
  k(a('пончики', 2) - .6, [.3, 1.3, 1.2], [.0, 1.45, -1.0], 40, { dur: 1.0, creep: .28 });
  k(a('рядом') - .1, [-1.0, 1.35, 1.2], [-3.9, 1.55, -1.4], 46, { dur: 1.6, creep: .3 });
  // THE QUESTION 150.8 - end
  k(a('вопрос') - .25, [700.1, 1.5, 4.3], [700.1, 1.05, -.8], 66, { move: 'whip', dur: wp, creep: .12, drift: 0 });
  k(a('Ты', 2) - .1, [700.1, 1.45, 4.1], [700.1, 1.05, -.8], 64, { dur: 1.4, creep: .1, drift: 0 });
  k(a('Кого', 2) - .2, [700.1, 1.45, 3.9], [700.1, 1.05, -.8], 62, { dur: 1.0, creep: .1, drift: 0 });
  k(a('Ответишь') - .3, [700.1, 1.4, 3.3], [700.4, 1.15, -.6], 52, { dur: 1.3, creep: .1, drift: 0 });
  k(a('Подпишись') - .4, [700.2, 1.3, 2.9], [700.5, 1.2, -.5], 48, { dur: 1.2, creep: .1, drift: 0 });
  keys.sort((p, q) => p.t - q.t);
  keys.forEach((kk, i) => { if (i && kk.move !== 'cut' && kk.t - (kk.dur ?? 1) < keys[i - 1].t - .001) console.warn('KEY OVERLAP at', kk.t.toFixed(2), 'dur', kk.dur, 'prev', keys[i - 1].t.toFixed(2)); });
  keys.forEach(kk => { kk.drift = 0; if ((kk.fov || 0) >= 44) kk.fov *= .92; });        // no sideways drift; wide shots a little tighter
  const cp = new CamPath(keys, { fps: FPS, drift: 0 });
  for (const [w, n] of [['убийца', 1], ['Оно', 1], ['вместо', 1], ['безупречно', 1], ['выбирает', 1], ['поворот', 1], ['Кого', 2], ['странное', 1], ['вмешивается', 1], ['ухажёра', 1]]) cp.kick(a(w, n) + .04, .9);
  return cp;
}

// ---------------------------------------------------------------- LIFE: animated background detail, set by set
// Everything here moves on its own (fans, birds, rain, police lights, fireworks, drips, steam, swaying light).
// Each animator is a function of t; frame() runs only those of the set the camera is in.
function addLife(scene, ctx) {
  const SN = ['lab', 'kill', 'study', 'cont', 'road', 'kitchen', 'rest', 'fin'];
  dyn.anim = {}; dyn.sprites = {}; SN.forEach(n => { dyn.anim[n] = []; dyn.sprites[n] = []; });
  const OFF = { lab: 0, kill: 100, study: 200, cont: 300, road: 400, kitchen: 500, rest: 600, fin: 700 };
  const G = n => sets[n].g, an = (n, f) => dyn.anim[n].push(f);
  const gl = (n, pos, color, size, strength) => { const s = glow(scene, [pos[0] + OFF[n], pos[1], pos[2]], color, size, strength); dyn.sprites[n].push(s); return s; };
  const fx = new Smoke(scene, { color: '#e6f2ff', maxPoints: 3000, H: ctx.H }); smokes.fx = fx;
  const wisp = (n, o) => fx.wisps.push({ ...o, on: () => dyn.where === n });
  const hdr = (r, g, b, o = {}) => new THREE.MeshBasicMaterial({ color: HDR_C(r, g, b), ...o });
  const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const layer1 = o => { o.layers.set(1); return o; };
  const streakMat = new THREE.MeshBasicMaterial({ color: HDR_C(.7, .9, 1.4), transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
  const rain = (n, g, x0, x1, y0, y1, z0, z1, count, speed) => {          // thin falling streaks in a box
    const bars = Array.from({ length: count }, (_, i) => { const m = layer1(mk(g, new THREE.PlaneGeometry(.006, .13), streakMat, 0, 0, 0)); m.userData = { x: x0 + hash(i, 1) * (x1 - x0), z: z0 + hash(i, 2) * (z1 - z0), ph: hash(i, 3), sp: .8 + hash(i, 4) * .5 }; return m; });
    an(n, t => bars.forEach(m => { const u = (m.userData.ph + t * speed * m.userData.sp) % 1; m.position.set(m.userData.x, y1 - u * (y1 - y0), m.userData.z); m.rotation.z = .08; }));
  };
  const birdTex = canvasTex(64, 32, (c, w, h) => { c.strokeStyle = '#2a1a46'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, 8); c.quadraticCurveTo(w / 4, h * .95, w / 2, h * .5); c.quadraticCurveTo(3 * w / 4, h * .95, w - 6, 8); c.stroke(); });
  const birds = (n, g, cx, y, z, span, k = 3) => {
    const bs = Array.from({ length: k }, () => plane(g, .22, .11, new THREE.MeshBasicMaterial({ map: birdTex, transparent: true, depthWrite: false }), cx, y, z));
    an(n, t => bs.forEach((m, i) => { const u = (t * .06 + i * .31) % 1; m.position.x = cx + span / 2 - u * span; m.position.y = y + .22 * Math.sin(u * 9 + i * 2) + i * .12; m.scale.y = .6 + .5 * Math.abs(Math.sin(t * 11 + i)); }));
  };
  const fan = (n, x, y, z, col = '#cfd8de') => {
    const f = new THREE.Group(); f.position.set(x, y, z); G(n).add(f); box(f, .07, .22, .07, flat('#4a5664'), 0, .11, 0);
    for (let k = 0; k < 4; k++) { const geo = new THREE.BoxGeometry(1.0, .025, .2); geo.translate(.5, 0, 0); mk(f, geo, flat(col), 0, 0, 0, k * Math.PI / 2); }
    an(n, t => { f.rotation.y = t * 5; });
  };
  const clock = (n, size, x, y, z, ry = 0) => {
    const c = document.createElement('canvas'); c.width = c.height = 192; const g2 = c.getContext('2d'); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    plane(G(n), size, size, new THREE.MeshBasicMaterial({ map: tx }), x, y, z, ry); let last = -1;
    an(n, t => {
      const sec = Math.floor(t * 2) / 2; if (sec === last) return; last = sec;
      g2.fillStyle = '#f6f0e2'; g2.strokeStyle = '#2a1a2c'; g2.lineWidth = 10; g2.beginPath(); g2.arc(96, 96, 86, 0, 6.29); g2.fill(); g2.stroke();
      g2.lineWidth = 5; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g2.beginPath(); g2.moveTo(96 + Math.sin(a) * 70, 96 - Math.cos(a) * 70); g2.lineTo(96 + Math.sin(a) * 80, 96 - Math.cos(a) * 80); g2.stroke(); }
      const hand = (a, len, w, col) => { g2.strokeStyle = col; g2.lineWidth = w; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(96, 96); g2.lineTo(96 + Math.sin(a) * len, 96 - Math.cos(a) * len); g2.stroke(); };
      hand((sec / 43200 + .3) * 6.283, 42, 9, '#2a1a2c'); hand((sec / 3600 + .1) * 6.283, 62, 6, '#2a1a2c'); hand(sec / 60 * 6.283, 70, 3, '#c8202e'); tx.needsUpdate = true;
    });
  };
  const sprayTex = canvasTex(128, 128, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, r0 = 16, r1 = 46 + (k % 3) * 12; c.beginPath(); c.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); c.lineTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(64 + Math.cos(a) * (r1 + 6), 64 + Math.sin(a) * (r1 + 6), 3.5, 0, 6.29); c.fill(); } });
  const leaves = (n, g) => { const L = []; g.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.y < .2) L.push([o, o.rotation.z]); }); an(n, t => L.forEach(([o, b]) => { o.rotation.z = b + .07 * Math.sin(t * 1.7 + o.position.x * .7); })); };

  // ======================================================= LAB
  { const g = G('lab'), wc = (LAB_WIN[0] + LAB_WIN[2]) / 2;
    fan('lab', 1.9, 3.15, .3);
    birds('lab', g, wc, 2.25, -3.56, 3.4);
    const cloudTex = canvasTex(256, 64, (c, w, h) => { const gr = c.createRadialGradient(128, 32, 4, 128, 32, 110); gr.addColorStop(0, 'rgba(255,190,205,.95)'); gr.addColorStop(1, 'rgba(255,190,205,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const clouds = [0, 1].map(i => plane(g, 1.6, .4, new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false }), wc, 2.55 + i * .1, -3.58));
    an('lab', t => clouds.forEach((m, i) => { m.position.x = wc - 1.5 + ((t * .02 + i * .5) % 1) * 3; }));
    const lcd = document.createElement('canvas'); lcd.width = 128; lcd.height = 80; const lg = lcd.getContext('2d'); const lt = new THREE.CanvasTexture(lcd); lt.colorSpace = THREE.SRGBColorSpace;
    plane(g, .46, .28, new THREE.MeshBasicMaterial({ map: lt }), -1.2, 1.25, -3.155);
    an('lab', t => { lg.fillStyle = '#0a2a3a'; lg.fillRect(0, 0, 128, 80); lg.fillStyle = '#5ae8c8'; for (let r = 0; r < 9; r++) { const w = 20 + hash(r + Math.floor(t * 2), 5) * 80; lg.fillRect(8, 6 + r * 8, w, 4); } lg.fillStyle = '#ff5a5a'; lg.fillRect(100, 66, 20, 8 * (Math.sin(t * 6) > 0 ? 1 : .3)); lt.needsUpdate = true; });
    clock('lab', .56, 4.46, 2.3, 0, -Math.PI / 2);
    const pan = []; g.traverse(o => { if (o.isMesh && o.position.y > 3.3 && o.material.isMeshBasicMaterial) pan.push([o.material, o.material.color.clone()]); });
    an('lab', t => pan.forEach(([m, c], i) => { const f = i === 0 ? (Math.sin(t * 53) > .5 && Math.sin(t * 3.1) > .6 ? .35 : 1) : 1 - .06 * Math.sin(t * 40 + i); m.color.copy(c).multiplyScalar(f); }));
    wisp('lab', { n: 40, size: .22, alpha: .16, speed: .2, path: (u, t, i) => [2.6 + Math.sin(u * 6 + i) * .08 * u, 1.3 + u * .9, -.4 + (i % 4 - 1.5) * .6 + Math.cos(u * 5 + t) * .05] });
    // a rack of test tubes with LEDs and a hanging inspection lamp that sways a little
    for (let k = 0; k < 6; k++) cyl(g, .02, .02, .16, flat(['#e8708a', '#8fd8e8', '#f2c85a'][k % 3]), -3.45 + k * .07, 1.02, -3.0, 8);
    const led = [0, 1, 2].map(i => box(g, .03, .03, .02, hdr(i === 0 ? 3 : .3, i === 1 ? 3 : .3, .4), -.9 + i * .07, 1.05, -3.18)); an('lab', t => led.forEach((m, i) => { m.visible = Math.sin(t * (3 + i * 1.3) + i) > -.3; }));
    gl('lab', [2.55, 1.9, -3.4], '#ffb060', 1.2, .22); }

  // ======================================================= KILL ROOM
  { const g = G('kill'); const sh = []; g.traverse(o => { if (o.isMesh && o.material.transparent && Math.abs(o.material.opacity - .32) < .01) sh.push([o, o.rotation.z, o.position.x]); });
    an('kill', t => sh.forEach(([o, rz, px], i) => { o.rotation.z = rz + .022 * Math.sin(t * .9 + i * 1.3); o.position.x = px + .02 * Math.sin(t * .7 + i); }));
    // ventilation fan in the back wall
    const vf = new THREE.Group(); vf.position.set(1.7, 2.3, -2.93); g.add(vf); mk(vf, new THREE.TorusGeometry(.32, .035, 8, 24), flat('#3a4656'), 0, 0, 0); mk(vf, new THREE.CircleGeometry(.3, 24), flat('#10161e'), 0, 0, -.01);
    const blades = new THREE.Group(); vf.add(blades); for (let k = 0; k < 4; k++) mk(blades, new THREE.BoxGeometry(.28, .06, .01), flat('#56697a'), Math.cos(k * 1.57) * .14, Math.sin(k * 1.57) * .14, 0, 0, 0, k * 1.57);
    an('kill', t => { blades.rotation.z = -t * 9; });
    // chains and hooks from the ceiling, barrels and crates
    const chains = [[-2.0, -2.0], [2.2, -1.8], [-.6, -2.3]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 3.2, z); g.add(p); mk(p, new THREE.CylinderGeometry(.012, .012, 1.0, 6), flat('#7a8896'), 0, -.5, 0); mk(p, new THREE.TorusGeometry(.07, .015, 6, 12, 4.7), flat('#7a8896'), 0, -1.05, 0, 0, 0, 0); return p; });
    an('kill', t => chains.forEach((p, i) => { p.rotation.z = .06 * Math.sin(t * 1.1 + i * 2); p.rotation.x = .04 * Math.sin(t * .8 + i); }));
    for (const [x, z] of [[2.3, -2.3], [2.8, -1.7]]) cyl(g, .28, .28, .85, flat('#3a5a78'), x, .43, z, 16);
    box(g, .7, .5, .6, flat('#9aa8b4'), -2.4, .25, -2.2); box(g, .6, .35, .5, flat('#9aa8b4'), -2.5, .68, -2.15);
    wisp('kill', { n: 90, size: .7, alpha: .13, speed: .05, path: (u, t, i) => [100 + (hash(i, 1) - .5) * 5 + Math.sin(u * 4 + t * .3 + i) * .4, .12 + hash(i, 2) * .25, (hash(i, 3) - .5) * 5 + Math.cos(u * 3 + t * .25) * .4] });
    const lampBox = []; g.traverse(o => { if (o.isMesh && o.position.y > 2.7 && o.material.isMeshBasicMaterial) lampBox.push([o, o.position.x]); });
    an('kill', t => lampBox.forEach(([o, px]) => { o.position.x = px + .06 * Math.sin(t * 1.2); }));
    gl('kill', [1.7, 2.3, -2.9], '#8ad0ff', .8, .15); }

  // ======================================================= STUDY
  { const g = G('study');
    rain('study', g, 1.0, 2.2, 1.0, 2.4, -2.712, -2.711, 46, .9);
    // curtains
    const curTex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#9a3a52'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(40,10,20,.35)'; c.fillRect(x, 0, 3, h); } });
    const curt = [-1, 1].map(s => plane(g, .42, 1.95, new THREE.MeshLambertMaterial({ map: curTex, side: THREE.DoubleSide }), 1.6 + s * .78, 1.65, -2.64));
    an('study', t => curt.forEach((m, i) => { m.rotation.y = .1 * Math.sin(t * 1.1 + i * 2); m.scale.x = 1 + .06 * Math.sin(t * 1.7 + i); }));
    // wall clock with a pendulum
    clock('study', .5, -.2, 2.1, -2.72);
    const pend = new THREE.Group(); pend.position.set(-.2, 1.78, -2.7); g.add(pend); mk(pend, new THREE.CylinderGeometry(.008, .008, .4, 6), flat('#c8a060'), 0, -.2, 0); mk(pend, new THREE.CylinderGeometry(.06, .06, .02, 14), flat('#d9a441'), 0, -.42, 0, 0, Math.PI / 2, 0);
    an('study', t => { pend.rotation.z = .3 * Math.sin(t * 3.1); });
    // a fireplace: stone, dark opening, living flames, flickering light
    box(g, 1.5, 1.0, .35, painted(stoneTex({ base: '#8a7a6a', seam: '#4a3a30', bw: 128, bh: 64, rep: [2, 1], seed: 21 })), 0, .5, -2.52); box(g, 1.7, .1, .45, flat('#6a4428'), 0, 1.05, -2.5); box(g, .9, .62, .1, flat('#1a1014'), 0, .38, -2.34);
    const flameTex = canvasTex(64, 96, (c, w, h) => { const gr = c.createRadialGradient(32, 70, 4, 32, 60, 40); gr.addColorStop(0, 'rgba(255,240,170,1)'); gr.addColorStop(.5, 'rgba(255,150,40,.85)'); gr.addColorStop(1, 'rgba(255,80,10,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const flames = [-.22, 0, .22].map((x, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: HDR_C(2.2, 1.4, .5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, .38, -2.3); s.scale.set(.3, .45, 1); s.layers.set(1); scene.add(s); s.position.x += OFF.study; dyn.sprites.study.push(s); return s; });
    const fire = new THREE.PointLight('#ff8a3a', 3, 4.5, 1.4); fire.position.set(0, .6, -2.0); g.add(fire);
    an('study', t => { flames.forEach((s, i) => { s.scale.set(.28 + .06 * Math.sin(t * 13 + i * 2), .42 + .12 * Math.sin(t * 9 + i * 3), 1); }); fire.intensity = 3 * (.85 + .15 * Math.sin(t * 17) * Math.sin(t * 7)); });
    // a rug under the two of them, a standing lamp, moths round the desk lamp
    plane(g, 2.8, 1.7, painted(canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#8a2a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0aa3e'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 3; c.strokeRect(24, 24, w - 48, h - 48); c.fillStyle = '#e0aa3e'; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(60 + k * 34, 80); c.lineTo(77 + k * 34, 60); c.lineTo(94 + k * 34, 80); c.lineTo(77 + k * 34, 100); c.fill(); } })), -.1, .012, -.7, 0, -Math.PI / 2);
    const moths = [0, 1, 2, 3].map(i => mk(g, new THREE.SphereGeometry(.014, 6, 4), flat('#3a2a22'), 0, 0, 0));
    an('study', t => moths.forEach((m, i) => { const a = t * (2.2 + i * .6) + i * 1.7; m.position.set(1.4 + Math.cos(a) * (.22 + .07 * i), 1.28 + .12 * Math.sin(a * 1.7), 1.2 + Math.sin(a) * (.22 + .07 * i)); }));
    gl('study', [0, .45, -2.2], '#ff9a3a', 1.6, .5); }

  // ======================================================= CONTAINER
  { const g = G('cont');
    // stacked containers, a crane with a blinking light and a ship with lit windows, all in the harbour night beyond the door
    const cols = ['#2a5ab0', '#2a9a6a', '#c8453a', '#e0a03a', '#6a4a9a'];
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) box(g, 2.4, 1.1, 1.0, flat(cols[(k + r * 2) % 5]), -9 + k * 3.2, .55 + r * 1.15, 4.7 + (k % 2) * .3);
    box(g, .35, 6.5, .35, flat('#2a2a46'), 4.6, 3.25, 4.9); box(g, 5.0, .3, .3, flat('#2a2a46'), 2.4, 6.4, 4.9); box(g, .12, 3.2, .12, flat('#2a2a46'), .2, 4.8, 4.9);
    const blink = gl('cont', [4.6, 6.7, 4.9], '#ff3a3a', 1.1, 1);
    const ship = new THREE.Group(); ship.position.set(0, 0, 5.1); g.add(ship); box(ship, 6, .9, .6, flat('#4a4a6a'), 0, .5, 0); box(ship, 1.6, 1.2, .5, flat('#6a6a8a'), 1.8, 1.5, 0); for (let k = 0; k < 8; k++) box(ship, .15, .15, .02, hdr(3, 2.4, 1), -2.5 + k * .55, .62, .32);
    an('cont', t => { blink.material.opacity = Math.sin(t * 4) > 0 ? 1 : .15; ship.position.x = -9 + ((t * .35) % 1) * 18; });
    rain('cont', g, -1.7, 1.7, .05, 3.1, 3.6, 4.5, 60, 1.0);
    // puddles with rain rings, a flickering street lamp
    for (const [x, z] of [[-.6, 3.9], [.7, 4.3]]) plane(g, 1.4, .6, new THREE.MeshBasicMaterial({ color: HDR_C(.35, .5, .9), transparent: true, opacity: .6 }), x, .02, z, 0, -Math.PI / 2);
    const ring = Array.from({ length: 5 }, () => layer1(plane(g, .3, .3, new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.strokeStyle = '#cfe0ff'; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 26, 0, 6.29); c.stroke(); }), transparent: true, depthWrite: false }), 0, .04, 0, 0, -Math.PI / 2)));
    an('cont', t => ring.forEach((m, i) => { const u = (t * .9 + i * .21) % 1; m.position.set(-.9 + hash(i + Math.floor(t * .9 + i * .21), 6) * 1.8, .04, 3.8 + hash(i, 7) * .8); m.scale.setScalar(.2 + u * 2.4); m.material.opacity = (1 - u) * .7; }));
    const lampM = []; g.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && o.position.y > 4 && o.position.z > 4) lampM.push([o.material, o.material.color.clone()]); });
    an('cont', t => lampM.forEach(([m, c]) => m.color.copy(c).multiplyScalar(Math.sin(t * 47) > .85 ? .3 : 1)));
    const hang = new THREE.Group(); hang.position.set(-.9, 2.5, -1.8); g.add(hang); mk(hang, new THREE.CylinderGeometry(.008, .008, .7, 6), flat('#3a3a50'), 0, -.35, 0); mk(hang, new THREE.SphereGeometry(.07, 10, 8), hdr(3.2, 2.6, 1.4), 0, -.72, 0);
    an('cont', t => { hang.rotation.z = .12 * Math.sin(t * 1.3); }); }

  // ======================================================= ROAD
  { const g = G('road');
    leaves('road', g);
    // a police car parked on the far kerb with a real light bar
    const pc = new THREE.Group(); pc.position.set(-2.8, 0, -3.5); pc.rotation.y = .12; g.add(pc);
    box(pc, 4.4, .75, 1.8, flat('#e8eef4'), 0, .6, 0); box(pc, 4.42, .25, 1.82, flat('#1a2236'), 0, .35, 0); box(pc, 2.2, .6, 1.6, flat('#2a3a5a'), -.2, 1.25, 0);
    for (const sx of [-1.4, 1.4]) for (const sz of [-.9, .9]) cyl(pc, .34, .34, .2, flat('#1a1a26'), sx, .34, sz, 14).rotation.x = Math.PI / 2;
    const bl = box(pc, .45, .14, .3, hdr(.1, .2, 4), -.5, 1.62, 0), rd = box(pc, .45, .14, .3, hdr(4, .1, .1), .1, 1.62, 0);
    const lr = new THREE.PointLight('#ff2a2a', 0, 9, 1.3), lb = new THREE.PointLight('#2a5aff', 0, 9, 1.3); lr.position.set(.1, 1.8, 0); lb.position.set(-.5, 1.8, 0); pc.add(lr); pc.add(lb);
    const gr = gl('road', [-2.7, 1.7, -3.5], '#ff3a3a', 2.2, 1), gb = gl('road', [-3.3, 1.7, -3.5], '#3a6aff', 2.2, 1);
    an('road', t => { const ph = Math.floor(t * 4) % 2; lr.intensity = ph ? 7 : .2; lb.intensity = ph ? .2 : 7; rd.visible = !!ph; bl.visible = !ph; gr.material.opacity = ph ? 1 : .1; gb.material.opacity = ph ? .1 : 1; });
    // far traffic with headlights, a neon sign, steam from a manhole, windows twinkling in the skyline
    const car = (col) => { const c = new THREE.Group(); box(c, 2.0, .6, .95, flat(col), 0, .45, 0); box(c, 1.0, .45, .85, flat('#2a2a46'), -.1, .9, 0); for (const z of [-.3, .3]) { box(c, .06, .12, .14, hdr(4, 3.4, 2.4), 1.02, .5, z); box(c, .06, .1, .14, hdr(3, .2, .2), -1.02, .5, z); } g.add(c); return c; };
    const cars = [car('#c8453a'), car('#e8e0d0'), car('#2a5ab0')];
    an('road', t => cars.forEach((c, i) => { const dir = i === 1 ? -1 : 1; c.rotation.y = dir > 0 ? 0 : Math.PI; c.position.set(((t * (5 + i) + i * 21) % 60) * dir + (dir > 0 ? -30 : 30), 0, -12.5 - i * .9); }));
    const neonTex = canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#10082a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff5ac8'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#ff7ad8'; c.font = '900 92px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('MOTEL', w / 2, 112); });
    const neon = plane(g, 2.4, .75, new THREE.MeshBasicMaterial({ map: neonTex, color: HDR_C(1.7, 1.7, 1.7) }), -5.5, 3.4, -9.4); cyl(g, .05, .05, 3.4, flat('#2a2a46'), -5.5, 1.7, -9.45, 8);
    an('road', t => { const f = Math.sin(t * 31) > .9 && Math.sin(t * 2.3) > .2 ? .25 : 1; neon.material.color.setRGB(1.7 * f, 1.7 * f, 1.7 * f); });
    wisp('road', { n: 60, size: .5, alpha: .2, speed: .12, path: (u, t, i) => [2.6 + Math.sin(u * 5 + i) * .25 * u + .3, .05 + u * 2.2, -2.2 + Math.cos(u * 4 + t) * .2 * u] });
    const tw = Array.from({ length: 36 }, (_, i) => plane(g, .4, .5, hdr(3, 2.3, 1), -30 + hash(i, 1) * 60, 2 + hash(i, 2) * 13, -25.8));
    an('road', t => tw.forEach((m, i) => { m.visible = Math.sin(t * (.8 + hash(i, 3) * 2) + i * 3.1) > -.2; })); }

  // ======================================================= KITCHEN
  { const g = G('kitchen');
    fan('kitchen', 1.0, 2.85, .4, '#e8d8b8');
    clock('kitchen', .5, -.2, 2.4, -2.76);
    const curTex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#f2e6c8'; c.fillRect(0, 0, w, h); for (let y = 12; y < h; y += 26) { c.fillStyle = '#e8603f'; c.beginPath(); c.arc(32, y, 6, 0, 6.29); c.fill(); } });
    const curt = [.38, 2.2].map(x => plane(g, .5, 1.5, new THREE.MeshLambertMaterial({ map: curTex, side: THREE.DoubleSide }), x, 1.62, -2.66));
    an('kitchen', t => curt.forEach((m, i) => { m.rotation.y = .12 * Math.sin(t * 1.3 + i * 2.4); m.scale.x = 1 + .07 * Math.sin(t * 2 + i); }));
    birds('kitchen', g, (KIT_WIN[0] + KIT_WIN[2]) / 2, 1.95, -2.885, 1.1, 2);
    // fridge with magnets, a plant on the sill, a kettle that steams, hanging pans on a rail
    box(g, 1.0, 1.9, .8, flat('#f0f2f4'), -2.95, .95, -1.2); box(g, .04, .5, .04, flat('#9aa8b4'), -2.42, 1.4, -1.0); for (let k = 0; k < 5; k++) box(g, .1, .08, .02, flat(['#e8384a', '#3d86c9', '#f2c85a', '#4a9a6a', '#e8708a'][k]), -2.45, 1.0 + k * .16, -1.3 + (k % 2) * .25);
    cyl(g, .1, .08, .14, flat('#c8663a'), 1.35, .99, -2.55, 12); const plant = [0, 1, 2, 3].map(i => { const l = mk(g, new THREE.SphereGeometry(.09, 8, 6), flat('#3f9a48'), 1.35 + (i - 1.5) * .06, 1.2 + (i % 2) * .08, -2.55); l.scale.set(.5, 1.2, .3); l.userData.noShadow = true; return l; });
    an('kitchen', t => plant.forEach((l, i) => { l.rotation.z = .12 * Math.sin(t * 1.6 + i); }));
    cyl(g, .13, .16, .2, flat('#aeb8c4'), -2.5, 1.05, -2.2, 14); box(g, .14, .03, .03, flat('#aeb8c4'), -2.34, 1.1, -2.2);
    wisp('kitchen', { n: 50, size: .26, alpha: .2, speed: .22, path: (u, t, i) => [-2.32 + Math.sin(u * 6 + i) * .07 * u, 1.12 + u * 1.0, -2.2 + Math.cos(u * 5 + t * 1.3) * .06 * u] });
    box(g, 1.6, .04, .04, flat('#4a3a2a'), -2.4, 2.2, -2.7); const pans = [-3.0, -2.55, -2.1].map(x => { const p = new THREE.Group(); p.position.set(x + .6, 2.2, -2.7); g.add(p); mk(p, new THREE.CylinderGeometry(.004, .004, .22, 4), flat('#4a3a2a'), 0, -.11, 0); mk(p, new THREE.CylinderGeometry(.13, .1, .05, 16), flat('#d8843e'), 0, -.26, 0); return p; });
    an('kitchen', t => pans.forEach((p, i) => { p.rotation.z = .1 * Math.sin(t * 1.4 + i * 1.7); })); }

  // ======================================================= RESTAURANT
  { const g = G('rest');
    leaves('rest', g);
    // fireworks over the bay, boats with lights, twinkling bulbs
    const colors = ['#ff5a7a', '#5ac8ff', '#ffd45a', '#8aff8a'];
    const bursts = Array.from({ length: 4 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprayTex, color: colors[i], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.layers.set(1); scene.add(s); dyn.sprites.rest.push(s); return s; });
    an('rest', t => bursts.forEach((s, i) => { const T = 4.2, u = ((t + i * 1.05) % T) / T, k = Math.floor((t + i * 1.05) / T); s.position.set(OFF.rest - 5 + hash(k + i * 5, 1) * 10, 5 + hash(k + i * 5, 2) * 3.5, -9.4); s.scale.setScalar(.4 + u * 3.6); s.material.opacity = u < .08 ? u / .08 : Math.pow(1 - (u - .08) / .92, 1.6); }));
    const boats = [0, 1, 2].map(i => { const b = new THREE.Group(); g.add(b); box(b, 1.2, .25, .4, flat('#e8e0d0'), 0, 0, 0); box(b, .3, .3, .25, flat('#e8e0d0'), .2, .27, 0); box(b, .1, .1, .1, hdr(3, 2.4, 1), -.3, .35, 0); box(b, .1, .1, .1, hdr(3, .3, .3), .55, .1, .2); return b; });
    an('rest', t => boats.forEach((b, i) => { b.position.set(-7 + ((t * (.12 + i * .03) + i * .33) % 1) * 14, .85 + i * .15 + .03 * Math.sin(t * 1.5 + i), -9.5); }));
    const bu = []; g.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.material.isMeshBasicMaterial && o.position.y > 2.5 && o.position.z < -1) bu.push(o); });
    an('rest', t => bu.forEach((o, i) => { o.scale.setScalar(1 + .25 * Math.sin(t * 3 + i * 1.9)); }));
    gl('rest', [0, 1.0, .1], '#ff9a40', .5, .5); }

  // ======================================================= FINALE
  { const g = G('fin');
    // the bare bulb swings on its cord; its light, glow and shadows swing with it
    an('fin', t => { const th = .11 * Math.sin(t * 1.5) + .03 * Math.sin(t * 3.7), x = Math.sin(th) * .8; if (dyn.fBulbMesh) dyn.fBulbMesh.position.x = x; if (dyn.fBulbGlow) dyn.fBulbGlow.position.x = OFF.fin + x; if (dyn.fKey) dyn.fKey.position.x = x; if (dyn.fCord) { dyn.fCord.rotation.z = -th; dyn.fCord.position.x = x / 2; } });
    // chains, pipes with a steam leak, a dripping pipe with ripples in a puddle
    for (const x of [-1.8, 2.7]) { const p = new THREE.Group(); p.position.set(x, 3.6, -2.0); g.add(p); mk(p, new THREE.CylinderGeometry(.014, .014, 1.3, 6), flat('#7a8896'), 0, -.65, 0); mk(p, new THREE.TorusGeometry(.09, .02, 6, 12, 4.7), flat('#7a8896'), 0, -1.35, 0); p.userData.x = x; }
    const chs = []; g.children.forEach(o => { if (o.userData && o.userData.x !== undefined) chs.push(o); }); an('fin', t => chs.forEach((p, i) => { p.rotation.z = .05 * Math.sin(t * 1.2 + i * 2.3); }));
    for (const y of [2.9, 2.45]) { const pp = cyl(g, .07, .07, 7.6, flat('#6a7a88'), 0, y, -3.3, 12); pp.rotation.z = Math.PI / 2; }
    for (const x of [-2.5, 0, 2.5]) cyl(g, .095, .095, .1, flat('#4a5664'), x, 2.9, -3.3, 12);
    wisp('fin', { n: 70, size: .45, alpha: .2, speed: .2, path: (u, t, i) => [2.2 + Math.sin(u * 6 + i) * .15 * u + u * .5, 2.4 + u * 1.0, -3.1 + Math.cos(u * 4 + t) * .1] });
    cyl(g, .03, .03, .25, flat('#4a5664'), -2.0, 3.2, -2.4, 8); box(g, 1.0, .02, 1.0, hdr(.3, .4, .7, { transparent: true, opacity: .55 }), -2.0, .012, -2.4);
    const drop = mk(g, new THREE.SphereGeometry(.018, 8, 6), hdr(.6, .8, 1.4), -2.0, 3, -2.4); layer1(drop);
    const rg = Array.from({ length: 3 }, () => layer1(plane(g, .3, .3, new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.strokeStyle = '#cfe0ff'; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 26, 0, 6.29); c.stroke(); }), transparent: true, depthWrite: false }), -2.0, .03, -2.4, 0, -Math.PI / 2)));
    an('fin', t => { const T = 1.3, u = (t % T) / T; drop.position.y = u < .7 ? 3.1 - u / .7 * 3.08 : -5; rg.forEach((m, i) => { const v = Math.max(0, ((t % T) / T - .7) / .3 - i * .2); m.scale.setScalar(.1 + v * 3); m.material.opacity = v > 0 && v < 1 ? (1 - v) * .8 : 0; }); });
    wisp('fin', { n: 60, size: .6, alpha: .11, speed: .04, path: (u, t, i) => [700 + (hash(i, 1) - .5) * 7 + Math.sin(u * 4 + t * .3) * .4, .1 + hash(i, 2) * .3, (hash(i, 3) - .5) * 6 + Math.cos(u * 3 + t * .25) * .4] });
    const dust = new Smoke(scene, { color: '#fff0d0', maxPoints: 400, H: ctx.H, additive: true, near: 2.6 }); smokes.finDust = dust;
    dust.wisps.push({ n: 130, size: .01, alpha: .6, speed: .04, on: () => dyn.where === 'fin', path: (u, t, i) => [700 + (hash(i, 1) - .5) * 2.6 + Math.sin(t * .4 + i) * .1, .2 + hash(i, 2) * 2.6 + (u - .5) * .4, -1.2 + (hash(i, 3) - .5) * 2.6 + Math.cos(t * .35 + i) * .1] }); }
}


// ---------------------------------------------------------------- DECOR: more still detail so the backgrounds read as places
function addDecor(scene, ctx) {
  const G = n => sets[n].g, R = rng(91);
  const poster = (g, w, h, x, y, z, ry, draw) => plane(g, w, h, new THREE.MeshBasicMaterial({ map: canvasTex(256, Math.round(256 * h / w), draw) }), x, y, z, ry);
  const frameBox = (g, w, h, x, y, z, ry, col = '#5a3a22') => { box(g, w + .08, h + .08, .05, flat(col), x, y, z, ry); };
  const shelf = (g, x, y, z, w, ry, items) => { box(g, w, .05, .3, flat('#8a6a44'), x, y, z, ry); items.forEach((c, i) => { const bh = .18 + (i % 3) * .08; box(g, .11, bh, .14, flat(c), x - w / 2 + .15 + i * (w - .3) / Math.max(1, items.length - 1), y + .025 + bh / 2, z, ry); }); };
  const cols = ['#b8323a', '#e0aa3e', '#3d6aa8', '#4a9a6a', '#e8e0d0', '#8a4a9a', '#e8708a'];
  // ---- lab
  { const g = G('lab');
    for (const [z, k] of [[-1.6, 0], [0, 1], [1.5, 2]]) { frameBox(g, .7, .9, -4.45, 2.2, z, Math.PI / 2, '#3a4656'); poster(g, .7, .9, -4.43, 2.2, z, Math.PI / 2, (c, w, h) => { c.fillStyle = ['#f2ead8', '#d8ecf2', '#f2dcd8'][k]; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a3a4a'; c.lineWidth = 4; if (k === 0) { c.beginPath(); c.arc(w / 2, h * .3, 26, 0, 6.29); c.moveTo(w / 2, h * .38); c.lineTo(w / 2, h * .7); c.moveTo(w * .25, h * .5); c.lineTo(w * .75, h * .5); c.moveTo(w / 2, h * .7); c.lineTo(w * .35, h * .92); c.moveTo(w / 2, h * .7); c.lineTo(w * .65, h * .92); c.stroke(); } else if (k === 1) { for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) { c.strokeRect(20 + q * 34, 40 + r * 40, 30, 36); } } else { c.fillStyle = '#c8202e'; c.fillRect(20, 30, w - 40, 50); c.fillStyle = '#fff'; c.font = '900 34px Inter'; c.fillText('СЛЕД', 40, 68); c.strokeStyle = '#c8202e'; for (let q = 0; q < 8; q++) { c.beginPath(); c.moveTo(60, 160); c.lineTo(30 + q * 28, 100); c.stroke(); } } }); }
    shelf(g, 3.1, 1.6, -3.3, 2.0, 0, cols); shelf(g, -.6, 2.6, -3.35, 1.4, 0, cols.slice().reverse());
    box(g, 1.3, .06, .7, flat('#c9ae86'), 3.0, .75, 2.2); box(g, .06, .75, .6, flat('#8a9aa6'), 2.4, .37, 2.2); box(g, .06, .75, .6, flat('#8a9aa6'), 3.6, .37, 2.2); box(g, .5, .32, .04, flat('#2a3440'), 3.0, 1.07, 2.0); box(g, .46, .28, .02, new THREE.MeshBasicMaterial({ color: HDR_C(.5, 1.2, 1.6) }), 3.0, 1.07, 1.98);
    box(g, .5, .08, .5, flat('#3a4656'), 3.0, .5, 2.8); box(g, .5, .5, .06, flat('#3a4656'), 3.0, .8, 3.05); cyl(g, .03, .03, .4, flat('#2a3440'), 3.0, .25, 2.8, 8);
    cyl(g, .22, .18, .45, flat('#5a6a78'), -4.0, .23, 2.6, 14); box(g, .5, .9, .5, flat('#8a9aa6'), -3.9, .45, -2.4); }
  // ---- study
  { const g = G('study');
    for (const [x, y, w, h, k] of [[-.9, 1.95, .5, .65, 0], [.95, 1.9, .42, .55, 1], [-2.95, 1.7, .6, .45, 2]]) { const ry = k === 2 ? Math.PI / 2 : 0, px = k === 2 ? -3.18 : x, pz = k === 2 ? 0.2 : -2.72; frameBox(g, w, h, px, y, pz, ry, '#c8a060'); poster(g, w, h, px + (k === 2 ? .03 : 0), y, pz + (k === 2 ? 0 : .03), ry, (c, W2, H2) => { const gr = c.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, ['#6aa8e8', '#e8b86a', '#8aa86a'][k]); gr.addColorStop(1, ['#e8d8a8', '#8a4a3a', '#4a6a4a'][k]); c.fillStyle = gr; c.fillRect(0, 0, W2, H2); c.fillStyle = 'rgba(30,20,40,.7)'; c.beginPath(); c.moveTo(0, H2); c.lineTo(W2 * .3, H2 * .5); c.lineTo(W2 * .55, H2 * .8); c.lineTo(W2 * .8, H2 * .4); c.lineTo(W2, H2); c.fill(); }); }
    cyl(g, .3, .3, .06, flat('#3a2a22'), 2.4, 1.0, 1.9, 16); mk(g, new THREE.SphereGeometry(.2, 16, 12), flat('#4a8ac8'), 2.4, 1.3, 1.9); box(g, .6, .5, .35, flat('#7a3a2a'), 2.5, .25, -2.1);
    box(g, .9, .5, .9, flat('#8a3a3a'), 2.4, .25, -1.8); box(g, .9, .5, .2, flat('#7a2a2a'), 2.4, .7, -2.25); cyl(g, .14, .1, .26, flat('#c8663a'), -2.9, .13, -2.2, 12); const lf = flat('#3f9a48'); for (let k = 0; k < 6; k++) { const l = mk(g, new THREE.SphereGeometry(.1, 8, 6), lf, -2.9 + Math.cos(k) * .1, .45 + k * .06, -2.2 + Math.sin(k) * .1); l.scale.set(.5, 1.5, .4); l.rotation.z = Math.cos(k) * .6; } }
  // ---- kitchen
  { const g = G('kitchen');
    shelf(g, 2.4, 1.75, -2.75, 1.6, 0, cols); shelf(g, -2.4, 1.9, -2.75, 1.3, 0, cols.slice(2));
    plane(g, 2.4, .8, new THREE.MeshBasicMaterial({ map: canvasTex(256, 90, (c, w, h) => { for (let x = 0; x < w; x += 22) for (let y = 0; y < h; y += 22) { c.fillStyle = ((x + y) / 22) % 2 ? D('#f4efe4') : D('#7ab8d8'); c.fillRect(x, y, 21, 21); } }) }), -2.4, 1.35, -2.78);
    box(g, 1.4, .08, 1.0, flat('#e8d8b8'), 2.0, .83, .6); for (const [x, z] of [[1.6, .35], [2.4, .85]]) { cyl(g, .13, .13, .02, flat('#f6f0e6'), x, .9, z, 16); box(g, .02, .02, .22, flat('#aeb8c4'), x + .17, .9, z); }
    cyl(g, .09, .09, .22, flat('#c8453a'), 2.05, .98, .55, 12); box(g, .3, .12, .18, flat('#d9a05b'), 1.75, .94, .75); }
  // ---- restaurant: other tables with candles, hanging lanterns, planters
  { const g = G('rest');
    const sphereGlow = (x, y, z) => mk(g, new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: HDR_C(4, 2.6, .9) }), x, y, z);
    for (const [x, z] of [[-4.2, -2.6], [4.0, -2.4], [-2.6, -3.1], [2.8, -3.2]]) { cyl(g, .05, .07, .75, flat('#4a3a2a'), x, .38, z, 8); cyl(g, .5, .5, .05, flat('#e8d8c0'), x, .78, z, 18); sphereGlow(x, .86, z); for (const dx of [-.7, .7]) { box(g, .35, .45, .35, flat('#5a4a6a'), x + dx, .22, z); box(g, .35, .06, .06, flat('#5a4a6a'), x + dx, .75, z - .15); } }
    for (const x of [-5, -1.6, 1.6, 5]) { cyl(g, .005, .005, 1.0, flat('#4a3a5a'), x, 3.3, -3.6, 4); const l = mk(g, new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: HDR_C(2.6, 1.4, .6) }), x, 2.75, -3.6); l.scale.y = 1.3; }
    for (const x of [-6.2, 6.2]) { box(g, .6, .5, .6, flat('#7a4a3a'), x, .25, -3.4); const lf = flat('#2a8a4a'); for (let k = 0; k < 7; k++) { const l = mk(g, new THREE.SphereGeometry(.2, 8, 6), lf, x + Math.cos(k * .9) * .2, .8 + k * .1, -3.4 + Math.sin(k * .9) * .2); l.scale.set(.5, 1.6, .5); } } }
  // ---- road: a shop front, a bus stop, bins, parked cars
  { const g = G('road');
    box(g, 6, 3.6, 3, flat('#4a3a6a'), 8.5, 1.8, -10.5); plane(g, 4.6, 1.6, new THREE.MeshBasicMaterial({ color: HDR_C(2.4, 1.9, 1.0) }), 8.5, 1.4, -8.97); box(g, 5.2, .4, 1.2, flat('#c8453a'), 8.5, 2.5, -9.1);
    for (const x of [6.8, 8.2, 9.6]) box(g, .08, 1.6, .08, flat('#2a2a46'), x, 1.4, -8.95);
    box(g, 2.6, .08, 1.0, flat('#6a6a8a'), -8.5, 2.3, -5.4); for (const x of [-9.7, -7.3]) box(g, .08, 2.3, .08, flat('#6a6a8a'), x, 1.15, -5.4); box(g, 2.2, 1.0, .06, new THREE.MeshBasicMaterial({ color: HDR_C(1.6, 2.0, 2.4) }), -8.5, 1.5, -5.88); box(g, 2.2, .06, .5, flat('#8a8aaa'), -8.5, .55, -5.5);
    for (const x of [4.6, 6.0]) cyl(g, .22, .18, .6, flat('#4a5a6a'), x, .3, -5.2, 12);
    const car = (x, z, col, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); box(c, 3.8, .7, 1.7, flat(col), 0, .55, 0); box(c, 1.9, .55, 1.5, flat('#2a2a46'), -.2, 1.15, 0); for (const sx of [-1.2, 1.2]) for (const sz of [-.85, .85]) cyl(c, .32, .32, .2, flat('#1a1a26'), sx, .32, sz, 12).rotation.x = Math.PI / 2; };
    car(-14, -4.6, '#2a8a6a', .05); car(13, -5.0, '#e0a03a', -.08); }
  // ---- container: pallets, barrels and a rope
  { const g = G('cont');
    for (const [x, z] of [[1.1, -3.9], [1.1, -2.6]]) { box(g, .9, .15, .9, flat('#9a7a4a'), x, .08, z); box(g, .7, .5, .7, flat('#c8a870'), x, .45, z); }
    for (const [x, z] of [[-1.15, -2.4], [-.95, -1.6]]) { cyl(g, .26, .26, .8, flat('#3a5a78'), x, .4, z, 14); cyl(g, .27, .27, .04, flat('#8aa8c8'), x, .8, z, 14); }
    box(g, .04, .04, 1.4, flat('#a8885a'), -1.55, 1.1, -3.0); }
  // ---- finale: crates, a metal shelf, a hanging tarp, a cobweb
  { const g = G('fin');
    for (const [x, z, s] of [[-3.3, -2.0, .8], [-3.3, -.9, .6], [3.4, -1.6, .9], [3.1, .1, .6]]) box(g, s, s, s, painted(woodTex({ base: '#8a6a44', seed: 61 })), x, s / 2, z);
    for (let k = 0; k < 3; k++) box(g, 1.6, .05, .5, flat('#6a7a88'), 3.6, .7 + k * .6, -3.1); for (const x of [2.8, 4.4]) box(g, .05, 2.2, .05, flat('#6a7a88'), x, 1.1, -3.1); for (let k = 0; k < 6; k++) box(g, .2, .22, .2, flat(cols[k]), 3.1 + (k % 3) * .5, .85 + Math.floor(k / 3) * .6, -3.1);
    plane(g, 1.6, 2.0, new THREE.MeshLambertMaterial({ color: '#4a6a5a', transparent: true, opacity: .8, side: THREE.DoubleSide }), -2.6, 2.4, -3.1, .1); }
}


// ---------------------------------------------------------------- FX: light shafts, embers, wet-road reflections, lens flares
function addFX(scene, ctx) {
  dyn.beamsBy = { lab: [dyn.labBeam], kill: [], study: [], cont: [dyn.contBeam], road: [], kitchen: [dyn.kitBeam], rest: [], fin: [] };
  const bm = (set, from, to, o) => dyn.beamsBy[set].push(beam(scene, from, to, o));
  bm('kill', [99.4, 2.75, -1.1], [99.4, .05, -1.1], { r0: .35, r1: 1.2, color: '#a8f0d6', strength: .13 });
  bm('study', [201.4, 1.25, 1.2], [199.8, .05, -1.2], { r0: .3, r1: 1.4, color: '#ffc070', strength: .1 });
  bm('fin', [700, 2.0, -1.2], [700, .05, -1.0], { r0: .12, r1: 1.4, color: '#ffe0a8', strength: .16 });
  for (const x of [-7, 3, 13]) bm('road', [400 + x + .8, 4.45, -5.2], [400 + x + .8, .05, -4.4], { r0: .15, r1: 1.3, color: '#ffb45a', strength: .12 });
  // embers climbing out of the fireplace
  const emb = new Smoke(scene, { color: '#ff9a40', maxPoints: 300, H: ctx.H, additive: true }); smokes.emb = emb;
  emb.wisps.push({ n: 44, size: .022, alpha: .95, speed: .22, on: () => dyn.where === 'study', path: (u, t, i) => [200 + (i % 7 - 3) * .1 + Math.sin(u * 7 + i) * .12 * u, .5 + u * 1.6, -2.3 + Math.cos(u * 5 + i * 2) * .08 * u] });
  // long reflections of the lamps and of the police lights on the wet road
  const streak = (hex) => canvasTex(32, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hex + 'cc'); gr.addColorStop(1, hex + '00'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const smat = (hex, op) => new THREE.MeshBasicMaterial({ map: streak(hex), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
  const rg = G2('road'); dyn.refl = [];
  for (const x of [-7, 3, 13]) { const m = plane(rg, .6, 4.2, smat('#ffb45a', .5), x + .8, .035, -2.6, 0, -Math.PI / 2); m.layers.set(1); }
  const rr = plane(rg, 1.2, 4.5, smat('#ff3a3a', .6), -2.7, .04, -1.2, 0, -Math.PI / 2), rb = plane(rg, 1.2, 4.5, smat('#3a6aff', .6), -3.4, .04, -1.2, 0, -Math.PI / 2); rr.layers.set(1); rb.layers.set(1);
  dyn.anim.road.push(t => { const ph = Math.floor(t * 4) % 2; rr.material.opacity = ph ? .7 : .05; rb.material.opacity = ph ? .05 : .7; });
  // lab: the equipment shelf in the kill room and rolled sheeting
  const kg = G2('kill'); for (let k = 0; k < 5; k++) box(kg, .32, .04, .22, flat('#aebcc6'), 2.3, .9 + k * .0, -2.75 + 0, 0); box(kg, 1.6, .05, .3, flat('#8a9aa6'), 2.0, 1.5, -2.8);
  for (const [x, c] of [[1.5, '#d8dce0'], [1.75, '#9aa8b4'], [2.0, '#c8cdd2'], [2.25, '#8a98a4'], [2.5, '#d0d4d8']]) cyl(kg, .035, .035, .25, flat(c), x, 1.65, -2.8, 8);
  for (let k = 0; k < 3; k++) cyl(kg, .12, .12, 1.1, flat('#cfeee6'), -2.7 + k * .26, .6, -2.55, 12);
  dyn.flares = {
    lab: [[() => V(2.55, 1.9, -3.4), '#ffb060', 1.0], [() => V(-2, 3.38, -1), '#bff0ff', .5], [() => V(1.8, 3.38, -1), '#bff0ff', .5]],
    kill: [[() => V(99.4, 2.78, -1.1), '#a8f0d6', .9]],
    study: [[() => V(201.4, 1.28, 1.2), '#ffb45a', .8], [() => V(200, .45, -2.3), '#ff8a3a', .6]],
    cont: [[() => V(300.8, 4.12, 4.4), '#d0e0ff', .9]],
    road: [[() => V(393.8, 4.52, -5.2), '#ffb45a', .7], [() => V(403.8, 4.52, -5.2), '#ffb45a', .7], [() => V(413.8, 4.52, -5.2), '#ffb45a', .7], [() => V(397.3, 1.7, -3.5), '#ff3a3a', Math.floor(dyn.tNow * 4) % 2 ? 1 : .1], [() => V(396.7, 1.7, -3.5), '#3a6aff', Math.floor(dyn.tNow * 4) % 2 ? .1 : 1]],
    kitchen: [[() => V(501.3, 1.7, -2.7), '#ffe0a0', .8]],
    rest: [[() => V(600, .95, .1), '#ffb060', .6], ...[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map(x => [() => V(600 + x, 2.72, -1.8), '#ffc880', .45]), ...[-5, -1.6, 1.6, 5].map(x => [() => V(600 + x, 2.75, -3.6), '#ffa050', .6])],
    fin: [[() => dyn.fBulbMesh.getWorldPosition(V()), '#ffe0a8', 1.1]],
  };
}
const G2 = n => sets[n].g;


// ---------------------------------------------------------------- SERIES DETAILS: signs, crime-scene tape, evidence markers, the boat, the slide box
function addSeries(scene, ctx) {
  const sign = (txt, sub, w, h, bg, fg) => new THREE.MeshBasicMaterial({ map: canvasTex(512, Math.round(512 * h / w), (c, W2, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W2, H2); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(8, 8, W2 - 16, H2 - 16); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${H2 * .34}px Inter, sans-serif`; c.fillText(txt, W2 / 2, H2 * (sub ? .38 : .52)); if (sub) { c.font = `800 ${H2 * .2}px Inter, sans-serif`; c.fillText(sub, W2 / 2, H2 * .72); } }) });
  // lab: the department sign on the door, the little wooden box with the blood slides on the bench
  const lg = G2('lab'); plane(lg, 1.0, .32, sign('MIAMI METRO', 'POLICE DEPT', 1.0, .32, '#14284a', '#f2d060'), -4.41, 1.9, -2.3, Math.PI / 2);
  box(lg, .34, .1, .16, flat('#8a5a30'), -1.0, .995, -2.95); for (let k = 0; k < 6; k++) box(lg, .02, .09, .1, flat('#bfe0f2'), -1.12 + k * .045, 1.07, -2.95);
  // road: the police car's lettering, two poles with yellow tape, numbered evidence markers on the tarmac
  const rg = G2('road'); const pcg = rg.children.find(o => o.isGroup && Math.abs(o.position.x + 2.8) < .01);
  if (pcg) { plane(pcg, 2.4, .36, sign('MIAMI METRO', 'POLICE', 2.4, .36, '#eef2f6', '#14284a'), 0, .6, .905); plane(pcg, 2.4, .36, sign('MIAMI METRO', 'POLICE', 2.4, .36, '#eef2f6', '#14284a'), 0, .6, -.905, Math.PI); }
  const tapeTex = canvasTex(512, 48, (c, W2, H2) => { c.fillStyle = '#f2c81e'; c.fillRect(0, 0, W2, H2); c.fillStyle = '#1a1410'; c.font = '900 30px Inter, sans-serif'; c.textBaseline = 'middle'; c.fillText('POLICE LINE DO NOT CROSS   POLICE LINE DO NOT CROSS', 4, H2 / 2 + 2); });
  tapeTex.wrapS = THREE.RepeatWrapping; const tm = new THREE.MeshBasicMaterial({ map: tapeTex, side: THREE.DoubleSide });
  for (const x of [-5.6, -.9]) { cyl(rg, .04, .04, 1.5, flat('#d8d8e0'), x, .75, -2.6, 8); }
  const tapes = [.95, 1.2].map((y, i) => { const m = plane(rg, 4.7, .1, tm, -3.25, y, -2.6); return m; });
  dyn.anim.road.push(t => tapes.forEach((m, i) => { m.position.y = (i ? 1.2 : .95) + .02 * Math.sin(t * 2 + i); m.rotation.z = .012 * Math.sin(t * 1.6 + i); m.rotation.x = .08 * Math.sin(t * 1.3 + i * 2); }));
  for (let k = 0; k < 4; k++) { const mk2 = new THREE.Group(); mk2.position.set(-6.2 + k * .8, 0, -.8 + (k % 2) * .5); rg.add(mk2); const tri = mk(mk2, new THREE.ConeGeometry(.11, .2, 4), flat('#f2c81e'), 0, .1, 0); tri.scale.z = .5; box(mk2, .1, .06, .02, new THREE.MeshBasicMaterial({ map: canvasTex(64, 40, (c) => { c.fillStyle = '#f2c81e'; c.fillRect(0, 0, 64, 40); c.fillStyle = '#1a1410'; c.font = '900 30px Inter'; c.textAlign = 'center'; c.fillText(String(k + 1), 32, 32); }) }), 0, .12, .06); }
  // restaurant bay: Dexter's boat, "Slice of Life", crossing slowly with its deck lights on
  const rs = G2('rest'); const yacht = new THREE.Group(); rs.add(yacht);
  box(yacht, 2.2, .35, .75, flat('#f4f4f6'), 0, 0, 0); box(yacht, 1.0, .4, .6, flat('#f4f4f6'), .2, .38, 0); box(yacht, .9, .2, .55, flat('#4a8ac8'), .2, .62, 0); cyl(yacht, .02, .02, .9, flat('#9aa8b4'), .6, .9, 0, 6);
  plane(yacht, 1.6, .2, sign('SLICE OF LIFE', null, 1.6, .2, '#14284a', '#ffffff'), -.2, .02, .385); box(yacht, .1, .1, .1, new THREE.MeshBasicMaterial({ color: HDR_C(3.2, 2.5, 1) }), 1.0, .2, .2); box(yacht, .1, .1, .1, new THREE.MeshBasicMaterial({ color: HDR_C(3.2, .3, .3) }), -1.05, .12, .3);
  dyn.anim.rest.push(t => { yacht.position.set(-6 + ((t * .045 + .4) % 1) * 12, 1.25 + .035 * Math.sin(t * 1.3), -9.45); yacht.rotation.z = .02 * Math.sin(t * 1.1); });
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
  addDecor(scene, ctx);
  addLife(scene, ctx);
  addFX(scene, ctx);
  addSeries(scene, ctx);
  smokes.mist = new Smoke(scene, { color: '#d8f0ff', maxPoints: 1500, H: ctx.H });
  smokes.mist.wisps.push({ n: 120, size: .55, alpha: .22, speed: .16, on: t => t >= A('безупречно') && t < A('Сержант') - 1, fade: t => ramp(t, A('безупречно') + .1, A('безупречно') + .9),
    path: (u, t, i) => { const s = (i % 2 ? 1 : -1); return [400 + s * (.2 + u * 1.2) + Math.sin(u * 7 + i) * .2, .3 + u * .9 + Math.sin(i) * .15, .3 + u * 3.4 + Math.cos(u * 5 + t) * .15]; } });
  smokes.motes = new Smoke(scene, { color: '#fff0d0', maxPoints: 500, H: ctx.H, additive: true, near: 2.6 });
  const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const motes = (n, c, sz, on) => smokes.motes.wisps.push({ n, size: .008, alpha: .5, speed: .05, on, path: (u, t, i) => [c[0] + (hash(i, 1) - .5) * sz[0] + Math.sin(t * .5 + i) * .06, c[1] + (hash(i, 2) - .5) * sz[1] + (u - .5) * .5, c[2] + (hash(i, 3) - .5) * sz[2] + Math.cos(t * .4 + i * 2) * .06] });
  motes(120, [1.4, 1.6, -1], [3, 2, 3], t => (t >= A('А') - .1 && t < A('ночью')) || (t >= A('После') && t < A('началось')) || t >= A('Дебра', 2));
  motes(90, [200.3, 1.2, -.4], [3, 2, 3], t => t >= A('Приёмный') && t < A('После'));
  motes(90, [500.2, 1.4, 0], [3, 2, 4], t => t >= A('остальном') && t < A('Но', 2));
  // ---- sound cues
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  const whips = [A('А') - .02, A('ночью') - .05, A('Приёмный') - .05, A('После') - .1, A('началось') - .1, A('остальном') - .1, A('Но', 2) - .1, A('Сержант') - .1, A('Дебра') - .15, A('мальчик') - .15, A('финале') - .05, A('Дебра', 2) - .1, A('вопрос') - .25];
  whips.forEach(t => cue(t - .12, 'whoosh'));
  for (const [w, n] of [['убийца', 1], ['Оно', 1], ['вместо', 1], ['безупречно', 1], ['выбирает', 1], ['поворот', 1], ['Кого', 2]]) cue(A(w, n) + .04, 'boom');
  for (const w of ['странное', 'вмешивается', 'ухажёра', 'Подпишись']) cue(A(w) + .05, 'stab');
  cue(0, 'heart', { dur: A('А') }); cue(A('Оно'), 'heart', { dur: 4 }); cue(A('помнит') - .5, 'heart', { dur: 3 }); cue(A('замолчало') - .2, 'heart', { dur: 3.2 }); cue(A('вопрос'), 'heart', { dur: 22 });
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
  dyn.where = where; dyn.tNow = t;
  for (const k of Object.keys(dyn.beamsBy)) dyn.beamsBy[k].forEach(b => { b.visible = k === where; });
  cam.position.x += .0035 * Math.sin(t * 6.3) + .002 * Math.sin(t * 11.7); cam.position.y += .003 * Math.sin(t * 5.1 + 1); cam.rotateZ(.0018 * Math.sin(t * 4.4));
  for (const k of Object.keys(dyn.sprites)) dyn.sprites[k].forEach(sp => { sp.visible = k === where; });
  (dyn.anim[where] || []).forEach(f => f(t));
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
    const scope = t >= a('читает') - .4 && t < a('ночью');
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
    else if (endCrowd) dx = t >= a('пончики', 2) - 1.2 ? [-.05, 0, -1.2] : [-.2, 0, -1.2];
    const donut = hook || endCrowd;
    at(cast.dex, ...dx, 1, scope ? .22 : 0);
    cast.dex.draw({ ...base, expr: watched ? 'smile' : scope ? 'focused' : slides ? 'smug' : pointing ? 'focused' : 'smile', look: watched ? -.85 : pointing ? -.4 : scope ? -.2 : .25, lookY: scope ? .7 : 0, blink: bl(1, a('Декстер'), a('Эксперт')),
      brow: t > a('болеть') - .3 && t < a('болеть') + 1 ? .5 : 0,
      armR: pointing ? [150, -20] : donut && !slides ? [58, 52] : [14, 8], propR: donut && !pointing && !slides ? 'donuts' : null, armL: [14, 8], rim: rimW, shade: SHADE.lab });
    cast.dex.castFrom(dyn.labSun, true);
    if (hook || crowd || endCrowd) {
      at(cast.debra, endCrowd ? -1.2 : -1.05, 0, endCrowd ? -.5 : -.8);
      const hug = endCrowd && t < a('пончики', 2) - 1.3, laugh = endCrowd && t > a('пончики', 2) - 1;
      cast.debra.draw({ ...base, expr: hug ? 'proud' : laugh ? 'laugh' : 'smile', look: .5, blink: bl(2, a('болеть')), laughMarks: laugh ? .8 : 0,
        armR: hug ? [150, 10] : hook && t > a('болеть') - .3 ? [70, 40] : [14, 8], armL: [14, 8], rim: rimW, shade: SHADE.lab });
      cast.debra.castFrom(dyn.labSun, true);
      if (!endCrowd || t < a('рядом') + 4) {
        const stare = hook && t > a('болеть') - .6;
        at(cast.doakes, endCrowd ? -3.6 : 1.1, 0, endCrowd ? -1.9 : -.8);
        cast.doakes.draw({ ...base, expr: (endCrowd && t >= a('рядом') - .6) || stare ? 'angry' : 'focused', look: endCrowd ? .6 : stare ? 0 : -.5, blink: bl(3), armL: [14, 8], armR: [24, 14], lit: 1, rim: rimC, shade: SHADE.lab });
        cast.doakes.castFrom(dyn.labSun, true);
      }
    }
    if (crowd || endCrowd) {
      const cz = endCrowd ? -2.3 : -2.1, ex = (c, x, e, lk) => { c.draw({ ...base, expr: e, look: lk, blink: bl(9 + x), armL: [14, 8], armR: [14, 8], rim: rimW, shade: SHADE.lab }); c.castFrom(dyn.labSun, true); };
      at(cast.masuka, endCrowd ? -2.7 : -2.1, 0, cz); ex(cast.masuka, 1, endCrowd && t > a('пончики', 2) - 1 ? 'laugh' : 'grin', .5);
      at(cast.batista, endCrowd ? 2.3 : 1.9, 0, cz - .2); ex(cast.batista, 2, 'smile', -.5);
      at(cast.laguerta, endCrowd ? .9 : .5, 0, cz - .5); ex(cast.laguerta, 3, endCrowd ? 'focused' : 'neutral', -.2);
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
    at(cast.dexK, 100.45, 0, -.5);
    cast.dexK.draw({ ...base, expr: seq(t, [[0, 'neutral'], [a('убийца'), 'focused']], 'focused'), look: -.35, lookY: .1, blink: bl(1, a('убийца')),
      armR: [140 + Math.sin(t * 3) * 6, -14], armL: [30, 14], rim: { color: '#ff6a58', a: .5 }, shade: SHADE.kill });
    cast.dexK.castFrom(dyn.killKey);
    if (t < a('А')) {                                          // hook: two eyes open in the dark, behind him, on "ночью"
      const eo = ramp(t, a('серийный') - .1, a('серийный') + .35) * (1 - ramp(t, a('А') - .3, a('А') - .05));
      dyn.eyes.forEach((e, i) => { e.position.set(99.72 + i * .42, 1.9, -1.3); e.scale.setScalar(.22 + .1 * Math.sin(t * 9)); e.material.opacity = eo; e.visible = eo > .02; });
    }
    const pa = ramp(t, a('Тёмным') - .1, a('Тёмным') + .8);
    if (pa > 0 && t > a('ночью')) {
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
    at(cast.harry, 199.95, 0, -1.3);
    cast.harry.draw({ ...base, expr: seq(t, [[0, 'neutral'], [a('понял'), 'worried'], [a('вместо'), 'focused'], [a('правила') - .2, 'proud']], 'neutral'), look: .7, lookY: -.45, blink: bl(2, a('понял'), a('правила')),
      armR: gift ? [140 + Math.sin(t * 2) * 3, 18] : [14, 8], propR: gift ? 'notebook' : null, armL: [14, 8], rim: rimW, shade: SHADE.study, lit: 1 });
    at(cast.kid, 200.5, 0, -.9, 1);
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
      const wu = lin(t, a('Дебра') - .3, a('поворот') + 1.5);
      if (wu > 0 && wu < 1) { at(cast.waiter, lerpN(-3.4, 3.4, wu), 0, -3.2); cast.waiter.draw({ ...base, lit: 1, expr: 'neutral', look: .6, blink: bl(8), armR: [140, 12], armL: [14, 8], rim: rimW, shade: SHADE.rest }); }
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
    at(cast.rudy, 699.4, 0, -.2);
    cast.rudy.draw({ ...base, lit: 1, expr: choose ? seq(t, [[0, 'smug'], [a('выбирает') + .6, 'worried']], 'smug') : 'smug', look: .7, lookY: 0, brow: .6, blink: bl(1, a('выбирает')), armL: [14, 8], armR: [14, 8], rim: { color: '#ff5a5a', a: .5 }, shade: '#c8c0e0' });
    cast.rudy.castFrom(dyn.bulb);
    const k = ramp(t, a('выбирает'), a('выбирает') + 1.1);
    at(cast.dex, poll ? 700.8 : choose ? lerpN(701.6, 700.7, k) : 701.6, 0, poll ? .15 : choose ? lerpN(-.1, -.5, k) : -.1);
    cast.dex.draw({ ...base, lit: -1, expr: poll ? 'worried' : warm ? 'smile' : choose ? 'focused' : 'worried', look: poll ? Math.sin(t * .9) * .5 : choose ? .6 - .2 * ramp(t, a('выбирает'), a('выбирает') + 1) : -.5, lookY: 0, blink: bl(2, a('выбирает'), a('Впервые')), armL: [14, 8], armR: [14, 8], rim: { color: warm ? '#ffc878' : '#7ab8ff', a: .5 }, shade: '#c8d0f0' });
    cast.dex.castFrom(dyn.bulb);
    if (poll && t > a('Ответишь') - .2) {
      const pk = ramp(t, a('Ответишь') - .2, a('Ответишь') + .9);
      at(cast.pass, 700.15, 0, -1.0, 1.2 + .25 * pk); cast.pass.mat.color.setRGB(.05, .04, .09);
      cast.pass.draw({ lit: -1, shade: '#241838', expr: 'angry', look: -.3, lookY: 0, blink: 0, armL: [24, 14], armR: [24, 14] });
      dyn.eyes.forEach((e, i) => { const p = cast.pass.toWorld((i ? 1 : -1) * 36, 212, .08); e.position.copy(p); e.scale.setScalar(.12 + .18 * pk); e.material.opacity = pk; e.visible = true; });
    }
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
  if (where === 'lab') look = { ...focusOn(pt(0, 1.4, -1.3), 3.2, 5), sat: 1.2, lift: [.09, .1, .15], bloom: .75, vignette: .2 };
  else if (where === 'kill') look = { ...focusOn(pt(100.4, 1.2, -.3), 4, 3.5), sat: 1.1, lift: [.07, .12, .13], bloom: .9, vignette: .38 };
  else if (where === 'study') look = { ...focusOn(pt(200.2, 1.0, -1.1), 3.4, 4), sat: 1.3, lift: [.12, .09, .14], bloom: .85, vignette: .3 };
  else if (where === 'cont') look = { ...focusOn(pt(300, 1.0, -1.2), 4, 3.5), sat: 1.15, lift: [.13, .09, .14], bloom: 1.1, vignette: .4 };
  else if (where === 'road') look = { ...focusOn(pt(400, 1.4, -.5), 3, 9), sat: 1.35, lift: [.12, .08, .18], bloom: 1.0, vignette: .3 };
  else if (where === 'kitchen') look = { ...focusOn(pt(500, 1.3, -1.4), 3.2, 4.5), sat: 1.5, lift: [.1, .09, .14], bloom: .7, vignette: .2 };
  else if (where === 'rest') look = { ...focusOn(pt(600, 1.3, -.9), 3.4, 4), sat: 1.35, lift: [.13, .08, .16], bloom: 1.0, vignette: .35 };
  else look = { ...focusOn(pt(700.2, 1.2, -1), 3.4, 4.5), sat: 1.2, lift: [.1, .09, .15], bloom: .9, vignette: .36 };
  look.tint = GRADE[where].map(v => v);
  // the hook is dark and nervous: the lamp stutters on "убийца"
  if (t < a('А') - .05) {
    const strobe = t > a('убийца') - .15 && t < a('убийца') + .55 ? (Math.floor(t * 30) % 3 === 0 ? .25 : 1) : 1;
    const open = ramp(t, 0, .5);
    look.tint = look.tint.map(v => v * (.55 + .45 * open) * strobe); look.vignette += .15;
  }
  const dk = t < a('остальном') && t > a('началось') ? ramp(t, a('замолчало') - .1, a('навсегда') + .2) : 0;
  if (where === 'cont') { look.vignette += .35 * dk; look.tint = look.tint.map(v => v * (1 - .55 * dk)); }
  const end = ramp(t, DUR - 1.0, DUR - .05); look.tint = look.tint.map(v => v * (1 - .6 * end));
  look.blur = cp.moving > .15 ? 12 : 0;
  look.flash = t >= a('убийца') && t < a('убийца') + 2 / FPS ? .55 : 0;       // the hook's hit
  // ---- auto-framing: the camera turns to keep the shot's main character (or the pair) in the middle, never off to the side
  if (cp.moving < .05) {
    cam.updateMatrixWorld(true); const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); const cands = [];
    for (const [k, c] of Object.entries(cast)) {
      if (!c.mesh.visible || k === 'pass' || k === 'dexM' || k === 'waiter' || Math.abs(c.mesh.rotation.z) > .1) continue;
      const m = c.mesh.position, hh = (c.look.height || 1.7) * c.mesh.scale.x, head = new THREE.Vector3(m.x, m.y + hh * .84, m.z), d = head.clone().sub(cam.position), dist = d.length(); if (dist < .3) continue;
      cands.push({ k, head, dist, ang: Math.acos(Math.max(-1, Math.min(1, d.normalize().dot(fwd)))) });
    }
    cands.sort((p, q) => p.ang - q.ang);
    if (cands.length && cands[0].ang < .6) {
      const p0 = cands[0]; const sum = p0.head.clone().multiplyScalar(2); let wsum = 2;
      for (const c of cands.slice(1)) if (c.ang < .28 && c.head.distanceTo(p0.head) < 2.6) { sum.add(c.head); wsum++; }
      const tgt = sum.multiplyScalar(1 / wsum), yoff = THREE.MathUtils.lerp(.04, .34, THREE.MathUtils.clamp((cam.fov - 30) / 30, 0, 1));
      tgt.y -= yoff; cam.up.set(0, 1, 0); cam.lookAt(tgt); look.focus = p0.dist;
      // a pair must fit: widen the lens until every included head sits inside the frame with room for the body
      cam.updateMatrixWorld(true); let mx = 0;
      for (const c of [p0, ...cands.slice(1).filter(c => c.ang < .28 && c.head.distanceTo(p0.head) < 2.6)]) mx = Math.max(mx, Math.abs(c.head.clone().project(cam).x));
      if (mx > .58) { cam.fov = Math.min(72, 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * mx / .58) * 180 / Math.PI); cam.updateProjectionMatrix(); }
      cam.rotateZ(.0018 * Math.sin(t * 4.4));
    }
  }
  return look;
}

// ---------------------------------------------------------------- on-screen cards (drawn over the frame)
export function overlayBase(g, t, ctx) {
  const { W: Wd, H: Hd, cam } = ctx, a = A, s = Wd / 1080;
  // ---- cinematic layer: lens flares on every visible light, film grain, blood-ink wipes on the big cuts
  { const fl = dyn.flares && dyn.flares[dyn.where];
    if (fl) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const [pf, color, k0] of fl) {
        const wp = pf(), v = wp.clone().project(cam); if (v.z < 0 || v.z > 1) continue;
        const x = (v.x * .5 + .5) * Wd, y = (-v.y * .5 + .5) * Hd; if (x < -Wd * .15 || x > Wd * 1.15 || y < -Hd * .15 || y > Hd * 1.15) continue;
        const dist = cam.position.distanceTo(wp), sc = Math.max(.55, Math.min(1.7, 5 / dist)), k = (typeof k0 === 'number' ? k0 : 1) * (.85 + .15 * Math.sin(t * 17 + x));
        const R = 120 * s * sc * k, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, color + '66'); gr.addColorStop(.35, color + '22'); gr.addColorStop(1, color + '00');
        g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
        const sw = 640 * s * sc * k, sg = g.createLinearGradient(x - sw, y, x + sw, y); sg.addColorStop(0, color + '00'); sg.addColorStop(.5, color + '55'); sg.addColorStop(1, color + '00'); g.fillStyle = sg; g.fillRect(x - sw, y - 3 * s, sw * 2, 6 * s);
        for (const [m, rr, al] of [[.35, 26, '30'], [.7, 16, '22'], [-.5, 34, '1c']]) { const fx = Wd / 2 + (x - Wd / 2) * -m, fy = Hd / 2 + (y - Hd / 2) * -m, fg = g.createRadialGradient(fx, fy, 0, fx, fy, rr * s * k); fg.addColorStop(0, color + al); fg.addColorStop(1, color + '00'); g.fillStyle = fg; g.fillRect(fx - rr * s, fy - rr * s, rr * 2 * s, rr * 2 * s); }
      }
      g.restore();
    }
    g.save(); for (let i = 0; i < 380; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * Wd, Math.random() * Hd, 1.6 * s + 1, 1.6 * s + 1); } g.restore();
    for (const t0 of [a('А') - .02, a('началось') - .1, a('финале') - .05, a('мальчик') - .15]) {
      const dt = t - t0; if (dt < -.1 || dt > .32) continue;
      const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), cover = dt < .02 ? sm((dt + .1) / .12) : 1 - sm((dt - .02) / .3);
      if (cover < .02) continue;
      { const u = (dt + .1) / .42, cxw = (-.45 + 1.9 * u) * Wd, bw = .95 * Wd, sk = .22 * Hd;
        g.save(); g.fillStyle = '#b0101e'; g.beginPath(); g.moveTo(cxw - bw / 2 + sk, 0); g.lineTo(cxw + bw / 2 + sk, 0); g.lineTo(cxw + bw / 2 - sk, Hd); g.lineTo(cxw - bw / 2 - sk, Hd); g.closePath(); g.fill();
        g.strokeStyle = '#ffe8e8'; g.lineWidth = 10 * s; g.beginPath(); g.moveTo(cxw + bw / 2 + sk, 0); g.lineTo(cxw + bw / 2 - sk, Hd); g.stroke(); g.restore(); }
    }
  }
}

// ---------------------------------------------------------------- CARDS: the motion-graphics layer (drawn on its own transparent layer)
export function overlayCards(g, t, ctx) {
  const { W: Wd, H: Hd } = ctx, a = A, s = Wd / 1080;
  const cl = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const E = {
    out: x => 1 - Math.pow(1 - cl(x), 3),
    back: x => { x = cl(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    io: x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    el: x => { x = cl(x); return x === 0 || x === 1 ? x : Math.pow(2, -9 * x) * Math.sin((x * 10 - .75) * (2 * Math.PI / 3)) + 1; },
  };
  const win = (t0, t1, inD = .45, outD = .35) => (t < t0 || t > t1) ? null : { i: cl((t - t0) / inD), o: cl((t1 - t) / outD), age: t - t0, left: t1 - t };
  const SANS = 'Inter, "Segoe UI Black", sans-serif', SERIF = '"DejaVu Serif", "Liberation Serif", Georgia, serif';
  const font = (w, sz, fam = SANS, it = '') => `${it ? it + ' ' : ''}${w} ${sz * s}px ${fam}`;
  const shOn = (c = 'rgba(0,0,0,.55)', b = 24, y = 10) => { g.shadowColor = c; g.shadowBlur = b * s; g.shadowOffsetY = y * s; };
  const shOff = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const hash = (i, k) => { const z = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return z - Math.floor(z); };
  const txt = (str, x, y, size, o = {}) => {
    g.save(); g.font = font(o.w || 900, size, o.fam, o.it); g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (o.ls) g.letterSpacing = o.ls * s + 'px';
    if (o.sh) shOn(o.shc, o.shb ?? 16, o.shy ?? 6);
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = (o.sw ?? size * .16) * s; g.strokeText(str, x, y); }
    g.fillStyle = o.fill || '#ffffff'; g.fillText(str, x, y); g.restore();
  };
  const panel = (x, y, w, h, o = {}) => {                                           // a glass panel with a gold edge, a soft gloss and an accent bar
    g.save(); shOn('rgba(0,0,0,.6)', 30, 14);
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, o.top || 'rgba(40,20,56,.9)'); gr.addColorStop(1, o.bot || 'rgba(14,8,26,.94)');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, (o.r ?? 30) * s); g.fill(); shOff();
    const eg = g.createLinearGradient(x, y, x + w, y + h); eg.addColorStop(0, o.edgeA || '#ffd774'); eg.addColorStop(.5, 'rgba(255,255,255,.35)'); eg.addColorStop(1, o.edgeA || '#ffd774');
    g.strokeStyle = eg; g.lineWidth = 3.5 * s; g.stroke(); g.save(); g.clip();
    const gl = g.createLinearGradient(0, y, 0, y + h * .55); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(x, y, w, h * .55);
    if (o.accent) { g.fillStyle = o.accent; g.fillRect(x, y, 14 * s, h); } g.restore(); g.restore();
  };

  // ---------- the progress bar: it fills as the story moves and ends on a flag, THE CHOICE
  if (t < a('вопрос') + .3) {
    const x0 = 56 * s, x1 = Wd - 56 * s, y = 30 * s, h = 12 * s, p = cl(t / DUR), fx = x0 + (x1 - x0) * (a('вопрос') / DUR);
    g.save(); g.fillStyle = 'rgba(10,6,20,.6)'; g.beginPath(); g.roundRect(x0, y, x1 - x0, h, h / 2); g.fill();
    const fw = (x1 - x0) * p; if (fw > h) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#ff6a7a'); gr.addColorStop(1, '#e01c2e'); shOn('rgba(255,40,60,.9)', 16, 0); g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y, fw, h, h / 2); g.fill(); shOff(); }
    for (const c of [a('Знакомьтесь'), a('Приёмный'), a('началось'), a('Но', 2), a('поворот')]) { const cx = x0 + (x1 - x0) * (c / DUR); g.fillStyle = t >= c ? '#ffffff' : 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(cx, y + h / 2, 5 * s, 0, 6.29); g.fill(); }
    const pul = 1 + .15 * Math.sin(t * 6); g.translate(fx, y + h / 2); g.scale(pul, pul); shOn('rgba(255,215,116,.9)', 18, 0); g.fillStyle = '#ffd774'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 * s : 20 * s, an = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill(); shOff(); g.restore();
    if (t < a('вопрос')) txt('ВЫБОР', fx, y + 58 * s, 24, { fill: '#ffd774', stroke: '#140808', ls: 2 });
  }

  // ---------- the promise: "watch to the end"
  { const w = win(a('Досмотри') - .1, a('самому') + .5, .5, .4);
    if (w) { const e = E.back(w.i), ex = E.io(1 - w.o), py = Hd * .115 + (1 - e) * -Hd * .2 - ex * Hd * .15, pw = Wd * .86, ph = 168 * s;
      g.save(); g.globalAlpha = cl(w.i * 2) * cl(w.o * 2); panel(Wd / 2 - pw / 2, py - ph / 2, pw, ph, { accent: '#e01c2e', edgeA: '#ff5a6a' });
      const ex0 = Wd / 2 - pw / 2 + 92 * s, ey = py; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex0, ey, 44 * s, 26 * s, 0, 0, 6.29); g.fill(); g.fillStyle = '#e01c2e'; g.beginPath(); g.arc(ex0 + Math.sin(t * 3) * 7 * s, ey, 17 * s, 0, 6.29); g.fill(); g.fillStyle = '#140808'; g.beginPath(); g.arc(ex0 + Math.sin(t * 3) * 7 * s, ey, 8 * s, 0, 6.29); g.fill();
      txt('ДОСМОТРИ ДО КОНЦА', Wd / 2 + 60 * s, py - 20 * s, 56, { fill: '#ffd774', ls: 1 }); txt('в финале выбирать будешь ты', Wd / 2 + 60 * s, py + 40 * s, 34, { fill: '#ffffff', w: 700 }); g.restore(); } }

  // ---------- the DEXTER title: letters pop in, blood runs down from every one of them
  { const w = win(a('Знакомьтесь') + .05, a('Декстер') + 1.6, .3, .3);
    if (w) { const size = 150, word = 'DEXTER', y = Hd * .092; g.save(); g.font = font(900, size); g.letterSpacing = 6 * s + 'px'; const ws = [...word].map(c => g.measureText(c).width), tot = ws.reduce((p, q) => p + q, 0); g.restore();
      g.save(); g.globalAlpha = cl(w.o * 2); let x = Wd / 2 - tot / 2;
      g.fillStyle = 'rgba(120,6,16,.55)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(Wd / 2 + (k - 1.5) * 150 * s, y + 6 * s, (90 + k * 14) * s * E.out(w.age / .5), 56 * s * E.out(w.age / .5), 0, 0, 6.29); g.fill(); }
      [...word].forEach((c, i) => { const k = E.back((w.age - i * .06) / .38), cx = x + ws[i] / 2; x += ws[i];
        g.save(); g.translate(cx, y); g.scale(.4 + .6 * k, .4 + .6 * k); g.globalAlpha *= cl(k * 2); txt(c, 0, 0, size, { fill: '#e8142a', stroke: '#140404', sw: 20, sh: true, shc: 'rgba(0,0,0,.65)', shb: 20, shy: 10 }); g.restore();
        const len = (30 + 95 * hash(i, 3)) * s * E.out((w.age - .5 - i * .05) / 1.0); if (len > 2) { const dx = cx + (hash(i, 7) - .5) * 30 * s, top = y + size * .32 * s; g.fillStyle = '#e8142a'; g.strokeStyle = '#140404'; g.lineWidth = 4 * s;
          g.beginPath(); g.moveTo(dx - 9 * s, top); g.quadraticCurveTo(dx - 4 * s, top + len * .6, dx - 6 * s, top + len); g.arc(dx, top + len, 6 * s, Math.PI, 0, true); g.quadraticCurveTo(dx + 4 * s, top + len * .6, dx + 9 * s, top); g.closePath(); g.fill(); } });
      const k2 = E.back((w.age - .55) / .4), pw = 560 * s, ph = 56 * s; g.globalAlpha = cl(w.o * 2) * cl(k2 * 2); g.translate(Wd / 2, y + 128 * s); g.scale(k2, k2); g.fillStyle = 'rgba(20,8,24,.82)'; g.strokeStyle = '#ffd774'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill(); g.stroke(); txt('1 СЕЗОН  ·  SHOWTIME  ·  2006', 0, 1 * s, 28, { fill: '#ffd774', ls: 1.5 }); g.restore(); } }

  // ---------- Dexter's ID card
  { const w = win(a('Декстер') + .2, a('Эксперт') + 1.5, .5, .4);
    if (w) { const e = E.back(w.i), ex = E.io(1 - w.o), cw = 880 * s, ch = 250 * s, cx = Wd / 2 + (1 - e) * -Wd * .9 + ex * Wd * .9, cy = Hd * .235;
      g.save(); g.translate(cx, cy); g.rotate(-.03 + (1 - e) * -.18); shOn('rgba(0,0,0,.6)', 30, 16);
      g.fillStyle = '#f2e8cc'; g.beginPath(); g.roundRect(-cw / 2, -ch / 2, cw, ch, 22 * s); g.fill(); shOff(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 4 * s; g.stroke(); g.save(); g.clip();
      g.fillStyle = '#14284a'; g.fillRect(-cw / 2, -ch / 2, cw, 56 * s); g.fillStyle = '#ffd774'; g.fillRect(-cw / 2, -ch / 2 + 56 * s, cw, 5 * s);
      txt('MIAMI METRO  ·  ОТДЕЛ ЭКСПЕРТИЗЫ', 0, -ch / 2 + 29 * s, 28, { fill: '#ffd774', ls: 2 });
      g.fillStyle = '#c8d8e8'; g.fillRect(-cw / 2 + 28 * s, -ch / 2 + 86 * s, 150 * s, 140 * s); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-cw / 2 + 103 * s, -ch / 2 + 160 * s, 48 * s, 52 * s, 0, 0, 6.29); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s; g.stroke();
      g.fillStyle = '#2a1d18'; g.beginPath(); g.ellipse(-cw / 2 + 103 * s, -ch / 2 + 130 * s, 48 * s, 24 * s, 0, 0, 6.29); g.fill(); g.fillStyle = '#2a1a2c'; g.fillRect(-cw / 2 + 80 * s, -ch / 2 + 158 * s, 14 * s, 5 * s); g.fillRect(-cw / 2 + 112 * s, -ch / 2 + 158 * s, 14 * s, 5 * s);
      const tx = -cw / 2 + 216 * s, name = 'МОРГАН, ДЕКСТЕР', n = Math.floor(name.length * cl((w.age - .35) / .6));
      txt(name.slice(0, n), tx, -ch / 2 + 110 * s, 52, { fill: '#2a1a2c', align: 'left', ls: 1 }); txt('эксперт-криминалист · анализ следов крови', tx, -ch / 2 + 160 * s, 28, { fill: '#5a4a6a', align: 'left', w: 700 });
      g.fillStyle = '#2a1a2c'; for (let k = 0; k < 28; k++) g.fillRect(tx + k * 9 * s, -ch / 2 + 190 * s, (hash(k, 4) > .5 ? 5 : 2.5) * s, 38 * s); txt('ID 0417', cw / 2 - 150 * s, -ch / 2 + 212 * s, 26, { fill: '#5a4a6a', ls: 2 });
      g.restore(); g.fillStyle = '#e8b83a'; g.strokeStyle = '#6a4a10'; g.lineWidth = 4 * s; g.beginPath(); g.arc(cw / 2 - 70 * s, -ch / 2 + 128 * s, 38 * s, 0, 6.29); g.fill(); g.stroke(); txt('★', cw / 2 - 70 * s, -ch / 2 + 130 * s, 44, { fill: '#6a4a10' });
      g.restore(); } }

  // ---------- the Dark Passenger: a glitching title
  { const w = win(a('Тёмным') + .1, a('Оно') - .2, .3, .3);
    if (w) { const j = Math.floor(t * 24), off = (hash(j, 1) - .5) * 14 * s * (hash(j, 2) > .6 ? 1.6 : .5), y = Hd * .165, sc = 1 + .03 * Math.sin(t * 20) * (hash(j, 5) > .8 ? 2 : 0);
      g.save(); g.globalAlpha = cl(w.i * 2) * cl(w.o * 2); g.translate(Wd / 2, y); g.scale(sc, sc);
      g.globalCompositeOperation = 'lighter'; txt('ТЁМНЫЙ ПАССАЖИР', -off, 0, 78, { fill: '#ff2a6a', ls: 2 }); txt('ТЁМНЫЙ ПАССАЖИР', off, 0, 78, { fill: '#2affd8', ls: 2 }); g.globalCompositeOperation = 'source-over';
      txt('ТЁМНЫЙ ПАССАЖИР', 0, 0, 78, { fill: '#e8fff6', ls: 2, sh: true, shc: 'rgba(40,255,190,.9)', shb: 34, shy: 0 });
      g.beginPath(); g.rect(-Wd / 2, -60 * s, Wd, 120 * s); g.clip(); g.fillStyle = 'rgba(0,20,16,.28)'; for (let yy = -60; yy < 60; yy += 6) g.fillRect(-Wd / 2, yy * s, Wd, 2 * s); g.restore();
      g.save(); g.globalAlpha = cl(w.i * 2) * cl(w.o * 2); txt('живёт внутри него', Wd / 2, y + 66 * s, 30, { fill: '#8affd8', w: 700, ls: 3 }); g.restore(); } }

  // ---------- Harry's Code: a notebook that opens, the rules are written in ink, a stamp lands
  { const t0 = a('Кодекс') - .05, t1 = a('заслужил') + 1.7, w = win(t0, t1, .5, .4);
    if (w) { const slide = E.back(w.i), sink = E.io(1 - w.o), nw = 910 * s, nh = 470 * s, cx = Wd / 2, cy = Hd * .205 + (1 - slide) * Hd * .45 + sink * Hd * .45, fl = E.io((w.age - .55) / .5);
      g.save(); g.globalAlpha = cl(w.o * 2.5); g.translate(cx, cy); g.rotate(-.035 + (1 - slide) * .22); shOn('rgba(0,0,0,.65)', 40, 22);
      if (fl < .5) { g.save(); g.scale(1 - 2 * fl, 1);                                                                        // the cover
        const cg = g.createLinearGradient(-nw / 2, 0, nw / 2, 0); cg.addColorStop(0, '#5a0e1a'); cg.addColorStop(.5, '#7a1626'); cg.addColorStop(1, '#4a0a14'); g.fillStyle = cg; g.beginPath(); g.roundRect(-nw / 2, -nh / 2, nw, nh, 26 * s); g.fill(); shOff();
        g.strokeStyle = '#e8b83a'; g.lineWidth = 5 * s; g.beginPath(); g.roundRect(-nw / 2 + 24 * s, -nh / 2 + 24 * s, nw - 48 * s, nh - 48 * s, 14 * s); g.stroke(); txt('КОДЕКС', 0, -20 * s, 110, { fill: '#e8b83a', fam: SERIF, ls: 8, sh: true, shc: 'rgba(0,0,0,.5)', shb: 6, shy: 4 }); txt('Г. МОРГАН', 0, 80 * s, 46, { fill: '#c89a2a', fam: SERIF, ls: 6 }); g.restore();
      } else { g.save(); g.scale(2 * fl - 1, 1);                                                                              // the page
        g.fillStyle = '#f6ebc9'; g.beginPath(); g.roundRect(-nw / 2, -nh / 2, nw, nh, 22 * s); g.fill(); shOff(); g.save(); g.clip();
        const pg = g.createLinearGradient(0, -nh / 2, 0, nh / 2); pg.addColorStop(0, 'rgba(255,255,255,.25)'); pg.addColorStop(1, 'rgba(160,120,60,.18)'); g.fillStyle = pg; g.fillRect(-nw / 2, -nh / 2, nw, nh);
        g.strokeStyle = 'rgba(70,110,170,.35)'; g.lineWidth = 2 * s; for (let yy = -nh / 2 + 150 * s; yy < nh / 2; yy += 62 * s) { g.beginPath(); g.moveTo(-nw / 2, yy); g.lineTo(nw / 2, yy); g.stroke(); }
        g.strokeStyle = 'rgba(200,40,50,.55)'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(-nw / 2 + 90 * s, -nh / 2); g.lineTo(-nw / 2 + 90 * s, nh / 2); g.stroke();
        g.fillStyle = 'rgba(120,80,30,.12)'; g.beginPath(); g.arc(nw / 2 - 120 * s, nh / 2 - 90 * s, 46 * s, 0, 6.29); g.fill(); g.restore();
        for (let k = 0; k < 6; k++) { g.fillStyle = '#9a8a7a'; g.beginPath(); g.arc(-nw / 2 + 36 * s, -nh / 2 + (60 + k * 74) * s, 11 * s, 0, 6.29); g.fill(); }
        const ink = '#2a2a7a', tx = -nw / 2 + 130 * s;
        txt('Кодекс Гарри', tx, -nh / 2 + 78 * s, 74, { fill: '#2a1a2c', fam: SERIF, it: 'italic', align: 'left', w: 800 });
        g.strokeStyle = '#c8202e'; g.lineWidth = 6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, -nh / 2 + 126 * s); g.quadraticCurveTo(tx + 250 * s, -nh / 2 + 140 * s, tx + 560 * s * E.out((w.age - .9) / .5), -nh / 2 + 122 * s); g.stroke();
        const rule = (str, r0, yy, mark) => { const k = cl((t - r0) / .7); if (k <= 0) return; g.save(); g.beginPath(); g.rect(tx - 10 * s, yy - 50 * s, (nw - 150 * s) * k, 100 * s); g.clip(); txt(str, tx, yy, 50, { fill: ink, fam: SERIF, it: 'italic', align: 'left', w: 700 }); g.restore();
          if (k < 1) { g.fillStyle = '#140808'; g.beginPath(); g.arc(tx + (nw - 150 * s) * k, yy + 8 * s, 5 * s, 0, 6.29); g.fill(); } else { const m = E.back((t - r0 - .7) / .3); g.save(); g.translate(nw / 2 - 90 * s, yy); g.scale(m, m); g.strokeStyle = '#1e9a4a'; g.lineWidth = 10 * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-28 * s, 2 * s); g.lineTo(-8 * s, 24 * s); g.lineTo(30 * s, -22 * s); g.stroke(); g.restore(); } };
        rule('1.  Не попадись', a('попадись') - .05, -nh / 2 + 200 * s); rule('2.  Только виновные', a('выбирай') - .05, -nh / 2 + 292 * s);
        const sk = E.el((t - a('заслужил') - .15) / .5); if (sk > 0) { g.save(); g.translate(nw / 2 - 250 * s, nh / 2 - 70 * s); g.rotate(-.2); g.scale(sk * 1.1, sk * 1.1); g.globalAlpha *= cl(sk * 3); g.strokeStyle = '#c8202e'; g.lineWidth = 7 * s; g.beginPath(); g.roundRect(-170 * s, -42 * s, 340 * s, 84 * s, 12 * s); g.stroke(); txt('ЗАПОМНИ', 0, 3 * s, 54, { fill: '#c8202e', ls: 4 }); g.restore(); }
        g.restore(); }
      for (const sx of [-1, 1]) { g.save(); g.translate(sx * (nw / 2 - 70 * s), -nh / 2 + 6 * s); g.rotate(sx * .5); g.fillStyle = 'rgba(232,214,160,.88)'; g.fillRect(-52 * s, -16 * s, 104 * s, 32 * s); g.restore(); }
      g.restore(); } }

  // ---------- teaser cards: kinetic type
  { const w = win(a('странное') - .1, a('хранит') + 1.0, .4, .3);
    if (w) { const e = E.io(w.i), ex = E.io(1 - w.o), y = Hd * .16, bw = Wd * .92;
      g.save(); g.translate(0, y); g.transform(1, 0, -.18, 1, 0, 0); g.globalAlpha = cl(w.o * 2); shOn('rgba(0,0,0,.6)', 24, 10); g.fillStyle = '#d0101e'; g.fillRect(-Wd * .1 + (1 - e) * -Wd + ex * Wd, -92 * s, bw + Wd * .1, 184 * s); shOff();
      g.fillStyle = '#ffffff'; g.fillRect(-Wd * .1 + (1 - e) * -Wd + ex * Wd, 80 * s, bw + Wd * .1, 8 * s); g.restore();
      ['ЭТО ЕЩЁ', 'НЕ ВСЁ'].forEach((word, i) => { const k = E.el((w.age - .15 - i * .18) / .45), sc = 2.4 - 1.4 * k; if (k <= 0) return; g.save(); g.globalAlpha = cl(w.o * 2) * cl(k * 3); g.translate(Wd / 2, y + (i ? 46 : -42) * s); g.scale(sc, sc); txt(word, 0, 0, 84, { fill: '#ffffff', stroke: '#6a0a14', sw: 16, sh: true, shc: 'rgba(0,0,0,.5)' }); g.restore(); }); } }
  { const w = win(a('вмешивается') - .1, a('вмешивается') + 1.8, .35, .3);
    if (w) { const y = Hd * .15; g.save(); g.globalAlpha = cl(w.o * 2);
      const px = Wd * .82 + (1 - E.out(w.i)) * Wd * .3; g.fillStyle = 'rgba(8,6,16,.9)'; g.beginPath(); g.ellipse(px, y + 10 * s, 120 * s, 150 * s, 0, 0, 6.29); g.fill(); shOn('rgba(80,255,200,.95)', 30, 0); g.fillStyle = '#8affd8'; for (const dx of [-38, 36]) { g.beginPath(); g.ellipse(px + dx * s, y - 10 * s, 18 * s, 11 * s, 0, 0, 6.29); g.fill(); } shOff();
      const fl = Math.sin(t * 40) > .55 && Math.sin(t * 5) > .3 ? .35 : 1; g.globalAlpha *= fl; txt('КТО-ТО ЕЩЁ…', Wd * .42, y, 100, { fill: '#ffffff', stroke: '#2a0a14', sw: 18, sh: true, shc: 'rgba(224,28,46,.85)', shb: 36, shy: 0 }); g.restore(); } }
  { const w = win(a('ухажёра') - .1, a('ухажёра') + 1.9, .4, .3);
    if (w) { const y = Hd * .15, e = E.out(w.i); g.save(); g.globalAlpha = cl(w.o * 2);
      const rg = g.createRadialGradient(Wd / 2, y, 10 * s, Wd / 2, y, 420 * s); rg.addColorStop(0, 'rgba(255,215,116,.28)'); rg.addColorStop(1, 'rgba(255,215,116,0)'); g.fillStyle = rg; g.fillRect(0, y - 300 * s, Wd, 600 * s);
      g.strokeStyle = '#ffd774'; g.lineWidth = 4 * s; for (const [r, k] of [[250, 1], [180, .7]]) { g.globalAlpha = cl(w.o * 2) * .85; g.beginPath(); g.arc(Wd / 2, y, (r + (1 - e) * 220) * s * k, 0, 6.29); g.stroke(); }
      g.globalAlpha = cl(w.o * 2); for (const an of [0, 1.57, 3.14, 4.71]) { g.beginPath(); g.moveTo(Wd / 2 + Math.cos(an) * 160 * s, y + Math.sin(an) * 160 * s); g.lineTo(Wd / 2 + Math.cos(an) * 300 * s, y + Math.sin(an) * 300 * s); g.stroke(); }
      g.translate(Wd / 2, y); g.scale(.6 + .4 * E.el(w.age / .5), .6 + .4 * E.el(w.age / .5)); txt('ЗАПОМНИ ЕГО', 0, 0, 100, { fill: '#ffd774', stroke: '#140808', sw: 18, sh: true, shc: 'rgba(0,0,0,.6)' }); g.restore(); } }

  // ---------- the newspaper
  { const w = win(a('Газеты') + .1, a('безупречно') - .5, .6, .45);
    if (w) { const e = E.out(w.i), ex = E.io(1 - w.o), rot = (1 - e) * -Math.PI * 3 + ex * Math.PI * 1.5 - .05, sc = (.12 + .88 * e) * (1 - ex * .8), pw = 900 * s, ph = 600 * s;
      g.save(); g.globalAlpha = cl(w.o * 3); g.translate(Wd / 2, Hd * .255); g.rotate(rot); g.scale(sc, sc); shOn('rgba(0,0,0,.7)', 40, 24);
      g.fillStyle = '#ece1c4'; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, 10 * s); g.fill(); shOff(); g.save(); g.clip();
      g.fillStyle = 'rgba(150,110,60,.12)'; g.fillRect(-pw / 2, -ph / 2, pw, ph);
      txt('ВЕСТНИК МАЙАМИ', 0, -ph / 2 + 56 * s, 64, { fill: '#1a1218', fam: SERIF, w: 800, ls: 2 }); g.fillStyle = '#1a1218'; g.fillRect(-pw / 2 + 30 * s, -ph / 2 + 100 * s, pw - 60 * s, 5 * s); g.fillRect(-pw / 2 + 30 * s, -ph / 2 + 112 * s, pw - 60 * s, 2 * s);
      const h1 = 'УБИЙЦА ИЗ', h2 = 'РЕФРИЖЕРАТОРА', n1 = Math.floor(h1.length * cl((w.age - .5) / .4)), n2 = Math.floor(h2.length * cl((w.age - .85) / .5));
      txt(h1.slice(0, n1), 0, -ph / 2 + 190 * s, 96, { fill: '#14080c', fam: SERIF, w: 900 }); txt(h2.slice(0, n2), 0, -ph / 2 + 296 * s, 74, { fill: '#a0101e', fam: SERIF, w: 900 });
      g.fillStyle = '#9a9aa4'; g.fillRect(-pw / 2 + 40 * s, -ph / 2 + 366 * s, 330 * s, 190 * s); g.fillStyle = '#e8eef4'; g.fillRect(-pw / 2 + 80 * s, -ph / 2 + 430 * s, 200 * s, 80 * s); g.fillStyle = '#2a5ab0'; g.fillRect(-pw / 2 + 80 * s, -ph / 2 + 490 * s, 200 * s, 14 * s); g.fillStyle = '#e8eef4'; g.fillRect(-pw / 2 + 280 * s, -ph / 2 + 452 * s, 70 * s, 58 * s);
      g.fillStyle = '#2a2a32'; for (const cx of [-pw / 2 + 120 * s, -pw / 2 + 320 * s]) { g.beginPath(); g.arc(cx, -ph / 2 + 514 * s, 20 * s, 0, 6.29); g.fill(); }
      g.fillStyle = '#6a6a74'; for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) g.fillRect(-pw / 2 + 400 * s + c * 245 * s, -ph / 2 + 372 * s + r * 26 * s, (c ? 200 : 220) * s - (r % 3) * 18 * s, 8 * s);
      g.restore(); g.restore(); } }

  // ---------- brothers
  { const w = win(a('брат') - .05, a('мальчик') - .1, .5, .35);
    if (w) { const y = Hd * .17, e = E.out(w.i), gap = 330 * s * (1 - e) + 150 * s; g.save(); g.globalAlpha = cl(w.o * 2);
      for (const sg of [-1, 1]) { const x = Wd / 2 + sg * gap; g.fillStyle = sg < 0 ? '#2f86b0' : '#3a4a78'; g.strokeStyle = '#140808'; g.lineWidth = 6 * s; g.beginPath(); g.ellipse(x, y + 70 * s, 62 * s, 74 * s, 0, 0, 6.29); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y - 20 * s, 56 * s, 60 * s, 0, 0, 6.29); g.fill(); g.stroke(); g.fillStyle = '#2a1d18'; g.beginPath(); g.ellipse(x, y - 56 * s, 56 * s, 28 * s, 0, 0, 6.29); g.fill(); }
      shOn('rgba(255,70,90,.95)', 24, 0); g.strokeStyle = '#ff4a5a'; g.lineWidth = 7 * s; g.setLineDash([16 * s, 10 * s]); g.lineDashOffset = -t * 60 * s; g.beginPath(); g.moveTo(Wd / 2 - gap + 70 * s, y + 30 * s); g.lineTo(Wd / 2 + gap - 70 * s, y + 30 * s); g.stroke(); g.setLineDash([]); shOff();
      const k = E.el((w.age - .3) / .5); g.translate(Wd / 2, y + 215 * s); g.scale(k, k); txt('БРАТЬЯ', 0, 0, 104, { fill: '#ffffff', stroke: '#140808', sw: 20, sh: true }); g.restore(); } }

  // ---------- THE CHOICE
  { const w = win(a('финале') + .6, a('выбирает') - .1, .4, .3);
    if (w) { const y = Hd * .17, k = E.el(w.age / .6); g.save(); g.globalAlpha = cl(w.o * 2);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6 * s; g.beginPath(); g.arc(Wd / 2, y, (80 + 420 * E.out(w.age / .7)) * s, 0, 6.29); g.globalAlpha = cl(w.o * 2) * (1 - E.out(w.age / .7)); g.stroke(); g.globalAlpha = cl(w.o * 2);
      const sp = E.out(w.age / .5) * 330 * s; shOn('rgba(0,0,0,.6)', 14, 4); g.fillStyle = '#e8323e'; g.fillRect(Wd / 2 - sp - 120 * s, y + 80 * s, sp, 10 * s); g.fillStyle = '#4a9aff'; g.fillRect(Wd / 2 + 120 * s, y + 80 * s, sp, 10 * s); shOff();
      g.translate(Wd / 2, y); g.scale(k, k); txt('ВЫБОР', 0, 0, 130, { fill: '#ffffff', stroke: '#140808', sw: 22, sh: true }); g.restore(); } }

  // ---------- the collection: a crate of glass slides, a red drop lands in a slot at every kill
  { const s0 = a('После') + .3, s1 = a('коллекция') + 1.4, w = win(s0, s1, .4, .35);
    if (w) { const cx = Wd / 2, cy = Hd * .8, e = E.back(w.i), cw = 700 * s, ch = 170 * s, n = Math.min(7, Math.floor((t - s0) / ((a('открытки') - s0) / 7)) + 1);
      g.save(); g.globalAlpha = cl(w.o * 2); g.translate(cx, cy + (1 - e) * 240 * s); shOn('rgba(0,0,0,.6)', 26, 14);
      const wg = g.createLinearGradient(0, -ch / 2, 0, ch / 2); wg.addColorStop(0, '#8a5a30'); wg.addColorStop(1, '#4a2a14'); g.fillStyle = wg; g.beginPath(); g.roundRect(-cw / 2, -ch / 2 + 40 * s, cw, ch - 40 * s, 20 * s); g.fill(); shOff();
      for (let i = 0; i < 7; i++) { const x = (-258 + i * 86) * s, filled = i < n, drop = filled ? cl((t - s0 - i * ((a('открытки') - s0) / 7)) / .35) : 0;
        g.fillStyle = 'rgba(200,232,248,.82)'; g.strokeStyle = 'rgba(20,10,30,.9)'; g.lineWidth = 4 * s; g.beginPath(); g.roundRect(x - 28 * s, -ch / 2 - 40 * s, 56 * s, 150 * s, 8 * s); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 20 * s, -ch / 2 - 30 * s, 8 * s, 120 * s);
        if (filled) { const dy = (1 - E.out(drop)) * -170 * s, rr = 13 * s * (drop < 1 ? 1 : 1); g.fillStyle = '#c8101e'; g.strokeStyle = '#4a0610'; g.lineWidth = 3 * s; g.beginPath(); g.ellipse(x, -ch / 2 + 10 * s + dy, rr, rr * (drop < 1 ? 1.4 : 1.05), 0, 0, 6.29); g.fill(); g.stroke(); } }
      g.fillStyle = '#6a3a1c'; g.fillRect(-cw / 2, -ch / 2 + 74 * s, cw, 10 * s); g.fillStyle = '#d8b050'; g.strokeStyle = '#6a4a10'; g.lineWidth = 3 * s; g.beginPath(); g.roundRect(-150 * s, ch / 2 - 36 * s, 300 * s, 52 * s, 10 * s); g.fill(); g.stroke(); txt('КОЛЛЕКЦИЯ', 0, ch / 2 - 10 * s, 34, { fill: '#3a2410', ls: 4 }); for (const sx of [-130, 130]) { g.fillStyle = '#6a4a10'; g.beginPath(); g.arc(sx * s, ch / 2 - 10 * s, 5 * s, 0, 6.29); g.fill(); }
      g.restore(); } }

  // ---------- the morning routine from the opening titles, in a rounded frame
  { const m0 = a('остальном') + .35, per = .62, N = 4, m1 = m0 + per * N;
    if (t >= m0 && t < m1) {
      const idx = Math.floor((t - m0) / per), u = ((t - m0) % per) / per, PH = Hd * .62, pad = 30 * s, cx = Wd / 2, cy = PH * .52 + 20 * s, pop = E.back((t - m0) / .35), out = E.io(1 - cl((m1 - t) / .3));
      g.save(); g.translate(Wd / 2, PH / 2 + 30 * s); g.scale(.85 + .15 * pop, .85 + .15 * pop); g.translate(-Wd / 2, -(PH / 2 + 30 * s)); g.globalAlpha = cl((m1 - t) / .3); shOn('rgba(0,0,0,.65)', 34, 18);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.fill(); shOff(); g.save(); g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.clip();
      g.fillStyle = ['#f6d9a8', '#ffd36a', '#cfe0f0', '#e8f0f4'][idx]; g.fillRect(0, 0, Wd, PH + 40 * s);
      g.translate(cx, cy); const z = 1 + .1 * u; g.scale(z, z); g.translate(-cx, -cy);
      g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 12 * s;
      if (idx === 0) {
        g.fillStyle = '#f2f2f4'; g.beginPath(); g.roundRect(cx - 150 * s, cy + 40 * s, 300 * s, 230 * s, 40 * s); g.fill(); g.stroke(); g.beginPath(); g.arc(cx + 170 * s, cy + 150 * s, 60 * s, -1.2, 1.2); g.stroke();
        g.fillStyle = '#4a2a18'; g.beginPath(); g.ellipse(cx, cy + 60 * s, 130 * s, 26 * s, 0, 0, 6.29); g.fill();
        g.strokeStyle = '#4a2a18'; g.lineWidth = 22 * s; g.beginPath(); g.moveTo(cx - 40 * s, 40 * s); g.quadraticCurveTo(cx - 30 * s + Math.sin(u * 14) * 8 * s, cy * .5, cx, cy + 56 * s); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 10 * s; for (let i = 0; i < 3; i++) { g.beginPath(); for (let y = 0; y < 150; y += 10) g.lineTo(cx - 60 * s + i * 60 * s + Math.sin(y * .08 + u * 9 + i) * 14 * s, cy - 20 * s - y * s * 1.1); g.stroke(); }
      } else if (idx === 1) {
        const sq = Math.sin(Math.min(1, u * 2) * Math.PI) * 26 * s;
        g.fillStyle = '#f08a1c'; g.beginPath(); g.ellipse(cx, cy, (140 * s) - sq * .4, (140 * s) + sq * .3, 0, 0, 6.29); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,230,170,.85)'; g.beginPath(); g.ellipse(cx - 50 * s, cy - 60 * s, 34 * s, 18 * s, -.6, 0, 6.29); g.fill();
        g.fillStyle = '#5a3a62'; for (const sg of [-1, 1]) { g.beginPath(); g.roundRect(cx + sg * (170 * s - sq) - 55 * s, cy - 70 * s, 110 * s, 140 * s, 50 * s); g.fill(); g.stroke(); }
        g.fillStyle = '#c01020'; for (let i = 0; i < 7; i++) { const dy = ((u * 1.6 + i * .17) % 1) * 360 * s; g.beginPath(); g.ellipse(cx - 90 * s + i * 30 * s, cy + 140 * s + dy, 8 * s, 14 * s, 0, 0, 6.29); g.fill(); }
        g.fillStyle = '#c01020'; g.beginPath(); g.ellipse(cx, PH - 40 * s, 170 * s, 36 * s, 0, 0, 6.29); g.fill();
      } else if (idx === 2) {
        g.fillStyle = '#3a2a3e'; g.beginPath(); g.moveTo(cx - 260 * s, cy + 150 * s); g.quadraticCurveTo(cx - 220 * s, cy - 40 * s, cx + 40 * s, cy - 30 * s); g.quadraticCurveTo(cx + 260 * s, cy + 40 * s, cx + 270 * s, cy + 150 * s); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = '#f4f4f6'; g.lineWidth = 22 * s; const k2 = Math.min(1, u * 1.6); g.beginPath(); g.moveTo(cx - 40 * s, cy - 30 * s); g.quadraticCurveTo(cx - 190 * s * k2, cy - 190 * s * k2, cx - 40 * s * k2, cy - 70 * s); g.stroke(); g.beginPath(); g.moveTo(cx - 40 * s, cy - 30 * s); g.quadraticCurveTo(cx + 190 * s * k2, cy - 190 * s * k2, cx + 40 * s * k2, cy - 70 * s); g.stroke();
        g.beginPath(); g.moveTo(cx - 40 * s, cy - 30 * s); g.lineTo(cx - 90 * s * k2, cy + 120 * s); g.moveTo(cx - 40 * s, cy - 30 * s); g.lineTo(cx + 70 * s * k2, cy + 130 * s); g.stroke();
      } else {
        g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, 190 * s, 230 * s, 0, 0, 6.29); g.fill(); g.stroke();
        g.fillStyle = '#e8f4fa'; g.strokeStyle = '#9ab8c8'; g.lineWidth = 6 * s; const sweep = Math.min(1, u * 1.3); g.beginPath(); g.roundRect(cx - 150 * s, cy - 10 * s, 300 * s, 120 * s, 40 * s); g.fill(); g.stroke();
        g.fillStyle = '#ffffff'; g.fillRect(cx - 150 * s, cy + 5 * s, 300 * s * (1 - sweep * .85), 100 * s);
        g.fillStyle = '#b8c4d0'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 10 * s; g.save(); g.translate(cx - 150 * s + sweep * 300 * s, cy + 50 * s); g.rotate(-.3); g.beginPath(); g.roundRect(-30 * s, -70 * s, 60 * s, 70 * s, 8 * s); g.fill(); g.stroke(); g.fillStyle = '#2a1a2c'; g.fillRect(-12 * s, 0, 24 * s, 150 * s); g.restore();
      }
      g.restore(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 12 * s; g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.stroke();
      const ts = ['06:30', '06:42', '06:51', '07:03'][idx]; g.fillStyle = 'rgba(20,8,24,.85)'; g.beginPath(); g.roundRect(pad + 24 * s, 62 * s, 150 * s, 50 * s, 25 * s); g.fill(); txt(ts, pad + 99 * s, 88 * s, 30, { fill: '#ffd774', ls: 2 });
      if (u < .12) { g.fillStyle = `rgba(255,255,255,${.5 * (1 - u / .12)})`; g.beginPath(); g.roundRect(pad, 40 * s, Wd - pad * 2, PH - 20 * s, 40 * s); g.fill(); }
      g.restore();
    }
  }

  // ---------- the question: glass A / B buttons, VS, a comment bubble with replies popping in
  if (t >= a('вопрос') - .1) {
    const q0 = a('вопрос') + .5, hiA = t > a('сестра', 3) - .1 && t < a('Или', 2) - .1, hiB = t > a('брат', 3) - .1;
    const btn = (letter, sub, x, y, c1, c2, hi, delay) => {
      const k = E.back((t - q0 - delay) / .5); if (k <= 0) return; const pl = 1 + (hi ? .05 * Math.sin(t * 14) : 0), bw = 400 * s, bh = 166 * s;
      g.save(); g.translate(x, y); g.scale(k * pl, k * pl); g.globalAlpha = cl(k * 2); shOn(hi ? c2 : 'rgba(0,0,0,.6)', hi ? 44 : 24, hi ? 0 : 12);
      const bg = g.createLinearGradient(0, -bh / 2, 0, bh / 2); bg.addColorStop(0, c2); bg.addColorStop(1, c1); g.fillStyle = bg; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 44 * s); g.fill(); shOff();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4 * s; g.stroke(); g.save(); g.clip(); const gl = g.createLinearGradient(0, -bh / 2, 0, 0); gl.addColorStop(0, 'rgba(255,255,255,.4)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(-bw / 2, -bh / 2, bw, bh / 2); g.restore();
      txt(letter, -bw / 2 + 84 * s, -2 * s, 112, { fill: '#ffffff', stroke: 'rgba(20,8,24,.55)', sw: 14 }); txt(sub, 56 * s, 2 * s, 46, { fill: '#ffffff', ls: 2, sh: true, shc: 'rgba(0,0,0,.45)', shb: 8, shy: 3 }); g.restore();
    };
    btn('Б', 'БРАТ', Wd * .25, Hd * .2, '#a01826', hiB ? '#ff6a76' : '#e8323e', hiB, 0); btn('А', 'СЕСТРА', Wd * .75, Hd * .2, '#1e58b0', hiA ? '#7fc4ff' : '#3a8aea', hiA, .12);
    { const k = E.el((t - q0 - .3) / .5); if (k > 0) { g.save(); g.translate(Wd / 2, Hd * .2); g.scale(k, k); g.fillStyle = '#140c1c'; g.strokeStyle = '#ffd774'; g.lineWidth = 4 * s; g.beginPath(); g.arc(0, 0, 40 * s, 0, 6.29); g.fill(); g.stroke(); txt('VS', 0, 2 * s, 36, { fill: '#ffd774' }); g.restore(); } }
    // the comment bubble: "write in the comments" with replies popping in
    if (t >= a('Пиши') - .1 && t < a('Подпишись') - .1) {
      const k = E.back((t - a('Пиши') + .1) / .45), by = Hd * .905, bw = 940 * s, bh = 150 * s; g.save(); g.translate(Wd / 2, by + (1 - k) * 180 * s); g.globalAlpha = cl(k * 2); shOn('rgba(0,0,0,.6)', 26, 12);
      g.fillStyle = '#f6f4fa'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 40 * s); g.moveTo(-60 * s, -bh / 2); g.lineTo(-90 * s, -bh / 2 - 36 * s); g.lineTo(-20 * s, -bh / 2); g.fill(); shOff();
      g.fillStyle = '#e01c2e'; g.beginPath(); g.arc(-bw / 2 + 80 * s, 0, 46 * s, 0, 6.29); g.fill(); txt('💬', -bw / 2 + 80 * s, 2 * s, 46, { fill: '#fff', w: 400 });
      txt('ПИШИ В КОММЕНТАРИЯХ', 70 * s, -34 * s, 50, { fill: '#2a1a3a', ls: 1 }); txt('А или Б ?', 70 * s, 34 * s, 62, { fill: '#e01c2e' });
      const dots = Math.floor(t * 3) % 4; for (let i = 0; i < 3; i++) { g.fillStyle = i < dots ? '#e01c2e' : '#d4cfe0'; g.beginPath(); g.arc(bw / 2 - 150 * s + i * 34 * s, 40 * s, 9 * s, 0, 6.29); g.fill(); }
      g.restore();
      const replies = [['А', '#3a8aea', 0], ['Б', '#e8323e', .55], ['А', '#3a8aea', 1.05], ['Б', '#e8323e', 1.5]];
      replies.forEach(([l, c, d], i) => { const kk = E.back((t - a('Пиши') - .4 - d) / .4); if (kk <= 0) return; const rx = Wd * (.18 + (i % 4) * .215), ry = Hd * .8 - (i % 2) * 16 * s; g.save(); g.translate(rx, ry); g.scale(kk, kk); g.globalAlpha = cl(kk * 2); shOn('rgba(0,0,0,.5)', 14, 6); g.fillStyle = 'rgba(246,244,250,.96)'; g.beginPath(); g.roundRect(-82 * s, -34 * s, 164 * s, 68 * s, 34 * s); g.fill(); shOff(); g.fillStyle = c; g.beginPath(); g.arc(-44 * s, 0, 24 * s, 0, 6.29); g.fill(); txt(l, -44 * s, 2 * s, 30, { fill: '#fff' }); txt('♥ ' + (3 + i * 4), 28 * s, 2 * s, 26, { fill: '#e01c2e', w: 800 }); g.restore(); });
    }
  }
  { const w = win(a('Ответишь') - .1, a('сезоне') - .4, .4, .3);
    if (w) { const e = E.back(w.i), pw = Wd * .9, ph = 112 * s, y = Hd * .077 - (1 - e) * 120 * s; g.save(); g.globalAlpha = cl(w.o * 2) * cl(w.i * 2); panel(Wd / 2 - pw / 2, y - ph / 2, pw, ph, { accent: '#2affd0', edgeA: '#2affd0', top: 'rgba(8,36,32,.9)', bot: 'rgba(4,16,16,.94)' }); txt('Б  =  ТВОЙ ТЁМНЫЙ ПАССАЖИР', Wd / 2 + 8 * s, y + 2 * s, 46, { fill: '#c8ffe8', ls: 1, sh: true, shc: 'rgba(40,255,190,.8)', shb: 22, shy: 0 }); g.restore(); } }

  // ---------- season 2 poster and the subscribe button
  { const w = win(a('сезоне') - .2, DUR - .1, .5, .35);
    if (w) { const e = E.back(w.i), pw = Wd * .74, ph = 150 * s, y = Hd * .072 - (1 - e) * 150 * s; g.save(); g.globalAlpha = cl(w.i * 2); panel(Wd / 2 - pw / 2, y - ph / 2, pw, ph, { accent: '#ffd774' });
      const k = E.el((w.age - .15) / .6); g.save(); g.translate(Wd / 2 - pw / 2 + 100 * s, y); g.scale(k, k); txt('2', 0, 0, 150, { fill: '#ffd774', stroke: '#140808', sw: 18, sh: true }); g.restore();
      txt('СЕЗОН ВТОРОЙ', Wd / 2 + 70 * s, y - 24 * s, 46, { fill: '#ffffff', ls: 2 }); txt('на него начнётся охота', Wd / 2 + 70 * s, y + 34 * s, 32, { fill: '#ff8a96', w: 700 });
      for (let i = 0; i < 6; i++) { g.fillStyle = (Math.floor(t * 6) + i) % 2 ? '#e01c2e' : '#2a5ac8'; g.fillRect(Wd / 2 - pw / 2 + 24 * s + i * (pw - 48 * s) / 6, y + ph / 2 - 14 * s, (pw - 48 * s) / 6 - 4 * s, 8 * s); } g.restore(); } }
  { const w = win(a('Подпишись') - .1, DUR - .1, .45, .3);
    if (w) { const e = E.back(w.i), press = cl((t - a('Подпишись') - .55) / .12), done = t > a('Подпишись') + .7, y = Hd * .79, bw = 640 * s, bh = 118 * s, sc = e * (1 - .07 * Math.sin(Math.min(1, press * 2) * Math.PI) * (press < 1 ? 1 : 0));
      g.save(); g.translate(Wd / 2, y); g.scale(sc, sc); g.globalAlpha = cl(w.i * 2); shOn(done ? 'rgba(0,0,0,.5)' : 'rgba(224,28,46,.8)', 30, 10);
      g.fillStyle = done ? '#4a4a58' : '#e01c2e'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); g.fill(); shOff(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4 * s; g.stroke();
      g.save(); g.translate(-bw / 2 + 80 * s, 0); g.rotate(done ? Math.sin(t * 14) * .35 * Math.max(0, 1 - (t - a('Подпишись') - .7) * 1.2) : 0); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-26 * s, 22 * s); g.quadraticCurveTo(-26 * s, -6 * s, 0, -24 * s); g.quadraticCurveTo(26 * s, -6 * s, 26 * s, 22 * s); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 30 * s, 8 * s, 0, 6.29); g.fill(); g.restore();
      txt(done ? 'ВЫ ПОДПИСАНЫ' : 'ПОДПИСАТЬСЯ', 44 * s, 3 * s, 42, { fill: '#ffffff', ls: 1.5 });
      if (press > 0 && press < 1.0 || (t - a('Подпишись') - .55) < .6 && press >= 1) { const rk = cl((t - a('Подпишись') - .6) / .6); g.globalAlpha = (1 - rk) * .8; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * s; g.beginPath(); g.roundRect(-bw / 2 - 40 * s * rk, -bh / 2 - 40 * s * rk, bw + 80 * s * rk, bh + 80 * s * rk, (bh / 2) + 40 * s * rk); g.stroke(); }
      g.restore(); } }
}

export function overlay(g, t, ctx) { overlayBase(g, t, ctx); overlayCards(g, t, ctx); }
