import * as THREE from 'three';
import { createNumapyon, pose, welcomePose } from './model.mjs';

let renderer;
let failed = false;
let stop;
let scene;
let camera;
let model;

function init() {
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-1.52, 1.52, 1.52, -1.52, .1, 25);
  camera.position.set(0, .66, 6);
  camera.lookAt(0, .08, 0);
  scene.add(new THREE.HemisphereLight(0xf6ffe7, 0x507152, 2.0));
  for (const [color, intensity, x, y, z] of [[0xfff1db, 2.05, -3.1, 4.7, 4.9], [0xf3fff7, 2.25, 3, 4, -3.9], [0xf0faf2, .61, 2.3, .6, 4.7]]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  model = createNumapyon();
  scene.add(model.root);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    stop?.();
    failed = true;
  });
}

export function showAvatar(target, stage) {
  stop?.();
  stop = undefined;
  if (!target?.isConnected || failed || document.hidden) return;
  try {
    if (!renderer) init();
  } catch {
    failed = true;
    return;
  }
  const canvas = renderer.domElement;
  const size = Math.round(target.getBoundingClientRect().width);
  if (!size) return;
  renderer.setSize(size, size, false);
  target.append(canvas);
  target.dataset.avatarLive = '';
  const animate = stage === 'welcome' ? welcomePose : pose;
  let frame;
  let start;
  let visible = true;
  const draw = time => {
    if (document.hidden || !visible || !target.isConnected) return;
    start ??= time;
    animate(model, (time - start) / 1000);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) frame = requestAnimationFrame(draw);
  });
  observer.observe(target);
  frame = requestAnimationFrame(draw);
  stop = () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.remove();
    delete target.dataset.avatarLive;
  };
}
