import * as T from "three";

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const up = vec(0, 1, 0),
  tau = Math.PI * 2;
const leftAxis = vec(-0.94, -0.075, 0.33).normalize();
const front = vec(leftAxis.z, 0, -leftAxis.x).normalize();
const vertical = front.clone().cross(leftAxis).negate().normalize();
const place = (base: T.Vector3, axis: T.Vector3, d: number) =>
  base.clone().addScaledVector(axis, d);
const mix = (a: T.Vector3, b: T.Vector3, t: number) => a.clone().lerp(b, t);
const width = 0.043,
  pitch = 0.204;
interface Needle {
  tip: T.Vector3;
  axis: T.Vector3;
  length: number;
}
const clamp = T.MathUtils.clamp;

// Clearance is measured against the tapered wood, including the point and stopper.
function clearNeedle(p: T.Vector3, needle: Needle, radius: number) {
  const { tip, axis, length } = needle;
  const dx = p.x - tip.x,
    dy = p.y - tip.y,
    dz = p.z - tip.z;
  const along = clamp(dx * axis.x + dy * axis.y + dz * axis.z, 0, length);
  const x = dx - axis.x * along,
    y = dy - axis.y * along,
    z = dz - axis.z * along;
  const d = Math.hypot(x, y, z);
  const minimum =
    (along > length - 0.08 ? 0.103 : 0.067 * Math.min(1, along / 0.48)) +
    radius +
    0.006;
  if (d < minimum) {
    if (d < 1e-8) p.y += minimum;
    else {
      const k = (minimum - d) / d;
      p.x += x * k;
      p.y += y * k;
      p.z += z * k;
    }
  }
}
class YarnPath extends T.Curve<T.Vector3> {
  private samples: T.Vector3[];
  constructor(samples: T.Vector3[]) {
    super();
    this.samples = samples;
  }
  override getPoint(t: number, out = new T.Vector3()) {
    const n = this.samples.length - 1,
      f = t * n,
      i = Math.min(n - 1, Math.floor(f));
    return out.lerpVectors(this.samples[i]!, this.samples[i + 1]!, f - i);
  }
  override getTangentAt(t: number, out = new T.Vector3()) {
    const n = this.samples.length - 1,
      i = Math.round(t * n);
    return out
      .subVectors(
        this.samples[Math.min(n, i + 1)]!,
        this.samples[Math.max(0, i - 1)]!,
      )
      .normalize();
  }
  override getPointAt(t: number, out = new T.Vector3()) {
    return this.getPoint(t, out);
  }
}
function cord(
  points: T.Vector3[],
  r: number,
  needles: Needle[],
  segments: number,
) {
  const curve = new T.CatmullRomCurve3(points);
  const samples = curve.getPoints(segments);
  for (const p of samples) {
    for (let k = 0; k < 2; k++)
      for (const n of needles) clearNeedle(p, n, r + 0.003);
    p.y = Math.max(p.y, r + 0.008);
  }
  const geo = new T.TubeGeometry(new YarnPath(samples), segments, r, 10, false);
  // Spiral tonal variation follows the length of the yarn, even around a bend.
  const colors: number[] = [];
  let distance = 0;
  for (let i = 0; i < samples.length; i++) {
    if (i) distance += samples[i]!.distanceTo(samples[i - 1]!);
    for (let j = 0; j <= 10; j++) {
      const twist = 0.82 + 0.17 * Math.cos((3 * tau * j) / 10 + distance * 56);
      colors.push(twist, twist, twist);
    }
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geo;
}

export function createKnitting(scene: T.Scene, left: T.Group, right: T.Group) {
  const root = new T.Group();
  scene.add(root);
  const berry = new T.MeshStandardMaterial({
    color: "#ac3443",
    roughness: 1,
    vertexColors: true,
  });
  const ivory = berry.clone();
  ivory.color.set("#ede1bd");
  const spruce = berry.clone();
  spruce.color.set("#3c695b");
  const strands: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  let used = 0;
  let bodyKey = "",
    lastPose = "";
  const body = new T.Group();
  root.add(body);
  function strand(
    points: T.Vector3[],
    radius: number,
    needles: Needle[],
    color = berry,
    segments = 72,
  ) {
    let m = strands[used++];
    if (!m) {
      m = new T.Mesh(new T.BufferGeometry(), color);
      strands.push(m);
      root.add(m);
      m.castShadow = true;
      m.receiveShadow = true;
    }
    m.visible = true;
    m.geometry.dispose();
    m.geometry = cord(points, radius, needles, segments);
    m.material = color;
  }
  return function draw(
    lesson: number,
    step: number,
    t: number,
    rep: number,
    progress: number,
  ) {
    root.visible = left.visible = right.visible = lesson < 6 && progress < 1;
    if (!root.visible) return;
    const poseKey = [lesson, step, Math.round(t * 100), rep, progress].join(
      "/",
    );
    if (poseKey === lastPose) return;
    lastPose = poseKey;
    used = 0;
    const L: Needle = {
      tip: vec(0.53, 1.12, -0.36),
      axis: leftAxis,
      length: 4,
    };
    const R: Needle = {
      tip: vec(0.3, 0.74, 0.15),
      axis: vec(0.83, -0.065, 0.55).normalize(),
      length: 4,
    };
    const shank = place(L.tip, L.axis, 0.51);
    const purl = lesson === 3;
    const hole = shank.clone().addScaledVector(vertical, -0.24);
    if (purl) R.axis.set(0.82, 0.06, 0.32).normalize();
    const inserted = place(hole, R.axis, -0.34),
      ready = place(hole, R.axis, 0.37);
    const pulled = place(hole, R.axis, 0.22).addScaledVector(
      front,
      purl ? -0.12 : 0.12,
    );
    const slide = step === 3 ? t : 0;
    const mount = place(L.tip, L.axis, -0.12).addScaledVector(vertical, -0.15);
    R.tip =
      step === 0
        ? mix(ready, inserted, t)
        : step === 1
          ? inserted
          : step === 2
            ? mix(inserted, pulled, t)
            : mix(pulled, mount, t);
    const cream = lesson === 4 && step >= 1;
    // The slip knot is made by hand. Park the second needle outside the working area.
    if (lesson === 0) {
      R.tip.set(1.02, 0.16, -1.03);
      R.axis.set(0.53, -0.01, 0.85).normalize();
      L.tip.set(-0.86, 0.89, 0.16);
      if (step >= 2) L.tip.lerp(vec(0.47, 0.91, -0.31), step === 2 ? t : 1);
    }
    if (lesson === 5) {
      const approach = step === 0 ? 0 : step === 1 ? t : 1;
      const travel = step === 2 ? t : step === 3 ? 1 : 0;
      const oldLoop = L.tip
        .clone()
        .addScaledVector(vertical, -0.19 - 0.11 * Math.sin(travel * Math.PI))
        .addScaledVector(front, 0.21 * (1 - approach));
      R.tip.copy(oldLoop).addScaledVector(R.axis, -0.58 + 0.69 * travel);
    }
    left.position.copy(L.tip);
    left.quaternion.setFromUnitVectors(up, L.axis);
    right.position.copy(R.tip);
    right.quaternion.setFromUnitVectors(up, R.axis);
    const rods = [L, R];
    const feed = cream
      ? [
          vec(-3.39, 0.35, -0.28),
          vec(-3.24, 0.08, -0.13),
          vec(-2.51, 0.07, -0.19),
          vec(-1.32, 0.08, -0.32),
        ]
      : [
          vec(-1.55, 0.47, -0.61),
          vec(-1.29, 0.17, -0.56),
          vec(-1.13, 0.07, -0.74),
          vec(-0.79, 0.11, -0.74),
        ];
    body.visible = lesson >= 2;
    if (lesson === 0) {
      const knot = vec(-0.12, 0.074, 0.07),
        side = front,
        top = vertical;
      const mountFraction = step === 2 ? t : step === 3 ? 1 : 0;
      knot.y += 0.54 * mountFraction;
      const knotRadius = step < 2 ? 0.34 : 0.34 - 0.24 * mountFraction;
      const ring: T.Vector3[] = [];
      for (let j = 0; j <= 32; j++) {
        const a = (j / 32) * (step === 0 ? 4.7 + 1.79 * t : 6.49);
        ring.push(
          knot
            .clone()
            .add(
              vec(
                Math.cos(a) * knotRadius,
                (0.1 * j) / 32,
                Math.sin(a) * knotRadius,
              ),
            ),
        );
      }
      const base = ring[0]!,
        height = step === 1 ? 0.13 + 0.42 * t : step >= 2 ? 0.55 : 0.13;
      const head = place(L.tip, L.axis, 0.51);
      const center = mix(
        base.clone().add(vec(-0.22, height / 2, -0.12)),
        head,
        mountFraction,
      );
      const radius = step === 3 ? 0.22 - 0.108 * t : 0.22;
      const loop: T.Vector3[] = [];
      if (step > 0)
        for (let j = 0; j <= 30; j++) {
          const a = -Math.PI * 0.78 + (j / 30) * Math.PI * 1.65;
          loop.push(
            center
              .clone()
              .addScaledVector(side, Math.sin(a) * radius)
              .addScaledVector(
                top,
                Math.cos(a) * (step >= 2 ? radius : height * 0.5),
              ),
          );
        }
      const end = ring[32]!;
      strand(
        [
          ...feed,
          ...loop,
          base.clone().add(vec(-0.1, -0.04, -0.05)),
          ...ring,
          end.clone().add(vec(0.2, -0.07, 0.2)),
          vec(0.49, 0.12, 0.8),
          vec(0.83, 0.057, 0.92),
        ],
        width,
        rods,
        berry,
        200,
      );
    } else {
      const transferred = lesson === 2 || lesson === 3 ? rep : 0;
      const count =
        lesson === 1 ? 1 + rep : lesson === 5 ? 9 - rep : 9 - transferred;
      // A stitch has two legs running into the fabric and a crown over the shaft.
      // The active stitch is elongated underneath to leave room for the second point.
      const anchor = (x: number, depth: number) => {
        const p = place(shank, L.axis, x);
        return p
          .addScaledVector(front, 0.08 + depth * 0.95)
          .addScaledVector(
            vertical,
            -0.31 -
              0.14 * Math.exp((-x * x) / 0.06) -
              0.47 * (1 - Math.exp(-depth * 2.9)),
          );
      };
      const stitchRoot = (i: number) => anchor(i * pitch, 0);
      const arches: T.Vector3[] = [];
      for (let i = count - 1; i >= 0; i--) {
        const center = place(shank, L.axis, i * pitch);
        if (i === 0 && lesson >= 2 && lesson <= 4 && step === 3)
          center
            .addScaledVector(L.axis, -0.69 * slide)
            .addScaledVector(vertical, -0.24 * slide * slide);
        const foot = stitchRoot(i),
          gap = i === 0 ? 0.178 : 0.112;
        arches.push(
          place(foot, L.axis, 0.084),
          center
            .clone()
            .addScaledVector(front, gap)
            .addScaledVector(vertical, -0.21),
          center
            .clone()
            .addScaledVector(front, 0.105)
            .addScaledVector(vertical, 0.05),
          place(center, vertical, 0.116),
          center
            .clone()
            .addScaledVector(front, -0.112)
            .addScaledVector(vertical, 0.016),
          center
            .clone()
            .addScaledVector(front, -gap)
            .addScaledVector(vertical, -0.22),
          place(foot, L.axis, -0.084),
        );
      }
      strand(arches, width, rods, berry, count * 27);
      if (transferred > 0) {
        const loops: T.Vector3[] = [];
        const side = up.clone().cross(R.axis).normalize(),
          top = R.axis.clone().cross(side);
        for (let i = 1; i <= transferred; i++) {
          const center = place(R.tip, R.axis, 0.67 + (i - 1) * pitch);
          const root = stitchRoot(-i);
          loops.push(place(root, L.axis, 0.08));
          for (let j = 0; j <= 16; j++) {
            const angle = -2.5 + (j * 5) / 16;
            loops.push(
              center
                .clone()
                .addScaledVector(side, 0.115 * Math.sin(angle))
                .addScaledVector(top, 0.117 * Math.cos(angle)),
            );
          }
          loops.push(place(root, L.axis, -0.08));
        }
        strand(loops, width, rods, berry, transferred * 32);
      }
      const key = [lesson, count, Math.floor(progress * 9)].join("/");
      if (body.visible && key !== bodyKey) {
        bodyKey = key;
        for (const m of [...body.children] as T.Mesh[]) {
          m.geometry.dispose();
          body.remove(m);
        }
        const rows = 4 + Math.floor(progress * 8);
        let previousRowEnd: T.Vector3 | undefined;
        for (let row = 0; row < rows; row++) {
          const points: T.Vector3[] = [];
          for (let i = -transferred; i < count; i++) {
            const origin = i * pitch,
              depth = row * 0.112;
            // Back bows recede below the next row; front legs form the visible Vs.
            for (const [x, d, lift] of [
              [-0.5, 0.117, 0.0],
              [-0.2, 0.116, 0.018],
              [-0.35, 0.034, 0.027],
              [-0.31, -0.014, -0.006],
              [0.0, -0.034, -0.025],
              [0.31, -0.014, -0.006],
              [0.35, 0.034, 0.027],
              [0.2, 0.116, 0.018],
              [0.46, 0.119, 0],
            ] as const) {
              const p = anchor(origin + x * pitch, depth + d);
              p.y += lift;
              points.push(p);
            }
          }
          if (row % 2) points.reverse();
          if (previousRowEnd) points.unshift(previousRowEnd);
          previousRowEnd = points.at(-1);
          const color =
            row > 3 && row % 6 === 4
              ? ivory
              : row > 3 && row % 6 === 5
                ? spruce
                : berry;
          const m = new T.Mesh(
            cord(points, 0.0325, [L], (count + transferred) * 28),
            color,
          );
          m.castShadow = m.receiveShadow = true;
          body.add(m);
        }
      }
      const end = arches.at(-1)!;
      if (lesson === 5) {
        // Pass the older loop along the shaft and clear the taper before it drops.
        const advance = step < 2 ? 0 : step === 2 ? t : 1;
        const c = place(R.tip, R.axis, 0.58 - 0.77 * advance);
        const radial = up.clone().cross(R.axis).normalize(),
          high = R.axis.clone().cross(radial);
        const lift = step === 1 ? t : step === 2 ? 1 - t : 0;
        const loop = [stitchRoot(1)];
        for (let j = 0; j <= 32; j++) {
          const a = -Math.PI * 0.85 + (j / 32) * Math.PI * 1.7;
          loop.push(
            c
              .clone()
              .addScaledVector(radial, Math.sin(a) * (0.12 + 0.14 * lift))
              .addScaledVector(high, Math.cos(a) * (0.12 + 0.25 * lift)),
          );
        }
        strand([...loop, end], width, rods);
      }
      const feedPath = [...feed];
      if (purl) feedPath.push(vec(-0.53, 0.32, 0.82), vec(0.29, 0.5, 0.92));
      else feedPath.push(vec(-0.43, 0.34, -0.75), vec(0.25, 0.55, -0.81));
      const radial = up.clone().cross(R.axis).normalize();
      const high = R.axis.clone().cross(radial);
      const wrapCenter = place(R.tip, R.axis, 0.23);
      if (lesson === 1 && step === 3)
        wrapCenter.lerp(place(L.tip, L.axis, 0.2), t);
      if (step >= 1 || lesson === 5) {
        const amount = step === 1 ? 0.08 + 0.92 * t : 1;
        const turns = amount * tau;
        for (let j = 0; j <= 32; j++) {
          const a = (turns * j) / 32;
          feedPath.push(
            wrapCenter
              .clone()
              .addScaledVector(radial, Math.cos(a) * 0.117)
              .addScaledVector(high, Math.sin(a) * 0.117)
              .addScaledVector(R.axis, (0.11 * j) / 32),
          );
        }
      }
      feedPath.push(end.clone().addScaledVector(front, -0.13), end);
      strand(feedPath, width, rods, cream ? ivory : berry, 150);
    }
    for (let i = used; i < strands.length; i++) strands[i]!.visible = false;
  };
}
