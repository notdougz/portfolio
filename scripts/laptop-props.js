// One small object per project. It leaves the screen of the notebook, lands on the
// keyboard and acts out what the project does; a click on it plays that again.
// Every object has `act(now)`, `update(now, step)` and, when it needs a clean start,
// `prepare()`, called while it is still on its way.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const isEnglish = document.documentElement.lang === "en";
const clamp = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
const spring = (t) =>
  t >= 1 ? 1 : 1 - Math.cos(clamp(t) * 13) * Math.exp(-5.5 * clamp(t));
const SANS = '"Instrument Sans"';
const MONO = '"JetBrains Mono"';

/** The canvas textures need the site fonts, which may still be on their way. */
export const loadFonts = () =>
  Promise.all(
    [`700 40px ${SANS}`, `700 40px ${MONO}`, "700 40px Caveat"].map((font) =>
      document.fonts.load(font, "Aáçã?0").catch(() => {}),
    ),
  );

const matte = (color, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.48, ...options });

function solid(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const box = (width, height, depth, radius, material, segments = 4) =>
  solid(
    new RoundedBoxGeometry(width, height, depth, segments, radius),
    material,
  );
const ball = (radius, material) =>
  solid(new THREE.SphereGeometry(radius, 24, 16), material);
/** A turned shape, from [radius, height] points. */
function lathe(points, material, segments = 64) {
  const curve = new THREE.SplineCurve(
    points.map((point) => new THREE.Vector2(...point)),
  );
  const outline = curve
    .getPoints(points.length * 7)
    .map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y));
  return solid(new THREE.LatheGeometry(outline, segments), material);
}

