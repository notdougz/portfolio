// The notebook itself: a 14" aluminium laptop (31 x 22 cm, one unit is 10 cm), built
// from code so the page does not have to download a 3D file.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const WIDTH = 3.12;
export const DEPTH = 2.2;
export const BASE_H = 0.085;
const LID_T = 0.045;
const SCREEN_W = WIDTH - 0.15;
const SCREEN_H = SCREEN_W / 1.6; // 16:10, like the slides
const BEZEL_TOP = 0.075;
const BEZEL_BOTTOM = 0.125;
const LID_H = BEZEL_TOP + SCREEN_H + BEZEL_BOTTOM;
export const OPEN = -0.2; // the lid leans back a little past upright
export const CLOSED = Math.PI / 2;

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
    varying vec2 vUv;

    // The slides have the proportion of the screen (16:10). The negative bias picks
    // a sharper mipmap, so small interface text stays crisp.
    vec3 page(sampler2D map, vec2 uv) {
      return texture2D(map, uv, -0.7).rgb;
    }

    void main() {
      // Slide: the current page moves out while the next one comes in after it.
      float x = vUv.x + uMix * uDir;
      vec3 color;
      if (x >= 0.0 && x <= 1.0) color = page(tFrom, vec2(x, vUv.y));
      else color = page(tTo, vec2(x - uDir, vUv.y));
      // A thin dark seam between the two pages, like slides in a deck.
      float seam = uMix > 0.0 && uMix < 1.0
        ? smoothstep(0.0, 0.006, abs(fract(x) - (uDir > 0.0 ? 0.0 : 1.0)))
        : 1.0;
      color *= mix(0.55, 1.0, seam);
      // Faint reflection on the glass.
      float glare = smoothstep(0.55, 0.0, vUv.x + (1.0 - vUv.y) * 0.6) * 0.05;
      // Rounded corners, fading into the black of the bezel.
      vec2 size = vec2(1.6, 1.0);
      vec2 corner = abs(vUv - 0.5) * size - (size * 0.5 - 0.026);
      float edge = length(max(corner, 0.0)) - 0.026;
      float inside = 1.0 - smoothstep(-fwidth(edge), 0.0, edge);
      gl_FragColor = vec4((color + glare) * uBright * inside, 1.0);
      #include <colorspace_fragment>
    }
  `,
};

function roundedRect(width, height, radius) {
  const [x, y] = [width / 2, height / 2];
  const shape = new THREE.Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0);
  shape.lineTo(x, y - radius);
  shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2);
  shape.lineTo(-x + radius, y);
  shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + radius);
  shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
  return shape;
}

// A flat plate with rounded corners and a softened edge, lying on the floor.
function plate(width, depth, height, radius, bevel, curve = 12) {
  const geometry = new THREE.ExtrudeGeometry(
    roundedRect(width - bevel * 2, depth - bevel * 2, radius - bevel),
    {
      depth: height - bevel * 2,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: curve > 6 ? 4 : 1,
      curveSegments: curve,
    },
  );
  geometry.translate(0, 0, bevel);
  return geometry.rotateX(-Math.PI / 2);
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Rows of [label, width in keys]. Every row adds up to 14.5 keys.
const ROWS = [
  "esc:1.5 F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 :1",
  "' 1 2 3 4 5 6 7 8 9 0 - = ←:1.5",
  "tab:1.5 Q W E R T Y U I O P ´ [ ]",
  "caps:1.8 A S D F G H J K L Ç ~ ↵:1.7",
  "shift:2.3 Z X C V B N M , . ; shift:2.2",
  "fn ctrl alt cmd:1.25 :5 cmd:1.25 alt < ^ >",
].map((row) =>
  row.split(" ").map((key) => {
    const [label, width] = key.split(":");
    return [label, Number(width ?? 1)];
  }),
);
const PITCH_X = 0.187;
const PITCH_Z = 0.178;
const GAP = 0.024;
const KEYS_W = 14.5 * PITCH_X;
const KEYS_D = ROWS.length * PITCH_Z;
const KEYS_BACK = -DEPTH / 2 + 0.24;

function buildKeyboard(material) {
  const caps = [];
  const labels = [];
  ROWS.forEach((row, r) => {
    let left = -KEYS_W / 2;
    const z = KEYS_BACK + (r + 0.5) * PITCH_Z;
    for (const [label, units] of row) {
      const width = units * PITCH_X;
      const x = left + width / 2;
      left += width;
      const cap = plate(width - GAP, PITCH_Z - GAP, 0.022, 0.022, 0.005, 3);
      caps.push(cap.translate(x, BASE_H - 0.012, z));
      labels.push([label, x, z]);
    }
  });
  const keys = new THREE.Mesh(mergeGeometries(caps), material);
  caps.forEach((cap) => cap.dispose());
  const scale = 1024 / KEYS_W;
  const legend = new THREE.Mesh(
    new THREE.PlaneGeometry(KEYS_W, KEYS_D),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
      map: canvasTexture(1024, Math.round(KEYS_D * scale), (context) => {
        context.fillStyle = "#d9dde3";
        context.textAlign = "center";
        context.textBaseline = "middle";
        for (const [label, x, z] of labels) {
          context.font = `500 ${label.length > 1 ? 14 : 24}px system-ui, sans-serif`;
          context.fillText(
            label,
            (x + KEYS_W / 2) * scale,
            (z - KEYS_BACK) * scale,
          );
        }
      }),
    }),
  );
  legend.rotation.x = -Math.PI / 2;
  legend.position.set(0, BASE_H + 0.0115, KEYS_BACK + KEYS_D / 2);
  return [keys, legend];
}

export function buildLaptop(firstSlide) {
  const aluminium = new THREE.MeshStandardMaterial({
    color: 0x9da1a9,
    metalness: 0.75,
    roughness: 0.42,
  });
  const recess = new THREE.MeshStandardMaterial({
    color: 0x0c0d10,
    roughness: 0.75,
  });
  const keycap = new THREE.MeshStandardMaterial({
    color: 0x2b2e35,
    roughness: 0.62,
  });
  // The glass around the display stays black: no glare from the lights.
  const glass = new THREE.MeshBasicMaterial({ color: 0x050506 });

  const model = new THREE.Group();
  model.position.set(0, -0.55, 0.15);

  const base = new THREE.Mesh(
    plate(WIDTH, DEPTH, BASE_H, 0.13, 0.02),
    aluminium,
  );
  const well = new THREE.Mesh(
    plate(KEYS_W + 0.05, KEYS_D + 0.05, 0.004, 0.04, 0.001, 5),
    recess,
  );
  well.position.set(0, BASE_H - 0.003, KEYS_BACK + KEYS_D / 2);
  const [keys, legend] = buildKeyboard(keycap);

  // The trackpad is the same metal, told apart by a fine groove around it.
  const padZ = (KEYS_BACK + KEYS_D + 0.06 + DEPTH / 2) / 2;
  const padD = DEPTH / 2 - (KEYS_BACK + KEYS_D) - 0.16;
  const groove = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRect(1.312, padD + 0.012, 0.056), 8),
    new THREE.MeshBasicMaterial({ color: 0x4a4d54 }),
  );
  const trackpad = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedRect(1.3, padD, 0.05), 8),
    aluminium,
  );
  groove.rotation.x = trackpad.rotation.x = -Math.PI / 2;
  groove.position.set(0, BASE_H + 0.001, padZ);
  trackpad.position.set(0, BASE_H + 0.002, padZ);

  // Speakers: a strip of holes on each side of the keyboard.
  const holes = canvasTexture(64, 640, (context, w, h) => {
    context.fillStyle = "#17181b";
    for (let y = 5; y < h; y += 10)
      for (let x = 5; x < w; x += 10) {
        context.beginPath();
        context.arc(x + (y % 20 === 5 ? 0 : 5), y, 2.6, 0, Math.PI * 2);
        context.fill();
      }
  });
  const speakers = [-1, 1].map((side) => {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, KEYS_D - 0.02),
      new THREE.MeshBasicMaterial({
        map: holes,
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      }),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(
      side * (KEYS_W / 2 + (WIDTH - KEYS_W) / 4 + 0.012),
      BASE_H + 0.001,
      KEYS_BACK + KEYS_D / 2,
    );
    return strip;
  });

  // The dip for the finger that opens the lid.
  const notch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.022),
    new THREE.MeshBasicMaterial({ color: 0x3a3d43 }),
  );
  notch.position.set(0, BASE_H - 0.022, DEPTH / 2 + 0.0015);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.034, WIDTH - 0.5, 20),
    recess,
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0, BASE_H + 0.012, -DEPTH / 2 + 0.05);
  model.add(base, well, keys, legend, groove, trackpad, ...speakers);
  model.add(notch, barrel);

  const hinge = new THREE.Group();
  hinge.position.set(0, BASE_H + 0.02, -DEPTH / 2 + 0.05);
  model.add(hinge);
  const lid = new THREE.Mesh(
    plate(WIDTH, LID_H, LID_T, 0.13, 0.014).rotateX(Math.PI / 2),
    aluminium,
  );
  lid.position.set(0, LID_H / 2, -LID_T / 2);
  const bezel = new THREE.Mesh(
    new THREE.ShapeGeometry(
      roundedRect(WIDTH - 0.035, LID_H - 0.035, 0.113),
      12,
    ),
    glass,
  );
  bezel.position.set(0, LID_H / 2, LID_T / 2 + 0.002);
  const camera = new THREE.Mesh(
    new THREE.CircleGeometry(0.013, 20),
    new THREE.MeshBasicMaterial({ color: 0x1d2633 }),
  );
  camera.position.set(0, LID_H - BEZEL_TOP / 2 - 0.004, LID_T / 2 + 0.003);

  const screenMaterial = new THREE.ShaderMaterial({
    ...screenShader,
    uniforms: {
      tFrom: { value: firstSlide },
      tTo: { value: firstSlide },
      uMix: { value: 0 },
      uDir: { value: 1 },
      uBright: { value: 0 },
    },
    toneMapped: false,
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
    screenMaterial,
  );
  screen.position.set(0, BEZEL_BOTTOM + SCREEN_H / 2, LID_T / 2 + 0.004);
  hinge.add(lid, bezel, camera, screen);

  // Small enough to fade out before the edges of the canvas.
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH * 1.26, DEPTH * 1.5),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0,
      map: canvasTexture(256, 256, (context) => {
        const gradient = context.createRadialGradient(
          128,
          128,
          0,
          128,
          128,
          128,
        );
        gradient.addColorStop(0, "rgba(0,0,0,0.65)");
        gradient.addColorStop(0.7, "rgba(0,0,0,0.3)");
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 256, 256);
      }),
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.005;
  model.add(shadow);

  for (const part of [base, well, keys, trackpad]) part.receiveShadow = true;
  return { model, hinge, screen, screenMaterial, shadow };
}

// Soft studio light, plus one lamp that casts the shadows on the keyboard.
export function lightLaptop(scene, renderer) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.82;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = environment;
  scene.environmentIntensity = 0.75;

  const lamp = new THREE.DirectionalLight(0xffffff, 1.7);
  lamp.position.set(1.4, 5, 3.4);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 4;
  lamp.shadow.bias = -0.0008;
  lamp.shadow.normalBias = 0.01;
  Object.assign(lamp.shadow.camera, {
    left: -2.4,
    right: 2.4,
    top: 2.4,
    bottom: -2.4,
    near: 1,
    far: 12,
  });
  const back = new THREE.DirectionalLight(0xcfe2ff, 1.4);
  back.position.set(-4, 2.5, -3.5);
  const front = new THREE.DirectionalLight(0xffffff, 0.5);
  front.position.set(-3, 1, 5);
  scene.add(lamp, back, front);
  return environment;
}

// The point of view: a little above the hinge and far away, so the keyboard does not
// look stretched. The pictures in assets/notebook are taken from the same place.
const HINGE = new THREE.Vector3(0, BASE_H - 0.53, 0.2 - DEPTH / 2);
const DISTANCE = 12;
const EYE = new THREE.Vector3(0, 0.26, 1).normalize().multiplyScalar(DISTANCE);

/** Frames the notebook over the CSS one: the lid `lid` px wide, its base at `y` px. */
export function aimCamera(camera, width, height, lid, y) {
  const tan = (WIDTH * height) / (2 * DISTANCE * lid);
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tan));
  camera.aspect = width / height;
  camera.position.addVectors(HINGE, EYE);
  camera.lookAt(HINGE);
  camera.setViewOffset(width, height, 0, height / 2 - y, width, height);
}
