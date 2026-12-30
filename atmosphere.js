import * as T from 'three'
let seed=947
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const lattice=Float32Array.from({length:65536},rand)
function noise(x,y,n=256){
 const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b
 const at=(i,j)=>lattice[(i&(n-1))+256*(j&(n-1))]
 return (1-g)*(at(a,b)*(1-f)+at(a+1,b)*f)+g*(at(a,b+1)*(1-f)+at(a+1,b+1)*f)
}
export function surfaces(type){
 const N=512,A=N*N,h=new Float32Array(A),rgb=new Uint8Array(A*4),nor=rgb.slice(),rough=rgb.slice()
 for(let i=0;i<A;i++){
 const u=i%N/N,v=Math.floor(i/N)/N
 const patch=noise(u*8,v*8,8)*.6+noise(u*32,v*32,32)*.4
 const grain=noise(u*16,v*256+patch*6),r=rand()
 const edge=(v*9)%1
 const line=type===0?Math.min(1,edge*38,(1-edge)*38):1
 const level=type===0?grain*.24+patch*.32+line*.35+r*.09:type===1?.45+.31*Math.cos(u*100.531)+.16*patch+.08*r:patch*.72+r*.28
 h[i]=level
 let c=Math.min(255,255*(type===0?line*(.36+.6*grain+.35*patch):type===1?.57+.43*patch+.13*r:.29+.86*patch+.29*r))
 rgb.set([c,c,c,255],i*4);rough.set([255,Math.min(255,105+130*patch+r*33),255,255],i*4)
 }
 for(let i=0;i<A;i++){
 const x=(h[i]-h[(i+1)%A])*2,y=(h[i]-h[(i+N)%A])*2,k=127/Math.hypot(x,y,1)
 nor.set([128+x*k,128+y*k,128+k,255],4*i)
 }
 function tex(data){const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
 return new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,map:tex(rgb),normalMap:tex(nor),roughnessMap:tex(rough),metalness:type===1?.38:0,roughness:type===1?.7:1})
}
export function surround(scene){
 const g=new T.PlaneGeometry(160,160,130,130);g.rotateX(-Math.PI/2)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z)
 let h=0
 for(let j=1;j<32;j*=2)h+=(1-Math.abs(noise(x*j/22,z*j/22)*2-1))/j
 pos.setY(i,r<42?-8:(h*12-4)*Math.min(1,(r-42)/16))
 }
 g.computeVertexNormals()
 scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x354944})))
 const grass=new T.InstancedMesh(new T.ConeGeometry(.13,1,4),new T.MeshStandardMaterial({color:0x647143}),2700),obj=new T.Object3D()
 for(let i=0;i<grass.count;i++){const a=rand()*6.283,r=32+rand()*9;obj.position.set(Math.sin(a)*r,0,Math.cos(a)*r);obj.rotation.z=rand()-.5;obj.scale.y=.8+rand()*4;obj.updateMatrix();grass.setMatrixAt(i,obj.matrix)}
 scene.add(grass)
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1350},(_,i)=>i%3===1?rand()*8:rand()*54-27),3))
 const particles=new T.Points(dust,new T.PointsMaterial({color:0xffdfa0,transparent:true,opacity:.48,size:.023,depthWrite:false}))
 particles.onBeforeRender=()=>{particles.position.x=Math.sin(performance.now()*.00018)*2;particles.position.y=Math.sin(performance.now()*.00046)*.4}
 scene.add(particles)
}
export function clouds(){
 const a=new Uint8Array(512*512)
 for(let i=0;i<a.length;i++){
 let v=0
 for(let n=4;n<=256;n*=2)v+=noise(i%512*n/512,Math.floor(i/512)*n/512,n)*2/n
 a[i]=v*255
 }
 const t=new T.DataTexture(a,512,512,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
