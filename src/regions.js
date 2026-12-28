import * as THREE from 'three';

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
const basic = (c) => new THREE.MeshBasicMaterial({ color: c });
const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const put = (p, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
const PASTEL = [0xf6c9d8, 0xc9d8f6, 0xe3d4f7, 0xfbe3b8, 0xc9efe0, 0xfdd5c5];

function tree(p, x, z, s, c) {
  put(p, new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.3 * s, 8), mat(0xe7c9a9), x, 0.65 * s, z);
  put(p, new THREE.SphereGeometry(1.1 * s, 14, 10), mat(c), x, 2 * s, z);
}

function pine(p, x, z, s, c) {
  put(p, new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.7 * s, 6), mat(0xc9a98a), x, 0.35 * s, z);
  for (let i = 0; i < 3; i++) put(p, new THREE.ConeGeometry((1.3 - i * 0.3) * s, 1.5 * s, 8), mat(c), x, (1.2 + i * 0.8) * s, z);
  put(p, new THREE.ConeGeometry(0.45 * s, 0.6 * s, 8), mat(0xffffff), x, 3.2 * s, z);
}

function snowman(g, x, z) {
  put(g, new THREE.SphereGeometry(0.7, 14, 10), mat(0xffffff), x, 0.65, z);
  put(g, new THREE.SphereGeometry(0.5, 14, 10), mat(0xffffff), x, 1.5, z);
  put(g, new THREE.SphereGeometry(0.36, 14, 10), mat(0xffffff), x, 2.1, z);
  put(g, new THREE.ConeGeometry(0.07, 0.35, 6), mat(0xffa65c), x, 2.1, z + 0.38).rotation.x = Math.PI / 2;
  for (const dx of [-0.12, 0.12]) put(g, new THREE.SphereGeometry(0.04, 6, 6), basic(0x333333), x + dx, 2.2, z + 0.32);
  put(g, new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10), mat(0xb9a0f2), x, 2.55, z);
}

function harubang(g, x, z) {
  const m = mat(0xb9b3b3);
  put(g, new THREE.CylinderGeometry(0.5, 0.6, 1.5, 12), m, x, 0.75, z);
  put(g, new THREE.SphereGeometry(0.5, 14, 10), m, x, 1.85, z);
  put(g, new THREE.CylinderGeometry(0.62, 0.62, 0.14, 14), m, x, 2.25, z);
  put(g, new THREE.CylinderGeometry(0.32, 0.4, 0.3, 12), m, x, 2.45, z);
  put(g, new THREE.SphereGeometry(0.1, 8, 6), m, x, 1.82, z + 0.48);
  for (const dx of [-0.2, 0.2]) put(g, new THREE.SphereGeometry(0.05, 6, 6), basic(0x444444), x + dx, 1.98, z + 0.44);
  for (const dx of [-0.5, 0.5]) put(g, new THREE.SphereGeometry(0.17, 8, 6), m, x + dx, 1.1, z + 0.3);
}

