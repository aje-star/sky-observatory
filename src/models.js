import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const BASE = import.meta.env.BASE_URL + 'model/';
const HEIGHT = { Fox: 1.1, Alpaca: 1.7, Deer: 1.8, Donkey: 1.5, Cow: 1.5, Bull: 1.6 };
const loader = new GLTFLoader();
const cache = new Map();
const mixers = new Set();
const outlineSet = new Set();
let outlinesOn = true;

const toonGrad = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 170, 215, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

function toToon(m) {
  const n = new THREE.MeshToonMaterial({
    color: m.color ? m.color.clone() : 0xffffff,
    map: m.map || null,
    vertexColors: !!m.vertexColors,
    gradientMap: toonGrad,
    transparent: m.transparent,
    opacity: m.opacity,
    alphaTest: m.alphaTest,
    side: m.side,
  });
  n.name = m.name;
  return n;
}

function outlineMaterial(thick) {
  const m = new THREE.MeshBasicMaterial({ color: 0x4a3f6b, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = thick;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace(
      '#include <skinning_vertex>',
      `#include <skinning_vertex>
#ifdef USE_SKINNING
  transformed += normalize(objectNormal) * uT;
#else
  transformed += normalize(normal) * uT;
#endif`
    );
  };
  return m;
}

export function setOutlines(on) {
  outlinesOn = on;
  outlineSet.forEach((o) => { o.visible = on; });
}

function load(name) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(BASE + name + '.gltf'));
  return cache.get(name);
}

export function updateModels(dt) {
  mixers.forEach((m) => m.update(dt));
}

export async function attachModel(group, name) {
  let gltf;
  try {
    gltf = await load(name);
  } catch (e) {
    console.warn('모델을 불러오지 못했어요:', name, e);
    cache.delete(name);
    return false;
  }
  if (group.userData.dead) return false;

  const model = clone(gltf.scene);
  const mats = [];
  const meshes = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.material = Array.isArray(o.material) ? o.material.map(toToon) : toToon(o.material);
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      m.userData.orig = m.color.clone();
      mats.push(m);
    });
    meshes.push(o);
  });

  const h = HEIGHT[name] || 1.5;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const k = h / (size.y || 1);
  model.scale.setScalar(k);
  box.setFromObject(model);
  model.position.y -= box.min.y;

  const thick = { value: 0.028 / k };
  const outMat = outlineMaterial(thick);
  const outlines = [];
  meshes.forEach((m) => {
    let o;
    if (m.isSkinnedMesh) {
      o = new THREE.SkinnedMesh(m.geometry, outMat);
      o.bindMode = m.bindMode;
      o.bind(m.skeleton, m.bindMatrix);
    } else {
      o = new THREE.Mesh(m.geometry, outMat);
    }
    o.position.copy(m.position);
    o.quaternion.copy(m.quaternion);
    o.scale.copy(m.scale);
    o.frustumCulled = false;
    o.castShadow = false;
    o.receiveShadow = false;
    o.visible = outlinesOn;
    m.parent.add(o);
    outlines.push(o);
    outlineSet.add(o);
  });

  group.children.forEach((c) => { if (!c.isSprite) c.visible = false; else c.position.y = h + 0.55; });
  group.add(model);
  group.userData.model = true;

  const mixer = new THREE.AnimationMixer(model);
  const find = (re) => gltf.animations.find((a) => re.test(a.name));
  const idleClip = find(/idle/i) || gltf.animations[0];
  const walkClip = find(/^walk/i) || find(/walk|gallop|run/i) || idleClip;
  const idle = idleClip ? mixer.clipAction(idleClip) : null;
  const walk = walkClip ? mixer.clipAction(walkClip) : null;
  let state = null;
  const setMoving = (moving) => {
    if (state === moving) return;
    const from = state === null ? null : state ? walk : idle;
    const to = moving ? walk : idle;
    state = moving;
    if (!to) return;
    to.reset().fadeIn(0.25).play();
    if (from && from !== to) from.fadeOut(0.25);
  };
  setMoving(false);
  mixers.add(mixer);

  group.userData.setMoving = setMoving;
  group.userData.tint = (hex) => {
    const t = new THREE.Color(hex);
    mats.forEach((m) => m.color.copy(m.userData.orig).lerp(t, 0.4));
  };
  group.userData.dispose = () => {
    mixer.stopAllAction();
    mixers.delete(mixer);
    outlines.forEach((o) => outlineSet.delete(o));
  };
  return true;
}
