import {dustSpawn,ratio} from "./scale.js"
import {reticle} from "./studio.js"
let training=false
import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow-condensed/latin-600.css";
import * as T from "three";
import { V, arena } from "./world.js";
import { models } from "./models.js";
import { damage, award, loadMag } from "./rules.js";
import { sound, preload, enable } from "./audio.js";
import {desert} from "./dust.js"
let won=false,serial=0,active=0;
const $ = (id) => document.getElementById(id),
  canvas = $("game"),
  scenes=[new T.Scene(),new T.Scene()],
  world=scenes[0],
  camera = new T.PerspectiveCamera(75, 1, 0.035, 180);
const renderer = new T.WebGLRenderer({ canvas, antialias: false });
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const defaults = {
  Forward: "KeyW",
  Back: "KeyS",
  Left: "KeyA",
  Right: "KeyD",
  Sprint: "ShiftLeft",
  Crouch: "ControlLeft",
  Jump: "Space",
  Reload: "KeyR",
};
let binds = { ...defaults },
  waiting = "",
  keys = new Set(),
  fire = false,
  aim = false,
  state = "menu",
  before = "play",
  score = [0, 0],
  round = 1,
  remaining = 60,
  delay = 0,
  p,
  e,
  model,
  solids,
  hit = 0,
  hurt = 0,
  time = 0,
  botLevel = 1;
const options = ["volume", "sens", "quality", "difficulty","ui"];
try {
  let data = JSON.parse(localStorage.crosswind);
  Object.assign(binds, data.binds);
  for (let id of options) if(data[id]!=null) $(id).value = data[id];
} catch {}
function save() {
  try {
    localStorage.crosswind = JSON.stringify({
      binds,
      ...Object.fromEntries(options.map((k) => [k, $(k).value])),
    });
  } catch {}
}
function resize() {
  const a = innerWidth / innerHeight;
  for (let c of [camera, model?.cam])
    if (c) {
      c.aspect = a;
      c.updateProjectionMatrix();
    }
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [.72,1,1.35,2][$("quality").selectedIndex]),
  );
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.needsUpdate = true;
}
window.onresize = () => {
  painted = false;
  resize();
};
for (let id of options)
  $(id).oninput = () => {
    save();
    painted = false;
    resize();
    if (id === "volume") enable($("volume").value);
  };
