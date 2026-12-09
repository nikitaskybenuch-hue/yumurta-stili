
// ---------------------------------------------------------------- SEA (x = 800): the bay floor, the bags, a diver
function buildSea(scene) {
  const g = new THREE.Group(); g.position.x = 800; scene.add(g);
  plane(g, 60, 26, new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#7ad8e8')); gr.addColorStop(.45, D('#2a82b8')); gr.addColorStop(1, D('#0a2a5a')); c.fillStyle = gr; c.fillRect(0, 0, w, h); }) }), 0, 5, -12);
  plane(g, 40, 30, painted(stoneTex({ base: '#c8b890', seam: '#a89870', bw: 256, bh: 256, rep: [6, 6], seed: 81 })), 0, 0, -6, 0, -Math.PI / 2);
  const R = rng(81);
  for (let i = 0; i < 18; i++) { const r = mk(g, new THREE.SphereGeometry(.3 + R() * .5, 8, 6), flat(['#6a7a8a', '#7a8a7a', '#5a6a7a'][i % 3]), -6 + R() * 12, .1, -2 - R() * 8); r.scale.y = .6; }
  const weeds = []; for (let i = 0; i < 26; i++) { const m = plane(g, .12, 1.0 + R() * 1.2, new THREE.MeshBasicMaterial({ color: new THREE.Color(['#2aa86a', '#3ac88a', '#1a8a5a'][i % 3]).multiplyScalar(1.1), side: THREE.DoubleSide }), -5 + R() * 10, .6, -3 - R() * 6); m.geometry.translate(0, .5, 0); m.position.y = 0; weeds.push(m); }
  // the pile of black bags the diver finds
  const bag = flat('#1a1c24'); const bags = []; for (let i = 0; i < 7; i++) { const b = mk(g, new THREE.SphereGeometry(.36, 10, 8), bag, -.8 + (i % 4) * .55 + R() * .1, .2 + Math.floor(i / 4) * .3, -2.3 - (i % 2) * .4); b.scale.set(1.2, .7, .9); b.rotation.y = R() * 3; bags.push(b); }
  box(g, .04, .5, .04, flat('#e8d860'), 1.6, .25, -2.0); box(g, .4, .3, .04, new THREE.MeshBasicMaterial({ color: HDR_C(2.2, 2.0, .6) }), 1.6, .62, -2.0);   // a marker flag
  const L = new THREE.Group(); L.add(new THREE.HemisphereLight('#8ae0ff', '#1a4a6a', 2.6));
  const sun = keySpot('#b8fff0', 5, [2, 14, 3], [0, 0, -2.4], .5, { near: 2, far: 30 }); L.add(sun); L.add(sun.target);
  L.position.x = 800; scene.add(L); sets.sea = { g, L }; shadows(g);
  dyn.seaWeeds = weeds; dyn.seaBeams = [-3, -1, 1.5, 3.5].map(x => beam(scene, [800 + x + 2, 13, -1], [800 + x - 1, 0, -3], { r0: .6, r1: 2.0, color: '#aaffee', strength: .12 }));
}
// ---------------------------------------------------------------- BOAT (x = 900): the deck of "Slice of Life" at night
function buildBoat(scene) {
  const g = new THREE.Group(); g.position.x = 900; scene.add(g);
  plane(g, 40, 22, new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#0a0a2a')); gr.addColorStop(.55, D('#2a2a6a')); gr.addColorStop(.56, D('#10204a')); gr.addColorStop(1, D('#050a22')); c.fillStyle = gr; c.fillRect(0, 0, w, h); const R = rng(9); for (let i = 0; i < 160; i++) { c.fillStyle = D('#ffffff'); c.globalAlpha = .3 + R() * .6; c.fillRect(R() * w, R() * h * .5, 2, 2); } c.globalAlpha = 1; c.fillStyle = D('#f4f0d0'); c.beginPath(); c.arc(w * .72, h * .2, 22, 0, 6.29); c.fill(); c.fillStyle = 'rgba(244,240,208,.5)'; for (let i = 0; i < 30; i++) c.fillRect(w * .72 - 40 + R() * 80, h * .56 + i * 4, 18 + R() * 50, 2); }) }), 0, 6, -12);
  room(g, { w: 6, d: 5, h: 3, floor: painted(woodTex({ base: '#8a6a44', plank: 64, rep: [2, 2], seed: 91 })) });
  box(g, 6, .12, .1, flat('#e8e8f0'), 0, 1.05, -2.45); for (let i = -3; i <= 3; i++) box(g, .06, 1.05, .06, flat('#e8e8f0'), i * .95, .52, -2.45);
  box(g, 6, 2.4, .5, flat('#f2f2f6'), 0, 1.2, 2.5); box(g, 1.2, .9, .05, new THREE.MeshBasicMaterial({ color: HDR_C(2.4, 1.8, .8) }), -1.6, 1.5, 2.2); box(g, .9, 1.9, .05, flat('#3a5a8a'), 1.4, .95, 2.2);
  plane(g, 3.2, .4, new THREE.MeshBasicMaterial({ map: canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#14284a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 40px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('SLICE OF LIFE', w / 2, 46); }) }), 0, .45, 2.23);
  for (const [x, z] of [[-1.8, -.6], [-1.3, -.2], [-2.0, .1]]) { const b = mk(g, new THREE.SphereGeometry(.3, 10, 8), flat('#1a1c24'), x, .22, z); b.scale.set(1.2, .8, 1); }
  cyl(g, .28, .28, .5, flat('#3a5a78'), 2.2, .25, 1.2, 14);
  const lanternM = new THREE.MeshBasicMaterial({ color: HDR_C(3.2, 2.2, .8) }); box(g, .14, .2, .14, lanternM, 1.5, 1.2, 2.0); cyl(g, .01, .01, .6, flat('#2a2a36'), 1.5, 1.6, 2.0, 4);
  const L = new THREE.Group(); L.add(new THREE.HemisphereLight('#5a6ad8', '#2a2a5a', 1.8));
  const moon = keySpot('#a8c0ff', 4.5, [8, 9, -10], [0, 0, 0], .55, { near: 5, far: 40 }); L.add(moon); L.add(moon.target);
  const lamp = new THREE.PointLight('#ffb060', 5, 7, 1.3); lamp.position.set(1.5, 1.3, 1.8); L.add(lamp); dyn.boatLamp = lamp;
  L.position.x = 900; scene.add(L); sets.boat = { g, L }; shadows(g);
  dyn.moonDir = V(-8, -9, 10).normalize();
}
// ---------------------------------------------------------------- NA hall (x = 1000): chairs in a circle, a banner, an urn of coffee
function buildNA(scene) {
  const g = new THREE.Group(); g.position.x = 1000; scene.add(g);
  const wallA = painted(stoneTex({ base: '#a8d0b8', seam: '#88b098', bw: 256, bh: 128, rep: [3, 1.5], seed: 95 }));
  room(g, { w: 8, d: 6.5, h: 3.2, floor: painted(stoneTex({ base: '#b8bcc8', seam: '#98a0b0', bw: 128, bh: 128, rep: [5, 4], seed: 96 })), back: wallA, left: wallA, right: wallA, ceil: flat('#e8eef0') });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2, x = Math.cos(a) * 2.0, z = -.3 + Math.sin(a) * 1.7; const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = -a + Math.PI / 2; g.add(c); box(c, .5, .05, .5, flat('#3a4a7a'), 0, .45, 0); box(c, .5, .5, .05, flat('#3a4a7a'), 0, .75, -.24); for (const sx of [-.22, .22]) for (const sz of [-.22, .22]) box(c, .03, .45, .03, flat('#8a8a96'), sx, .22, sz); }
  plane(g, 3.6, .9, new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a3a7a'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#2a3a7a'; c.font = '900 56px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('ПРИХОДИ КАК ЕСТЬ', w / 2, 82); }) }), 0, 2.3, -3.22);
  box(g, 1.6, .06, .6, flat('#c9ae86'), -2.8, .85, -2.7); for (const x of [-3.5, -2.1]) box(g, .06, .85, .5, flat('#8a8a96'), x, .42, -2.7); cyl(g, .16, .16, .5, flat('#c8ccd4'), -3.2, 1.13, -2.7, 14); box(g, .3, .12, .22, flat('#f4a6c0'), -2.4, .94, -2.7);
  for (const [x, z] of [[-1.5, -2], [1.5, -2], [0, 1.5]]) box(g, 1.4, .05, .35, new THREE.MeshBasicMaterial({ color: HDR_C(1.5, 1.9, 2.0) }), x, 3.18, z);
  const wnd = box(g, 1.2, 1.3, .06, new THREE.MeshBasicMaterial({ color: HDR_C(.4, .55, 1.0) }), 3.2, 1.8, -3.2); for (let k = 0; k < 6; k++) box(g, 1.2, .03, .08, flat('#e8e8f0'), 3.2, 1.3 + k * .2, -3.17);
  const L = new THREE.Group(); L.add(new THREE.HemisphereLight('#e8f4ff', '#8a9ab0', 2.4));
  const f = new THREE.PointLight('#d8f0ff', 5, 9, 1.4); f.position.set(0, 2.9, 0); L.add(f);
  const key = keySpot('#ffe0b0', 3, [3.2, 2.2, 6], [0, .5, -1], .6, { near: 2, far: 20 }); L.add(key); L.add(key.target);
  L.position.x = 1000; scene.add(L); sets.na = { g, L }; shadows(g);
}
// ---------------------------------------------------------------- CABIN (x = 1100): the swamp cabin with a cage, a stove and a gas tank
function buildCabin(scene) {
  const g = new THREE.Group(); g.position.x = 1100; scene.add(g);
  const wood = painted(woodTex({ base: '#7a5a3a', plank: 64, rep: [3, 2], seed: 101 }));
  room(g, { w: 7, d: 6, h: 3, floor: painted(woodTex({ base: '#6a4a2c', plank: 96, rep: [2, 2], seed: 102 })), back: wood, left: wood, right: wood, ceil: painted(woodTex({ base: '#5a3a24', plank: 64, rep: [2, 2], seed: 103 })) });
  for (let i = -3; i <= 3; i++) box(g, .2, 3, .2, flat('#5a3a24'), i * 1.1, 1.5, -2.9);
  // the cage: iron bars, a bed frame inside
  for (let i = 0; i <= 8; i++) cyl(g, .025, .025, 2.4, flat('#2a2a32'), -.5 + i * .25 - 0, 1.2, -1.6, 6); for (let i = 0; i <= 8; i++) cyl(g, .025, .025, 2.4, flat('#2a2a32'), -.5 + i * .25, 1.2, -3.0, 6);
  for (const y of [.05, 1.2, 2.4]) { box(g, 2.1, .05, .05, flat('#2a2a32'), .5, y, -1.6); box(g, 2.1, .05, .05, flat('#2a2a32'), .5, y, -3.0); box(g, .05, .05, 1.45, flat('#2a2a32'), -.5, y, -2.3); box(g, .05, .05, 1.45, flat('#2a2a32'), 1.5, y, -2.3); }
  box(g, 1.2, .1, .6, flat('#6a5a4a'), .5, .45, -2.7);
  // table, lantern, stove and propane tank
  box(g, 1.4, .08, .8, flat('#8a6a44'), -2.2, .8, 0); for (const sx of [-.6, .6]) for (const sz of [-.3, .3]) box(g, .07, .8, .07, flat('#5a3a24'), -2.2 + sx, .4, sz);
  const lantern = new THREE.MeshBasicMaterial({ color: HDR_C(3.4, 2.2, .7) }); box(g, .16, .24, .16, lantern, -2.2, .96, 0);
  box(g, 1.0, .9, .7, flat('#8a8a96'), 2.6, .45, -1.6); for (const x of [2.3, 2.9]) cyl(g, .12, .12, .03, flat('#2a2a32'), x, .93, -1.6, 12);
  const tank = cyl(g, .3, .3, .9, flat('#b8c0c8'), 3.0, .45, -2.6, 16); mk(g, new THREE.SphereGeometry(.3, 12, 8), flat('#b8c0c8'), 3.0, .9, -2.6); cyl(g, .05, .05, .12, flat('#c8453a'), 3.0, 1.25, -2.6, 8);
  box(g, 1.0, 1.4, .08, new THREE.MeshBasicMaterial({ color: HDR_C(.3, .45, .9) }), 3.45, 1.7, .5);
  const L = new THREE.Group(); L.add(new THREE.HemisphereLight('#6a82c8', '#4a3a2a', 1.8));
  const lamp = keySpot('#ffb460', 8, [-2.2, 1.6, 1.0], [.5, .8, -2.4], .9, { near: .3, far: 14, penumbra: .5, decay: 1.2 }); L.add(lamp); L.add(lamp.target); dyn.cabinLamp = lamp;
  const warm = new THREE.PointLight('#ffa850', 4, 7, 1.3); warm.position.set(-2.2, 1.2, 0); L.add(warm); dyn.cabinWarm = warm;
  L.position.x = 1100; scene.add(L); sets.cabin = { g, L }; shadows(g);
  dyn.cabinLampPos = V(1097.8, 1.6, 1.0);
  // the explosion: a flash, a fireball, embers, smoke (hidden until the line)
  const fireTex = canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,200,1)'); gr.addColorStop(.35, 'rgba(255,170,50,.9)'); gr.addColorStop(.7, 'rgba(220,60,10,.5)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  dyn.fire = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, color: HDR_C(2.4, 1.5, .6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.layers.set(1); s.visible = false; scene.add(s); s.userData = { x: -1.2 + (i % 6) * .5, y: .3 + Math.floor(i / 6) * .8, z: -2.2 + (i % 3) * .5, ph: i * .37 }; return s; });
}
