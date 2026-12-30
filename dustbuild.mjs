const tri=[]
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
global.self=global; global.createImageBitmap=async()=>({width:1,height:1})
for(let name of ['dust']){
const b=fs.readFileSync('public/'+name+'.glb'),g=(await new GLTFLoader().parseAsync(b.buffer,'')).scene;g.updateMatrixWorld(true)
g.traverse(m=>{
if(m.isMesh){const v=m.geometry.attributes.position,a=[],t=new T.Vector3()
for(let i=0;i<v.count;i++)a.push(...m.localToWorld(t.fromBufferAttribute(v,i)).toArray())
const p=new T.Box3().setFromArray(a);console.log(m.name,v.count,[...p.min,...p.max].map(x=>+x.toFixed(4)))
for(const v of Array.from(m.geometry.index.array,i=>a.slice(3*i,3*i+3)).flat())tri.push(v)
}
if(m.isBone&&/Clip|flash|Parent|Hand/.test(m.name))console.log(m.name,m.getWorldPosition(new T.Vector3()).toArray())
})
}
fs.writeFileSync('dust-tri.tmp',new Uint8Array(new Float32Array(tri).buffer))
