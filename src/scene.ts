import * as T from "three";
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
        grain.data[i] = 181 + tone;
        grain.data[i + 1] = 119 + tone * 0.84;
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
  renderer.toneMappingExposure = 1.14;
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
  const sun = new T.DirectionalLight("#fff1d2", 3.2);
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
  sample.position.set(-3.65, 0.06, 1.18);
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
    ball.position.set(x, radius * 0.84, z);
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
          const outward = (1 + 0.005 * band) * radius;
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
  yarnBall(-3.05, -2.14, 0.73, "#557662", -0.4, green);
  yarnBall(-3.38, -0.88, 0.64, "#eee1c4", 0.4, ivory);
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
  const bamboo = mat("#db9a52", 0.49),
    tipFinish = mat("#ecc696", 0.44),
    endFinish = mat("#714b31", 0.45);
  function needle(length: number) {
    const g = new T.Group();
    scene.add(g);
    const tip = place(
      new T.ConeGeometry(0.065, 0.48, 20),
      tipFinish,
      0,
      0.24,
      0,
      g,
    );
    tip.rotation.z = Math.PI;
    place(
      new T.CylinderGeometry(0.067, 0.065, length - 0.48, 24),
      bamboo,
      0,
      (length + 0.48) / 2,
      0,
      g,
    );
    place(new T.SphereGeometry(0.101, 20, 12), endFinish, 0, length, 0, g);
    return g;
  }
  const left = needle(4.0),
    right = needle(4.0),
    up = v(0, 1, 0);
  const working = new T.Group();
  scene.add(working);
  const stitchGeo = new T.TorusGeometry(0.115, 0.033, 9, 30);
  const leftLoops = new T.InstancedMesh(stitchGeo, red, 20);
  working.add(leftLoops);
  const knot = new T.Mesh(new T.BufferGeometry(), red);
  working.add(knot);
  const bight = new T.Mesh(new T.BufferGeometry(), red);
  working.add(bight);
  const active = new T.Mesh(new T.TorusGeometry(0.119, 0.031, 10, 40), ivory);
  working.add(active);
  const lifted = new T.Mesh(stitchGeo, red);
  working.add(lifted);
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
  const ivoryTail = tube(
    [
      v(-3.23, 0.56, -0.63),
      v(-2.87, 0.04, -0.23),
      v(-2.31, 0.04, 0.05),
      v(-1.85, 0.04, -0.07),
      v(-1.22, 0.04, -0.2),
      v(-0.64, 0.15, -0.28),
      v(-0.16, 0.47, 0),
    ],
    0.034,
    ivory,
  );
  const tail = tube(
    [
      v(-1.75, 0.48, -0.68),
      v(-1.35, 0.045, -0.54),
      v(-1.12, 0.043, -0.79),
      v(-0.7, 0.04, -0.66),
      v(-0.47, 0.14, -0.27),
      v(-0.16, 0.47, 0),
    ],
    0.032,
    red,
  );
  const strandGeo = new T.BufferGeometry();
  const liveYarn = new T.Mesh(strandGeo, red);
  scene.add(liveYarn);
  const knit = new T.Group();
  scene.add(knit);
  const swatchGeo = new T.PlaneGeometry(2.0, 1.4, 40, 28);
  swatchGeo.rotateX(-Math.PI / 2);
  const verts = swatchGeo.attributes.position!;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      z = verts.getZ(i);
    verts.setY(i, 0.28 * (0.7 - z) + 0.06 * Math.sin(x * 3 + z));
  }
  swatchGeo.computeVertexNormals();
  const swatch = mesh(swatchGeo, clothMat, knit);
  swatch.rotation.y = 0.25;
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
  let lesson = 0,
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
  const localTip = v(0, 0, 0),
    ldir = v(-0.89, -0.14, 0.55).normalize(),
    rdir = v(0.87, -0.15, 0.66).normalize();
  let strandFrame = "",
    previousView = "";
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
    const r = Math.max(6.6, 6.6 / (camera.aspect * 1.03)),
      elev = 1.03 + pitch;
    camera.position.set(
      Math.sin(yaw) * r * Math.cos(elev),
      r * Math.sin(elev),
      Math.cos(yaw) * r * Math.cos(elev) + 0.26,
    );
    camera.lookAt(0, 0.18, 0.05);
    const pulse = Math.sin(Math.PI * phase) ** 2;
    const float = 0;
    left.position.set(0.38, 0.84 + float, -0.32);
    left.quaternion.setFromUnitVectors(up, ldir);
    right.position.set(-0.31, 0.79 + float, -0.19);
    const purl = lesson === 3;
    const purlDirection = purl ? -1 : 1;
    localTip.copy(left.position).addScaledVector(ldir, 0.66);
    // Four stable poses let the player slow or reverse a single hand movement.
    const rest = localTip.clone().add(v(0.23, -0.04, 0.35 * purlDirection));
    const inserted = localTip
      .clone()
      .add(v(-0.24, 0.006, -0.19 * purlDirection));
    const drawThrough = localTip
      .clone()
      .add(v(0.13, 0.08, 0.23 * purlDirection));

    if (lesson === 0) {
      right.position.x += pulse * ([0.33, 0.16, 0.42, 0.2][step % 4] ?? 0);
      right.position.y += pulse * 0.18;
    } else if (lesson === 5) {
      right.position.set(-0.42, 0.84, 0.03);
      if (step > 0)
        left.position.addScaledVector(
          v(-0.29, 0.21, 0.21),
          step === 1 ? ease : 1,
        );
    } else {
      if (step === 0) right.position.copy(rest).lerp(inserted, ease);
      if (step === 1) right.position.copy(inserted);
      if (step === 2) right.position.copy(inserted).lerp(drawThrough, ease);
      if (step === 3)
        right.position
          .copy(drawThrough)
          .lerp(
            lesson === 1
              ? left.position.clone().add(v(-0.12, 0.04, 0.04))
              : rest,
            ease,
          );
    }
    right.quaternion.setFromUnitVectors(
      up,
      rdir
        .clone()
        .add(v(0, pulse * 0.05, 0))
        .normalize(),
    );
    const n =
      lesson <= 0
        ? 0
        : lesson === 1
          ? Math.max(1, Math.floor(progress * 24))
          : Math.min(14, 5 + Math.floor(progress * 13));
    leftLoops.count = n;
    for (let i = 0; i < n; i++) {
      object.position.copy(localTip).addScaledVector(ldir, 0.1 + i * 0.115);
      object.scale.set(1, 1.25, 1);
      object.quaternion.setFromUnitVectors(v(0, 0, 1), ldir);
      object.updateMatrix();
      leftLoops.setMatrixAt(i, object.matrix);
    }
    leftLoops.instanceMatrix.needsUpdate = true;
    knot.visible = lesson === 0;
    bight.visible = lesson === 0 && step > 0;
    active.visible = lesson > 0 && step > 0;
    active.position.copy(right.position).addScaledVector(rdir, 0.42);
    active.quaternion.setFromUnitVectors(v(0, 0, 1), rdir);
    const newColor = lesson === 4 && step >= 1;
    active.material = newColor ? ivory : red;
    liveYarn.material = newColor ? ivory : red;
    if (lesson === 1 && step === 3) {
      active.position.lerp(
        left.position.clone().addScaledVector(ldir, 0.43),
        ease,
      );
      active.quaternion.slerp(
        left.quaternion
          .clone()
          .multiply(
            new T.Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2),
          ),
        ease,
      );
    }
    lifted.visible =
      lesson === 5 || (step === 3 && (lesson === 2 || lesson === 3));
    if (lesson === 5) {
      active.visible = true;
      lifted.position.copy(right.position).addScaledVector(rdir, 0.73);
      const top = right.position
        .clone()
        .addScaledVector(rdir, 0.42)
        .add(v(0, 0.27, 0));
      const released = right.position
        .clone()
        .addScaledVector(rdir, -0.11)
        .add(v(-0.03, 0.04, 0));
      if (step === 1) lifted.position.lerp(top, ease);
      if (step === 2) lifted.position.copy(top).lerp(released, ease);
      if (step === 3)
        lifted.position
          .copy(released)
          .addScaledVector(v(-0.05, -0.38, 0.12), ease);
      lifted.scale.set(
        1,
        1 + (step === 1 ? ease : step === 2 ? 1 - ease : 0) * 1.3,
        1,
      );
      lifted.quaternion.copy(active.quaternion);
    } else {
      lifted.position
        .copy(localTip)
        .lerp(left.position.clone().addScaledVector(ldir, -0.14), ease);
      lifted.position.y -= 0.2 * ease * ease;
      lifted.quaternion.setFromUnitVectors(v(0, 0, 1), ldir);
      lifted.scale.setScalar(1);
    }
    const key = [
      lesson,
      step,
      Math.round(ease * 32),
      Math.round(pulse * 12),
    ].join("-");
    if (key !== strandFrame) {
      strandFrame = key;
      const spool = v(-0.16, 0.47, 0);
      if (lesson === 0) {
        // The crossing remains pinched below a bight drawn through the first ring.
        const center = v(0.12, 0.84, 0.42);
        if (step >= 2)
          center.lerp(
            localTip.clone().add(v(0, -0.17, 0.03)),
            step === 2 ? ease : 1,
          );
        const size = step < 2 ? 0.36 : step === 2 ? 0.36 - 0.26 * ease : 0.1;
        const ringStart = step === 0 ? -0.25 + ease * 0.25 : 0;
        const arc = step === 0 ? 4.3 + ease * 2.35 : 6.65;
        const ring: T.Vector3[] = [];
        for (let i = 0; i <= 36; i++) {
          const a = ringStart + (i / 36) * arc;
          ring.push(
            center
              .clone()
              .add(
                v(Math.sin(a) * size, Math.sin(a) * 0.045, Math.cos(a) * size),
              ),
          );
        }
        const end = ring[ring.length - 1]!;
        ring.push(
          end.clone().add(v(0.2, -0.08, 0.22)),
          end.clone().add(v(0.36, -0.3, 0.52)),
          end.clone().add(v(0.66, -0.42, 0.51)),
        );
        knot.geometry.dispose();
        knot.geometry = tubeGeo(ring, 0.039, 66);
        const width = step === 3 ? 0.18 - 0.085 * ease : 0.18;
        const reach = step === 1 ? 0.06 + 0.32 * ease : 0.38;
        const base = center.clone().add(v(0, 0.01, size * 0.86));
        const hoop: T.Vector3[] = [];
        for (let j = 0; j <= 32; j++) {
          const a = (j / 32) * tau;
          hoop.push(
            base
              .clone()
              .add(
                v(
                  Math.sin(a) * width,
                  -Math.cos(a) * reach * 0.5 + reach * 0.5,
                  -Math.sin(a * 0.5) * 0.24,
                ),
              ),
          );
        }
        bight.geometry.dispose();
        bight.geometry = tubeGeo(hoop, 0.033, 48);
        liveYarn.geometry.dispose();
        liveYarn.geometry = tubeGeo(
          [
            spool,
            spool.clone().add(v(-0.14, -0.1, 0.14)),
            center.clone().add(v(-size * 0.86, 0, size * 0.93)),
            ring[0]!,
          ],
          0.036,
        );
      } else {
        const stitch = localTip,
          wrap = right.position.clone().addScaledVector(rdir, 0.46);
        const across = v(0, 1, 0).cross(rdir).normalize();
        const above = rdir.clone().cross(across).normalize();
        const yarnPath = [
          spool,
          spool.clone().add(v(-0.18, -0.12, lesson === 3 ? 0.36 : -0.18)),
        ];
        if (step === 1 || step === 2) {
          const sweep = step === 1 ? 0.25 + ease * 0.75 : 1;
          for (let j = 0; j <= 24; j++) {
            const t = (j / 24) * sweep * tau;
            yarnPath.push(
              wrap
                .clone()
                .addScaledVector(across, Math.cos(t) * 0.12)
                .addScaledVector(above, Math.sin(t) * 0.12)
                .addScaledVector(rdir, t * 0.015),
            );
          }
        }
        yarnPath.push(stitch);
        liveYarn.geometry.dispose();
        liveYarn.geometry = tubeGeo(yarnPath, 0.033, 52);
      }
    }
    const done = progress >= 1;
    sweater.visible = done || lesson === 6;
    if (sweater.visible) {
      sweater.scale.setScalar(done ? 1.03 : 0.78);
      sweater.position.z = done ? 0.1 : 0.53;
    }
    knit.visible = lesson >= 2 && lesson < 6;
    knit.position.copy(localTip).add(v(-0.72, -0.56, 0.69));
    knit.scale.set(0.74 + progress * 0.56, 1, 0.32 + progress * 0.82);
    if (lesson === 4 && step === 0) swatch.rotation.y = 0.25 + Math.PI * ease;
    else swatch.rotation.y = 0.25;
    left.visible =
      right.visible =
      working.visible =
      liveYarn.visible =
      tail.visible =
        !done && lesson < 6;
    ivoryTail.visible = !done && newColor;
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
      _action: string,
    ) {
      lesson = nextLesson;
      step = nextStep;
      progress = clamp(nextProgress, 0, 1);
      started = performance.now();
      manual = null;
    },
    pose(fraction: number) {
      manual = clamp(fraction, 0, 1);
    },
    demonstrate() {
      started = performance.now();
      manual = null;
    },
  };
}