function picture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const redraw = (drawing = draw) => {
    context.clearRect(0, 0, width, height);
    drawing(context, width, height);
    map.needsUpdate = true;
  };
  if (draw) redraw();
  return { map, redraw };
}
function sticker(width, height, map, options = {}) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    matte("#ffffff", { map, transparent: true, ...options }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
function centered(context, font, color) {
  context.font = font;
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
}

/* Meu plano cobre?: a request form and the stamp that answers it. The answers are the
   ones the site gives. */
function stamp() {
  const answers = isEnglish
    ? [
        ["gallbladder surgery", "COVERED", "#0b7340"],
        ["teeth whitening", "NOT COVERED", "#c1272d"],
      ]
    : [
        ["tirar a vesícula", "NA LISTA", "#0b7340"],
        ["clareamento dental", "FORA DA LISTA", "#c1272d"],
      ];
  const group = new THREE.Group();
  const desk = new THREE.Group();
  desk.rotation.x = 0.5;
  desk.position.set(-0.45, 0.95, 0);
  group.add(desk);

  let turn = 0;
  let stamped = false;
  let since = -Infinity;
  const form = picture(1200, 880);
  const draw = () =>
    form.redraw((context, w, h) => {
      const [request, answer, color] = answers[turn % answers.length];
      context.fillStyle = "#fdfcf6";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#24283d";
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.font = `600 50px ${SANS}`;
      context.fillText(
        isEnglish ? "What did the doctor order?" : "O que o médico pediu?",
        80,
        120,
      );
      context.fillRect(80, 300, w - 160, 4);
      context.fillText(
        isEnglish ? "The official list says" : "Resposta da lista oficial",
        80,
        420,
      );
      context.fillStyle = "#1c3f9e";
      context.font = "700 140px Caveat";
      context.fillText(request, 84, 270, w - 170);
      if (!stamped) return;
      const size = Math.min(150, 1300 / answer.length);
      context.save();
      context.translate(w / 2, h * 0.74);
      context.rotate(-0.07);
      centered(context, `700 ${size}px ${SANS}`, color);
      const width = context.measureText(answer).width + size * 0.8;
      context.strokeStyle = color;
      context.lineWidth = size * 0.1;
      context.beginPath();
      context.roundRect(-width / 2, -size * 0.8, width, size * 1.6, size * 0.2);
      context.stroke();
      context.fillText(answer, 0, size * 0.06);
      context.restore();
    });
  draw();
  ["#f1c9cd", "#f3dc93", "#fdfcf6"].forEach((color, i) => {
    const sheet = box(
      5.2,
      0.09,
      3.85,
      0.02,
      matte(color, { roughness: 0.9 }),
      2,
    );
    sheet.position.y = i * 0.09;
    sheet.rotation.y = [0.05, -0.04, 0][i];
    desk.add(sheet);
  });
  const face = sticker(5.2, 3.82, form.map, { roughness: 0.9 });
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.229;
  desk.add(face);

  const tool = new THREE.Group();
  const handle = lathe(
    [
      [0, 2.72],
      [0.32, 2.7],
      [0.56, 2.5],
      [0.62, 2.2],
      [0.5, 1.9],
      [0.3, 1.62],
      [0.24, 1.3],
      [0.3, 1],
      [0.52, 0.8],
      [0.56, 0.7],
      [0, 0.7],
    ],
    matte("#8f3b20", { roughness: 0.3 }),
  );
  const block = box(
    2.5,
    0.34,
    1.15,
    0.1,
    matte("#24283d", { roughness: 0.35 }),
  );
  block.position.y = 0.52;
  const rubber = box(
    2.4,
    0.24,
    1.05,
    0.05,
    matte("#0b7340", { roughness: 0.7 }),
  );
  rubber.position.y = 0.26;
  tool.add(handle, block, rubber);
  desk.add(tool);

  const press = (now, next) => {
    turn = next;
    stamped = false;
    since = now;
    draw();
  };
  return {
    group,
    prepare: () => press(Infinity, 0),
    enter: (now) => press(now, 0),
    act(now) {
      if (now - since > 1.1) press(now, turn + 1);
    },
    update(now) {
      const s = now - since;
      // From its rest beside the paper (0) to the middle of the form (1) and back.
      let k = 0;
      if (s > 0 && s < 0.45) k = easeOut(s / 0.45) * 0.55;
      else if (s >= 0.45 && s < 0.6) k = 0.55 + 0.45 * ((s - 0.45) / 0.15) ** 2;
      else if (s >= 0.6 && s < 0.78) k = 1;
      else if (s >= 0.78 && s < 1.5) k = 1 - easeOut((s - 0.78) / 0.72);
      if (s > 0.6 && !stamped) {
        stamped = true;
        draw();
      }
      let lift = 1 - k + Math.sin(k * Math.PI) * 0.8;
      if (s > 0 && s < 0.45)
        lift = Math.sin((s / 0.45) * Math.PI * 0.5) * 0.9 + (1 - k) ** 2;
      else if (s >= 0.45 && s < 0.6)
        lift = 0.9 * (1 - (s - 0.45) / 0.15) + (1 - k) ** 2;
      else if (s >= 0.6 && s < 0.78) lift = 0;
      tool.position.set(3.05 * (1 - k), 0.12 + lift, 0.1 + 0.82 * k);
      tool.rotation.set(0.12 * (1 - k), 0.12 * k, -0.34 * (1 - k));
      const thud =
        s > 0.6 && s < 0.95 ? Math.sin((s - 0.6) * 60) * (0.95 - s) * 0.16 : 0;
      desk.position.y = 0.95 + thud;
    },
  };
}

/* Crash Test: the plain agent hits the wall and the money flies out. On the next
   click, the armoured one comes out whole. */
function buildCar(color) {
  const car = new THREE.Group();
  const paint = matte(color, { roughness: 0.28 });
  const black = matte("#1b1c20", { roughness: 0.5 });
  const outline = new THREE.Shape();
  outline.moveTo(-1.72, 0.36);
  outline.lineTo(-1.74, 0.92);
  outline.quadraticCurveTo(-1.72, 1.08, -1.56, 1.14);
  outline.lineTo(-1.32, 1.62);
  outline.quadraticCurveTo(-1.24, 1.76, -1.02, 1.77);
  outline.lineTo(0.14, 1.77);
  outline.quadraticCurveTo(0.34, 1.77, 0.48, 1.62);
  outline.lineTo(0.92, 1.16);
  outline.lineTo(1.5, 1.05);
  outline.quadraticCurveTo(1.76, 0.98, 1.77, 0.74);
  outline.lineTo(1.77, 0.36);
  outline.lineTo(1.5, 0.36);
  outline.absarc(1.06, 0.36, 0.44, 0, Math.PI, false);
  outline.lineTo(-0.6, 0.36);
  outline.absarc(-1.04, 0.36, 0.44, 0, Math.PI, false);
  outline.lineTo(-1.72, 0.36);
  const depth = 1.5;
  const shell = solid(
    new THREE.ExtrudeGeometry(outline, {
      depth,
      bevelSize: 0.07,
      bevelThickness: 0.09,
      bevelSegments: 4,
      curveSegments: 16,
    }),
    paint,
  );
  shell.position.z = -depth / 2;

  const glass = matte("#2c3546", { roughness: 0.12 });
  for (const points of [
    [
      [-1.2, 1.2],
      [-1.02, 1.62],
      [-0.5, 1.62],
      [-0.5, 1.2],
    ],
    [
      [-0.36, 1.2],
      [-0.36, 1.62],
      [0.14, 1.62],
      [0.55, 1.2],
    ],
  ]) {
    const pane = new THREE.Mesh(
      new THREE.ExtrudeGeometry(
        new THREE.Shape(points.map((point) => new THREE.Vector2(...point))),
        { depth: depth + 0.2, bevelEnabled: false },
      ),
      glass,
    );
    pane.position.z = -depth / 2 - 0.1;
    car.add(pane);
  }
  const windshield = box(0.62, 0.05, 1.24, 0.02, glass);
  windshield.position.set(0.755, 1.435, 0);
  windshield.rotation.z = -0.81;
  const bumper = box(0.24, 0.26, 1.72, 0.08, black);
  bumper.position.set(1.8, 0.46, 0);
  const rear = bumper.clone();
  rear.position.x = -1.78;
  car.add(shell, windshield, bumper, rear);

  // The yellow and black mark of crash test cars.
  const { map } = picture(256, 256, (context) => {
    for (let i = 0; i < 4; i++) {
      context.fillStyle = i % 2 ? "#17171b" : "#ffcc00";
      context.beginPath();
      context.moveTo(128, 128);
      context.arc(128, 128, 112, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
      context.fill();
    }
    context.strokeStyle = "#17171b";
    context.lineWidth = 20;
    context.beginPath();
    context.arc(128, 128, 112, 0, Math.PI * 2);
    context.stroke();
  });
  const wheels = [];
  for (const side of [-1, 1]) {
    const door = sticker(0.52, 0.52, map);
    door.position.set(-0.06, 0.8, side * (depth / 2 + 0.094));
    if (side < 0) door.rotation.y = Math.PI;
    car.add(door);
    for (const x of [-1.04, 1.06]) {
      const wheel = new THREE.Group();
      const tyre = solid(
        new THREE.CylinderGeometry(0.37, 0.37, 0.3, 36),
        black,
      );
      tyre.rotation.x = Math.PI / 2;
      const hub = sticker(0.46, 0.46, map);
      hub.position.z = 0.153 * side;
      if (side < 0) hub.rotation.y = Math.PI;
      wheel.add(tyre, hub);
      wheel.position.set(x, 0.37, side * 0.7);
      wheels.push(wheel);
      car.add(wheel);
    }
  }
  return { car, shell, wheels, bumper };
}

function crash() {
  const group = new THREE.Group();
  const lane = new THREE.Group();
  lane.rotation.y = -0.42;
  group.add(lane);
  const stripes = picture(256, 256, (context, size) => {
    context.fillStyle = "#fff8dc";
    context.fillRect(0, 0, size, size);
    context.fillStyle = "#1b1c20";
    for (let x = -size; x < size; x += 128) {
      context.beginPath();
      context.moveTo(x, size);
      context.lineTo(x + size, 0);
      context.lineTo(x + size + 64, 0);
      context.lineTo(x + 64, size);
      context.fill();
    }
  });
  const wall = new THREE.Group();
  const concrete = box(
    0.75,
    2.1,
    3.1,
    0.08,
    matte("#e9e6dc", { roughness: 0.85 }),
  );
  concrete.position.y = 1.05;
  const band = sticker(0.72, 0.72, stripes.map);
  band.position.set(0, 1.4, 1.556);
  wall.add(concrete, band);
  for (let i = -2; i <= 2; i++) {
    const side = sticker(0.61, 0.61, stripes.map);
    side.rotation.y = -Math.PI / 2;
    side.position.set(-0.381, 1.4, i * 0.61);
    wall.add(side);
  }
  wall.position.x = 2.35;
  const plain = buildCar("#fbfaf5");
  const armoured = buildCar("#1f8a6d");
  lane.add(wall, plain.car, armoured.car);

  const { map: money } = picture(256, 128, (context, w, h) => {
    context.fillStyle = "#8ccf93";
    context.fillRect(0, 0, w, h);
    context.strokeStyle = "#14532d";
    context.lineWidth = 8;
    context.strokeRect(12, 12, w - 24, h - 24);
    centered(context, `700 60px ${MONO}`, "#14532d");
    context.fillText("R$", w / 2, h / 2 + 4);
  });
  const paper = new THREE.PlaneGeometry(0.72, 0.36);
  const ink = matte("#ffffff", {
    map: money,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const notes = Array.from({ length: 16 }, (_, i) => {
    const note = new THREE.Mesh(paper, ink);
    note.castShadow = true;
    note.userData = {
      x: -2.6 + ((i * 37) % 16) * 0.2,
      y: 4.6 + ((i * 23) % 16) * 0.16,
      z: -1.4 + ((i * 11) % 16) * 0.2,
      spin: 3 + (i % 5),
    };
    lane.add(note);
    return note;
  });

  let safe = false;
  let since = Infinity;
  return {
    group,
    prepare() {
      safe = false;
      since = Infinity;
    },
    enter: (now) => (since = now),
    act(now) {
      if (now - since < 1.4) return;
      safe = !safe;
      since = now;
    },
    update(now) {
      const s = Math.max(0, now - since);
      const { car, shell, wheels, bumper } = safe ? armoured : plain;
      plain.car.visible = !safe;
      armoured.car.visible = safe;
      const after = s - 0.62; // the time of the hit
      let x = 0.04 - 6.2 * (1 - clamp(s / 0.62) ** 1.5);
      let dent = 0;
      car.rotation.set(0, 0, 0);
      if (after > 0) {
        dent = safe
          ? Math.max(0, 0.08 - after)
          : 0.2 * Math.min(1, after / 0.05) -
            0.05 * easeOut((after - 0.05) / 0.4);
        // The plain car stays crumpled on the wall; the armoured one bounces off.
        x = 0.04 + dent * 1.77 - (safe ? 0.34 : 0.06) * spring(after / 0.9);
        const jolt = Math.sin(clamp(after / 0.5) * Math.PI);
        car.rotation.z = -jolt * (safe ? 0.05 : 0.2);
        car.rotation.y = safe ? 0 : 0.06 * easeOut(after / 0.5);
      }
      const loose = safe ? 0 : easeOut(after / 0.3);
      car.position.x = x - 0.02;
      shell.scale.x = 1 - dent;
      bumper.position.set(1.8 - dent * 1.7, 0.46 - 0.1 * loose, 0);
      bumper.rotation.x = 0.1 * loose;
      for (const wheel of wheels) wheel.rotation.z = -x / 0.37;
      wall.rotation.z = -Math.sin(clamp(after / 0.5) * Math.PI) * 0.05;
      notes.forEach((note, i) => {
        // The second half of the money leaves a moment later: it was paid twice.
        const t = after - (i > 7 ? 0.35 : 0);
        note.visible = t > 0 && i < (safe ? 5 : 16);
        if (!note.visible) return;
        const { x: vx, y: vy, z: vz, spin } = note.userData;
        const fall = Math.min(t, (vy + Math.sqrt(vy * vy + 17.28)) / 7.2);
        note.position.set(
          1.5 + vx * fall * 0.8,
          Math.max(0.03 + i * 0.004, 1.25 + vy * fall - 3.6 * fall * fall),
          0.4 + vz * fall,
        );
        if (fall < t) note.rotation.set(-Math.PI / 2, 0, i);
        else note.rotation.set(t * spin, t * 2, t * spin * 0.6);
      });
    },
  };
}

/* Flick: the disc flies out, comes back and lies down. */
function disc() {
  const group = new THREE.Group();
  const flight = new THREE.Group();
  group.add(flight);
  const body = lathe(
    [
      [0, 0.2],
      [1.2, 0.2],
      [1.62, 0.16],
      [1.9, 0.02],
      [1.98, -0.16],
      [1.96, -0.34],
      [1.88, -0.36],
      [1.84, -0.2],
      [1.7, -0.02],
      [1.2, 0.08],
      [0, 0.08],
    ],
    matte("#ee7228", { roughness: 0.32, side: THREE.DoubleSide }),
    96,
  );
  const { map } = picture(1024, 1024, (context, size) => {
    const middle = size / 2;
    for (const [radius, color] of [
      [0.98, "#f4a51c"],
      [0.84, "#ee7228"],
      [0.7, "#c93a2b"],
      [0.56, "#8c1d3f"],
      [0.42, "#f9edd6"],
    ]) {
      context.fillStyle = color;
      context.beginPath();
      context.arc(middle, middle, middle * radius, 0, Math.PI * 2);
      context.fill();
    }
    centered(context, `700 170px ${SANS}`, "#8c1d3f");
    context.fillText("Flick", middle, middle + 8);
  });
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 64),
    matte("#ffffff", { map, transparent: true, roughness: 0.4 }),
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.206;
  top.receiveShadow = true;
  const spinner = new THREE.Group();
  spinner.add(body, top);
  flight.add(spinner);
  const trails = [0, 1, 2].map((i) => {
    const trail = new THREE.Mesh(
      new THREE.TorusGeometry(2.35 + i * 0.28, 0.028, 8, 60, 1.5 - i * 0.3),
      new THREE.MeshBasicMaterial({
        color: "#f9edd6",
        transparent: true,
        opacity: 0.75 - i * 0.2,
      }),
    );
    trail.rotation.set(-Math.PI / 2, 0, 2.4 + i * 0.12);
    flight.add(trail);
    return trail;
  });
  const REST = 0.4;
  let since = -Infinity;
  return {
    group,
    prepare: () => (since = -Infinity),
    enter: (now) => (since = now - 0.95), // straight to the way back
    act(now) {
      if (now - since > 1.9) since = now;
    },
    update(now, step) {
      const s = now - since;
      spinner.rotation.y += step * 15 * (1 - easeOut((s - 1.5) / 1.3));
      let [x, y, z, roll] = [0, REST, 0, 0];
      if (s < 0.95) {
        const k = (s / 0.95) ** 1.5;
        x = 1.6 * Math.sin(k * Math.PI);
        y += Math.sin(k * Math.PI * 0.8) * 1.7;
        z = -3.4 * k;
        roll = -k * 0.9;
      } else if (s < 1.9) {
        const k = 1 - easeOut((s - 0.95) / 0.95);
        x = -4.2 * k;
        y += k * 1.6;
        z = -4.4 * k;
        roll = k * 0.6;
      }
      flight.position.set(x, y, z);
      flight.rotation.set(0.62 * easeOut((y - REST) / 0.9), 0, roll);
      for (const trail of trails) trail.visible = s < 1.7;
    },
  };
}

/* Já tava assim: the crack is on record, so the blue tape goes over the house. */
function house() {
  const group = new THREE.Group();
  group.rotation.y = -0.38;
  const walls = box(3, 1.9, 2.2, 0.05, matte("#f3ece0", { roughness: 0.9 }));
  walls.position.y = 0.95;
  const gable = new THREE.Shape(
    [
      [-1.85, 0],
      [1.85, 0],
      [0, 1.35],
    ].map((point) => new THREE.Vector2(...point)),
  );
  const roof = solid(
    new THREE.ExtrudeGeometry(gable, {
      depth: 2.5,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 3,
    }),
    matte("#c8553d", { roughness: 0.75 }),
  );
  roof.position.set(0, 1.9, -1.25);
  const chimney = box(
    0.42,
    0.9,
    0.42,
    0.03,
    matte("#b04630", { roughness: 0.8 }),
  );
  chimney.position.set(0.95, 2.85, -0.4);
  const door = box(0.72, 1.25, 0.1, 0.03, matte("#1d5fae", { roughness: 0.5 }));
  door.position.set(-0.75, 0.62, 1.1);
  const knob = ball(0.06, matte("#ffd166", { roughness: 0.3 }));
  knob.position.set(-0.5, 0.62, 1.18);
  const marks = picture(512, 512, (context) => {
    context.lineCap = context.lineJoin = "round";
    context.strokeStyle = "#5b4b3a";
    context.lineWidth = 13;
    for (const line of [
      [190, 90, 250, 170, 215, 235, 290, 300, 255, 400],
      [250, 170, 320, 140],
      [290, 300, 350, 330],
    ]) {
      context.beginPath();
      for (let i = 0; i < line.length; i += 2)
        context.lineTo(line[i], line[i + 1]);
      context.stroke();
    }
    context.strokeStyle = "#e0372c";
    context.lineWidth = 22;
    context.beginPath();
    context.ellipse(262, 250, 190, 205, 0.2, 0.3, Math.PI * 2 + 0.05);
    context.stroke();
  });
  const crack = sticker(1.35, 1.35, marks.map);
  crack.position.set(0.68, 0.98, 1.112);
  const label = picture(1000, 250, (context, w, h) => {
    context.fillStyle = "#62b2f7";
    context.beginPath();
    for (let y = 8, i = 0; y <= h - 8; y += 18, i++)
      context.lineTo(w - (i % 2 ? 26 : 8), y);
    for (let y = h - 8, i = 0; y >= 8; y -= 18, i++)
      context.lineTo(i % 2 ? 26 : 8, y);
    context.fill();
    centered(context, "700 170px Caveat", "#0d1b2e");
    context.fillText("já tava assim", w / 2, h / 2 - 6);
  });
  const tape = sticker(3.3, 0.82, label.map, { roughness: 0.85 });
  group.add(walls, roof, chimney, door, knob, crack, tape);
  let since = Infinity;
  return {
    group,
    prepare: () => (since = Infinity),
    act: (now) => (since = now),
    update(now) {
      const s = now - since - 0.35;
      const k = clamp(s / 0.28);
      tape.visible = k > 0;
      tape.position.set(0.05, 1.98 + (1 - k) * 1.4, 1.36 + (1 - k) * 1.8);
      tape.rotation.z = 0.09 + (1 - k) * 0.7;
      tape.material.opacity = k;
      group.rotation.z =
        s > 0.28 && s < 0.7 ? Math.sin((s - 0.28) * 45) * (0.7 - s) * 0.09 : 0;
    },
  };
}

/* O que o robô leu: it reads the résumé line by line and shakes its head. */
function robot() {
  const group = new THREE.Group();
  group.rotation.y = -0.3;
  const yellow = matte("#ffc629", { roughness: 0.38 });
  const black = matte("#23262d", { roughness: 0.4 });
  const glow = matte("#ffc629", {
    emissive: "#ffc629",
    emissiveIntensity: 0.35,
  });
  const body = box(1.6, 1.15, 1.1, 0.16, yellow);
  body.position.y = 0.6;
  const head = new THREE.Group();
  head.position.y = 1.3;
  const skull = box(2.5, 1.6, 1.45, 0.24, yellow);
  skull.position.y = 0.8;
  const visor = box(
    2.05,
    1.05,
    0.1,
    0.05,
    matte("#0c0e12", { roughness: 0.2 }),
  );
  visor.position.set(0, 0.82, 0.72);
  const eyes = new THREE.Group();
  for (const x of [-0.42, 0.42]) {
    const eye = box(0.36, 0.44, 0.06, 0.03, glow);
    eye.position.x = x;
    eyes.add(eye);
  }
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.42, 16),
    black,
  );
  rod.position.y = 1.78;
  const tip = ball(0.17, matte("#e0372c", { roughness: 0.3 }));
  tip.position.y = 2.05;
  head.add(skull, visor, eyes, rod, tip);
  for (const x of [-1.32, 1.32]) {
    const ear = box(0.2, 0.6, 0.6, 0.08, black);
    ear.position.set(x, 0.8, 0);
    head.add(ear);
  }
  const page = picture(480, 600);
  let marked;
  const mark = (line) => {
    if (line === marked) return;
    marked = line;
    page.redraw((context, w, h) => {
      context.fillStyle = "#fffdf6";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#6d2347";
      context.fillRect(0, 0, 130, h);
      for (let i = 0; i < 6; i++) {
        const y = 70 + i * 86;
        if (i <= line) {
          context.fillStyle = "#ffc629";
          context.fillRect(156, y - 16, 290, 56);
        }
        context.fillStyle = "#23262d";
        context.fillRect(170, y, i % 3 ? 250 : 180, 22);
      }
    });
  };
  mark(-1);
  const sheet = new THREE.Group();
  const front = sticker(1.72, 2.12, page.map, { roughness: 0.9 });
  front.position.z = 0.03;
  sheet.add(
    box(1.75, 2.15, 0.05, 0.02, matte("#fffdf6", { roughness: 0.9 }), 2),
    front,
  );
  sheet.scale.setScalar(0.82);
  sheet.position.set(1.2, 0.9, 1.25);
  sheet.rotation.set(-0.3, 0.1, -0.1);
  for (const [x, z] of [
    [-1, 0.45],
    [0.62, 1.3],
  ]) {
    const hand = ball(0.24, black);
    hand.position.set(x, 0.75, z);
    group.add(hand);
  }
  group.add(body, head, sheet);
  const LINE = 0.42;
  let since = Infinity;
  return {
    group,
    prepare: () => (since = Infinity),
    act: (now) => (since = now),
    update(now) {
      const s = now - since - 0.3;
      const reading = s > 0 && s < LINE * 6;
      const line = Math.min(5, Math.floor(s / LINE));
      mark(s < 0 ? -1 : line);
      eyes.position.set(
        reading ? 0.02 + ((s % LINE) / LINE) * 0.24 : 0,
        reading ? 0.95 - line * 0.035 : 0.9,
        0.8,
      );
      eyes.scale.y = s > 3.2 && s < 3.34 ? 0.12 : 1;
      const done = easeOut((s - LINE * 6) / 0.4);
      const no = s > 2.7 && s < 3.7;
      head.rotation.set(
        reading ? 0.1 + line * 0.02 : 0,
        s > 0 ? 0.3 * (1 - done) : 0,
        no ? Math.sin((s - 2.7) * 12) * 0.07 * (3.7 - s) : 0,
      );
    },
  };
}

/* Boleto Confere?: the lens goes over the slip and the amount does not match. */
function slip() {
  const group = new THREE.Group();
  const card = new THREE.Group();
  card.rotation.set(-0.62, -0.16, 0);
  card.position.set(-0.15, 0, -0.3);
  group.add(card);
  const { map } = picture(1200, 620, (context, w, h) => {
    context.fillStyle = "#fffef8";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#14233a";
    context.font = `700 74px ${MONO}`;
    context.fillText("Boleto", 60, 112);
    context.fillRect(60, 146, w - 120, 6);
    context.font = `500 44px ${SANS}`;
    context.fillText(isEnglish ? "Amount" : "Valor", 60, 222);
    context.fillStyle = "#ff9ec4";
    context.fillRect(48, 240, 400, 96);
    context.fillStyle = "#14233a";
    context.font = `700 78px ${SANS}`;
    context.fillText("R$ 312,40", 60, 316);
    const bars = [5, 9, 4, 14, 6, 4, 11, 5, 8, 4, 13, 6];
    for (let x = 60, i = 0; x < w - 66; i++) {
      const width = bars[i % bars.length];
      if (i % 2 === 0) context.fillRect(x, 390, width, 176);
      x += width + 3;
    }
  });
  const paper = box(
    4.7,
    2.43,
    0.07,
    0.02,
    matte("#fffef8", { roughness: 0.9 }),
    2,
  );
  paper.position.y = 1.22;
  const face = sticker(4.68, 2.41, map, { roughness: 0.9 });
  face.position.set(0, 1.22, 0.04);
  const lens = new THREE.Group();
  const rim = solid(
    new THREE.TorusGeometry(0.72, 0.1, 20, 56),
    matte("#14233a", { roughness: 0.3 }),
  );
  const pane = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 48),
    matte("#bfe0ff", { transparent: true, opacity: 0.3, roughness: 0.05 }),
  );
  const handle = box(
    0.26,
    1.35,
    0.26,
    0.1,
    matte("#e0372c", { roughness: 0.4 }),
  );
  handle.position.y = -1.42;
  lens.add(rim, pane, handle);
  const warning = picture(700, 240, (context, w, h) => {
    context.fillStyle = "#d3174f";
    context.fillRect(0, 0, w, h);
    centered(context, `700 134px ${SANS}`, "#ffffff");
    context.fillText(isEnglish ? "No match" : "Não bate", w / 2, h / 2 + 6);
  });
  const badge = sticker(2.2, 0.75, warning.map);
  badge.position.set(0.05, 1.72, 0.2);
  badge.rotation.z = 0.12;
  card.add(paper, face, lens, badge);
  let since = Infinity;
  return {
    group,
    prepare: () => (since = Infinity),
    act: (now) => (since = now),
    update(now) {
      const s = now - since - 0.3;
      const t = easeOut(s / 0.5) * 0.12 + clamp((s - 0.35) / 1.25) * 0.88;
      const k = t * t * (3 - 2 * t);
      lens.position.set(
        -1.9 + k * 3.75,
        1.05 + Math.sin(k * Math.PI) * 0.2,
        0.5,
      );
      lens.rotation.z = 0.62 - k * 0.1;
      badge.visible = s > 1.55;
      badge.scale.setScalar(Math.max(0.01, spring((s - 1.55) / 0.5)));
    },
  };
}

