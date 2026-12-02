import "./style.css";
import { strokeControl } from "./stroke";
import { icon } from "./icons";
import { lessons, handbook } from "./lessons";
import { createWorkbench } from "./scene";

const get = (id: string) => document.getElementById(id)!;
const total = lessons.reduce((sum, l) => sum + l.steps.length * l.repeats, 0);
const storageKey = "winter-workshop-v1";
let position = 0,
  sound = false,
  saved = true;
try {
  const data = JSON.parse(localStorage.getItem(storageKey) || "{}");
  if (Number.isInteger(data.position))
    position = Math.max(0, Math.min(total, data.position));
  sound = data.sound === true;
} catch {
  saved = false;
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ position, sound }));
    saved = true;
  } catch {
    saved = false;
  }
}
const app = get("app");
app.innerHTML = `
<header><div class="topbar"><div class="brand"><i>${icon("yarn")}</i>Knitting Simulator</div><nav><button class="navon" id="work">${icon("needles")}Workbench</button><button id="guide">${icon("book")}Field guide</button></nav><button class="sound" id="sound" aria-label="Toggle stitch sounds"></button></div></header>
<main><div class="heading"><div><div class="kicker"><span class="star">✳</span> WINTER SERIES <b>/</b> PROJECT 02</div><h1>The Winter Workshop<span>.</span></h1></div><div class="workshop-tools"><button id="help">How to play</button><button id="reset">Reset game</button><div class="save" id="save"></div></div></div>
<div class="desk"><section class="view"><div id="world" tabindex="0" aria-label="First-person knitting workbench"></div><div class="viewtag"><span></span> FIRST PERSON</div><button class="look" id="look" aria-pressed="false">Look around</button></section>
<section class="lesson" aria-label="Knitting lesson"><div class="kicker"><i></i><span id="lessonnum"></span></div><h2 id="lessonname"></h2><div class="steps" id="steps"></div><div class="directions" aria-live="polite"><div class="stepcount" id="count"></div><h3 id="action"></h3><p id="detail"></p></div><div class="moves" id="moves"></div><div id="feedback" aria-live="polite"></div><button id="demo" class="demo">${icon("eye")} Watch movement</button></section></div>
<section class="project"><div class="sample"><canvas id="sample" width="154" height="124" aria-label="Christmas sweater pattern illustration"></canvas></div><div class="projectname"><div class="kicker">ON THE NEEDLES</div><h2>Christmas Sweater</h2><span>Miniature pullover <b>·</b> Winter colourwork</span></div><div class="meter"><div><span>Project progress</span><strong id="percent"></strong></div><progress id="progress" max="${total}"></progress></div><button id="pattern" class="pattern">${icon("book")} Pattern notes</button></section>
<footer><span>${icon("snow")} Winter Workshop</span><span>Advent of AI Slop · Day 02</span></footer></main>
<dialog id="controls" aria-labelledby="controltitle"><article id="controlcontent"></article></dialog><dialog id="dialog"><div class="dialogtop"><span class="kicker">WORKSHOP LIBRARY</span><button aria-label="Close guide" id="close">${icon("close")}</button></div><article id="notes"></article></dialog>`;
const canvas = get("sample") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
for (let y = 0; y < 27; y++)
  for (let x = 0; x < 37; x++) {
    const d = Math.abs(x - 18);
    if (
      (y < 2 && d < 4) ||
      (y < 4
        ? d > 7 + y
        : y < 10
          ? d > 10 + y * 0.7
          : y < 18
            ? d > 17 || (d > 9 && d < 12)
            : d > 9)
    )
      continue;
    const band = y === 7 || y === 12 || y === 22;
    const motif =
      y >= 8 && y <= 11 && ((x + y) % 5 === 0 || (x - y + 35) % 5 === 0);
    ctx.strokeStyle = band
      ? "#f0cd8b"
      : motif
        ? "#ffeed0"
        : y === 6 || y === 13 || y > 23
          ? "#31584b"
          : (x + y) % 3
            ? "#ac4136"
            : "#b95142";
    const a = 5 + x * 3.9,
      b = 7 + y * 4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a - 1.6, b);
    ctx.lineTo(a, b + 2.6);
    ctx.lineTo(a + 1.6, b);
    ctx.stroke();
  }
