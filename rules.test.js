import test from "node:test";
import assert from "node:assert/strict";
import { award, loadMag, damage } from "./rules.js";
test("regulation and overtime", () => {
  const s = [0, 0];
  for (let n = 0; n < 30; n++) assert.equal(award(s, n % 2), false);
  assert.equal(award(s, null), false);
  assert.deepEqual(s, [15, 15]);
  assert.equal(award(s, 1), true);
});
test("early win", () => assert.equal(award([15, 0], 0), true));
test("damage and armor", () => {
  const losses = ["head", "chest", "belly", "arm", "leg", "foot"].map((z) => {
    let a = { hp: 100, armor: 100 };
    damage(a, z);
    return 100 - a.hp;
  });
  assert.deepEqual(losses, [100, 30, 27, 26, 21, 14]);
});
test("reload cannot manufacture ammo", () => {
  let g = { ammo: 9, reserve: 13 };
  loadMag(g);
  assert.deepEqual(g, { ammo: 22, reserve: 0 });
  g.reserve = 90;
  loadMag(g);
  assert.deepEqual(g, { ammo: 30, reserve: 82 });
});
import { navigation } from "./navigation.js";
import fs from "node:fs";
test("ground route across the supplied village", () => {
  const nav = navigation(
    new Float32Array(fs.readFileSync("public/nav.bin").buffer),
  );
  let x = -8,
    z = -18;
  for (let n = 0; n < 600 && (x !== 8 || z !== 18); n++) {
    const [a, b] = nav.route(x, z, 8, 18);
    assert.ok(nav.stand(a, b) > -1);
    x = a;
    z = b;
  }
  assert.deepEqual([x, z], [8, 18]);
});
test("bridge and lower lane have distinct walkable heights", () => {
  const nav = navigation(
    ...["nav", "upper"].map(
      (n) => new Float32Array(fs.readFileSync("public/" + n + ".bin").buffer),
    ),
  );
  assert.ok(nav.stand(3, 9, 0) < 0.2);
  assert.ok(nav.stand(3, 9, 3) > 3);
  let h = 0;
  for (let i = 90; i >= 45; i--) {
    let y = nav.stand(3, i / 5, h);
    assert.ok(Math.abs(h - y) < 0.43);
    h = y;
  }
  assert.ok(h > 3);
});
import {serializeConfig,deserializeConfig} from './config.js'
test('profile round trip and future keys',()=>{
 const a=deserializeConfig('0;P;l;88;h;0;xx;9;S;c;#11ccff')
 assert.equal(a.P.l,24);assert.equal(a.P.h,false)
 assert.deepEqual(deserializeConfig(serializeConfig(a)),a)
 assert.equal(serializeConfig(deserializeConfig('0')),'0')
 for(const s of ['5;P;l;4','0;P;d;7','0;P;l','0;P;c;bad','0;P;o;NaN'])assert.throws(()=>deserializeConfig(s))
})
test("Dust2 Short spawn route connects in both directions",()=>{
 const nav=navigation(new Float32Array(fs.readFileSync("public/dustnav.bin").buffer))
 for(const [start,end] of [[10,-12],[-12,10]]){
 let x=13,z=start
 for(let i=0;i<100&&(x!==13||z!==end);i++){
 const [a,b]=nav.route(x,z,13,end,nav.stand(x,z),nav.stand(13,end))
 assert.ok(nav.stand(a,b)>0&&Math.hypot(a-x,b-z)<1.1)
 x=a;z=b
 }
 assert.deepEqual([x,z],[13,end])
 }
})