/* Duas Folgas: the board of the week turns its tiles until everyone has two days off,
   and the bar below says the shop is covered. */
function roster() {
  const group = new THREE.Group();
  const board = new THREE.Group();
  board.rotation.set(-0.55, -0.2, 0, "YXZ");
  board.position.set(-0.1, 0, -0.35);
  group.add(board);
  const navy = matte("#1a1f45", { roughness: 0.55 });
  const work = matte("#4a5ac0", { roughness: 0.5 });
  const off = matte("#ffc72e", { roughness: 0.45 });
  const back = box(5, 3.3, 0.16, 0.12, navy);
  back.position.y = 1.65;
  const { map } = picture(1000, 130, (context, w, h) => {
    centered(context, `700 84px ${SANS}`, "#ffffff");
    [...(isEnglish ? "MTWTFSS" : "STQQSSD")].forEach((day, i) =>
      context.fillText(day, (i + 0.5) * (w / 7), h / 2 + 6),
    );
  });
  const days = sticker(4.62, 0.6, map);
  days.position.set(0, 2.92, 0.09);
  const covered = box(
    4.5,
    0.16,
    0.1,
    0.05,
    matte("#27b06c", { roughness: 0.4 }),
  );
  covered.position.set(0, 0.24, 0.1);
  board.add(back, days, covered);

  // The days off of each person, before and after.
  const weeks = [
    [
      [0, 6],
      [1, 2],
      [4, 5],
    ],
    [
      [2, 3],
      [5, 6],
      [0, 1],
    ],
  ];
  const tiles = [0, 1, 2].flatMap((row) =>
    [0, 1, 2, 3, 4, 5, 6].map((day) => {
      const tile = box(0.58, 0.64, 0.12, 0.05, work, 2);
      tile.position.set((day - 3) * 0.66, 2.25 - row * 0.72, 0.13);
      tile.userData = { row, day, delay: day * 0.07 + row * 0.12 };
      board.add(tile);
      return tile;
    }),
  );
  let week = -1; // none yet: everybody works every day
  let since = Infinity;
  const isOff = (index, { row, day }) =>
    Boolean(weeks[index]?.[row].includes(day));
  return {
    group,
    prepare() {
      week = -1;
      since = Infinity;
    },
    act(now) {
      if (now > since && now - since < 1.4) return;
      week = week < 0 ? 0 : 1 - week;
      since = now;
    },
    update(now) {
      const s = now - since - 0.15;
      const before = week === 0 && s < 1.4 ? -1 : 1 - week;
      for (const tile of tiles) {
        const k = easeOut((s - tile.userData.delay) / 0.45);
        const turns =
          isOff(week, tile.userData) || isOff(before, tile.userData);
        tile.rotation.x = turns ? Math.PI * (k - 1) : 0;
        tile.material = isOff(k > 0.5 ? week : before, tile.userData)
          ? off
          : work;
      }
      const done = easeOut((s - 1) / 0.5);
      covered.visible = done > 0.01;
      covered.scale.x = Math.max(0.01, done);
      covered.position.x = -2.25 * (1 - done);
    },
  };
}