let scene: ReturnType<typeof createWorkbench> | undefined;
try {
  scene = createWorkbench(get("world"));
} catch {
  get("world").innerHTML =
    '<div class="no3d"><h2>Workbench preview</h2><p>Enable WebGL to see the moving needles. You can still practise every lesson below.</p></div>';
}
function locate(n: number) {
  for (let i = 0; i < lessons.length; i++) {
    const l = lessons[i]!;
    const size = l.steps.length * l.repeats;
    if (n < size)
      return {
        i,
        step: n % l.steps.length,
        rep: Math.floor(n / l.steps.length),
      };
    n -= size;
  }
  return { i: lessons.length - 1, step: 0, rep: 0 };
}
const stroke = strokeControl(
  document.querySelector<HTMLElement>(".view")!,
  (f) => scene?.pose(f),
);
let practice: number | null = null;
let timer = 0,
  locked = false;
const dialog = get("dialog") as HTMLDialogElement;
function notes(pattern: boolean) {
  stroke.stop();
  get("notes").innerHTML =
    "<h2>" +
    (pattern ? "Pattern notes" : "Field guide") +
    "</h2>" +
    (pattern
      ? ""
      : '<p>Revisit a technique at your workbench. Practice leaves your project progress in place.</p><div class="library">' +
        lessons
          .map(
            (l, i) =>
              '<button data-lesson="' +
              i +
              '"><small>' +
              String(i + 1).padStart(2, "0") +
              "</small>" +
              l.title +
              "</button>",
          )
          .join("") +
        "</div>") +
    handbook;
  dialog.showModal();
  dialog.scrollTop = 0;
}
get("guide").onclick = () => notes(false);
get("pattern").onclick = () => notes(true);
get("close").onclick = () => dialog.close();
get("notes").onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-lesson]");
  if (!b) return;
  looking = false;
  const i = Number(b.dataset.lesson);
  practice = lessons
    .slice(0, i)
    .reduce((n, l) => n + l.repeats * l.steps.length, 0);
  unlock();
  dialog.close();
  render();
};
get("work").onclick = () => {
  looking = false;
  practice = null;
  unlock();
  render();
};
function unlock() {
  clearTimeout(timer);
  stroke.hide();
  locked = false;
  get("moves").classList.remove("working");
}
let audio: AudioContext | undefined;
function clickSound() {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(810, audio.currentTime);
    osc.frequency.exponentialRampToValueAtTime(330, audio.currentTime + 0.07);
    gain.gain.setValueAtTime(0.055, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.1);
  } catch {
    /* Optional audio. */
  }
}
function soundButton() {
  get("sound").innerHTML = icon(sound ? "sound" : "mute");
  get("sound").setAttribute("aria-pressed", String(sound));
}
get("sound").onclick = () => {
  sound = !sound;
  save();
  soundButton();
  clickSound();
};
soundButton();
let looking = false;
const controls = get("controls") as HTMLDialogElement;
controls.addEventListener("close", () => {
  if (!looking && (practice ?? position) < total) stroke.focus();
});
get("help").onclick = () => {
  stroke.stop();
  get("controlcontent").innerHTML =
    '<h2 id="controltitle">How to play</h2><ol><li>Read the movement name at the bottom of the workbench.</li><li>Put your finger or mouse on the gold bead. Drag it along the dotted line until it reaches the ring. The needles move as you trace.</li><li>You can also hold the Space bar or tap <strong>Knit this step</strong> to work the movement. Each finished movement saves and opens the next one.</li></ol><p>Choose <strong>Look around</strong> to move the camera. Choose <strong>Back to knitting</strong> to pick up the yarn again.</p><button id="gotit">Got it</button>';
  get("gotit").onclick = () => controls.close();
  controls.showModal();
};
get("reset").onclick = () => {
  stroke.stop();
  get("controlcontent").innerHTML =
    '<h2 id="controltitle">Start a new sweater?</h2><p>This clears your saved sweater in this browser and takes you back to the slip knot.</p><div class="decisions"><button id="keep" autofocus>Keep playing</button><button id="restart">Reset game</button></div>';
  get("keep").onclick = () => controls.close();
  get("restart").onclick = () => {
    unlock();
    position = 0;
    practice = null;
    looking = false;
    scene?.resetView();
    save();
    controls.close();
    render();
  };
  controls.showModal();
};
get("look").onclick = () => {
  if (locked) return;
  looking = !looking;
  if (looking) {
    stroke.hide();
    get("world").querySelector("canvas")?.focus({ preventScroll: true });
  }
  render();
  if (!looking) stroke.focus();
};
function render() {
  const n = practice ?? position,
    done = n === total,
    { i, step, rep } = locate(n),
    l = lessons[i]!,
    s = l.steps[step]!;
  scene?.update(i, step, done ? 1 : n / total, rep);
  get("lessonnum").textContent = done
    ? "PROJECT COMPLETE"
    : (practice === null ? "LESSON " : "PRACTICE ") +
      String(i + 1).padStart(2, "0") +
      " / " +
      String(lessons.length).padStart(2, "0");
  get("lessonname").textContent = done ? "Fresh off the needles" : l.title;
  get("steps").innerHTML = l.steps
    .map((_, j) => '<i class="' + (done || j <= step ? "on" : "") + '"></i>')
    .join("");
  get("count").textContent = done
    ? "FINISHED PIECE"
    : "STEP " +
      (step + 1) +
      " OF " +
      l.steps.length +
      (l.repeats > 1 ? " · ROUND " + (rep + 1) + "/" + l.repeats : "");
  get("action").textContent = done
    ? "Your sweater is ready."
    : rep === 0
      ? s.action
      : "Which movement comes next?";
  get("detail").textContent = done
    ? "Pick up your wool and follow the miniature pullover pattern to make the real thing."
    : s.detail;
  const order = l.steps.map((_, j) => (j + i + rep) % l.steps.length);
  get("moves").innerHTML = done
    ? '<button id="openpattern">Open the real pattern</button>'
    : order
        .map(
          (idx, j) =>
            '<button data-idx="' +
            idx +
            '" ' +
            (rep === 0 && idx === step ? 'class="hint"' : "") +
            "><kbd>" +
            (j + 1) +
            "</kbd>" +
            l.steps[idx]!.action +
            "</button>",
        )
        .join("");
  if (done) get("openpattern").onclick = () => notes(true);
  get("look").hidden = done || !scene;
  get("look").textContent = looking ? "Back to knitting" : "Look around";
  get("look").setAttribute("aria-pressed", String(looking));
  if (done || looking) stroke.hide();
  else armMovement(i, step, l.steps[step]!.action, n);

  get("feedback").textContent = done
    ? ""
    : rep === 0
      ? "Trace the movement on the workbench."
      : "Test yourself by choosing the next movement.";
  get("demo").hidden = done || !scene;
  get("demo").innerHTML = icon("eye") + " Watch movement";
  get("percent").textContent = Math.floor((position / total) * 100) + "%";
  (get("progress") as HTMLProgressElement).value = position;
  get("save").innerHTML =
    icon(saved ? "check" : "info") +
    (saved ? "Progress saved locally" : "Saving unavailable");
}
function move(idx: number) {
  if (locked) return;
  const n = practice ?? position;
  if (n >= total) return;
  const { i, step } = locate(n),
    l = lessons[i]!;
  if (idx !== step) {
    get("feedback").textContent = "Try again. " + l.tip;
    return;
  }
  if (looking) {
    looking = false;
    render();
  }
  stroke.focus();
  get("feedback").textContent =
    "Trace the thread at the workbench, or hold Space.";
  if (innerWidth <= 680)
    document
      .querySelector(".view")
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
}
function armMovement(i: number, step: number, action: string, n: number) {
  stroke.begin(i, step, action, () => {
    if (locked) return;
    locked = true;
    clickSound();
    if (practice === null) {
      position++;
      save();
    } else {
      practice = locate(n + 1).i === i && n + 1 < total ? n + 1 : null;
    }
    timer = window.setTimeout(() => {
      locked = false;
      get("moves").classList.remove("working");
      render();
    }, 180);
  });
}
get("moves").onclick = (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-idx]");
  if (b) move(Number(b.dataset.idx));
};
get("demo").onclick = () => {
  if (!locked) {
    scene?.demonstrate();
    get("feedback").textContent = lessons[locate(practice ?? position).i]!.tip;
  }
};
document.addEventListener("keydown", (e) => {
  if (
    controls.open ||
    dialog.open ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (locked) return;
  const k = Number(e.key);
  if (k >= 1 && k <= 4)
    (get("moves").children[k - 1] as HTMLElement | undefined)?.click();
});
render();