function bindings() {
  $("bindings").replaceChildren();
  for (let k in binds) {
    let b = document.createElement("button");
    b.innerHTML =
      k +
      "<em>" +
      (waiting === k
        ? "…"
        : binds[k]
            .replace("Key", "")
            .replace("Left", "")
            .replace("Control", "Ctrl")) +
      "</em>";
    b.onclick = () => {
      waiting = k;
      bindings();
    };
    $("bindings").append(b);
  }
}
$("settings").onclick = () => {
  bindings();
  $("prefs").showModal();
};
$("prefs").onclose = () => (waiting = "");
$("reset").onclick = () => {
  binds = { ...defaults };
  waiting = "";
  bindings();
  save();
};
function release() {
  keys.clear();
  fire = aim = false;
}
const levels = [...document.querySelectorAll("#levels button")];
function syncLevels() {
  levels.forEach((b, i) => {
    b.disabled = $("difficulty").disabled;
    b.setAttribute("aria-pressed", i === $("difficulty").selectedIndex);
  });
}
levels.forEach(
  (b, i) =>
    (b.onclick = () => {
      $("difficulty").selectedIndex = i;
      syncLevels();
      save();
    }),
);
syncLevels();
$("guide").onclick = () => {
  $("keys").replaceChildren();
  for (const [action, key] of Object.entries({
    ...binds,
    Fire: "Left mouse",
    Aim: "Right mouse",
    Pause: "Esc",
  })) {
    const row = document.createElement("div");
    row.textContent = action;
    const k = document.createElement("kbd");
    k.textContent = key.replace("Key", "");
    row.append(k);
    $("keys").append(row);
  }
  $("help").showModal();
};
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (let i = 0; i < 42; i++) {
    let particle = document.createElement("i");
    particle.style.cssText =
      "left:" +
      Math.random() * 100 +
      "%;animation-delay:-" +
      Math.random() * 20 +
      "s;animation-duration:" +
      (9 + Math.random() * 11) +
      "s";
    $("dust").append(particle);
  }
  document.addEventListener("pointermove", (ev) => {
    if (!$("menu").hidden)
      $("portrait").style.transform =
        "translate(" +
        (ev.clientX / innerWidth - 0.5) * 14 +
        "px," +
        (ev.clientY / innerHeight - 0.5) * 8 +
        "px)";
  });
}
function menu(paused = false, txt = "") {
  state = paused ? "paused" : "menu";
  release();
  document.exitPointerLock?.();
  $("menu").hidden = false;
  $("hud").hidden = true;
  $("practice").hidden=paused; if(!paused)training=false;
  $("leave").hidden = !paused;
  $("difficulty").disabled = paused;
  document.querySelectorAll(".mapChoice").forEach(b=>b.disabled=paused);
  syncLevels();
  $("start").textContent = paused ? "RESUME MATCH" : "START MATCH";
  $("note").textContent = txt;
}
function pause() {
  if (["play", "break"].includes(state)) {
    before = state;
    menu(true, "Round " + round + "  ·  " + score.join(" — "));
  }
}
let captureTime=0;
document.onpointerlockchange = () => {
  captureTime=performance.now();
  if (document.pointerLockElement !== canvas) pause();
};
window.onblur = pause;
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
$("leave").onclick = () => menu();
$("start").onclick = async () => {
  enable($("volume").value);
  try {
    await canvas.requestPointerLock();
  } catch {
    $("note").textContent =
      "Mouse capture unavailable. Open the game in its own browser tab.";
    return;
  }
  last = performance.now();
  acc = 0;
  if (state === "paused") state = before;
  else {
    round = 1;
    score = [0, 0];
    botLevel = $("difficulty").selectedIndex;
    spawn();
  }
  $("menu").hidden = true;
  $("hud").hidden = false;
};
function spawn() {
  won=false; marks.count = nextMark = 0;
  const base = {
    hp: 100,
    armor: 100,
    ammo: 30,
    reserve: 90,
    walk: 0,
    reload: 0,
    cool: 0,
    yaw: 0,
    step: 0,
  };
  p = {
    ...base,
    x: 8,
    z: 18,
    y: solids.stand(8, 18),
    floor: solids.stand(8, 18),
    sway: 0, tilt:0,sv:0,tv:0,draw:1,land:0,
    vy: 0,
    eye: 1.62,
    pitch: 0,
    ads: 0,
    sprint: 0,
    kick: 0,
    flash: 0,
    stride: 0,
    air: 0,
    vx: 0,
    vz: 0,
  };
  e = {
    ...base,
    x: -8,
    z: -18,
    y: solids.stand(-8, -18),
    gait: 0,
    flash: 0,
    brain: 0,
    seen: 0,
    target: [0, -12],
    dir: round % 2 ? 1 : -1,
  };
  if(active){
    p.x=training?dustSpawn.trainingX:dustSpawn.x;p.z=dustSpawn.playerZ;p.y=p.floor=solids.stand(p.x,p.z)
    e.x=dustSpawn.x;e.z=dustSpawn.botZ;e.y=solids.stand(e.x,e.z)
  }
  if(training){e.x=p.x;e.z=active?0:8;e.y=solids.stand(e.x,e.z)}
  e.floor=e.y;e.vy=0
  state = "play";
  remaining = 60;
  hurt = hit = 0;
  release();
  $("message").textContent = "";
}
function finish(w) {
  if (state !== "play") return;
  state = "break";
  delay=2.45;won=w===0;if(won){fire=false}else release();
  const over = !training&&award(score, w);
  $("message").textContent =
    w === null ? "TIME OUT · DRAW" : w === 0 ? "ROUND WON" : "ROUND LOST";
  if (over) $("message").textContent = w === 0 ? "VICTORY" : "DEFEAT";
}
function reload() {
  if (!p.draw && p.ammo < 30 && p.reserve && !p.reload) {
    p.reload = 2.35;
    sound("clip");
  }
}
window.onkeydown = (ev) => {
  if (waiting) {
    ev.preventDefault();
    if (ev.code !== "Escape") {
      let swap = Object.keys(binds).find((k) => binds[k] === ev.code);
      if (swap) binds[swap] = binds[waiting];
      binds[waiting] = ev.code;
      save();
    }
    waiting = "";
    bindings();
    return;
  }
  if (state !== "play"&&!wonBreak()) return;
  if (ev.code === "Escape") {
    pause();
    return;
  }
  if (Object.values(binds).includes(ev.code)) ev.preventDefault();
  keys.add(ev.code);
  if (ev.code === binds.Jump && !p.air && !ev.repeat) p.vy = 5.25;
  if (ev.code === binds.Reload) reload();
};
window.onkeyup = (ev) => keys.delete(ev.code);
canvas.oncontextmenu = (ev) => ev.preventDefault();
canvas.onmousedown = (ev) => {
  if (state === "play") {
    if (ev.button === 0) fire = true;
    if (ev.button === 2) aim = true;
  }
};
window.onmouseup = (ev) => {
  if (ev.button === 0) fire = false;
  if (ev.button === 2) aim = false;
};
const clamp = T.MathUtils.clamp;
window.onmousemove = (ev) => {
  if(performance.now()-captureTime<160 || (p?.draw>.6 && Math.hypot(ev.movementX,ev.movementY)>110))return;
  if (
    (state !== "play"&&!wonBreak()) ||
    document.pointerLockElement !== canvas ||
    Math.abs(ev.movementY) > 400 ||
    Math.abs(ev.movementX) > 600
  )
    return;
  const k = $("sens").value * 0.000055 * (1 - p.ads * 0.39);
  p.sv=clamp(p.sv+ev.movementX*k*3,-1.4,1.4)
  p.tv=clamp(p.tv+ev.movementY*k*2,-1,1)
  p.yaw -= ev.movementX * k;
  p.pitch = clamp(p.pitch - ev.movementY * k, -1.48, 1.48);
};
const ray = new T.Ray(),
  point = new V(),
  box = new T.Box3();
