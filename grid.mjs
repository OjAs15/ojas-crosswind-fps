import {scale,ratio,origin} from "./scale.js"
import  {MeshBVH} from 'three-mesh-bvh'
import fs from 'node:fs'
import * as T from 'three'
let t=new Float32Array(fs.readFileSync('dust-tri.tmp').buffer).map((v,i)=>(v-origin[i%3])*scale)
const b=new ArrayBuffer(t.byteLength+8);new Uint32Array(b)[1]=t.length;new Float32Array(b,8).set(t)
const bvh=new MeshBVH(new T.BufferGeometry().setAttribute("position",new T.BufferAttribute(t,3))),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),grid=new Float32Array(301*301).fill(-99),s=new T.Sphere(new T.Vector3(),.32)
for(let i=0;i<grid.length;i++){
 const x=(i%301-150)/5*ratio,z=(Math.floor(i/301)-150)/5*ratio;ray.origin.set(x,15,z)
 for(const hit of bvh.raycast(ray,T.DoubleSide).sort((a,b)=>b.distance-a.distance)){
 const y=hit.point.y
 if(y>5*ratio||Math.abs(hit.face.normal.y)<.65||[.53,1,1.55].some(h=>{s.center.set(x,y+h,z);return bvh.intersectsSphere(s)}))continue
 grid[i]=y;break
 }
}
fs.writeFileSync('public/dustnav.bin',new Uint8Array(grid.buffer))
