// A real-proportioned notebook in WebGL (a 14" aluminium laptop: 31 x 22 cm).
// It turns towards the reader and opens its lid while the page scrolls, and the
// project screenshots slide inside its display.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { settleAt } from "./scroll.js";

gsap.registerPlugin(ScrollTrigger);

const W = 3.12; // width
const D = 2.2; // depth
const BASE_H = 0.07;
const LID_T = 0.045;
const LID_H = 2.1;
const SCREEN_W = W - 0.2;
const SCREEN_H = SCREEN_W / 1.6;
const IMAGE_ASPECT = 16 / 9;
const OPEN = -0.24; // lid leans back a little past upright
const CLOSED = Math.PI / 2;

const screenShader = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tFrom;
    uniform sampler2D tTo;
    uniform float uMix;
    uniform float uDir;
    uniform float uBright;
    uniform float uCover;
    varying vec2 vUv;

    vec3 cover(sampler2D map, vec2 uv) {
      // object-fit: cover, anchored to the top like the 2D version.
      vec2 p = vec2((uv.x - 0.5) * uCover + 0.5, uv.y);
      return texture2D(map, p).rgb;
    }

    void main() {
      // Slide: the current page moves out while the next one comes in after it.
      float x = vUv.x + uMix * uDir;
      vec3 color;
      if (x >= 0.0 && x <= 1.0) color = cover(tFrom, vec2(x, vUv.y));
      else color = cover(tTo, vec2(x - uDir, vUv.y));
      // A thin dark seam between the two pages, like slides in a deck.
      float seam = uMix > 0.0 && uMix < 1.0
        ? smoothstep(0.0, 0.006, abs(fract(x) - (uDir > 0.0 ? 0.0 : 1.0)))
        : 1.0;
      color *= mix(0.55, 1.0, seam);
      // Faint reflection on the glass.
      float glare = smoothstep(0.55, 0.0, vUv.x + (1.0 - vUv.y) * 0.6) * 0.07;
      gl_FragColor = vec4(color * uBright + glare * uBright, 1.0);
      #include <colorspace_fragment>
    }
  `,
};

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function floorShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(0,0,0,0.75)");
  gradient.addColorStop(0.7, "rgba(0,0,0,0.42)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function buildKeyboard(material) {
  const key = new THREE.BoxGeometry(0.17, 0.02, 0.17);
  const positions = [];
  const pitch = 0.196;
  const startZ = -D / 2 + 0.33;
  for (let row = 0; row < 6; row++) {
    const z = startZ + row * pitch - (row === 0 ? 0.03 : 0);
    if (row === 5) {
      // Bottom row: modifier keys around a wide space bar.
      for (const col of [0, 1, 2, 3, 10, 11, 12, 13])
        positions.push([(col - 6.5) * pitch, z, 1, row === 0 ? 0.55 : 1]);
      positions.push([0, z, 5.6, 1]);
    } else {
      for (let col = 0; col < 14; col++)
        positions.push([(col - 6.5) * pitch, z, 1, row === 0 ? 0.55 : 1]);
    }
  }
  const keys = new THREE.InstancedMesh(key, material, positions.length);
  const matrix = new THREE.Matrix4();
  positions.forEach(([x, z, sx, sz], i) => {
    matrix.compose(
      new THREE.Vector3(x, BASE_H + 0.006, z),
      new THREE.Quaternion(),
      new THREE.Vector3(sx === 1 ? 1 : sx, 1, sz),
    );
    keys.setMatrixAt(i, matrix);
  });
  return keys;
}

export function mountLaptop3D({ container, images, index, onScreenClick }) {
  if (!webglAvailable()) return null;
  let ready = false;
  let disposed = false;
  let frame = 0;
  let visible = false;

  const canvas = document.createElement("canvas");
  canvas.className = "laptop-canvas";
  canvas.setAttribute("aria-hidden", "true");
  container.append(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  // Above 1.5x the extra pixels are invisible on a moving model but cost the
  // GPU almost twice the work per frame (retina screens and phones).
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.5;

  const accent =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--blue")
      .trim() || "#5aa9ff";
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(new THREE.Color(accent), 3.2);
  rim.position.set(-4, 2.5, -3.5);
  const fill = new THREE.DirectionalLight(0x9fb8ff, 0.5);
  fill.position.set(-3, 1, 5);
  scene.add(key, rim, fill);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const target = new THREE.Vector3(0, 0.62, 0);

  // Materials: space grey aluminium, black glass bezel, matte keys.
  const aluminium = new THREE.MeshPhysicalMaterial({
    color: 0x2b2d33,
    metalness: 1,
    roughness: 0.4,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
  });
  const darkAluminium = aluminium.clone();
  darkAluminium.color.set(0x1c1d21);
  darkAluminium.roughness = 0.5;
  // The display glass stays black: no glare from the lights on the bezel.
  const glass = new THREE.MeshBasicMaterial({ color: 0x050506 });
  const keyMaterial = new THREE.MeshStandardMaterial({
    color: 0x060608,
    roughness: 0.85,
  });

  // The screenshots are already in the page: decode them off the main thread
  // and send them to the GPU one per idle moment, the current one first, so a
  // big upload never lands in the middle of a scroll frame.
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const textures = images.map(() => {
    const texture = new THREE.Texture();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAnisotropy;
    return texture;
  });
  const idle = (callback) =>
    window.requestIdleCallback
      ? requestIdleCallback(callback, { timeout: 500 })
      : setTimeout(callback, 16);
  async function bitmapFor(image) {
    try {
      await image.decode();
      return await createImageBitmap(image, {
        imageOrientation: "flipY",
        premultiplyAlpha: "none",
      });
    } catch {
      return new Promise((resolve, reject) =>
        new THREE.ImageLoader().load(
          image.currentSrc || image.src,
          resolve,
          undefined,
          reject,
        ),
      );
    }
  }
  const uploadOrder = images
    .map((_, i) => i)
    .sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
  (async () => {
    for (const i of uploadOrder) {
      const source = await bitmapFor(images[i]).catch(() => null);
      if (!source || disposed) continue;
      const texture = textures[i];
      texture.image = source;
      // ImageBitmaps arrive already flipped; plain images flip on upload.
      texture.flipY = !(source instanceof ImageBitmap);
      texture.needsUpdate = true;
      await new Promise((resolve) => idle(resolve));
      if (disposed) return;
      renderer.initTexture(texture);
      requestRender();
    }
  })();

  const screenMaterial = new THREE.ShaderMaterial({
    ...screenShader,
    uniforms: {
      tFrom: { value: textures[index] },
      tTo: { value: textures[index] },
      uMix: { value: 0 },
      uDir: { value: 1 },
      uBright: { value: 0 },
      uCover: { value: 1.6 / IMAGE_ASPECT },
    },
    toneMapped: false,
  });

  // Laptop, built around its own centre so it turns in place.
  const laptop = new THREE.Group();
  const model = new THREE.Group();
  model.position.set(0, -0.55, 0.15);
  laptop.add(model);
  scene.add(laptop);

  const base = new THREE.Mesh(
    new RoundedBoxGeometry(W, BASE_H, D, 4, 0.03),
    aluminium,
  );
  base.position.y = BASE_H / 2;
  model.add(base);

  const well = new THREE.Mesh(
    new RoundedBoxGeometry(W - 0.32, 0.01, 1.2, 2, 0.004),
    darkAluminium,
  );
  well.position.set(0, BASE_H - 0.002, -D / 2 + 0.78);
  model.add(well);
  model.add(buildKeyboard(keyMaterial));

  const trackpad = new THREE.Mesh(
    new RoundedBoxGeometry(1.32, 0.006, 0.82, 2, 0.003),
    darkAluminium,
  );
  trackpad.position.set(0, BASE_H + 0.001, D / 2 - 0.55);
  model.add(trackpad);

  const hinge = new THREE.Group();
  hinge.position.set(0, BASE_H, -D / 2 + LID_T / 2);
  model.add(hinge);

  const lid = new THREE.Mesh(
    new RoundedBoxGeometry(W, LID_H, LID_T, 4, 0.02),
    aluminium,
  );
  lid.position.y = LID_H / 2;
  hinge.add(lid);

  const bezel = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.05, LID_H - 0.05),
    glass,
  );
  bezel.position.set(0, LID_H / 2, LID_T / 2 + 0.003);
  hinge.add(bezel);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
    screenMaterial,
  );
  screen.position.set(0, LID_H - 0.08 - SCREEN_H / 2, LID_T / 2 + 0.005);
  hinge.add(screen);

  // Small enough to fade out before the edges of the canvas.
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.26, D * 1.5),
    new THREE.MeshBasicMaterial({
      map: floorShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.005;
  model.add(shadow);

  // Scroll state, from "far away, seen from behind and closed" to "facing you".
  const state = {
    rotY: -3.5,
    rotX: 0.75,
    rotZ: -0.3,
    y: -0.55,
    z: -2.2,
    lid: CLOSED,
    bright: 0,
    shadow: 0,
  };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let needsRender = true;
  let progress = 0;

  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate: requestRender,
    scrollTrigger: {
      trigger: container,
      start: "top bottom",
      end: () => settleAt(container, 0.42),
      scrub: 1.2,
      onUpdate: (self) => (progress = self.progress),
    },
  });
  timeline
    .to(
      state,
      {
        rotY: 0,
        rotX: 0,
        rotZ: 0,
        y: 0,
        z: 0,
        ease: "power2.out",
        duration: 1,
      },
      0,
    )
    .to(state, { lid: OPEN, ease: "power2.inOut", duration: 0.62 }, 0.32)
    .to(state, { bright: 1, ease: "power1.in", duration: 0.35 }, 0.62)
    .to(state, { shadow: 1, duration: 0.6 }, 0.4);

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Frame the open notebook so it fills the laptop box (the canvas is larger
    // than the box to leave room for the turn).
    const box = container.getBoundingClientRect();
    const share = Math.min(0.98, (box.width / width) * 0.9);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const byWidth = W / share / (2 * tan * camera.aspect);
    const byHeight = 3.4 / (2 * tan);
    const distance = Math.max(byWidth, byHeight * 0.62);
    camera.position.set(0, distance * 0.06 + 0.7, distance);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    requestRender();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // Clicks on the display open the project, like the 2D version.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function hitsScreen(event) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(screen).length > 0;
  }
  const listeners = new AbortController();
  const { signal } = listeners;
  container.addEventListener(
    "pointermove",
    (event) => {
      const rect = container.getBoundingClientRect();
      pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      requestRender();
      container.classList.toggle(
        "is-over-screen",
        progress > 0.95 && hitsScreen(event),
      );
    },
    { signal },
  );
  container.addEventListener(
    "pointerleave",
    () => {
      pointer.tx = pointer.ty = 0;
      requestRender();
      container.classList.remove("is-over-screen");
    },
    { signal },
  );
  container.addEventListener(
    "click",
    (event) => {
      if (event.target.closest("a, button")) return;
      if (progress > 0.95 && hitsScreen(event)) onScreenClick();
    },
    { signal },
  );

  // Frames are drawn only when something changed (scroll, pointer, slide), and
  // only while the notebook is on screen: no loop runs while it sits still.
  function requestRender() {
    needsRender = true;
    if (!frame && visible && ready && !disposed)
      frame = requestAnimationFrame(render);
  }
  function render() {
    frame = 0;
    // Once open, the notebook leans a little towards the pointer.
    const settle = gsap.utils.clamp(0, 1, (progress - 0.9) * 10);
    pointer.x += (pointer.tx * settle - pointer.x) * 0.08;
    pointer.y += (pointer.ty * settle - pointer.y) * 0.08;
    const moving =
      Math.abs(pointer.tx * settle - pointer.x) > 0.001 ||
      Math.abs(pointer.ty * settle - pointer.y) > 0.001;
    if (!needsRender && !moving) return;
    needsRender = false;
    if (moving) frame = requestAnimationFrame(render);
    laptop.rotation.set(
      state.rotX + pointer.y * 0.05,
      state.rotY + pointer.x * 0.09,
      state.rotZ,
    );
    laptop.position.set(0, state.y, state.z);
    hinge.rotation.x = state.lid;
    screenMaterial.uniforms.uBright.value = state.bright;
    shadow.material.opacity = state.shadow * 0.85;
    renderer.render(scene, camera);
  }
  const visibility = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      frame = 0;
      if (visible) requestRender();
    },
    { rootMargin: "200px 0px" },
  );
  visibility.observe(container);

  let slide;
  function setIndex(next, previous) {
    if (next === previous) return;
    slide?.progress(1);
    const uniforms = screenMaterial.uniforms;
    uniforms.tFrom.value = textures[previous];
    uniforms.tTo.value = textures[next];
    uniforms.uDir.value = next > previous ? 1 : -1;
    uniforms.uMix.value = 0;
    slide = gsap.to(uniforms.uMix, {
      value: 1,
      duration: 0.9,
      ease: "power3.inOut",
      onUpdate: requestRender,
      onComplete: () => {
        uniforms.tFrom.value = textures[next];
        uniforms.uMix.value = 0;
        requestRender();
      },
    });
  }

  // Shaders compile in the background (parallel compile where the browser has
  // it) before the first frame, instead of freezing the scroll on first draw.
  const compiled = renderer
    .compileAsync(scene, camera)
    .catch(() => {})
    .then(() => {
      if (disposed) return;
      ready = true;
      requestRender();
    });

  return {
    setIndex,
    // Resolves once the notebook can draw; the CSS notebook stays until then.
    ready: Promise.race([
      compiled,
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]).then(() => {
      if (!ready && !disposed) {
        ready = true;
        requestRender();
      }
      return !disposed;
    }),
    destroy() {
      disposed = true;
      listeners.abort();
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      timeline.scrollTrigger?.kill();
      timeline.kill();
      slide?.kill();
      textures.forEach((texture) => texture.dispose());
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
