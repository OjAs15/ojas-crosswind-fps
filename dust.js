import {scale,ratio,origin} from "./scale.js"
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {MeshBVH} from 'three-mesh-bvh'
import {movement} from './physics.js'
import {navigation} from './navigation.js'
import {light} from './world.js'
export async function desert(s){
 const [{scene},buf]=await Promise.all([new GLTFLoader().loadAsync('./dust.glb'),fetch('./dustnav.bin').then(r=>r.arrayBuffer())])
 scene.scale.multiplyScalar(scale);scene.position.sub(new T.Vector3(...origin).multiplyScalar(scale))
 s.add(scene);scene.updateMatrixWorld(true)
 const all=[],v=new T.Vector3()
 scene.traverse(m=>{
 if(!m.isMesh)return
 m.castShadow=m.receiveShadow=true;m.material.side=T.DoubleSide;m.material.metalness=0;m.material.roughness=.85;m.material.color.setScalar(1.28)
 const g=m.geometry
 for(const i of g.index.array){v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld);all.push(v.x,v.y,v.z)}
 })
 const t=new Float32Array(all),bvh=new MeshBVH(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(t,3)))
 s.background=new T.Color(0x91c9ea);s.fog=new T.FogExp2(0xffdeb9,.019)
 s.add(new T.AmbientLight(0xffebcf,1.25));const sun=light(s);sun.position.set(-16,34,9);sun.castShadow=true;sun.intensity=2.3
 Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,far:100});sun.shadow.normalBias=.022;sun.shadow.mapSize.set(2048,2048)
 const nav=navigation(new Float32Array(buf));return {stand:(x,z,y)=>nav.stand(x/ratio,z/ratio,y),route:(x,z,X,Z,h,H)=>nav.route(x/ratio,z/ratio,X/ratio,Z/ratio,h,H).map(v=>v*ratio),step:await movement([[0,t]]),wall:ray=>bvh.raycastFirst(ray,T.DoubleSide)?.distance??Infinity}
}
