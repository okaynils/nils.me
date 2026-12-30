import * as T from "three";
import { tile, material } from "./terrain.js";
import {
  History,
  createElement,
  MapPin,
  Map as Atlas,
  ChartNoAxesColumn,
  Sun,
  Moon,
  Share2,
  CircleHelp,
  Plus,
  Minus,
  House,
  Hand,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  X,
  Anchor,
  Trees,
  Mountain,
  Flag,
  Waves,
  Shuffle,
  Castle,
  Route,
} from "lucide";
const $ = (id) => document.getElementById(id),
  canvas = $("scene"),
  rad = Math.PI / 180,
  clamp = (v, min, max) => Math.max(min, Math.min(max, v));
function icon(id, shape) {
  let b = $(id);
  (b.querySelector("i") || b).replaceChildren(createElement(shape));
  if (b.title) b.setAttribute("aria-label", b.title);
}
for (let [id, s] of Object.entries({
  history: History,
  places: MapPin,
  map: Atlas,
  stats: ChartNoAxesColumn,
  light: Moon,
  share: Share2,
  help: CircleHelp,
  plus: Plus,
  minus: Minus,
  home: House,
  pan: Hand,
  play: Play,
  prev: ChevronLeft,
  next: ChevronRight,
  close: X,
}))
  icon(id, s);
