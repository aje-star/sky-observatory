import * as THREE from 'three';
import { buildRegion } from './regions.js';
import { attachModel, updateModels } from './models.js';
import { initFx } from './fx.js';
import './travel.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 50, 200);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 600);
const fx = initFx(renderer, scene, camera);

const NPC_MODELS = {
  서울: ['Donkey', 'Cow', 'Alpaca', 'Deer'],
  인천: ['Alpaca', 'Bull', 'Deer', 'Cow'],
  제주: ['Cow', 'Donkey', 'Deer', 'Alpaca'],
  강원: ['Deer', 'Bull', 'Alpaca', 'Donkey'],
};

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const soft = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
const WHITE = new THREE.Color(0xffffff);
const WARM = new THREE.Color(0xffe2a8);
const GB = new THREE.Color(0xbfe8b0);
const farBase = [new THREE.Color(0xc4ecc0), new THREE.Color(0xd6f0c0), new THREE.Color(0xbfe3d4)];

function glowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.4)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const GT = glowTex();
const glowMat = (col, op) => new THREE.SpriteMaterial({ map: GT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

const hemi = new THREE.HemisphereLight(0xffffff, 0xb8e0c8, 0.9);
const sunL = new THREE.DirectionalLight(0xffffff, 1);
sunL.castShadow = true;
sunL.shadow.mapSize.set(2048, 2048);
const sc = sunL.shadow.camera;
sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 500;
sunL.shadow.bias = -0.0005;
sunL.shadow.normalBias = 0.05;
scene.add(hemi, sunL);

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 top; uniform vec3 hor; varying vec3 vP;
void main(){ float h = clamp(vP.y, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.5)), 1.0);
#include <colorspace_fragment>
}`,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat));
const sunM = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c9, fog: false }));
const moonM = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf4f0ff, fog: false }));
const sunG = new THREE.Sprite(glowMat(0xffd9a0, 0.7));
sunG.scale.setScalar(110);
const moonG = new THREE.Sprite(glowMat(0xcfd8ff, 0.5));
moonG.scale.setScalar(70);
scene.add(sunM, moonM, sunG, moonG);

const groundMat = soft(0xbfe8b0);
const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const farMats = [soft(0xc4ecc0), soft(0xd6f0c0), soft(0xbfe3d4)];
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + rnd(), r = 62 + rnd() * 18, s = 14 + rnd() * 8;
  const h = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 10), farMats[i % 3]);
  h.scale.y = 0.4;
  h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  scene.add(h);
}

const lamps = [];
for (let i = 0; i < 4; i++) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8), soft(0xb9a0f2));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
  const gl = new THREE.Sprite(glowMat(0xffe0a0, 0));
  gl.scale.setScalar(2.6);
  const pl = new THREE.PointLight(0xffd9a0, 0, 14);
  pole.castShadow = true;
  scene.add(pole, bulb, pl, gl);
  lamps.push({ pole, bulb, gl, pl });
}

const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
const clouds = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 5; j++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(3 + rnd() * 2.5, 12, 8), cloudMat);
    s.position.set((j - 2) * 3.2, rnd() * 1.5, rnd() * 2);
    s.scale.y = 0.6;
    g.add(s);
  }
  const a = rnd() * Math.PI * 2, r = 70 + rnd() * 60;
  g.position.set(Math.cos(a) * r, 28 + rnd() * 20, Math.sin(a) * r);
  g.scale.setScalar(1.3 + rnd());
  scene.add(g);
  clouds.push(g);
}

const sp = [];
for (let i = 0; i < 600; i++) {
  const u = rnd() * Math.PI * 2, v = Math.acos(rnd() * 0.95 + 0.05);
  sp.push(Math.cos(u) * Math.sin(v) * 350, Math.cos(v) * 350, Math.sin(u) * Math.sin(v) * 350);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 3.2, map: GT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
scene.add(new THREE.Points(starGeo, starMat));

const FF = 60, ffPos = new Float32Array(FF * 3), ffSeed = [];
for (let i = 0; i < FF; i++) ffSeed.push([rnd() * 6.28, 4 + rnd() * 22, 0.6 + rnd() * 2.4, rnd() * 6.28]);
const ffGeo = new THREE.BufferGeometry();
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
const ffMat = new THREE.PointsMaterial({ color: 0xfff3a0, size: 0.45, map: GT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const ffPts = new THREE.Points(ffGeo, ffMat);
ffPts.frustumCulled = false;
scene.add(ffPts);

const PN = 140, pPos = new Float32Array(PN * 3), pSeed = [];
for (let i = 0; i < PN; i++) pSeed.push([(rnd() - 0.5) * 50, rnd() * 14, (rnd() - 0.5) * 50, 0.5 + rnd() * 0.9, rnd() * 6.28]);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const pMat = new THREE.PointsMaterial({ color: 0xffc4dc, size: 0.55, map: GT, transparent: true, opacity: 0, depthWrite: false });
const petals = new THREE.Points(pGeo, pMat);
petals.frustumCulled = false;
scene.add(petals);
let snow = false;

const ssGeo = new THREE.BufferGeometry();
ssGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
const ssMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: false });
const ssLine = new THREE.Line(ssGeo, ssMat);
ssLine.frustumCulled = false;
scene.add(ssLine);
const ss = { life: 0, next: 3, p: new THREE.Vector3(), d: new THREE.Vector3() };

const K = [
  [0, '#2b2f66', '#5b5aa0', '깊은 밤'], [5, '#55528f', '#f2b5c9', '새벽 라벤더'], [6.5, '#f7b7a3', '#ffe0b8', '해돋이 살구색'],
  [9, '#8fd0f5', '#d8f1ff', '아침 하늘색'], [15, '#7cc4f2', '#cdeeff', '맑은 오후'], [18, '#f59db0', '#ffd2a1', '퇴근길 살구색'],
  [19.5, '#7a6ab8', '#f0a6c8', '보랏빛 해질녘'], [21, '#2f3270', '#6a62a8', '밤 남색'], [24, '#2b2f66', '#5b5aa0', '깊은 밤'],
].map(([t, a, b, n]) => ({ t, a: new THREE.Color(a), b: new THREE.Color(b), n }));

function skyAt(h) {
  for (let i = 0; i < K.length - 1; i++) {
    const p = K[i], q = K[i + 1];
    if (h >= p.t && h <= q.t) {
      const k = (h - p.t) / (q.t - p.t);
      return { top: p.a.clone().lerp(q.a, k), hor: p.b.clone().lerp(q.b, k), name: k < 0.5 ? p.n : q.n };
    }
  }
  return { top: K[0].a.clone(), hor: K[0].b.clone(), name: K[0].n };
}

const nightAt = (h) => (h < 5 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h < 19 ? 0 : h < 21 ? (h - 19) / 2 : 1);

const timeEl = $('time');
let cur = { hex: '#ffffff', name: '' };
let dayV = 1, nightV = 0;
function applyTime() {
  const h = parseFloat(timeEl.value);
  const s = skyAt(h);
  skyMat.uniforms.top.value.copy(s.top);
  skyMat.uniforms.hor.value.copy(s.hor);
  scene.fog.color.copy(s.hor);
  const ang = ((h - 6) / 13) * Math.PI;
  const day = THREE.MathUtils.clamp(Math.sin(ang), 0, 1);
  const night = nightAt(h);
  dayV = day; nightV = night;
  const haze = THREE.MathUtils.clamp(1 - day * 1.6, 0, 1) * (1 - night);
  scene.fog.far = 210 - 80 * haze;
  scene.fog.near = 50 - 25 * haze;
  const sx = -Math.cos(ang) * 170, sy = Math.sin(ang) * 130, sz = -120;
  sunM.position.set(sx, sy, sz);
  moonM.position.set(-sx, -sy, sz);
  sunG.position.copy(sunM.position);
  moonG.position.copy(moonM.position);
  sunM.visible = sy > -8;
  moonM.visible = -sy > -8;
  sunG.visible = sy > -12;
  moonG.visible = -sy > -12;
  sunG.material.color.copy(s.hor).lerp(WARM, 0.5);
  sunG.material.opacity = 0.3 + 0.35 * haze + 0.15 * day;
  moonG.material.opacity = 0.2 + 0.3 * night;
  if (sy > 0) sunL.position.set(sx, sy, sz); else sunL.position.set(-sx, -sy, sz);
  sunL.color.copy(s.hor).lerp(WHITE, 0.75);
  sunL.intensity = sy > 0 ? 0.2 + day * 0.9 : 0.25;
  hemi.color.copy(s.hor).lerp(WHITE, 0.5);
  hemi.groundColor.set(0xb8e0c8).lerp(s.hor, 0.35);
  hemi.intensity = 0.55 + day * 0.5;
  const mixK = 0.18 + 0.22 * (1 - day);
  groundMat.color.copy(GB).lerp(s.hor, mixK);
  farMats.forEach((m, i) => m.color.copy(farBase[i]).lerp(s.hor, mixK));
  starMat.opacity = night;
  ffMat.opacity = night * 0.8;
  pMat.opacity = snow ? 0.9 : day * 0.9;
  cloudMat.color.copy(s.hor).lerp(WHITE, 0.55 + 0.3 * day).multiplyScalar(1 - 0.45 * night);
  for (const l of lamps) { l.pl.intensity = night * 14; l.bulb.visible = night > 0.2; l.gl.material.opacity = night * 0.55; }
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  $('clock').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  const mid = s.top.clone().lerp(s.hor, 0.5);
  cur = { hex: '#' + mid.getHexString(), name: s.name };
  $('swatch').style.background = cur.hex;
  $('skyname').textContent = cur.name;
  $('skyhex').textContent = cur.hex;
}
timeEl.addEventListener('input', applyTime);

function tagSprite(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,250,255,.92)';
  g.beginPath(); g.roundRect(8, 10, 240, 44, 22); g.fill();
  g.fillStyle = '#4a3f6b';
  g.font = 'bold 26px system-ui,"Malgun Gothic",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false }));
  s.scale.set(2.4, 0.6, 1);
  s.position.y = 2.15;
  s.renderOrder = 10;
  return s;
}

function makeAvatar(bodyMat, name) {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.SphereGeometry(0.5, 20, 14), bodyMat, 0, 0.55, 0).scale.set(1, 1.05, 0.95);
  add(new THREE.SphereGeometry(0.34, 14, 10), soft(0xfff6ee), 0, 0.5, 0.3).scale.set(1, 1.1, 0.6);
  add(new THREE.SphereGeometry(0.38, 20, 14), bodyMat, 0, 1.2, 0);
  for (const x of [-0.24, 0.24]) add(new THREE.ConeGeometry(0.14, 0.3, 8), bodyMat, x, 1.58, 0);
  const dark = new THREE.MeshBasicMaterial({ color: 0x4a3f6b });
  for (const x of [-0.14, 0.14]) add(new THREE.SphereGeometry(0.05, 8, 6), dark, x, 1.26, 0.34);
  for (const x of [-0.23, 0.23]) add(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb8c8 }), x, 1.14, 0.3);
  g.add(tagSprite(name));
  return g;
}

let avatarColor = '#f6a6c8';
try { avatarColor = localStorage.getItem('skyavatar') || avatarColor; } catch (e) {}
const bodyMat = new THREE.MeshStandardMaterial({ color: avatarColor, roughness: 0.9 });
const player = makeAvatar(bodyMat, '나');
scene.add(player);
attachModel(player, 'Fox').then((ok) => { if (ok) player.userData.tint(avatarColor); });
window.addEventListener('avatar-color', (e) => {
  avatarColor = e.detail;
  bodyMat.color.set(e.detail);
  if (player.userData.tint) player.userData.tint(e.detail);
});

let curR = null, regionGroup = null, npcs = [], px = 0, pz = 10, faceY = 0;
const hgt = (x, z) => (curR && curR.height ? curR.height(x, z) : 0);
const isBlocked = (x, z) => !!curR && ((curR.blocked && curR.blocked(x, z)) || (curR.solids || []).some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + 0.5));

function goRegion(name) {
  if (regionGroup) {
    scene.remove(regionGroup);
    regionGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  npcs.forEach((n) => {
    scene.remove(n.g);
    n.g.userData.dead = true;
    if (n.g.userData.dispose) n.g.userData.dispose();
  });
  npcs = [];
  curR = buildRegion(name);
  regionGroup = curR.group;
  regionGroup.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.receiveShadow = true; o.castShadow = !o.userData.noShadow && !(o.parent && o.parent.userData.noShadow); }
  });
  scene.add(regionGroup);
  GB.set(curR.ground);
  curR.far.forEach((c, i) => farBase[i].set(c));
  snow = !!curR.snow;
  pMat.color.set(snow ? 0xffffff : 0xffc4dc);
  pMat.size = snow ? 0.4 : 0.55;
  curR.lamps.forEach(([x, z], i) => {
    const l = lamps[i], y0 = hgt(x, z);
    l.pole.position.set(x, y0 + 1.2, z);
    l.bulb.position.set(x, y0 + 2.5, z);
    l.gl.position.copy(l.bulb.position);
    l.pl.position.copy(l.bulb.position);
  });
  npcs = curR.npcs.map(([n, color, x, z], i) => {
    const g = makeAvatar(soft(color), n);
    g.position.set(x, hgt(x, z), z);
    scene.add(g);
    const kind = (NPC_MODELS[name] || [])[i];
    if (kind) attachModel(g, kind);
    return { g, home: [x, z], tgt: [x, z], wait: Math.random() * 3, moving: false };
  });
  px = curR.spawn[0]; pz = curR.spawn[1];
  yaw = 0;
  $('hud').innerHTML = '<b>오늘의 하늘 · ' + name + '</b><br>드래그: 둘러보기 · WASD / 방향키 / 조이스틱: 이동';
  try { localStorage.setItem('skyregion', name); } catch (e) {}
  applyTime();
  window.dispatchEvent(new CustomEvent('region-changed', { detail: name }));
}
window.addEventListener('goto-region', (e) => goRegion(e.detail));

let dex = [];
try { dex = JSON.parse(localStorage.getItem('skydex') || '[]'); } catch (e) { dex = []; }
function renderDex() {
  $('dex').innerHTML = dex.map((d) => '<span class="chip" title="' + d.name + '" style="background:' + d.hex + '"></span>').join('');
  $('dexn').textContent = dex.length;
}
renderDex();
$('rec').addEventListener('click', () => {
  if (dex.some((d) => d.name === cur.name)) {
    $('msg').textContent = '이미 모은 하늘이에요: ' + cur.name;
  } else {
    dex.push({ name: cur.name, hex: cur.hex });
    try { localStorage.setItem('skydex', JSON.stringify(dex)); } catch (e) {}
    $('msg').textContent = '도감에 새 하늘이 등록됐어요: ' + cur.name;
    renderDex();
  }
});
let playing = false;
$('play').addEventListener('click', () => {
  playing = !playing;
  $('play').textContent = playing ? '멈추기 ■' : '타임랩스 ▶';
});

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
let yaw = 0, pitch = 0.25, dragging = false, lx = 0, ly = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw -= (e.clientX - lx) * 0.005;
  pitch = THREE.MathUtils.clamp(pitch + (e.clientY - ly) * 0.005, -0.1, 1.1);
  lx = e.clientX; ly = e.clientY;
});

let saved = '서울';
try { saved = localStorage.getItem('skyregion') || saved; } catch (e) {}
goRegion(saved);

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  if (playing) {
    let v = parseFloat(timeEl.value) + dt * 1.2;
    if (v > 24) v -= 24;
    timeEl.value = v;
    applyTime();
  }
  const J = window.__joy || { x: 0, y: 0 };
  let fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + J.y;
  let sd = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + J.x;
  const ml = Math.hypot(fw, sd);
  if (ml > 1) { fw /= ml; sd /= ml; }
  let moving = false;
  if (ml > 0.08) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const dx = -sin * fw + cos * sd, dz = -cos * fw - sin * sd;
    const nx = px + dx * 4.5 * dt, nz = pz + dz * 4.5 * dt;
    if (!isBlocked(nx, nz)) { px = nx; pz = nz; }
    else if (!isBlocked(nx, pz)) px = nx;
    else if (!isBlocked(px, nz)) pz = nz;
    const r = Math.hypot(px, pz);
    if (r > 40) { px *= 40 / r; pz *= 40 / r; }
    faceY = Math.atan2(dx, dz);
    moving = true;
  }
  let da = faceY - player.rotation.y;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  player.rotation.y += da * Math.min(1, dt * 10);
  const py = hgt(px, pz);
  player.position.set(px, py + (moving && !player.userData.model ? Math.abs(Math.sin(t * 10)) * 0.08 : 0), pz);
  if (player.userData.setMoving) player.userData.setMoving(moving);
  const D = 7;
  camera.position.set(px + Math.sin(yaw) * Math.cos(pitch) * D, py + 2.2 + Math.sin(pitch) * D, pz + Math.cos(yaw) * Math.cos(pitch) * D);
  camera.position.y = Math.max(camera.position.y, hgt(camera.position.x, camera.position.z) + 0.8);
  camera.lookAt(px, py + 1.2, pz);
  for (const n of npcs) {
    const p = n.g.position, ddx = n.tgt[0] - p.x, ddz = n.tgt[1] - p.z, d = Math.hypot(ddx, ddz);
    n.wait -= dt;
    if (d > 0.15) {
      const nx = p.x + (ddx / d) * 1.3 * dt, nz = p.z + (ddz / d) * 1.3 * dt;
      if (isBlocked(nx, nz)) n.tgt = n.home.slice(); else { p.x = nx; p.z = nz; }
      n.g.rotation.y = Math.atan2(ddx, ddz);
      n.moving = true;
    } else {
      n.moving = false;
      if (n.wait <= 0) {
        n.wait = 2 + Math.random() * 4;
        const a = Math.random() * 6.28, rr = Math.random() * 7;
        n.tgt = [n.home[0] + Math.cos(a) * rr, n.home[1] + Math.sin(a) * rr];
      }
    }
    p.y = hgt(p.x, p.z) + (n.moving && !n.g.userData.model ? Math.abs(Math.sin(t * 9)) * 0.07 : 0);
    if (n.g.userData.setMoving) n.g.userData.setMoving(n.moving);
  }
  updateModels(dt);
  if (curR && curR.update) curR.update(dt, t);
  for (const c of clouds) { c.position.x += dt * 0.8; if (c.position.x > 140) c.position.x = -140; }
  starMat.size = 3.2 + Math.sin(t * 2) * 0.5;
  for (let i = 0; i < FF; i++) {
    const q = ffSeed[i], a = q[0] + t * 0.15;
    ffPos[i * 3] = px + Math.cos(a) * q[1];
    ffPos[i * 3 + 1] = q[2] + Math.sin(t + q[3]) * 0.3;
    ffPos[i * 3 + 2] = pz + Math.sin(a) * q[1];
  }
  ffGeo.attributes.position.needsUpdate = true;
  ffMat.size = 0.4 + Math.sin(t * 3) * 0.1;
  if (dayV > 0.05 || snow) {
    for (let i = 0; i < PN; i++) {
      const q = pSeed[i];
      q[1] -= q[3] * dt;
      q[0] += (Math.sin(t * 0.8 + q[4]) * 0.6 + 0.4) * dt;
      if (q[1] < 0) { q[1] = 14; q[0] = (Math.random() - 0.5) * 50; q[2] = (Math.random() - 0.5) * 50; }
      pPos[i * 3] = q[0]; pPos[i * 3 + 1] = q[1]; pPos[i * 3 + 2] = q[2];
    }
    pGeo.attributes.position.needsUpdate = true;
    petals.position.set(px, 0, pz);
  }
  if (nightV > 0.5) {
    ss.next -= dt;
    if (ss.next < 0 && ss.life <= 0) {
      ss.life = 0.9;
      ss.next = 4 + Math.random() * 6;
      ss.p.set((Math.random() - 0.5) * 260, 150 + Math.random() * 90, -200 - Math.random() * 60);
      ss.d.set(1, -0.45, 0).normalize();
    }
  }
  if (ss.life > 0) {
    ss.life -= dt;
    const k = 1 - Math.max(ss.life, 0) / 0.9;
    const head = ss.p.clone().addScaledVector(ss.d, k * 120);
    const tail = head.clone().addScaledVector(ss.d, -25);
    const a = ssGeo.attributes.position.array;
    a[0] = head.x; a[1] = head.y; a[2] = head.z;
    a[3] = tail.x; a[4] = tail.y; a[5] = tail.z;
    ssGeo.attributes.position.needsUpdate = true;
    ssMat.opacity = Math.sin(k * Math.PI);
  } else {
    ssMat.opacity = 0;
  }
  fx.render();
  requestAnimationFrame(loop);
}
loop();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  fx.resize(window.innerWidth, window.innerHeight);
});