function seoul() {
  const g = new THREE.Group(), r = rng(7), solids = [];
  put(g, new THREE.PlaneGeometry(160, 5), mat(0x9fd3f2), 0, 0.03, -3).rotation.x = -Math.PI / 2;
  put(g, new THREE.BoxGeometry(4, 0.14, 7), mat(0xf3e6f3), 0, 0.07, -3);
  for (const x of [-2, 2]) put(g, new THREE.TorusGeometry(3.3, 0.12, 8, 24, Math.PI), mat(0xf6a6c8), x, 0, -3).rotation.y = Math.PI / 2;
  put(g, new THREE.SphereGeometry(8, 24, 12), mat(0xcfe8bb), 0, 0, -18).scale.y = 0.25;
  put(g, new THREE.CylinderGeometry(0.3, 0.5, 7, 12), mat(0xfff4e6), 0, 5.5, -18);
  put(g, new THREE.SphereGeometry(1, 16, 12), mat(0xf6a6c8), 0, 7.2, -18);
  put(g, new THREE.CylinderGeometry(0.05, 0.12, 2.2, 6), mat(0xb9a0f2), 0, 10.1, -18);
  solids.push([0, -18, 0.8]);
  for (let i = 0; i < 24; i++) {
    const a = r() * 6.283, d = 22 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x, z + 18) < 12 || Math.abs(z + 3) < 6) continue;
    const w = 2.5 + r() * 2.5, h = 4 + r() * 10, dp = 2.5 + r() * 2.5;
    put(g, new THREE.BoxGeometry(w, h, dp), mat(PASTEL[Math.floor(r() * PASTEL.length)]), x, h / 2, z);
    solids.push([x, z, Math.max(w, dp) / 2 + 0.3]);
  }
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.283, d = 8 + r() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(z + 3) < 5 || Math.hypot(x, z + 18) < 10) continue;
    tree(g, x, z, 0.8 + r() * 0.5, [0xa8e6cf, 0xffd3e0, 0xbfe8a8][i % 3]);
  }
  const height = (x, z) => { const d = Math.hypot(x, z + 18) / 8; return d < 1 ? 2 * Math.sqrt(1 - d * d) : 0; };
  return {
    group: g, ground: 0xcfe6bd, far: [0xc4ecc0, 0xd6f0c0, 0xbfe3d4], spawn: [0, 10], height, solids,
    blocked: (x, z) => Math.abs(z + 3) < 2.5 && Math.abs(x) > 2.1,
    lamps: [[-3, 5], [3, 5], [-5, -9], [5, -9]],
    npcs: [['한강 러너', 0xf6a6c8, -6, 6], ['남산 산책러', 0x9fd8f5, 5, -12], ['야경 구경꾼', 0xb9a0f2, 8, 8], ['카페 직원', 0xffd27a, -9, -9]],
  };
}

