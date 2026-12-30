import {burst} from "./burst.js"
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { V, light } from "./world.js";
const loader = new GLTFLoader(),
  vec = (x, y, z) => new V(x, y, z);
export async function models(world) {
  const [gun, arms, man, optic] = await Promise.all(
    ["rifle", "rigged", "tm_", "optic"].map(
      async (f) => (await loader.loadAsync("./" + f + ".glb")).scene,
    ),
  );
  const weapon=new T.Group(),mag=new T.Group(),socket=new T.Object3D()
  gun.updateMatrixWorld(true)
  const m=gun.getObjectByName("Object_7"),g=m.geometry.clone().applyMatrix4(m.matrixWorld)
  g.translate(0,-12.5,-19.4);g.rotateY(Math.PI);g.scale(.026,.026,.026)
  const ids=[[],[]],skin=g.attributes.skinIndex
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i),name=m.skeleton.bones[skin.getX(a)].name
    ids[+(/Clip|Bullets/.test(name))].push(a,g.index.getX(i+1),g.index.getX(i+2))
  }
  const pivot=vec(0,-.061,-.02)
  mag.position.copy(pivot);weapon.add(mag)
  m.material.roughness=.61;m.material.metalness=.13
  weapon.add(new T.Mesh(g.clone().setIndex(ids[0]),m.material))
  mag.add(new T.Mesh(g.setIndex(ids[1]).translate(0,.061,.02),m.material),socket)
  socket.position.set(-.044,-.054,.034)
  const spent=mag.clone();weapon.add(spent)
  const hold=socket.position.clone(),contact=new V(),baseQ=new T.Quaternion().setFromEuler(new T.Euler(.26,Math.PI-.51,.08))
  optic.scale.multiplyScalar(.00072)
  optic.position.set(0,.063,-.033)
  optic.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count===64)o.material=new T.MeshBasicMaterial({color:0x8acabf,transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide})})
  weapon.add(optic)
  const rail=new T.Mesh(new T.BoxGeometry(.036,.012,.116),new T.MeshStandardMaterial({color:0x252429,roughness:.64}));rail.position.set(0,.039,-.033);weapon.add(rail)
  const rig = new T.Group(),
    view = new T.Scene(),
    cam = new T.PerspectiveCamera(57, 1, 0.012, 10);
  light(view);
  const rim = new T.DirectionalLight(0xb3deff, 2.3);
  rim.position.set(-2, 3, -4);
  view.add(rim);
  view.add(rig);
  rig.add(weapon, arms);
  const display = weapon.clone();
  view.add(display);
  weapon.rotation.y = 0;
  const actor = new T.Group();
  world.add(actor);
  actor.add(man);
  let bounds = new T.Box3().setFromObject(man, true),
    center = bounds.getCenter(new V()),
    scale = 1.84 / (bounds.max.y - bounds.min.y);
  man.scale.multiplyScalar(scale);
  man.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  const enemyGun = weapon.clone();
  enemyGun.rotation.y = Math.PI;
  enemyGun.position.set(-0.13, 1.38, 0.38);
  actor.add(enemyGun);
  function orient(bone, end, dir) {
    let a = bone.getWorldPosition(new V()),
      b = end.getWorldPosition(new V()).sub(a).normalize();
    let q = new T.Quaternion()
      .setFromUnitVectors(b, dir.normalize())
      .multiply(bone.getWorldQuaternion(new T.Quaternion()));
    bone.quaternion.copy(
      bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q),
    );
  }
  let legs = [];
  for (let side of ["L", "R"]) {
    const find = (s) =>
      man.getObjectByProperty("name", s) ||
      man
        .getObjectsByProperty("isBone", true)
        .find(
          (o) =>
            o.name.startsWith(s + "_" + side + "_") &&
            !o.name.includes("TWIST"),
        );
    const upper = find("arm_upper"),
      lower = find("arm_lower"),
      hand = find("hand"),
      leg = find("leg_upper");
    if (upper && lower && hand) {
      orient(upper, lower, vec(side === "L" ? 1 : -1, -3, 2));
      orient(lower, hand, vec(side === "L" ? -3 : 1, 1, 4));
    }
    const knee = find("leg_lower"),
      ankle = find("ankle");
    if (leg && knee && ankle)
      legs.push({
        leg,
        knee,
        ankle,
        sign: side === "L" ? 1 : -1,
        rest: [leg, knee, ankle].map((o) => o.quaternion.clone()),
      });
  }
  man.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.frustumCulled = false;
    }
  });
  arms.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      o.material.color.set(0x343b3d);
      const g = o.geometry,
        ids = g.index.array,
        clean = [];
      for (let i = 0; i < ids.length; i += 3) {
        if (
          [0, 1, 2].every((k) => g.attributes.position.getZ(ids[i + k]) > 0.197)
        )
          clean.push(ids[i], ids[i + 1], ids[i + 2]);
      }
      g.setIndex(clean);
    }
  });
  const hands = [],
    grip = [];
  for (let side of ["L", "R"]) {
    const wrist = arms.getObjectByName("Hand" + side),
      elbow = arms.getObjectByName("Forearm" + side);
    if (!wrist || !elbow) throw Error("Arm rig names changed");
    const sign = side === "L" ? -1 : 1;
    for (let b of arms.getObjectsByProperty("isBone", true))
      if (
        /^(Index|Middle|Ring|Little)0[123]/.test(b.name) &&
        b.name.endsWith(side)
      ) {
        b.rotateX(side === "R" ? 0.56 : 0.49);
        if (side === "L") grip.push([b, b.quaternion.clone()]);
      }
    const pivot = new T.Group();
    rig.add(pivot);
    pivot.rotation.y = Math.PI + sign * 0.53;
    pivot.rotation.z = -sign * 0.39;
    pivot.rotation.x = side === "L" ? 0.57 : 0.19;
    pivot.updateMatrixWorld();
    arms.updateMatrixWorld();
    const initial = wrist.getWorldPosition(new V()),
      parent = elbow.parent;
    const correction = new T.Matrix4().makeTranslation(
      -initial.x,
      -initial.y,
      -initial.z,
    );
    correction.multiply(elbow.matrixWorld);
    pivot.add(elbow);
    correction.decompose(elbow.position, elbow.quaternion, elbow.scale);
    // Keep upper arm behind the first-person camera.
    const upper = parent;
    if (upper.isBone) upper.scale.setScalar(0.001);
    hands.push(pivot);
  }
  // Move the remaining shoulder geometry out of the view frustum.
  arms.children.filter((c) => !c.isMesh).forEach((c) => (c.position.z += 3));
  const muzzle=burst(rig,0,0,-.453),enemyBurst=burst(actor,-.13,1.38,.84)
  let phase = 0,
    previous = 0,
    air = 0;
  return {
    actor,
    view,
    cam,
    rig,
    display,
    update(t, p, e, menu) {
      display.visible = menu;
      rig.visible = !menu;
      if (menu) {
        let sc = Math.min(1, cam.aspect / 1.65);
        display.scale.setScalar(0.72 * sc);
        display.rotation.set(
          -0.18,
          1.45 + Math.sin(t * 0.38) * 0.055,
          0.23,
          "ZXY",
        );
        display.position.set(
          0.21 * cam.aspect,
          0.005 + Math.sin(t * 0.75) * 0.009,
          -0.94,
        );
        return;
      }
      muzzle(p.shot,t);enemyBurst(e.shot,t)
      enemyGun.position.z=.38-(e.flash>0?.04:0)
      actor.position.set(e.x, e.y, e.z);
      actor.rotation.set(-1.47 * (e.fall || 0), e.yaw, 0, "YXZ");
      for (const { leg, knee, ankle, sign, rest } of legs) {
        const swing = Math.sin(e.gait) * sign,
          bend = Math.max(0, Math.cos(e.gait) * sign),
          stride = e.walk;
        const side = e.side || 0;
        leg.quaternion.copy(rest[0]);
        knee.quaternion.copy(rest[1]);
        ankle.quaternion.copy(rest[2]);
        leg.rotateX(
          (swing * 0.52 * (1 - Math.abs(side)) + 0.27 * bend) * stride,
        );
        leg.rotateZ(side * swing * 0.45 * stride);
        knee.rotateX(-bend * stride * 0.78);
        ankle.rotateX((bend * 0.38 - swing * 0.19) * stride);
      }
      actor.position.y += 0.035 * e.walk * Math.cos(e.gait * 2);
      actor.rotation.x += 0.09 * e.walk;
      const a = p.ads,
        r = p.reload > 0 ? 1 - p.reload / 2.35 : 0,
        lift = T.MathUtils.smootherstep(r,0,.27)*(1-T.MathUtils.smootherstep(r,.755,1)),
        s = p.sprint;
      const delta = Math.min(0.1, t - previous);
      previous = t;
      air += (p.air - air) * (1 - Math.exp(-delta * 13));
      phase += p.stride;
      const bob = Math.sin(phase) * p.walk * (1 - a),
        bounce = (0.5 - 0.5 * Math.cos(phase * 2)) * p.walk * (1 - a);
      rig.position.set(
        0.132 * (1 - a) + 0.009 * bob - p.sway * 0.32*(1-a) - 0.055 * lift - 0.055 * s,
        -0.139 +
          0.044 * a -
          0.012 * bounce -
          0.065 * s +
          0.102 * lift -
          0.014 * air -
          0.002 * Math.sin(t * 2) * (1 - a),
        -0.39 + -0.016 * a + 0.035 * p.kick - 0.06 * lift,
      );
      rig.rotation.set(
        0.038 * (1 - a) - 0 * a + 0.085 * p.kick + 0.46 * lift - 0.22 * s,
        0.15 * (1 - a) + p.sway * (1 - a) + 0.25 * lift + 0.61 * s,
        0.027 * bob - 0.68 * lift + 0.27 * s,
        "YXZ",
      );
      const ease=(a,b)=>T.MathUtils.smootherstep(r,a,b)
      const change=ease(.015,.186)*(1-ease(.806,.985))
      const removal=ease(.204,.345),drop=ease(.289,.482)
      const reach=ease(.438,.645),seat=ease(.626,.755)
      const press=.008*Math.sin(Math.PI*ease(.737,.817))
      // Both magazines cross the lower edge before the grip transfers.
      spent.visible=r>0&&r<.48
      mag.visible=r===0||r>=.425
      spent.position.copy(pivot)
      spent.position.x-=.045*removal+.18*drop
      spent.position.y-=.147*removal+.39*drop
      spent.position.z+=.029*removal-.12*drop
      spent.rotation.set(.09*removal,-.22*drop,.28*drop)
      mag.position.copy(pivot)
      const low=1-reach,free=1-seat
      if(r>0){
        mag.position.x-=.245*low+.012*free
        mag.position.y-=.338*low+.154*free-press
        mag.position.z+=.072*low+.01*free
        mag.rotation.set(-.32*low+.065*free,.34*low,-.33*low-.04*free)
      }else mag.rotation.set(0,0,0)
      const held=spent.visible?spent:mag
      contact.copy(hold).applyQuaternion(held.quaternion).add(held.position)
      hands[0].position.set(-.038,-.081,-.164).lerp(contact,change)
      hands[0].position.x-=.077*Math.sin(Math.PI*change)
      hands[0].position.y-=.036*Math.sin(Math.PI*change)
      hands[1].position.set(.094,-.093,.122)
      hands[0].rotation.set(.57,Math.PI-.53,.39)
      hands[0].quaternion.slerp(baseQ.clone().premultiply(held.quaternion),change)
      const dip=ease(.24,.45)-ease(.49,.73),seatKick=ease(.704,.756)-ease(.756,.84)
      rig.rotation.z+=.085*dip-.028*seatKick
      rig.position.y+=.011*seatKick-.014*dip
      rig.rotation.x+=.055*dip+.027*seatKick
      const draw=p.draw*p.draw
      rig.position.y-=.28*draw+.026*p.land
      rig.position.z+=.08*draw
      rig.rotation.x+=-.75*draw+p.tilt*(1-a)
      rig.rotation.z+=-.38*draw-p.sway*1.5*(1-a)
      const loosen = 0.34*(ease(.018,.10)-ease(.145,.205)+ease(.797,.84)-ease(.907,.978));
      for (const [bone, rest] of grip) {
        bone.quaternion.copy(rest);
        bone.rotateX(-loosen);
      }
      hands[1].rotation.z = -0.39 + 0.00 * lift;
      hands[1].rotation.x = 0.19 - 0.00 * lift;
    },
  };
}