let timer;
function toast(msg) {
  $("toast").hidden = false;
  $("toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 3000);
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(48, 1, 0.15, 600);
let render;
try {
  render = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
} catch {
  $("load").innerText =
    "3D requires WebGL 2. Enable hardware acceleration and reload.";
  throw Error("WebGL unavailable");
}
let current, first;
try {
  [current, first] = await Promise.all(
    ["world", "first"].map((id) =>
      fetch("./" + id + ".json").then((r) => {
        if (!r.ok) throw Error("Snapshot unavailable");
        return r.json();
      }),
    ),
  );
} catch (e) {
  $("load").innerText = "Could not load this snapshot. Reload to try again.";
  throw e;
}
let meta = current;
function date(m) {
  return new Date(m.date.slice(0, 10) + "T12:00:00").toLocaleDateString(
    "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  );
}
function swap() {
  let target = meta === current ? first : current;
  close();
  if (!target.tiles[key(x, z)])
    return toast("This area was unexplored on " + date(target));
  for (let [k, m] of meshes)
    if (meta.tiles[k] !== target.tiles[k]) {
      scene.remove(m);
      m.geometry.dispose();
      meshes.delete(k);
    }
  meta = target;
  targetKey = "";
  queue = [];
  failed.clear();
  dirty = true;
  $("era").hidden = meta === current;
  $("era").textContent = date(meta) + " · Earlier snapshot";
  $("history").classList.toggle("active", meta === first);
  toast(date(meta) + " · Day " + meta.days);
}
$("history").onclick = swap;
const places = [
  ["The Harbor", Anchor, 142, 155, 70, 82, 162, 29],
  ["The Lighthouse", Castle, 147, 132, 78, 46, 145, 23],
  ["The Orchard", Trees, 10, 258, 66, 58, -30, 42],
  ["World Spawn", Flag, -52, 25, 64, 78, 45, 48],
  ["Frozen Summit", Mountain, ...meta.peak, 85, -108, 36],
  ["Northern Shores", Waves, 90, -813, 76, 96, -36, 40],
  ["Eastern Trail", Route, 2570, 100, 77, 98, 55, 44],
];
let index = 0,
  x,
  z,
  y,
  dist,
  angle,
  pitch,
  night = false,
  spin = false,
  pan = false,
  dirty = true,
  autoHeight = false;
let meshes = new Map(),
  pending = new Set(),
  failed = new Set(),
  queue = [],
  targetKey = "",
  last = 0;
const key = (a, b) =>
  [Math.floor(a / 64) * 64, Math.floor(b / 64) * 64].join(",");
function height(a, b) {
  return meshes.get(key(a, b))?.userData.heights[
    (Math.floor(a) & 63) * 64 + (Math.floor(b) & 63)
  ];
}
async function pump() {
  while (queue.length && pending.size < 5) {
    let k = queue.shift();
    if (meshes.has(k) || pending.has(k) || failed.has(k)) continue;
    pending.add(k);
    (async () => {
      try {
        let id = meta.tiles[k];
        const response = await fetch("./tiles/" + id + ".bin");
        if (!response.ok) throw Error("Tile unavailable");
        let raw = new Uint8Array(
          await new Response(
            response.body.pipeThrough(new DecompressionStream("gzip")),
          ).arrayBuffer(),
        );
        if (id !== meta.tiles[k]) {
          targetKey = "";
          dirty = true;
          return;
        }
        let mesh = tile(raw, ...k.split(",").map(Number));
        meshes.set(k, mesh);
        scene.add(mesh);
        dirty = true;
        if (k === key(x, z)) $("load").hidden = true;
      } catch (e) {
        failed.add(k);
        $("load").hidden = true;
        toast("Could not load terrain. Reload to retry.");
        console.error(e);
      } finally {
        pending.delete(k);
        pump();
      }
    })();
  }
}
function stream() {
  let a = Math.round(x / 16) * 16,
    b = Math.round(z / 16) * 16,
    r = Math.ceil(dist / 20) * 20;
  let sig = [a, b, r].join();
  if (sig === targetKey) return;
  targetKey = sig;
  let radius = (material.uniforms.range.value = 145 + r * 0.85);
  let range = (k) => {
    let [u, v] = k.split(",").map(Number);
    return Math.hypot(u + 32 - x, v + 32 - z);
  };
  for (let [k, m] of meshes)
    if (range(k) > radius + 90) {
      scene.remove(m);
      m.geometry.dispose();
      meshes.delete(k);
    }
  queue = Object.keys(meta.tiles)
    .filter((k) => range(k) < radius + 44 && !meshes.has(k))
    .sort((a, b) => range(a) - range(b));
  pump();
}
function close() {
  $("panel").hidden = true;
  for (let id of ["places", "map", "stats", "help"])
    $(id).classList.remove("active");
}
function stop() {
  spin = false;
  icon("play", Play);
  $("play").classList.remove("active");
}
function go(i) {
  close();
  stop();
  index = (i + places.length) % places.length;
  let p = places[index];
  [, , x, z, y, dist, angle, pitch] = p;
  autoHeight = false;
  dirty = true;
}
function jump(a, b) {
  if (!meta.tiles[key(a, b)] || height(a, b) === 0)
    return toast("Outside explored terrain");
  close();
  stop();
  x = a;
  z = b;
  y = height(a, b) || 69;
  dist = 85;
  pitch = 50;
  autoHeight = true;
  dirty = true;
}
function lighting() {
  icon("light", night ? Sun : Moon);
  material.uniforms.night.value = +night;
  let c = night ? 0x172344 : 0xc2e2fa;
  render.setClearColor(c);
  material.uniforms.fog.value.set(
    (c >> 16) / 255,
    ((c >> 8) & 255) / 255,
    (c & 255) / 255,
  );
  dirty = true;
}
go(0);
let hash = location.hash.slice(1).split(",").map(Number);
if (
  hash.length >= 7 &&
  hash.every(Number.isFinite) &&
  meta.tiles[key(...hash)] &&
  hash[2] >= 1 &&
  hash[2] <= 140
) {
  [x, z, y, dist, angle, pitch, night] = hash;
  night = !!night;
  if (hash[7] === 1) swap();
}
lighting();
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  render.setPixelRatio(
    Math.min(devicePixelRatio, innerWidth < 760 ? 1.6 : 1.75),
  );
  render.setSize(innerWidth, innerHeight, false);
  dirty = true;
}
resize();
window.onresize = resize;
let label = "";
function draw(t) {
  requestAnimationFrame(draw);
  if (spin) {
    angle += Math.min(64, t - last) * 0.006;
    dirty = true;
  }
  last = t;
  if (!dirty) return;
  dirty = false;
  dist = clamp(dist, 5, 142);
  pitch = clamp(pitch, 9, 89);
  angle %= 360;
  stream();
  let h = height(x, z);
  if (autoHeight && h) {
    y += (h - y) * 0.16;
    if (Math.abs(h - y) > 0.05) dirty = true;
    else y = h;
  }
  let a = angle * rad,
    p = pitch * rad;
  let cx = x + Math.sin(a) * dist * Math.cos(p),
    cz = z + Math.cos(a) * dist * Math.cos(p);
  camera.position.set(
    cx,
    Math.max(y + dist * Math.sin(p), (height(cx, cz) || 0) + 1.7),
    cz,
  );
  camera.lookAt(x, y, z);
  render.render(scene, camera);
  $("needle").style.transform = "rotate(" + angle + "deg)";
  let place = places.find((p) => Math.hypot(x - p[2], z - p[3]) < 16);
  let name = place?.[0] || "Overworld";
  if (label !== name) {
    label = name;
    $("name").textContent = name;
    icon("marker", place?.[1] || MapPin);
  }
  $("coords").textContent =
    "X " + Math.round(x) + "  Y " + Math.round(y) + "  Z " + Math.round(z);
}
requestAnimationFrame(draw);
function move(dx, dz) {
  let a = angle * rad,
    s = (dist / innerHeight) * 0.95;
  let u = x + s * (dx * Math.cos(a) + dz * Math.sin(a)),
    v = z + s * (-dx * Math.sin(a) + dz * Math.cos(a));
  if (meta.tiles[key(u, v)] && height(u, v) !== 0) {
    x = u;
    z = v;
    autoHeight = true;
    dirty = true;
  }
}
let fingers = new Map();
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  close();
  stop();
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
};
canvas.onlostpointercapture =
  canvas.onpointercancel =
  canvas.onpointerup =
    (e) => fingers.delete(e.pointerId);
canvas.onpointermove = (e) => {
  let old = fingers.get(e.pointerId);
  if (!old) return;
  let dx = e.clientX - old.clientX,
    dy = e.clientY - old.clientY;
  fingers.set(e.pointerId, e);
  if (fingers.size === 2) {
    let other = [...fingers.values()].find((v) => v !== e);
    let len = (v) =>
      Math.max(
        1,
        Math.hypot(v.clientX - other.clientX, v.clientY - other.clientY),
      );
    dist *= len(old) / len(e);
    move(-dx / 2, -dy / 2);
  } else if (pan || e.buttons === 2 || e.shiftKey) move(-dx, -dy);
  else {
    angle -= dx * 0.32;
    pitch += dy * 0.28;
  }
  dirty = true;
};
canvas.onwheel = (e) => {
  e.preventDefault();
  dist *= Math.exp(clamp(e.deltaY, -200, 200) * 0.0016);
  dirty = true;
};
function panel(id, title, html) {
  if ($(id).classList.contains("active")) return close();
  close();
  $(id).classList.add("active");
  $("title").textContent = title;
  $("body").innerHTML = html;
  $("panel").classList.toggle("wide", id === "map");
  $("panel").hidden = false;
  $("panel").scrollTop = 0;
}
$("close").onclick = close;
$("places").onclick = () => {
  panel("places", "Places", "");
  for (let [i, p] of [...places, ["Surprise me", Shuffle]].entries()) {
    let b = document.createElement("button");
    b.innerHTML =
      "<span>" +
      p[0] +
      (p[2] != null ? "<small>X " + p[2] + " · Z " + p[3] + "</small>" : "") +
      "</span>";
    b.prepend(createElement(p[1]));
    b.append(createElement(ChevronRight));
    b.onclick = () => {
      if (i < places.length) go(i);
      else {
        let keys = Object.keys(meta.tiles),
          [a, b] = keys[Math.floor(Math.random() * keys.length)]
            .split(",")
            .map(Number);
        jump(a + 32, b + 32);
      }
    };
    $("body").append(b);
  }
};
$("spot").onclick = () => $("places").click();
$("map").onclick = () => {
  let [a, b, c, d] = meta.bounds;
  panel(
    "map",
    "World map",
    '<div id="atlas"><img id="overview" src="' +
      (meta === first ? "early" : "atlas") +
      '.png" alt="Explored terrain"><span id="dot"></span></div><p>Tap explored land or water to fly there. North is up.</p>',
  );
  $("dot").style.cssText =
    "left:" +
    ((x - a) * 100) / (c - a) +
    "%;top:" +
    ((z - b) * 100) / (d - b) +
    "%";
  $("overview").onclick = (e) => {
    let im = e.target,
      r = im.getBoundingClientRect(),
      u = e.offsetX / r.width,
      v = e.offsetY / r.height;
    let ctx = document.createElement("canvas").getContext("2d");
    ctx.drawImage(
      im,
      -Math.floor(u * im.naturalWidth),
      -Math.floor(v * im.naturalHeight),
    );
    if (!ctx.getImageData(0, 0, 1, 1).data[3])
      return toast("Outside explored terrain");
    jump(Math.floor(a + u * (c - a)), Math.floor(b + v * (d - b)));
  };
};
$("stats").onclick = () => {
  let c = meta.counts;
  panel(
    "stats",
    "World stats",
    "<p>Overworld · " +
      date(meta) +
      " · " +
      meta.date.slice(11).replace("-", ":") +
      "</p>" +
      Object.entries({
        "In-game days": meta.days,
        "Chunks mapped": meta.chunks,
        "Mapped area": ((meta.chunks * 256) / 1e6).toFixed(2) + " km²",
        "Non-air blocks": c.slice(1).reduce((a, b) => a + b),
        "Diamond ore": c[56],
        Torches: c[50],
        Rails: c[66] + c[27],
        "Snow layers": c[78],
        "Highest surface": "Y " + meta.peak[2],
      })
        .map(
          ([k, v]) =>
            '<div class="row">' +
            k +
            "<b>" +
            v.toLocaleString("en-US") +
            "</b></div>",
        )
        .join("") +
      "<p>Counts include underground blocks, across all generated chunks.</p>",
  );
};
$("help").onclick = () =>
  panel(
    "help",
    "Explore the world",
    "<p>Drag to orbit. Pinch or scroll to zoom. Drag with two fingers or the right mouse button to move. The hand button also switches to panning.</p><p>Try the clock button at the Orchard. It switches between " +
      date(first) +
      " and " +
      date(current) +
      " without moving your camera.</p><p>Use the compass to face north, the house to return to the harbor, or the arrow keys to move. Share copies the exact camera view.</p><p>A read-only snapshot of Nils’ Minecraft Beta 1.7.3 Overworld. Original textures and simplified block shapes. Unexplored areas are blank.</p><p>Independent fan project. Not affiliated with Mojang or Microsoft.</p>",
  );
$("light").onclick = () => {
  night = !night;
  lighting();
};
$("home").onclick = () => go(0);
$("prev").onclick = () => go(index - 1);
$("next").onclick = () => go(index + 1);
$("pan").onclick = () => {
  pan = !pan;
  $("pan").classList.toggle("active", pan);
  toast(pan ? "Drag to move" : "Drag to orbit");
};
$("north").onclick = () => {
  stop();
  angle = 0;
  dirty = true;
};
$("plus").onclick = () => {
  dist /= 1.32;
  dirty = true;
};
$("minus").onclick = () => {
  dist *= 1.32;
  dirty = true;
};
$("play").onclick = () => {
  if (spin) return stop();
  spin = true;
  icon("play", Pause);
  $("play").classList.add("active");
};
$("share").onclick = async () => {
  let url =
    location.href.split("#")[0] +
    "#" +
    [x, z, y, dist, angle, pitch, +night, +(meta === first)]
      .map((n) => +n.toFixed(2))
      .join(",");
  try {
    if (navigator.share && innerWidth < 760)
      await navigator.share({ url, title: "Forever World" });
    else {
      await navigator.clipboard.writeText(url);
      toast("View link copied");
    }
  } catch (e) {
    if (e.name !== "AbortError") prompt("Copy this view", url);
  }
};
window.onkeydown = (e) => {
  if (e.key === "Escape") close();
  let delta = {
    ArrowLeft: [-45, 0],
    ArrowRight: [45, 0],
    ArrowUp: [0, -45],
    ArrowDown: [0, 45],
  }[e.key];
  if (delta) {
    e.preventDefault();
    move(...delta);
  }
};
