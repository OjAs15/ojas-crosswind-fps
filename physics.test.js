import {region} from './terrain.js'
import {movement} from './physics.js'
import fs from 'node:fs'
let {groups}=region(fs.readFileSync('public/village.bin').buffer)
let step=await movement(groups)
import test from "node:test";import assert from "node:assert/strict";
test("walk off the upper deck and land on the lower lane",()=>{for(let x=-4;x<=0;x+=1){
 let p={x,z:9,y:3.28}
 for(let i=0;i<320;i++)step(p,0,-.044,1/90)
 assert.ok(p.z<0 && p.y<.4 && p.y>-.2 && !p.air)
}
})