function incheon() {
  const g = new THREE.Group(), r = rng(11), solids = [];
  put(g, new THREE.PlaneGeometry(220, 70), mat(0x8fd0f0), 0, 0.03, -62).rotation.x = -Math.PI / 2;
  put(g, new THREE.BoxGeometry(30, 0.12, 3), mat(0xf3dcc2), 0, 0.06, -23.5);
  put(g, new THREE.CylinderGeometry(0.9, 1.4, 7, 16), mat(0xfffaf2), -12, 3.5, -20);
  for (const y of [2.2, 4.4]) put(g, new THREE.CylinderGeometry(1.27 - y * 0.04, 1.27 - y * 0.04, 0.9, 16), mat(0xf6a6c8), -12, y, -20);
  put(g, new THREE.CylinderGeometry(1.2, 1.2, 0.15, 16), mat(0xb9a0f2), -12, 7.1, -20);
  put(g, new THREE.CylinderGeometry(0.6, 0.6, 1, 12), basic(0xffe9a8), -12, 7.7, -20);
  put(g, new THREE.ConeGeometry(0.9, 0.8, 12), mat(0xf6a6c8), -12, 8.6, -20);
  solids.push([-12, -20, 1.5]);
  const wheel = new THREE.Group();
  wheel.position.set(11, 6.6, -15);
  g.add(wheel);
  put(wheel, new THREE.TorusGeometry(5, 0.12, 8, 40), mat(0xf6a6c8), 0, 0, 0);
  for (let i = 0; i < 4; i++) put(wheel, new THREE.BoxGeometry(10, 0.08, 0.08), mat(0xe3d4f7), 0, 0, 0).rotation.z = (i * Math.PI) / 4;
  const gondolas = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    gondolas.push(put(wheel, new THREE.BoxGeometry(0.8, 0.8, 0.8), mat(PASTEL[i % PASTEL.length]), Math.cos(a) * 5, Math.sin(a) * 5, 0));
  }
  for (const s of [-1, 1]) put(g, new THREE.CylinderGeometry(0.12, 0.12, 7.4, 8), mat(0xb9a0f2), 11 + s * 2.2, 3.3, -15).rotation.z = -s * 0.3;
  solids.push([11, -15, 2.5]);
  put(g, new THREE.BoxGeometry(0.6, 9, 0.6), mat(0xfdd5c5), 19, 4.5, -21);
  put(g, new THREE.BoxGeometry(8, 0.5, 0.5), mat(0xf6a6c8), 16, 9.3, -21);
  put(g, new THREE.BoxGeometry(1.4, 1, 0.8), mat(0xb9a0f2), 21.2, 9, -21);
  solids.push([19, -21, 0.8]);
  for (let i = 0; i < 8; i++) {
    const x = 22 + (i % 4) * 2.6, y = 0.6 + Math.floor(i / 4) * 1.2;
    put(g, new THREE.BoxGeometry(2.4, 1.2, 1.2), mat(PASTEL[i % PASTEL.length]), x, y, -17);
  }
  solids.push([25, -17, 5.5]);
  const boats = [];
  for (const [x, z] of [[-18, -40], [6, -48], [24, -38]]) {
    const b = new THREE.Group();
    b.position.set(x, 0.2, z);
    put(b, new THREE.BoxGeometry(3, 0.6, 1.2), mat(0xfffaf2), 0, 0.3, 0);
    put(b, new THREE.ConeGeometry(0.8, 2, 4), mat(0xf6a6c8), 0, 1.6, 0);
    g.add(b);
    boats.push(b);
  }
  for (let i = 0; i < 10; i++) {
    const a = r() * 6.283, d = 8 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z < -14 || Math.hypot(x - 11, z + 15) < 8) continue;
    tree(g, x, z, 0.8 + r() * 0.4, [0xa8e6cf, 0xffd3e0, 0xbfe8a8][i % 3]);
  }
  return {
    group: g, ground: 0xdcecc8, far: [0xbfe3d4, 0xc9e8d8, 0xbfdff0], spawn: [0, 8], solids,
    blocked: (x, z) => z < -25,
    lamps: [[-3, 5], [3, 5], [-6, -14], [4, -12]],
    npcs: [['등대지기', 0xf6a6c8, -9, -14], ['관람차 손님', 0xffd27a, 6, -9], ['항구 여행자', 0x9fd8f5, 0, -4], ['갈매기 친구', 0xffffff, -4, 4]],
    update: (dt, t) => {
      wheel.rotation.z += dt * 0.25;
      gondolas.forEach((o) => { o.rotation.z = -wheel.rotation.z; });
      boats.forEach((b, i) => { b.position.y = 0.2 + Math.sin(t * 1.2 + i) * 0.12; b.rotation.z = Math.sin(t + i) * 0.04; });
    },
  };
}

