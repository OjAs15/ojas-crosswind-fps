import {test} from 'node:test'
import assert from 'node:assert/strict'
import {desert} from './dust.js'
import {dustSpawn as d} from './scale.js'
import * as T from 'three'
import fs from 'node:fs'
test("Dust geometry, line of sight and bot movement",async()=>{
 global.ProgressEvent=class {};global.self=global;global.createImageBitmap=async()=>({width:1,height:1})
 const read=global.fetch
 global.fetch=async u=>{
 const url=typeof u==='string'?u:u.url
 if(url.startsWith('blob:'))return read(u)
 return new Response(fs.readFileSync('public/'+url.split('/').pop()))
 }
 global.Request=class {constructor(url){this.url=url}};const scene=new T.Scene()
 const nav=await desert(scene)
 for(const [z,end] of [[d.playerZ,d.botZ],[d.botZ,d.playerZ]]){
 const a={x:d.x,z,y:nav.stand(d.x,z)}
 assert.ok(a.y>0)
 let target
 for(let i=0;i<1800;i++){
 if(i%7===0)target=nav.route(a.x,a.z,d.x,end,a.y,nav.stand(d.x,end))
 const dx=target[0]-a.x,dz=target[1]-a.z,k=.026/(Math.hypot(dx,dz)||1)
 nav.step(a,dx*k,dz*k,1/90)
 if(Math.hypot(d.x-a.x,end-a.z)<.5)break
 }
 assert.ok(Math.hypot(d.x-a.x,end-a.z)<.5,JSON.stringify(a))
 }
 const eye=new T.Vector3(d.trainingX,nav.stand(d.trainingX,d.playerZ)+1.62,d.playerZ),to=new T.Vector3(d.trainingX,nav.stand(d.trainingX,0)+1.68,0)
 assert.ok(nav.wall(new T.Ray(eye,to.clone().sub(eye).normalize()))>eye.distanceTo(to))
})
