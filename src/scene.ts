import * as T from "three";
import { createKnitting } from "./knitting";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const tau = Math.PI * 2;
const cranberry = "#a82535",
  cream = "#f3e5c7",
  pine = "#325c49";

function random(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvasMap(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function woodMap() {
  const r = random(63);
  return canvasMap(2048, 1024, (ctx) => {
    const grain = ctx.createImageData(2048, 1024);
    for (let y = 0; y < 1024; y++) {
      const row = Math.floor(y / 171);
      for (let x = 0; x < 2048; x++) {
        const warp =
          y + 3 * Math.sin(x / 130 + row) + 10 * Math.sin(x / 570 + y / 71);
        const ring =
          Math.sin(warp * 0.24 + Math.sin(warp / 17)) +
          0.4 * Math.sin(warp * 1.8);
        const knot = Math.sqrt(
          (x * 0.16 - 74 - row * 28) ** 2 + ((y % 171) - 83) ** 2,
        );
        const tone =
          13 * Math.sin(warp / 38 + row * 11) +
          6 * ring +
          (r() - 0.5) * 11 +
          12 * Math.cos(knot * 0.53) * Math.exp(-knot / 25) -
          (y % 171 < 2 ? 40 : 0);
        const i = (y * 2048 + x) * 4;
        grain.data[i] = 151 + tone;
        grain.data[i + 1] = 104 + tone * 0.84;
        grain.data[i + 2] = 72 + tone * 0.67;
        grain.data[i + 3] = 255;
      }
    }
    ctx.putImageData(grain, 0, 0);
    for (let i = 0; i < 1200; i++) {
      const x = r() * 2048,
        y = r() * 1024,
        length = 5 + r() ** 3 * 390;
      ctx.strokeStyle =
        r() > 0.45 ? "rgba(255,221,167,.13)" : "rgba(68,34,18,.14)";
      ctx.lineWidth = 0.4 + r();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + length * 0.4,
        y + 1,
        x + length * 0.7,
        y - 1,
        x + length,
        y + r() * 4 - 2,
      );
      ctx.stroke();
    }
  });
}

function sweaterColor(row: number, col: number) {
  const band = row % 20;
  const x = ((col % 12) + 12) % 12;
  if (band === 0 || band === 10) return cream;
  if (band === 1 || band === 9) return pine;
  if (band > 1 && band < 9) {
    const y = band - 5,
      d = x - 5;
    return Math.abs(d) === Math.abs(y) ||
      (y === 0 && Math.abs(d) <= 3) ||
      (d === 0 && Math.abs(y) <= 3)
      ? cream
      : cranberry;
  }
  return (band === 14 && x % 4 === 0) || (band === 16 && x % 4 === 2)
    ? cream
    : cranberry;
}

function stitches(cols: number, rows: number) {
  const size = 18,
    r = random(71);
  return canvasMap(cols * size, rows * size, (ctx) => {
    ctx.fillStyle = "#601d25";
    ctx.fillRect(0, 0, cols * size, rows * size);
    for (let row = rows - 1; row >= 0; row--)
      for (let col = 0; col < cols; col++) {
        const x = col * size,
          y = row * size;
        const color = new T.Color(sweaterColor(row, col));
        for (const side of [-1, 1]) {
          for (let strand = 0; strand < 6; strand++) {
            const offset = (strand - 2.5) * 1.3;
            const shade = color
              .clone()
              .multiplyScalar(
                0.55 + Math.sin((strand / 6) * Math.PI) * 0.65 + r() * 0.08,
              );
            ctx.strokeStyle = "#" + shade.getHexString();
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(x + 9 + side * 7 + offset * 0.6, y - 2);
            ctx.bezierCurveTo(
              x + 9 + side * 8 + offset,
              y + 5,
              x + 9 + side * 2 + offset,
              y + 13,
              x + 9 + offset * 0.65,
              y + 16,
            );
            ctx.stroke();
          }
        }
      }
  });
}

export function createWorkbench(host: HTMLElement) {
  const scene = new T.Scene();
  scene.background = new T.Color("#94603c");
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const canvas = renderer.domElement;
  canvas.style.cssText =
    "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "3D knitting table. Drag or use arrow keys to look around.",
  );
  host.append(canvas);
  const camera = new T.PerspectiveCamera(39, 1, 0.05, 60);
  const mat = (color: string, roughness = 0.86) =>
    new T.MeshStandardMaterial({ color, roughness });
  function mesh(
    geo: T.BufferGeometry,
    material: T.Material,
    parent: T.Object3D = scene,
  ) {
    const m = new T.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function tubeGeo(
    points: T.Vector3[],
    radius: number,
    segments = 32,
    sides = 8,
  ) {
    return new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      segments,
      radius,
      sides,
      false,
    );
  }
  function tube(
    points: T.Vector3[],
    radius: number,
    material: T.Material,
    parent: T.Object3D = scene,
  ) {
    return mesh(
      tubeGeo(points, radius, Math.max(20, points.length * 3)),
      material,
      parent,
    );
  }
  function place(
    geo: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = scene,
  ) {
    const object = mesh(geo, material, parent);
    object.position.set(x, y, z);
    return object;
  }
  const sky = new T.HemisphereLight("#fff2d6", "#a97556", 1.8);
  scene.add(sky);
  const sun = new T.DirectionalLight("#ffebd4", 2.45);
  sun.position.set(-4, 8, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -7,
    right: 7,
    top: 7,
    bottom: -7,
    near: 0.1,
    far: 23,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new T.DirectionalLight("#ffd29a", 0.6);
  fill.position.set(6, 4, 4);
  scene.add(fill);
  const wood = woodMap();
  const surface = mesh(
    new T.PlaneGeometry(19, 12),
    new T.MeshStandardMaterial({
      map: wood,
      bumpMap: wood,
      bumpScale: 0.035,
      roughness: 0.72,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  const red = mat(cranberry),
    ivory = mat(cream),
    green = mat(pine);
  const redKnits = stitches(48, 40);
  const sample = new T.Group();
  scene.add(sample);
  sample.position.set(-3.95, 0.06, 1.52);
  sample.rotation.y = -0.32;
  // A folded sample keeps the project motif visible beside the working needles.
  const clothMat = new T.MeshStandardMaterial({
    map: redKnits,
    bumpMap: redKnits,
    bumpScale: 0.055,
    roughness: 1,
    side: T.DoubleSide,
  });
  for (let f = 0; f < 2; f++) {
    const g = new T.PlaneGeometry(2.4, 2.1, 50, 45);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      pos.setY(
        i,
        0.09 +
          f * 0.08 +
          0.055 * Math.sin(x * 5 + z * 2) +
          0.04 * Math.sin(z * 4) +
          0.065 * (x + 1.2),
      );
    }
    g.computeVertexNormals();
    const fabric = mesh(g, clothMat, sample);
    fabric.position.x = f * 0.06;
    fabric.rotation.y = f * 0.04;
  }
  // Procedural three-ply wool. Each band follows the surface of an ellipsoid.
  function yarnBall(
    x: number,
    z: number,
    radius: number,
    color: string,
    angle: number,
    material: T.Material,
  ) {
    const ball = new T.Group();
    ball.position.set(x, radius * 0.94, z);
    ball.rotation.y = angle;
    scene.add(ball);
    ball.scale.set(1.09, 0.86, 0.93);
    const core = mesh(new T.SphereGeometry(radius, 44, 32), material, ball);
    core.scale.setScalar(0.985);
    const axes = [
      v(0.13, 1, 0.43),
      v(0.8, 0.3, -0.56),
      v(-0.35, 0.76, -0.8),
      v(0.54, -0.58, 0.85),
    ];
    const winding: T.BufferGeometry[] = [];
    for (let band = 0; band < axes.length; band++) {
      const axis = axes[band]!.normalize(),
        a = v(1, 0, 0).cross(axis).normalize(),
        b = axis.clone().cross(a).normalize();
      const count = band === 0 ? 37 : 16;
      for (let j = 0; j < count; j++) {
        const d =
          band === 0
            ? -0.96 + (1.92 * j) / (count - 1)
            : (j / (count - 1) - 0.5) * 0.8;
        const pts: T.Vector3[] = [];
        for (let k = 0; k <= 88; k++) {
          const t = (k / 88) * tau;
          const shift = d + 0.014 * Math.sin(t * 3 + band);
          const outward = (1 + 0.048 * band) * radius;
          const R = outward * Math.sqrt(1 - shift * shift);
          pts.push(
            axis
              .clone()
              .multiplyScalar(shift * outward)
              .addScaledVector(a, R * Math.cos(t))
              .addScaledVector(b, R * Math.sin(t)),
          );
        }
        winding.push(tubeGeo(pts, radius * 0.024, 88, 5));
      }
    }
    const combined = mergeGeometries(winding);
    winding.forEach((g) => g.dispose());
    mesh(combined, mat(color), ball);
    return ball;
  }
  yarnBall(-2.07, -1.23, 0.87, "#cb3c45", 0.14, red);
  yarnBall(-3.23, -2.48, 0.73, "#557662", -0.4, green);
  yarnBall(-3.6, -0.88, 0.64, "#eee1c4", 0.4, ivory);
  // A cream glazed mug, warm drink and tiny flecks around the rim.
  const mug = new T.Group();
  mug.position.set(3.08, 0.04, -1.63);
  mug.rotation.y = -0.32;
  scene.add(mug);
  const glaze = mat("#d8ded1", 0.24);
  mesh(
    new T.LatheGeometry(
      [
        new T.Vector2(0.03, 0.02),
        new T.Vector2(0.42, 0.02),
        new T.Vector2(0.54, 0.12),
        new T.Vector2(0.59, 0.87),
        new T.Vector2(0.57, 0.94),
        new T.Vector2(0.52, 0.94),
        new T.Vector2(0.5, 0.8),
        new T.Vector2(0.03, 0.79),
      ],
      64,
    ),
    glaze,
    mug,
  );
  const rim = place(
    new T.TorusGeometry(0.548, 0.024, 10, 64),
    mat("#71442b"),
    0,
    0.94,
    0,
    mug,
  );
  rim.rotation.x = Math.PI / 2;
  place(
    new T.CylinderGeometry(0.531, 0.52, 0.025, 64),
    mat("#542b1a", 0.18),
    0,
    0.865,
    0,
    mug,
  );
  tube(
    [
      v(0.5, 0.75, 0),
      v(0.86, 0.78, 0),
      v(0.91, 0.48, 0),
      v(0.76, 0.27, 0),
      v(0.54, 0.27, 0),
    ],
    0.085,
    glaze,
    mug,
  );
  const specks = new T.InstancedMesh(
    new T.SphereGeometry(0.009, 4, 3),
    mat("#766e5b"),
    270,
  );
  const noise = random(99),
    object = new T.Object3D();
  for (let i = 0; i < 270; i++) {
    const a = noise() * tau,
      h = 0.16 + noise() * 0.7,
      R = 0.542 + 0.05 * h;
    object.position.set(R * Math.cos(a), h, R * Math.sin(a));
    object.scale.setScalar(0.35 + noise());
    object.updateMatrix();
    specks.setMatrixAt(i, object.matrix);
  }
  mug.add(specks);
  // Pattern card printed on the bench, its chart follows the hem.
  const paper = canvasMap(640, 760, (ctx) => {
    ctx.fillStyle = "#efe4c8";
    ctx.fillRect(0, 0, 640, 760);
    ctx.strokeStyle = "#988769";
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, 588, 708);
    ctx.fillStyle = "#534634";
    ctx.font = "italic 52px Georgia";
    ctx.fillText("Winter Pullover", 52, 102);
    ctx.font = "19px monospace";
    ctx.fillText("KNITTING PATTERN   /   02", 55, 144);
    for (let row = 0; row < 22; row++)
      for (let col = 0; col < 27; col++) {
        ctx.fillStyle = sweaterColor(row, col);
        ctx.fillRect(55 + col * 19, 194 + row * 19, 17, 17);
      }
    ctx.fillStyle = "#62533f";
    ctx.font = "italic 28px Georgia";
    ctx.fillText("wool  /  festive sampler", 55, 678);
  });
  const chart = place(
    new T.PlaneGeometry(1.9, 2.24),
    new T.MeshStandardMaterial({ map: paper }),
    3.8,
    0.023,
    0.7,
  );
  chart.rotation.order = "YXZ";
  chart.rotation.x = -Math.PI / 2;
  chart.rotation.y = -0.27;

  // Clipped evergreen sprigs at the back edge of the work table.
  const sprig = new T.Group();
  sprig.position.set(1.1, 0.1, -3.3);
  sprig.rotation.y = 0.22;
  scene.add(sprig);
  const blades: T.BufferGeometry[] = [];
  for (let k = 0; k < 8; k++) {
    const start = v(k * 0.38, 0, 0),
      end = v(k * 0.38 + 0.65, 0.12, (k % 2 ? 1 : -1) * (0.46 + noise() * 0.5));
    tube(
      [start, start.clone().lerp(end, 0.5), end],
      0.025,
      mat("#62452b"),
      sprig,
    );
    const dir = end.clone().sub(start),
      side = v(-dir.z, 0, dir.x).normalize();
    for (let j = 0; j < 20; j++)
      for (const s of [-1, 1]) {
        const p = start.clone().lerp(end, j / 21),
          tip = p
            .clone()
            .addScaledVector(side, s * (0.08 + 0.24 * (1 - j / 23)))
            .addScaledVector(dir, 0.3);
        tip.y += 0.05;
        blades.push(tubeGeo([p, p.clone().lerp(tip, 0.55), tip], 0.016, 3, 4));
      }
  }
  mesh(mergeGeometries(blades), green, sprig);
  blades.forEach((g) => g.dispose());
  for (let i = 0; i < 13; i++)
    place(
      new T.SphereGeometry(0.06, 9, 7),
      red,
      noise() * 2,
      0.18,
      noise() * 0.55 - 0.28,
      sprig,
    );
  // Each needle is defined from its point to its stopper.
  const bambooGrain = canvasMap(128, 512, (ctx) => {
    ctx.fillStyle = "#d9ad78";
    ctx.fillRect(0, 0, 128, 512);
    const rand = random(18);
    for (let i = 0; i < 620; i++) {
      const x = rand() * 128,
        y = rand() * 512;
      ctx.strokeStyle =
        rand() > 0.4 ? "rgba(111,68,31,.13)" : "rgba(255,235,191,.32)";
      ctx.lineWidth = 0.25 + rand();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.4 * rand(), y + 10 + rand() * 105);
      ctx.stroke();
    }
  });
  const bamboo = new T.MeshStandardMaterial({
    map: bambooGrain,
    roughness: 0.57,
  });
  const endFinish = mat("#714b31", 0.45);
  function needle(length: number) {
    const g = new T.Group();
    scene.add(g);
    const profile = [
      [0, 0],
      [0.008, 0.07],
      [0.021, 0.17],
      [0.038, 0.29],
      [0.053, 0.4],
      [0.064, 0.48],
      [0.065, 0.55],
      [0.067, length],
    ];
    mesh(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        28,
      ),
      bamboo,
      g,
    );
    place(new T.SphereGeometry(0.101, 20, 12), endFinish, 0, length, 0, g);
    return g;
  }
  const left = needle(4.0),
    right = needle(4.0),
    up = v(0, 1, 0);
  const drawKnitting = createKnitting(scene, left, right);
  const darning = new T.Group();
  scene.add(darning);
  const steel = new T.MeshStandardMaterial({
    color: "#ddd5b9",
    roughness: 0.32,
    metalness: 0.43,
  });
  const shaft = place(
    new T.ConeGeometry(0.035, 0.67, 16),
    steel,
    0,
    0.33,
    0,
    darning,
  );
  shaft.rotation.z = Math.PI;
  const eye = place(
    new T.TorusGeometry(0.065, 0.017, 8, 24),
    steel,
    0,
    0.72,
    0,
    darning,
  );
  eye.scale.set(0.43, 1, 1);
  const sewingYarn = new T.Mesh(new T.BufferGeometry(), red);
  scene.add(sewingYarn);
  // The sewn project has continuous stitch UVs across the body and sleeves.
  const points = [
    [-0.8, -1.08],
    [0.8, -1.08],
    [0.83, 0.21],
    [1.55, -0.19],
    [1.89, 0.38],
    [0.91, 1.07],
    [0.42, 1.17],
    [0.31, 0.91],
    [-0.31, 0.91],
    [-0.42, 1.17],
    [-0.91, 1.07],
    [-1.89, 0.38],
    [-1.55, -0.19],
    [-0.83, 0.21],
  ];
  const shape = new T.Shape(points.map((p) => new T.Vector2(p[0]!, p[1]!)));
  const garmentGeo = new T.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.034,
    bevelThickness: 0.03,
  });
  const gp = garmentGeo.attributes.position!,
    guv = garmentGeo.attributes.uv!;
  for (let i = 0; i < gp.count; i++)
    guv.setXY(i, (gp.getX(i) + 1.93) / 3.86, (gp.getY(i) + 1.15) / 2.4);
  const sweater = mesh(garmentGeo, clothMat);
  sweater.rotation.x = -Math.PI / 2;
  sweater.position.set(0.13, 0.11, 0.08);
  sweater.visible = false;
  let repeat = 0,
    lesson = 0,
    step = 0,
    progress = 0,
    started = performance.now(),
    manual: number | null = null;
  let yaw = 0,
    pitch = 0,
    dragging = false,
    px = 0,
    py = 0;
  const clamp = T.MathUtils.clamp;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    px = e.clientX;
    py = e.clientY;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = (e) => {
    if (dragging) {
      yaw = clamp(yaw - (e.clientX - px) * 0.003, -0.52, 0.52);
      pitch = clamp(pitch + (e.clientY - py) * 0.003, -0.38, 0.33);
      px = e.clientX;
      py = e.clientY;
    }
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    dragging = false;
    canvas.style.cursor = "grab";
  };
  canvas.onkeydown = (e) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
        e.key,
      )
    )
      return;
    e.preventDefault();
    if (e.key === "Home") {
      yaw = 0;
      pitch = 0;
    } else {
      yaw = clamp(
        yaw + ({ ArrowLeft: -0.07, ArrowRight: 0.07 }[e.key] || 0),
        -0.52,
        0.52,
      );
      pitch = clamp(
        pitch + ({ ArrowUp: 0.07, ArrowDown: -0.07 }[e.key] || 0),
        -0.38,
        0.33,
      );
    }
  };
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    camera.aspect = Math.max(0.1, width / Math.max(1, height));
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let previousView = "";
  function draw(now: number) {
    requestAnimationFrame(draw);
    if (document.hidden || host.clientWidth === 0) return;
    const phase = manual ?? (reduce ? 1 : clamp((now - started) / 1500, 0, 1));
    const ease = phase * phase * (3 - 2 * phase);
    const frame = [
      phase,
      lesson,
      step,
      progress,
      yaw,
      pitch,
      canvas.width,
      canvas.height,
    ].join("/");
    if (frame === previousView) return;
    previousView = frame;
    const distance = lesson === 0 || lesson === 6 ? 5.2 : 4.4;
    const r = Math.max(distance, distance / (camera.aspect * 1.03)),
      elev = 1.03 + pitch;
    camera.position.set(
      Math.sin(yaw) * r * Math.cos(elev),
      r * Math.sin(elev),
      Math.cos(yaw) * r * Math.cos(elev) + 0.14,
    );
    camera.lookAt(-0.1, 0.48, 0.06);
    drawKnitting(lesson, step, ease, repeat, progress);
    const done = progress >= 1;
    sweater.visible = done || lesson === 6;
    if (sweater.visible) {
      sweater.scale.setScalar(done ? 1.03 : 0.78);
      sweater.position.z = done ? 0.1 : 0.53;
    }
    sewingYarn.visible = darning.visible = lesson === 6 && !done;
    if (darning.visible) {
      // Follow each join in turn, dipping the tapestry point below both edges.
      const seams = [
        [v(-0.64, 0.23, -0.25), v(-0.22, 0.23, -0.28)],
        [v(0.84, 0.24, -0.24), v(0.76, 0.25, 0.3)],
        [v(0.8, 0.24, 0.31), v(0.76, 0.24, 1.31)],
        [v(0.56, 0.24, 0.91), v(0.18, 0.24, 0.72)],
      ];
      const ends = seams[step % 4]!;
      const stitchWave = Math.sin(ease * Math.PI * 4);
      darning.position.copy(ends[0]!).lerp(ends[1]!, ease);
      darning.position.y += stitchWave * 0.12;
      darning.quaternion.setFromUnitVectors(
        up,
        v(0.7, 0.48 + stitchWave * 0.65, 0.1).normalize(),
      );
      const eyePos = v(0, 0.72, 0)
        .applyQuaternion(darning.quaternion)
        .add(darning.position);
      sewingYarn.geometry.dispose();
      sewingYarn.geometry = tubeGeo(
        [
          ends[0]!,
          ends[0]!.clone().add(v(0.2, 0.04, 0.23)),
          eyePos.clone().add(v(0.15, -0.15, 0.22)),
          eyePos,
        ],
        0.025,
      );
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(draw);
  return {
    update(
      nextLesson: number,
      nextStep: number,
      nextProgress: number,
      nextRepeat: number,
    ) {
      repeat = nextRepeat;
      lesson = nextLesson;
      step = nextStep;
      progress = clamp(nextProgress, 0, 1);
      started = performance.now();
      manual = null;
    },
    pose(fraction: number) {
      manual = clamp(fraction, 0, 1);
    },
    resetView() {
      yaw = 0;
      pitch = 0;
      dragging = false;
    },
    demonstrate() {
      started = performance.now();
      manual = null;
    },
  };
}