function jeju() {
  const g = new THREE.Group(), r = rng(23), solids = [];
  put(g, new THREE.ConeGeometry(24, 16, 28), mat(0xb4d6b0), 0, 8, -48);
  put(g, new THREE.ConeGeometry(5, 2.4, 20), mat(0xe8f2e0), 0, 16.6, -48);
  for (const [x, z, s] of [[-22, -24, 9], [24, -26, 10], [-34, -8, 8]]) put(g, new THREE.SphereGeometry(s, 20, 10), mat(0xc4e6b4), x, 0, z).scale.y = 0.35;
  for (let x = -16; x <= 16; x += 1.6) {
    if (Math.abs(x) < 2.4) continue;
    const h = 0.7 + r() * 0.4;
    put(g, new THREE.BoxGeometry(1.5 + r() * 0.3, h, 0.7), mat(r() > 0.5 ? 0xa9a3a8 : 0xb8b2b5), x, h / 2, -8 + (r() - 0.5) * 0.3);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i % 2 ? 1 : -1) * (8 + r() * 6), z = -4 + r() * 12;
    put(g, new THREE.CylinderGeometry(0.15, 0.22, 1.3, 8), mat(0xe7c9a9), x, 0.65, z);
    put(g, new THREE.SphereGeometry(1.1, 14, 10), mat(0xa8e0a0), x, 2, z);
    for (let k = 0; k < 8; k++) {
      const a = r() * 6.283, b = r() * 1.4;
      put(g, new THREE.SphereGeometry(0.17, 8, 6), mat(0xffb347), x + Math.cos(a) * 0.95 * Math.cos(b), 2 + Math.sin(b) * 0.95, z + Math.sin(a) * 0.95 * Math.cos(b));
    }
    solids.push([x, z, 0.4]);
  }
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), mat(0xffe066), 240);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 240; i++) { m4.setPosition(8 + r() * 14, 0.15, 6 + r() * 12); fl.setMatrixAt(i, m4); }
  fl.userData.noShadow = true;
  g.add(fl);
  harubang(g, -3, -6.5);
  harubang(g, 3, -6.5);
  solids.push([-3, -6.5, 0.8], [3, -6.5, 0.8]);
  return {
    group: g, ground: 0xc8e8b0, far: [0xbfe8b8, 0xcdeec0, 0xb8e0cc], spawn: [0, 10], solids,
    lamps: [[-4, 5], [4, 5], [-7, -2], [7, -2]],
    npcs: [['감귄 농부', 0xffb347, 10, 2], ['돌하르방 친구', 0xb9b3b3, 0, -3], ['바람 여행자', 0x9fd8f5, -8, 6], ['오름 산책러', 0xa8e6cf, -12, -3]],
  };
}

function gangwon() {
  const g = new THREE.Group(), r = rng(31), solids = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + r() * 0.3, d = 46 + r() * 14, h = 16 + r() * 10, rad = 10 + r() * 4;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    put(g, new THREE.ConeGeometry(rad, h, 12), mat(0xb6c3de), x, h / 2, z);
    put(g, new THREE.ConeGeometry(rad * 0.45, h * 0.32, 12), mat(0xffffff), x, h * 0.84, z);
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, d = 12 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x, z - 10) < 5 || Math.hypot(x + 10, z + 8) < 6 || Math.hypot(x - 11, z + 6) < 7) continue;
    pine(g, x, z, 0.8 + r() * 0.6, 0x6fa88e);
  }
  put(g, new THREE.BoxGeometry(4.4, 2.4, 3.6), mat(0xe8c9a8), -10, 1.2, -8);
  put(g, new THREE.ConeGeometry(3.8, 1.8, 4), mat(0xffffff), -10, 3.3, -8).rotation.y = Math.PI / 4;
  put(g, new THREE.BoxGeometry(0.9, 1.5, 0.1), mat(0xc9a98a), -10, 0.75, -6.15);
  put(g, new THREE.BoxGeometry(0.8, 0.8, 0.1), basic(0xffe9a8), -11.4, 1.4, -6.15);
  put(g, new THREE.BoxGeometry(0.5, 1.4, 0.5), mat(0xb9a0f2), -8.6, 3.6, -8.6);
  solids.push([-10, -8, 3]);
  put(g, new THREE.CircleGeometry(6, 32), mat(0xcfe8ff), 11, 0.03, -6).rotation.x = -Math.PI / 2;
  for (const [x, z] of [[4, -4], [-5, 0], [8, 4], [-12, 6]]) { snowman(g, x, z); solids.push([x, z, 0.8]); }
  return {
    group: g, ground: 0xe6eefb, far: [0xdfe8f6, 0xe9eff9, 0xd5e2f3], spawn: [0, 10], snow: true, solids,
    lamps: [[-3, 5], [3, 5], [-6, -2], [6, 2]],
    npcs: [['스키어', 0xf6a6c8, 6, -2], ['눈사람 친구', 0xffffff, -5, 4], ['산장 주인', 0xffd27a, -9, -4], ['눈썸매러', 0x9fd8f5, 2, -10]],
  };
}

export const REGION_NAMES = ['서울', '인천', '제주', '강원'];
export function buildRegion(name) {
  return ({ 서울: seoul, 인천: incheon, 제주: jeju, 강원: gangwon }[name] || seoul)();
}