function wall() {
  return solids.wall(ray);
}
const zones = [
  ["head", 0, 1.68, 0.115, 0.16],
  ["chest", 0, 1.34, 0.235, 0.18],
  ["belly", 0, 1.035, 0.19, 0.125],
  ["arm", 0.296, 1.32, 0.074, 0.226],
  ["arm", -0.296, 1.32, 0.074, 0.226],
  ...[-0.115, 0.115].flatMap((x) => [
    ["leg", x, 0.524, 0.106, 0.39],
    ["foot", x, 0.067, 0.108, 0.067],
  ]),
];
function trace(target, base, scale, yaw) {
  let nearest = wall(),
    zone = null;
  ray.origin.sub(new V(target.x, base, target.z));
  ray.origin.applyAxisAngle(up, -yaw);
  ray.direction.applyAxisAngle(up, -yaw);
  for (let [name, x, y, w, h] of zones) {
    let d = name === "head" ? 0.135 : 0.17;
    box.min.set(x - w, (y - h) * scale, -d);
    box.max.set(x + w, (y + h) * scale, d);
    if (
      ray.intersectBox(box, point) &&
      point.distanceTo(ray.origin) < nearest
    ) {
      nearest = point.distanceTo(ray.origin);
      zone = name;
    }
  }
  if (zone) {
    damage(target, zone);
    if (target.hp === 0) finish(target === p ? 1 : 0);
  }
  return zone;
}
const up = new V(0, 1, 0);
function move(a,dx,dz,b,dt,crouch=false){
 if(b.hp>0&&Math.abs(a.y-b.y)<1.8 && Math.hypot(a.x+dx-b.x,a.z+dz-b.z)<.73){dx=dz=0}
 solids.step(a,dx,dz,dt,crouch)
 if(a.y< -5 || Math.abs(a.x)>32*(active?ratio:1) || Math.abs(a.z)>33*(active?ratio:1))finish(a===p?1:0)
}
const marks = new T.InstancedMesh(
  new T.IcosahedronGeometry(0.033, 1),
  new T.MeshBasicMaterial({ color: 0x211c16 }),
  64,
);
marks.frustumCulled = false;
marks.count = 0;
world.add(marks);
let nextMark = 0;
function shoot() {
  if (!p.ammo) {
    reload();
    return;
  }
  p.cool = 0.1;
  p.ammo--;
  p.flash = 0.045;p.shot=++serial;
  sound("fire");
  let spread =
    0.006*p.walk+0.024*p.air+0.007*Math.max(0,p.kick-.04);
  ray.origin.copy(camera.position);
  camera.getWorldDirection(ray.direction);
  ray.direction
    .add(
      new V(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5,
      ).multiplyScalar(spread),
    )
    .normalize();
  const distance = wall();
  const impact = Number.isFinite(distance)
    ? ray.at(distance - 0.01, new V())
    : null;
  const zone = trace(e, e.y, 1, e.yaw);
  if (!zone && impact) {
    marks.setMatrixAt(
      nextMark,
      new T.Matrix4().makeTranslation(impact.x, impact.y, impact.z),
    );
    marks.count = Math.min(64, marks.count + 1);
    marks.instanceMatrix.needsUpdate = true;
    nextMark = (nextMark + 1) % 64;
    sound("hit", 0, 0.29);
  }
  if (zone) {
    hit = 0.14;
    $("hit").style.color = zone === "head" ? "coral" : "white";
    sound("hit");
  }
  p.pitch = Math.min(1.48, p.pitch + 0.009);
  p.yaw += (Math.random() - 0.5) * 0.012;
  p.kick = Math.min(1, p.kick + 0.52);
}
function bot(dt) {
  let dx = p.x - e.x,
    dz = p.z - e.z,
    dist = Math.max(0.01, Math.hypot(dx, dz)),
    pan = clamp((dx * -Math.cos(p.yaw) + dz * Math.sin(p.yaw)) / dist, -1, 1);
  const source = new V(e.x, e.y + 1.48, e.z),
    goal = camera.position.clone();
  ray.set(source, goal.clone().sub(source).normalize());
  let visible = wall() > source.distanceTo(goal);
  e.flash -= dt;
  e.cool -= dt;
  e.brain -= dt;
  e.seen = visible ? e.seen + dt : 0;
  if (e.brain <= 0) {
    e.brain = 0.07;
    if (Math.random() < 0.17) e.dir *= -1;
    e.target = solids.route(e.x, e.z, p.x, p.z, e.y, p.floor);
  }
  let tx = e.target[0] - e.x,
    tz = e.target[1] - e.z;
  if (visible && dist < 12 && Math.abs(p.y - e.y) < 1.7) {
    tx = dz * e.dir;
    tz = -dx * e.dir;
  }
  let len = Math.hypot(tx, tz) || 1,
    speed = [1.8, 2.35, 3][botLevel] * (visible ? 0.62 : 1);
  e.yaw = Math.atan2(visible ? dx : tx, visible ? dz : tz);
  let ox = e.x,
    oz = e.z;
  move(e, (tx / len) * speed * dt, (tz / len) * speed * dt, p,dt);
  const travelled = Math.hypot(ox - e.x, oz - e.z);
  e.walk += ((travelled > 0.0001 ? speed / 3 : 0) - e.walk) * dt * 10;
  e.gait += travelled * (speed > 2 ? 3.65 : 4.45);
  e.side =
    ((e.x - ox) * Math.cos(e.yaw) - (e.z - oz) * Math.sin(e.yaw)) /
    (speed * dt);

  if (e.walk && time > e.step) {
    sound("step", pan, Math.min(1, 5 / dist));
    e.step = time + 0.37;
  }
  if (e.reload > 0) {
    e.reload -= dt;
    if (e.reload <= 0) {
      loadMag(e);
    }
    return;
  }
  if (
    e.ammo > 0 &&
    visible &&
    e.seen > [0.87, 0.52, 0.31][botLevel] &&
    e.cool <= 0
  ) {
    e.flash = 0.065;e.shot=++serial;
    e.cool = [0.39, 0.245, 0.16][botLevel];
    e.ammo--;
    if (!e.ammo && e.reserve) e.reload = 2.35;
    sound("fire", pan, Math.min(0.87, 7 / dist));
    const error = [1.5, 1.01, 0.73][botLevel] * (0.7 + 0.035 * dist);
    goal.y -= 0.38;
    goal.add(
      new V(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5,
      ).multiplyScalar(error * 2),
    );
    ray.set(source, goal.sub(source).normalize());
    if (trace(p, p.y, p.eye / 1.62, p.yaw)) hurt = 0.48;
  }
}
const wonBreak=()=>state==="break"&&won;
function tick(dt) {
  time += dt;
  if (state === "break") {
    if(!won)p.flash = 0;
    e.flash = 0;
    e.walk = 0;
    p.kick *= 0.9;
    if (e.hp === 0) e.fall = Math.min(1, (e.fall || 0) + dt * 2.35);
    if ((delay -= dt) <= 0) {
      if (Math.max(...score) >= 16)
        menu(
          false,
          (score[0] > score[1] ? "Victory" : "Defeat") +
            "  ·  " +
            score.join(" — "),
        );
      else {
        round++;
        spawn();
      }
      return;
    }
    if(!won)return;
  }
  if(state!=="play"&&!wonBreak())return
  if(!training&&state==="play")remaining-=dt;
  if (remaining <= 0) {
    remaining = 0;
    finish(null);
    return;
  }
  const key = (k) => +keys.has(binds[k]),
    side = key("Right") - key("Left"),
    front = key("Forward") - key("Back"),
    len = Math.hypot(side, front) || 1,
    crouch = key("Crouch");
  const sprint =
    key("Sprint") && front > 0 && !aim && !fire && !crouch && !p.reload;
  p.ads += (+(aim && !p.reload) - p.ads) * dt * 17;
  p.sprint += (+sprint - p.sprint) * dt * 12;
  let speed = (sprint ? 6.4 : crouch ? 1.95 : 4.1) * (1 - 0.42 * p.ads);
  let c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  p.vx += (((side * c - front * s) / len) * speed - p.vx) * dt * 18;
  p.vz += (((-front * c - side * s) / len) * speed - p.vz) * dt * 18;
  move(p,p.vx*dt,p.vz*dt,e,dt,crouch)
  p.land*=Math.exp(-dt*10)
  p.draw=Math.max(0,p.draw-dt*1.9)
  p.sv+=(-225*p.sway-24*p.sv)*dt;p.sway=clamp(p.sway+p.sv*dt,-.047,.047)
  p.tv+=(-225*p.tilt-24*p.tv)*dt;p.tilt=clamp(p.tilt+p.tv*dt,-.04,.04)
  p.eye += (1.62 - 0.52 * crouch - p.eye) * dt * 15;
  p.walk += ((Math.hypot(p.vx, p.vz) / 5) * (1 - p.air) - p.walk) * dt * 11;

  p.stride = p.walk * dt * 11;
  if (p.walk > 0.22 && time > p.step) {
    sound("step", 0, p.walk);
    p.step = time + (sprint ? 0.25 : 0.37);
  }
  camera.position.set(p.x, p.y + p.eye, p.z);
  camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
  p.cool -= dt;
  p.kick *= Math.exp(-dt * 9);
  p.flash -= dt;
  hurt = Math.max(0, hurt - dt);
  hit -= dt;
  if (p.reload) {
    const old = p.reload;
    p.reload = Math.max(0, old - dt);
    for (let t of [1.84, 0.68, 0.43])
      if (old > t && p.reload <= t) sound("clip");
    if (!p.reload) loadMag(p);
  } else if (state==="play" && fire && !p.draw && p.cool <= 0 && p.sprint < 0.28) shoot();
  if (state === "play"&&!training) bot(dt);
}
function hud() {
  $("own").textContent = score[0];
  $("other").textContent = score[1];
  $("round").textContent = (round > 30 ? "OT " : "ROUND ") + round;
  const t = Math.ceil(remaining);
  $("clock").textContent = training?"∞":
    Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  $("vitals").innerHTML =
    `<span>✚</span> ${p.hp} <small>HP</small> &nbsp; ${p.armor} <small>ARMOR</small><i style="--pct:${p.hp}%"></i>`;
  $("ammo").innerHTML =
    `${p.ammo} <small>/ ${p.reserve}</small><i style="--pct:${(100 * p.ammo) / 30}%"></i>`;
  $("info").textContent = p.reload
    ? "RELOADING"
    : !p.ammo
      ? p.reserve
        ? binds.Reload.replace("Key", "") + "   RELOAD"
        : "OUT OF AMMO"
      : p.sprint > 0.4
        ? "SPRINT"
        : "";
  $("hurt").style.opacity = hurt;
  $("hit").textContent = hit > 0 ? "×" : "";
  reticle(p);
}
let last = 0,
  acc = 0,
  painted = false;