/* Quem Pagou?: the pen crosses out who has paid and circles who has not. */
function ledger() {
  const group = new THREE.Group();
  const desk = new THREE.Group();
  desk.rotation.set(0.5, 0.1, 0, "YXZ");
  desk.position.set(-0.25, 0.98, 0);
  group.add(desk);
  const back = box(4.5, 0.16, 4.2, 0.08, matte("#f29bb0", { roughness: 0.6 }));
  const sheet = box(
    4.1,
    0.08,
    3.8,
    0.02,
    matte("#fffdf6", { roughness: 0.9 }),
    2,
  );
  sheet.position.set(0, 0.11, 0.06);
  const people = [
    ["Noemi", "180"],
    ["Thiago", "240"],
    ["Caio", "120"],
    ["Yasmin", "180"],
  ];
  const { map } = picture(1025, 950, (context, w, h) => {
    context.fillStyle = "#fffdf6";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#c9d4ea";
    for (let i = 1; i < 5; i++) context.fillRect(0, i * 215 + 20, w, 4);
    context.fillStyle = "#f29bb0";
    context.fillRect(96, 0, 5, h);
    context.fillStyle = "#1a1f45";
    people.forEach(([name, amount], i) => {
      context.textAlign = "left";
      context.font = "700 150px Caveat";
      context.fillText(name, 140, i * 215 + 205);
      context.textAlign = "right";
      context.font = `600 88px ${SANS}`;
      context.fillText(amount, w - 60, i * 215 + 200);
    });
  });
  const face = sticker(4.1, 3.8, map, { roughness: 0.9 });
  face.rotation.x = -Math.PI / 2;
  face.position.set(0, 0.155, 0.06);
  desk.add(back, sheet, face);

  const rowAt = (i) => -1.84 + i * 0.86 + 0.68;
  const FROM = -1.55;
  const LENGTH = 3.4;
  const ink = matte("#2347c5", { roughness: 0.5 });
  const paid = [0, 1, 3];
  const lines = paid.map((i) => {
    const line = box(LENGTH, 0.03, 0.09, 0.012, ink, 1);
    line.position.set(0, 0.17, rowAt(i));
    desk.add(line);
    return line;
  });
  const circle = solid(
    new THREE.TorusGeometry(1, 0.045, 10, 60),
    matte("#e0372c", { roughness: 0.5 }),
  );
  circle.rotation.x = -Math.PI / 2;
  circle.position.set(0, 0.17, rowAt(2));
  desk.add(circle);

  // The pen writes with the tip at its origin.
  const pen = new THREE.Group();
  const barrel = lathe(
    [
      [0, 0],
      [0.05, 0.02],
      [0.2, 0.42],
      [0.23, 0.7],
      [0.23, 2.4],
      [0.2, 2.62],
      [0, 2.66],
    ],
    matte("#1a1f45", { roughness: 0.3 }),
    40,
  );
  const ring = solid(
    new THREE.CylinderGeometry(0.245, 0.245, 0.14, 40),
    matte("#f29bb0", { roughness: 0.35 }),
  );
  ring.position.y = 1.9;
  pen.add(barrel, ring);
  pen.rotation.set(0.35, 0, -0.62);
  desk.add(pen);
  const STROKE = 0.42;
  const REST = new THREE.Vector3(1.15, 0.2, 1.62);
  let since = Infinity;
  return {
    group,
    prepare: () => (since = Infinity),
    act(now) {
      if (now > since && now - since < 2.4) return;
      since = now;
    },
    update(now) {
      const s = now - since - 0.2;
      const spot = Math.min(paid.length - 1, Math.floor(s / STROKE));
      lines.forEach((line, i) => {
        const k = easeOut((s - i * STROKE) / (STROKE * 0.72));
        line.visible = k > 0.01;
        line.scale.x = Math.max(0.01, k);
        line.position.x = FROM + (LENGTH * k) / 2;
      });
      const end = s - paid.length * STROKE;
      if (s > 0 && end < 0) {
        const t = (s % STROKE) / STROKE;
        // Along the line, then lifted back to the start of the next one.
        const k = t < 0.72 ? easeOut(t / 0.72) : 1 - (t - 0.72) / 0.28;
        pen.position.set(
          FROM + LENGTH * k,
          0.18 + (t < 0.72 ? 0 : Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.5),
          rowAt(paid[spot]),
        );
      } else {
        const k = s < 0 ? 1 : easeOut(end / 0.6);
        pen.position.set(FROM + LENGTH, 0.18, rowAt(paid.at(-1))).lerp(REST, k);
        pen.position.y += Math.sin(clamp(k) * Math.PI) * 0.6;
      }
      const pop = Math.max(0.01, spring((end - 0.25) / 0.5));
      circle.visible = end > 0.25;
      circle.scale.set(1.95 * pop, 0.5 * pop, 1);
    },
  };
}

