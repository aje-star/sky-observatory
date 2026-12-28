import * as THREE from 'three';

const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 1.6, 14);

const hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 0.8);
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.set(20, 30, 10);
scene.add(hemi, sun);

const flat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 });

const ground = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 1, 24), flat(0x4f8f5a));
ground.position.y = -0.5;
scene.add(ground);

const hill = new THREE.Mesh(new THREE.CylinderGeometry(7, 11, 2, 12), flat(0x5fa069));
hill.position.set(0, 0.5, -4);
scene.add(hill);

const hut = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 2.6, 16), flat(0xf1ebe0));
hut.position.set(0, 2.8, -4);
scene.add(hut);

const dome = new THREE.Mesh(
  new THREE.SphereGeometry(2.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  flat(0x9fb4d6)
);
dome.position.set(0, 4.1, -4);
scene.add(dome);

const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 0.1), flat(0x8a5a3c));
door.position.set(0, 2.4, -1.45);
scene.add(door);

const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2.2, 8), flat(0x333a4a));
scope.position.set(3.5, 2.4, 1.5);
scope.rotation.z = -0.8;
scene.add(scope);
const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 1.4, 6), flat(0x333a4a));
tripod.position.set(3.5, 1.2, 1.5);
scene.add(tripod);

const lampLights = [];
for (const [x, z] of [[-3, 4], [3, 4], [-6, 9], [6, 9]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), flat(0x2b2b2b));
  pole.position.set(x, 1.2, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe3a3 }));
  bulb.position.set(x, 2.5, z);
  const pl = new THREE.PointLight(0xffd9a0, 0, 12);
  pl.position.set(x, 2.5, z);
  scene.add(pole, bulb, pl);
  lampLights.push({ pl, bulb });
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 40; i++) {
  const a = rnd() * Math.PI * 2;
  const r = 18 + rnd() * 34;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  const h = 2 + rnd() * 3;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1, 5), flat(0x6b4a2f));
  trunk.position.set(x, 0.5, z);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1 + rnd() * 0.8, h, 6), flat(0x2f6f46));
  top.position.set(x, 1 + h / 2, z);
  scene.add(trunk, top);
}

const starGeo = new THREE.BufferGeometry();
const sp = [];
for (let i = 0; i < 700; i++) {
  const u = rnd() * Math.PI * 2, v = Math.acos(rnd() * 0.95 + 0.05);
  sp.push(Math.cos(u) * Math.sin(v) * 180, Math.cos(v) * 180, Math.sin(u) * Math.sin(v) * 180);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, transparent: true, opacity: 0, fog: false });
scene.add(new THREE.Points(starGeo, starMat));

const KEYS = [
  [0, '#0b1030', '깊은 밤'], [5, '#2a2a5a', '새벽 남보라'], [6.5, '#f6a56b', '해돋이 살구색'],
  [9, '#87c4f5', '아침 하늘색'], [15, '#8fc9f5', '맑은 오후'], [18, '#ff8a5b', '퇴근길 노을'],
  [19.5, '#6b4a8a', '보랏빛 해질녘'], [21, '#12183f', '밤 남색'], [24, '#0b1030', '깊은 밤'],
];
const col = KEYS.map(([t, c, n]) => ({ t, c: new THREE.Color(c), n }));

function skyAt(h) {
  for (let i = 0; i < col.length - 1; i++) {
    const a = col[i], b = col[i + 1];
    if (h >= a.t && h <= b.t) {
      const k = (h - a.t) / (b.t - a.t);
      return { color: a.c.clone().lerp(b.c, k), name: k < 0.5 ? a.n : b.n };
    }
  }
  return { color: col[0].c.clone(), name: col[0].n };
}

const timeEl = document.getElementById('time');
const clockEl = document.getElementById('clock');
const swatch = document.getElementById('swatch');
const skyname = document.getElementById('skyname');
const skyhex = document.getElementById('skyhex');
const msg = document.getElementById('msg');
let current = { color: new THREE.Color(), name: '' };

function applyTime() {
  const h = parseFloat(timeEl.value);
  current = skyAt(h);
  scene.background = current.color;
  scene.fog = new THREE.Fog(current.color, 40, 140);
  const day = THREE.MathUtils.clamp(Math.sin(((h - 6) / 12) * Math.PI), 0, 1);
  hemi.intensity = 0.25 + day * 0.7;
  sun.intensity = 0.1 + day * 1.0;
  starMat.opacity = THREE.MathUtils.clamp(1 - day * 2.5, 0, 1);
  for (const l of lampLights) { l.pl.intensity = (1 - day) * 25; l.bulb.visible = day < 0.5; }
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  clockEl.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  const hex = '#' + current.color.getHexString();
  swatch.style.background = hex;
  skyname.textContent = current.name;
  skyhex.textContent = hex;
}
timeEl.addEventListener('input', applyTime);
applyTime();

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyE') interact();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

let yaw = 0, pitch = 0, dragging = false, lx = 0, ly = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw -= (e.clientX - lx) * 0.005;
  pitch = THREE.MathUtils.clamp(pitch - (e.clientY - ly) * 0.005, -1.2, 1.2);
  lx = e.clientX; ly = e.clientY;
});

const saved = [];
function interact() {
  const d = Math.hypot(camera.position.x - door.position.x, camera.position.z - (door.position.z + 1));
  if (d < 3.5) {
    saved.push({ time: clockEl.textContent, hex: '#' + current.color.getHexString(), name: current.name });
    msg.textContent = '기록됨: ' + current.name + ' ' + '#' + current.color.getHexString() + ' (' + saved.length + '개)';
  } else {
    msg.textContent = '관측소 문 앞으로 가까이 가 보세요.';
  }
}

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1);
  const speed = 5;
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  camera.position.x += (-sin * f + cos * s) * speed * dt;
  camera.position.z += (-cos * f - sin * s) * speed * dt;
  const r = Math.hypot(camera.position.x, camera.position.z);
  if (r > 55) { camera.position.x *= 55 / r; camera.position.z *= 55 / r; }
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
loop();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