function frame(ms) {
  let elapsed = Math.max(0, (ms - last) / 1000),
    dt = Math.min(0.2, elapsed);
  last = ms;
  acc += dt;
  if (!training && state === "play" && elapsed > dt) remaining -= elapsed - dt;
  const idle = state === "menu" || state === "paused";
  let stride = 0;
  while (acc >= 1 / 90) {
    if (p) p.stride = 0;
    tick(1 / 90);
    acc -= 1 / 90;
    stride += p?.stride || 0;
  }
  if (p) p.stride = stride;
  if (idle !== $("hud").hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if (idle) {
    requestAnimationFrame(frame);
    return;
  }
  if (idle) {
    camera.position.set(7, 3, 12);
    camera.lookAt(-2, 1, -6);
    model.actor.visible = false;
  } else {
    hud();
    model.actor.visible = !training || e.hp>0;
  }
  camera.fov = idle ? 54 : 75 - 24 * p.ads;
  camera.updateProjectionMatrix();
  model.update(time, p, e, idle);

  painted = idle;
  renderer.clear();
  renderer.render(scenes[active], camera);
  renderer.clearDepth();
  renderer.render(model.view, model.cam);
  requestAnimationFrame(frame);
}
try {
  const [rig,village,dust]=await Promise.all([models(world),arena(world),desert(scenes[1]),preload()])
  model=rig
  function selectMap(i){
    active=i;solids=[village,dust][i]
    scenes[i].add(model.actor,marks)
    document.querySelectorAll('.mapChoice').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    $("menu").classList.toggle("desert",!!i)
    $("mapName").textContent=i?"Dust2 Short":"Shoots"
    renderer.shadowMap.needsUpdate=true
    try{localStorage.cwMap=i}catch{}
  }
  document.querySelectorAll('.mapChoice').forEach((b,i)=>b.onclick=()=>selectMap(i))
  let saved=0;try{saved=+(localStorage.cwMap==='1')}catch{}
  selectMap(saved)
  resize();
  camera.position.set(8, 1.62, 18);
  model.actor.visible = false;
  frame(performance.now());
  $("status").textContent = "READY";
  $("practice").disabled=$("start").disabled = false;
  menu();
} catch (err) {
  console.error(err);
  $("note").textContent =
    "Loading failed. Check that all files are served together, then refresh.";
}

$("practice").onclick=()=>{training=true;$("start").click()}
let lastTone=0
document.addEventListener("pointerdown",()=>enable($("volume").value))
for(const type of ["pointerover","click","focusin"])document.addEventListener(type,ev=>{
 if(!ev.target.closest("button,select")||type!=="click"&&performance.now()-lastTone<72)return
 lastTone=performance.now()
 sound(type==="click"?"clip":"hit",0,$("ui").value*(type==="click"?.004:.0014))
})
