// A real-proportioned notebook in WebGL (a 14" aluminium laptop: 31 x 22 cm).
// It turns towards the reader and opens its lid while the page scrolls, the
// project screenshots slide inside its display, and a small object of each project
// comes out of the screen and lands on the keyboard.
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  aimCamera,
  BASE_H,
  buildLaptop,
  CLOSED,
  lightLaptop,
  OPEN,
} from "./laptop-model.js";
import { settleAt } from "./scroll.js";

gsap.registerPlugin(ScrollTrigger);

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function mountLaptop3D({
  container,
  images,
  props,
  index,
  onScreenClick,
}) {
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
  const scene = new THREE.Scene();
  const environment = lightLaptop(scene, renderer);
  const camera = new THREE.PerspectiveCamera(17, 1, 1, 40);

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

  // Laptop, built around its own centre so it turns in place.
  const { model, hinge, screen, screenMaterial, shadow } = buildLaptop(
    textures[index],
  );
  const laptop = new THREE.Group();
  laptop.add(model);
  scene.add(laptop);

  // One small object per project. Their clock runs for a few seconds after each
  // change and then slows down to a stop, so nothing is drawn while all is still.
  const stands = props.map((prop) => {
    const stand = new THREE.Group();
    if (prop) stand.add(prop.group);
    stand.visible = false;
    model.add(stand);
    return stand;
  });
  let current = index;
  let shown = -1; // the object on the keyboard, -1 until the lid opens
  let leaving = -1;
  let landed = false;
  let clock = 0;
  let since = 0;
  let lastFrame = 0;
  function showProp(next) {
    if (next === shown) return;
    leaving = shown;
    shown = next;
    since = clock;
    landed = false;
    lastFrame = 0;
    props[next]?.prepare?.();
  }
  function hideProps() {
    shown = leaving = -1;
    for (const stand of stands) stand.visible = false;
  }
  /** Moves the objects one frame; true while there is still something moving. */
  function moveProps() {
    if (shown < 0) return false;
    const now = performance.now() / 1000;
    const age = clock - since;
    const speed = gsap.utils.clamp(0.02, 1, (8 - age) / 2);
    const step = (lastFrame ? Math.min(0.05, now - lastFrame) : 0.016) * speed;
    lastFrame = now;
    clock += step;
    stands.forEach((stand, i) => {
      const prop = props[i];
      const left =
        i === leaving
          ? 1 - gsap.parseEase("power2.out")(Math.min(1, age / 0.28))
          : 0;
      stand.visible = Boolean(prop) && (i === shown ? age > 0.4 : left > 0.02);
      if (!stand.visible) return;
      if (i !== shown) {
        stand.scale.setScalar(prop.size * left);
        return;
      }
      // Small at the middle of the screen, over in an arc, and a soft landing.
      const t = Math.min(1, (age - 0.4) / 0.62);
      const k = t * t * (3 - 2 * t);
      stand.position.set(
        prop.x * k,
        BASE_H + 0.012 + (1 - k) * 0.95 + Math.sin(k * Math.PI) * 0.42,
        -0.92 + (prop.z + 0.92) * k,
      );
      const squash =
        t === 1 && age < 1.35 ? Math.sin(((age - 1.02) / 0.33) * Math.PI) : 0;
      const size = prop.size * Math.min(1, 0.12 + 1.6 * t - 0.72 * t * t);
      stand.scale.set(
        size * (1 + squash * 0.06),
        size * (1 - squash * 0.1),
        size * (1 + squash * 0.06),
      );
      if (t === 1 && !landed) {
        landed = true;
        (prop.enter ?? prop.act)(clock);
      }
      prop.update(clock, step);
    });
    return age < 8;
  }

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
    // Over the CSS notebook, which keeps the layout (the canvas is larger than it,
    // to leave room for the turn).
    const body = container.querySelector(".laptop-body");
    const hingeAt = body.offsetTop + body.offsetHeight - canvas.offsetTop;
    aimCamera(camera, width, height, body.offsetWidth, hingeAt);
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
  function hitsProp(event) {
    if (!stands[shown]?.visible) return false;
    hitsScreen(event);
    return raycaster.intersectObject(stands[shown]).length > 0;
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
        progress > 0.95 && (hitsProp(event) || hitsScreen(event)),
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
      if (progress <= 0.95) return;
      if (hitsProp(event)) {
        // The object plays its part again.
        since = clock - 1.4;
        props[shown].act(clock);
        requestRender();
      } else if (hitsScreen(event)) onScreenClick();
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
    // The object waits for the lid, and goes away when it closes again.
    if (progress > 0.9 && shown < 0) showProp(current);
    if (progress < 0.6 && shown >= 0) {
      hideProps();
      needsRender = true;
    }
    const alive = moveProps();
    if (!needsRender && !moving && !alive) return;
    needsRender = false;
    if (moving || alive) frame ||= requestAnimationFrame(render);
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
    (entries) => {
      // Two changes can arrive together: only the last one says how it is now.
      visible = entries.at(-1).isIntersecting;
      lastFrame = 0;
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
    current = next;
    if (shown >= 0) showProp(next);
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