/* Tarja: black bars fall over the personal data. On the next click they leave and the
   names come back. */
function redaction() {
  const group = new THREE.Group();
  const card = new THREE.Group();
  card.rotation.set(-0.62, -0.18, 0, "YXZ");
  card.position.set(-0.1, 0, -0.3);
  group.add(card);
  const text = isEnglish
    ? [
        ["Hi, this is", "Noemi Z."],
        ["my ID is", "123.456"],
        ["I live at", "Acácias St."],
      ]
    : [
        ["Oi, aqui é a", "Noemi Z."],
        ["meu CPF é", "123.456"],
        ["moro na", "R. Acácias"],
      ];
  const { map } = picture(1200, 780, (context, w, h) => {
    context.fillStyle = "#fdfffb";
    context.fillRect(0, 0, w, h);
    context.textBaseline = "middle";
    text.forEach(([before, secret], i) => {
      const y = 150 + i * 235;
      context.font = `600 84px ${SANS}`;
      context.fillStyle = "#12211c";
      context.fillText(before, 60, y);
      context.fillStyle = "#c8102e";
      context.fillRect(w - 610, y - 80, 560, 160);
      context.fillStyle = "#ffffff";
      context.fillText(secret, w - 575, y + 4, 490);
    });
  });
  const back = box(4.9, 3.3, 0.14, 0.06, matte("#8fd3bd", { roughness: 0.6 }));
  back.position.y = 1.65;
  const face = sticker(4.62, 3, map, { roughness: 0.9 });
  face.position.set(0, 1.65, 0.075);
  card.add(back, face);
  const black = matte("#0c0d0f", { roughness: 0.35 });
  const bars = text.map((_, i) => {
    const bar = box(2.4, 0.74, 0.2, 0.05, black);
    bar.position.y = 1.65 + 1.5 - ((150 + i * 235) / 780) * 3;
    card.add(bar);
    return bar;
  });
  let covers = false;
  let since = Infinity;
  return {
    group,
    prepare() {
      covers = false;
      since = Infinity;
    },
    act(now) {
      if (now > since && now - since < 1) return;
      covers = !covers;
      since = now;
    },
    update(now) {
      let thud = 0;
      bars.forEach((bar, i) => {
        const s = now - since - 0.15 - i * 0.22;
        if (covers) {
          const k = clamp(s / 0.2) ** 2;
          bar.visible = s > 0;
          bar.position.x = 1.04;
          bar.position.z = 0.17 + 2.6 * (1 - k);
          bar.rotation.z = 0.3 * (1 - k);
          if (s > 0.2 && s < 0.4) thud += Math.sin((s - 0.2) * 50) * (0.4 - s);
        } else {
          const k = clamp(s / 0.45) ** 2;
          bar.visible = since < Infinity && k < 1;
          bar.position.x = 1.04 + 2.4 * k;
          bar.position.z = 0.17 + 1.2 * k;
          bar.rotation.z = -0.5 * k;
        }
      });
      card.rotation.x = -0.62 - thud * 0.25;
    },
  };
}

