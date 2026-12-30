import * as T from 'three'
function sprite(hot){
 const c=document.createElement('canvas');c.width=c.height=128
 const a=c.getContext('2d'),g=a.createRadialGradient(64,64,0,64,64,64)
 for(const [d,color] of hot?[[0,'#fff'],[.12,'#fffacb'],[.29,'#ffb23bdb'],[.6,'#ff621734'],[1,'#ff430000']]:[[0,'#ccc9bf75'],[1,'#a8b2b500']])g.addColorStop(d,color)
 a.fillStyle=g;a.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const hot=sprite(true),smoke=sprite(false)
export function burst(parent,x,y,z){
 const root=new T.Group();root.position.set(x,y,z);parent.add(root)
 const lamp=new T.PointLight(0xff9b47,0,1.6);root.add(lamp)
 const pool=Array.from({length:46},(_,i)=>{
 const haze=i%5===4,mat=new T.SpriteMaterial({map:haze?smoke:hot,blending:haze?T.NormalBlending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const o=new T.Sprite(mat);root.add(o);o.visible=false
 return {o,haze,v:new T.Vector3(),life:0,max:1}
 })
 let cursor=0,last=0,fire=0
 return (shot,t)=>{
 const dt=Math.min(.08,t-last);last=t
 if(shot&&shot!==fire){
 fire=shot;lamp.intensity=1.45
 for(let i=0;i<15;i++){
 const p=pool[cursor++%pool.length],a=Math.random()*6.28,r=.5+Math.random()*1.4
 p.o.position.set(0,0,-.025);p.o.material.rotation=a
 p.life=p.max=p.haze?.29+Math.random()*.13:i<4?.045:.065+Math.random()*.06
 p.width=p.haze?.085:i===0?.23:i<4?.062:.009
 p.v.set(Math.cos(a)*r,Math.sin(a)*r,-Math.random()*1.9)
 if(p.haze)p.v.multiplyScalar(.12).y=.35
 p.o.visible=true
 }
 }else lamp.intensity*=Math.exp(-dt*65)
 for(const p of pool)if(p.o.visible){
 const f=p.life/p.max,w=p.width*(p.haze?3-2*f:f)
 p.o.scale.set(w,w*(p.haze||p.width>.1?1:3.5),1);p.o.material.opacity=f*(p.haze?.47:1)
 p.o.position.addScaledVector(p.v,dt);p.v.y-=dt*.8
 p.life-=dt;if(f<=0)p.o.visible=false
 }
 }
}
