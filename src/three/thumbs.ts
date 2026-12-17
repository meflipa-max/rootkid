import * as THREE from 'three';
import { useSyncExternalStore } from 'react';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildIng, parseIng } from './ingredients';
import { buildDish } from './dish3d';
import { onModels } from './models';

/**
 * Icone degli ingredienti renderizzate dai modelli 3D (una volta sola, poi in cache come immagini):
 * così tile, scontrino, chip e liste hanno lo stesso stile della scena.
 */

let gl: boolean | null = null;
export function hasWebGL() {
  if (gl !== null) return gl;
  try {
    const c = document.createElement('canvas');
    gl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    gl = false;
  }
  return gl;
}

const SIZE = 144;
const cache = new Map<string, string>();
/** icone fatte prima che arrivassero i modelli di Blender: restano finché non sono rifatte */
const stale = new Set<string>();
const queue: string[] = [];
/** come costruire ciò che va fotografato: ingredienti (chiave = nome) o piatti interi (chiave "dish|…") */
const makers = new Map<string, () => string>();
const subs = new Set<() => void>();
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let busy = false;
let fontsReady: Promise<unknown> | null = null;

function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight('#fff4e2', '#a07a64', 0.8));
  const key = new THREE.DirectionalLight('#fff1dc', 2.4);
  key.position.set(2, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#c9dcff', 1.0);
  rim.position.set(-3, 2, -2);
  scene.add(rim);
  camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
}

const box = new THREE.Box3();
const sphere = new THREE.Sphere();

const v = new THREE.Vector3();
const inst = new THREE.Matrix4();
const crop = new THREE.Matrix4();

/**
 * Stringe l'inquadratura su quello che si vede davvero: la sfera che contiene l'oggetto lascia metà riquadro vuoto,
 * e sul telefono un'icona da 32 px sembrava da 16. Si guardano i vertici proiettati e si ritaglia lì intorno.
 */
function fit(obj: THREE.Object3D, margin = 0.95, maxZoom = 2.4) {
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  obj.updateMatrixWorld(true);
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
  obj.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    const pos = m.isMesh ? m.geometry.getAttribute('position') : null;
    if (!pos) return;
    const im = o as THREE.InstancedMesh;
    const n = im.isInstancedMesh ? im.count : 1;
    const step = Math.max(1, Math.floor((pos.count * n) / 4000));
    for (let k = 0; k < n; k++) {
      if (im.isInstancedMesh) im.getMatrixAt(k, inst);
      else inst.identity();
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(inst).applyMatrix4(m.matrixWorld).project(camera);
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x);
        y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      }
    }
  });
  if (x1 <= x0 || y1 <= y0) return;
  const z = Math.min(maxZoom, (2 * margin) / Math.max(x1 - x0, y1 - y0));
  crop.set(z, 0, 0, (-z * (x0 + x1)) / 2, 0, z, 0, (-z * (y0 + y1)) / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  camera.projectionMatrix.premultiply(crop);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function shoot(obj: THREE.Object3D, up = 0.62) {
  if (!renderer) setup();
  obj.rotation.y = -0.35;
  scene.add(obj);
  box.setFromObject(obj).getBoundingSphere(sphere);
  const dist = sphere.radius / Math.sin(THREE.MathUtils.degToRad(14));
  const dir = new THREE.Vector3(0, up, 1).normalize();
  camera.position.copy(sphere.center).addScaledVector(dir, dist);
  camera.lookAt(sphere.center);
  fit(obj);
  renderer!.render(scene, camera);
  scene.remove(obj);
  const out = document.createElement('canvas');
  out.width = out.height = SIZE;
  out.getContext('2d')!.drawImage(renderer!.domElement, 0, 0);
  return out;
}

function render(name: string): string {
  const info = parseIng(name);
  const out = shoot(buildIng(name, false).obj);
  const g = out.getContext('2d')!;
  const font = (px: number) => `700 ${px}px Fredoka, Nunito, system-ui, sans-serif`;
  if (info.onlyCount && info.count) {
    // numero grande sopra il gettone: nelle icone piccole quello stampato in 3D non si legge
    g.fillStyle = '#5a3b00';
    g.font = font(info.count.length > 2 ? 44 : 58);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#f2c45c';
    g.strokeText(info.count, SIZE / 2, SIZE / 2 + 4);
    g.fillText(info.count, SIZE / 2, SIZE / 2 + 4);
  } else if (info.count) {
    const t = `×${info.count}`;
    g.font = font(30);
    const w = g.measureText(t).width + 20;
    const x = SIZE - w - 2;
    const y = 4;
    g.fillStyle = '#2b211c';
    g.beginPath();
    g.roundRect(x, y, w, 40, 20);
    g.fill();
    g.fillStyle = '#fffaf2';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, x + w / 2, y + 22);
  }
  return out.toDataURL('image/png');
}

function pump() {
  if (busy || !queue.length) return;
  busy = true;
  const run = () => {
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 12) {
      const n = queue.shift()!;
      if (cache.has(n) && !stale.has(n)) continue;
      stale.delete(n);
      try {
        cache.set(n, (makers.get(n) ?? (() => render(n)))());
      } catch {
        cache.set(n, '');
      }
    }
    subs.forEach((f) => f());
    if (queue.length) requestAnimationFrame(run);
    else busy = false;
  };
  fontsReady ??= (document.fonts?.ready ?? Promise.resolve()).catch(() => undefined);
  void fontsReady.then(() => requestAnimationFrame(run));
}

const norm = (n: string) => n.trim().toLowerCase();

/** genera in anticipo le icone (es. tutti gli ingredienti del menu) così in turno sono già pronte */
export function prewarm(names: string[]) {
  if (!hasWebGL()) return;
  for (const n of names) thumbOf(n);
}

export function thumbOf(name: string): string | undefined {
  const k = norm(name);
  const v = cache.get(k);
  if ((v === undefined || stale.has(k)) && !queue.includes(k)) {
    queue.push(k);
    pump();
  }
  return v;
}

/** icona del piatto finito (base + ingredienti), per scelte, vetrina e riepiloghi */
export function dishThumbOf(items: string[], cat: string): string | undefined {
  const k = `dish|${cat}|${items.map(norm).join(',')}`;
  // le pizze sono piatte: viste più dall'alto, se no in vetrina e nelle scelte sembrano tutte uguali
  const flat = cat === 'classiche' || cat === 'speciali' || cat === 'dolci';
  // le insalatone si guardano dall'alto, dentro la ciotola, se no si vede solo il bordo
  const up = cat === 'hamburger' || cat === 'focacce' ? 0.5 : cat === 'insalatone' ? 2.2 : flat ? 1.25 : 0.95;
  if (!makers.has(k)) makers.set(k, () => shoot(buildDish(items, cat), up).toDataURL('image/png'));
  return thumbOf(k);
}

// arrivati i modelli di Blender: tutte le icone vanno rifatte (intanto restano le vecchie)
onModels(() => {
  for (const k of cache.keys()) stale.add(k);
  subs.forEach((f) => f());
});

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function useThumb(name: string): string | undefined {
  return useSyncExternalStore(subscribe, () => thumbOf(name));
}

export function useDishThumb(items: string[], cat: string): string | undefined {
  return useSyncExternalStore(subscribe, () => dishThumbOf(items, cat));
}