/* The barber shop: its pole. */
function pole() {
  const group = new THREE.Group();
  const { map } = picture(512, 1024, (context, w, h) => {
    context.fillStyle = "#fbfbf8";
    context.fillRect(0, 0, w, h);
    context.lineWidth = 74;
    for (let i = -4; i < 12; i++) {
      context.strokeStyle = i % 2 ? "#d7261e" : "#1e5fc2";
      context.beginPath();
      context.moveTo(-40, i * 128 + 40);
      context.lineTo(w + 40, i * 128 + 40 + ((w + 80) * 256) / w);
      context.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const chrome = matte("#d5dde8", { metalness: 0.95, roughness: 0.2 });
  const tube = solid(
    new THREE.CylinderGeometry(0.72, 0.72, 2.75, 56, 1, true),
    matte("#ffffff", { map, roughness: 0.18 }),
  );
  tube.position.y = 2.35;
  const foot = lathe(
    [
      [0, 0],
      [1.02, 0],
      [1.05, 0.12],
      [0.98, 0.26],
      [0.62, 0.4],
      [0.56, 0.6],
      [0.86, 0.74],
      [0.9, 0.92],
      [0.8, 1.02],
      [0, 1.02],
    ],
    chrome,
  );
  const crown = lathe(
    [
      [0, 0],
      [0.8, 0],
      [0.9, 0.1],
      [0.86, 0.28],
      [0.56, 0.42],
      [0.5, 0.52],
      [0.6, 0.66],
      [0.62, 0.9],
      [0.46, 1.14],
      [0.2, 1.27],
      [0, 1.3],
    ],
    chrome,
  );
  crown.position.y = 3.7;
  group.add(tube, foot, crown);
  let since = -Infinity;
  return {
    group,
    act: (now) => (since = now),
    update(now, step) {
      const s = now - since;
      map.offset.y += step * (0.12 + 1.5 * Math.max(0, 1 - s / 1.6));
      group.rotation.z = s < 1.2 ? Math.sin(s * 14) * 0.07 * (1 - s / 1.2) : 0;
    },
  };
}

/* By `data-prop` of the card: where each object stands on the keyboard, and its size. */
const KINDS = {
  stamp: [stamp, 0.76, 0.6, 0.2],
  crash: [crash, 0.62, 0.56, 0.235],
  disc: [disc, 0.94, 0.42, 0.25],
  house: [house, 1.02, 0.52, 0.215],
  robot: [robot, 1, 0.52, 0.2],
  slip: [slip, 0.92, 0.66, 0.245],
  roster: [roster, 0.92, 0.66, 0.23],
  ledger: [ledger, 0.86, 0.58, 0.22],
  redaction: [redaction, 0.92, 0.66, 0.235],
  pole: [pole, 1.2, 0.52, 0.18],
};
export const createProps = (names) =>
  names.map((name) => {
    if (!KINDS[name]) return null;
    const [build, x, z, size] = KINDS[name];
    return { ...build(), x, z, size };
  });
