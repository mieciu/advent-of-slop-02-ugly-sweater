import { icon } from "./icons";

const shapes = {
  cross: "M80 105 Q112 106 133 76 T195 42",
  loop: "M94 109 C63 77 101 31 154 41 C199 48 178 98 133 84 Q116 79 110 67",
  pull: "M168 43 Q146 62 142 81 T92 110",
  mount: "M92 101 Q93 54 119 48 T176 60",
  stretch: "M90 74 Q123 80 144 77 T189 66",
  lift: "M91 96 Q119 95 131 68 T174 40",
  over: "M84 92 Q119 13 145 54 T184 87",
  release: "M167 47 Q170 76 147 90 T91 103",
};
type Shape = keyof typeof shapes;
const patterns: Shape[][] = [
  ["cross", "pull", "mount", "stretch"],
  ["cross", "loop", "pull", "mount"],
  ["cross", "loop", "pull", "release"],
  ["pull", "loop", "cross", "release"],
  ["over", "mount", "cross", "stretch"],
  ["cross", "lift", "over", "release"],
  ["loop", "loop", "loop", "pull"],
];

export function strokeControl(
  host: HTMLElement,
  pose: (fraction: number) => void,
) {
  const overlay = document.createElement("div");
  overlay.className = "stroke";
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="stroke-name"></div><svg viewBox="0 0 280 150" preserveAspectRatio="xMidYMid meet"><path class="track"/><path class="thread"/><circle class="handle" r="8"/><circle class="target" r="5"/></svg><div class="stroke-help">Drag the bead along the thread</div><div class="stroke-buttons"><button class="assist">Hold Space or press &amp; hold</button><button class="cancel" aria-label="Cancel movement">' +
    icon("close") +
    "</button></div>";
  host.append(overlay);
  const svg = overlay.querySelector("svg")!,
    track = svg.querySelector<SVGPathElement>(".track")!,
    thread = svg.querySelector<SVGPathElement>(".thread")!,
    handle = svg.querySelector(".handle")!,
    target = svg.querySelector(".target")!;
  let fraction = 0,
    length = 0,
    raf = 0,
    drag: number | null = null,
    finish = () => {},
    abort = () => {};
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    drag = null;
  }
  function hide() {
    stop();
    overlay.hidden = true;
  }
  function showProgress(f: number) {
    fraction = Math.min(1, f);
    const point = track.getPointAtLength(fraction * length);
    handle.setAttribute("cx", String(point.x));
    handle.setAttribute("cy", String(point.y));
    thread.style.strokeDashoffset = String(length * (1 - fraction));
    pose(fraction);
    if (fraction >= 1) {
      hide();
      finish();
    }
  }
  function assist() {
    if (raf || overlay.hidden) return;
    let prev = performance.now();
    const tick = (now: number) => {
      if (overlay.hidden) return;
      const delta = now - prev;
      prev = now;
      showProgress(fraction + delta / 1050);
      if (!overlay.hidden) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  const button = overlay.querySelector<HTMLButtonElement>(".assist")!;
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId);
    assist();
  };
  button.onpointerup = button.onpointercancel = stop;
  const cancel = () => {
    hide();
    abort();
  };
  overlay.querySelector<HTMLButtonElement>(".cancel")!.onclick = cancel;
  window.addEventListener("keydown", (e) => {
    if (overlay.hidden || document.querySelector("dialog[open]")) return;
    if (e.code === "Escape") {
      cancel();
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      assist();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") stop();
  });
  window.addEventListener("blur", stop);
  function where(e: PointerEvent) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
  }
  svg.onpointerdown = (e) => {
    const p = where(e),
      q = track.getPointAtLength(fraction * length);
    if (Math.hypot(p.x - q.x, p.y - q.y) > 21) return;
    drag = e.pointerId;
    svg.setPointerCapture(drag);
  };
  svg.onpointermove = (e) => {
    if (e.pointerId !== drag) return;
    const p = where(e);
    let best = fraction,
      dist = 20;
    for (let t = fraction; t <= Math.min(1.005, fraction + 0.14); t += 0.005) {
      const q = track.getPointAtLength(t * length),
        d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < dist) {
        dist = d;
        best = t;
      }
    }
    showProgress(best > 0.985 ? 1 : best);
  };
  svg.onpointerup = svg.onpointercancel = () => {
    drag = null;
  };
  return {
    hide,
    begin(
      i: number,
      step: number,
      action: string,
      done: () => void,
      cancelled: () => void,
    ) {
      stop();
      finish = done;
      abort = cancelled;
      overlay.hidden = false;
      overlay.querySelector(".stroke-name")!.textContent = action;
      const path = shapes[patterns[i]![step]!];
      track.setAttribute("d", path);
      thread.setAttribute("d", path);
      length = track.getTotalLength();
      thread.style.strokeDasharray = String(length);
      const end = track.getPointAtLength(length);
      target.setAttribute("cx", String(end.x));
      target.setAttribute("cy", String(end.y));
      showProgress(0);
      button.focus({ preventScroll: true });
    },
  };
}
