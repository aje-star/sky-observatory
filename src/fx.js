import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { setOutlines } from './models.js';

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.12 }, con: { value: 1.05 }, warm: { value: 0.02 }, vig: { value: 0.18 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat; uniform float con; uniform float warm; uniform float vig; varying vec2 vUv;
void main(){
  vec4 c = texture2D(tDiffuse, vUv);
  float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(vec3(l), c.rgb, sat);
  col = (col - 0.5) * con + 0.5;
  col += vec3(warm, warm * 0.4, -warm);
  float d = distance(vUv, vec2(0.5));
  col *= 1.0 - vig * smoothstep(0.35, 0.85, d);
  gl_FragColor = vec4(col, c.a);
}`,
};

export function initFx(renderer, scene, camera) {
  let on = true;
  try { on = localStorage.getItem('skyfx') !== 'off'; } catch (e) {}

  const w = window.innerWidth, h = window.innerHeight;
  const composer = new EffectComposer(renderer);
  composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.25, 0.6, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(GradeShader));
  const pr = renderer.getPixelRatio();
  composer.addPass(new SMAAPass(w * pr, h * pr));

  const btn = document.createElement('button');
  btn.style.cssText = 'position:fixed;top:58px;right:14px;z-index:5;flex:none;width:auto;padding:8px 12px;font-size:12px;border-radius:999px;box-shadow:0 4px 14px rgba(120,90,170,.3)';
  const apply = () => {
    btn.textContent = on ? '✨ 효과 켜짐' : '효과 꺼짐';
    setOutlines(on);
    try { localStorage.setItem('skyfx', on ? 'on' : 'off'); } catch (e) {}
  };
  btn.addEventListener('click', () => { on = !on; apply(); });
  document.body.appendChild(btn);
  apply();

  return {
    render() {
      if (on) composer.render(); else renderer.render(scene, camera);
    },
    resize(nw, nh) {
      composer.setSize(nw, nh);
    },
  };
}
