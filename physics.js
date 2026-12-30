import R from '@dimforge/rapier3d-compat'
export async function movement(groups){
 await R.init()
 const world=new R.World({x:0,y:-14,z:0})
 for(const [k,t] of groups){
 if(k>=15&&![26,27,30,44,46,47,48,49,50,51,52,53,54,55,56].includes(k))continue
 const idx=Uint32Array.from({length:t.length/3},(_,i)=>i)
 world.createCollider(R.ColliderDesc.trimesh(t,idx))
 }
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const capsule=world.createCollider(R.ColliderDesc.capsule(.59,.28),body)
 const cc=world.createCharacterController(.012)
 cc.enableAutostep(.38,.12,false)
 cc.enableSnapToGround(.24)
 cc.setMaxSlopeClimbAngle(.85)
 world.step()
 return (a,dx,dz,dt,crouch=false)=>{
 const h=crouch?.61:.87
 capsule.setHalfHeight(h-.28)
 body.setTranslation({x:a.x,y:a.y+h,z:a.z},true)
 world.propagateModifiedBodyPositionsToColliders()
 const v=(a.vy||0)-14*dt
 cc.computeColliderMovement(capsule,{x:dx,y:v*dt,z:dz},undefined,undefined,c=>c.handle!==capsule.handle)
 const d=cc.computedMovement()
 a.x+=d.x;a.z+=d.z;a.y+=d.y
 const ground=cc.computedGrounded()&&v<=0
 if(ground&&v< -3)a.land=Math.min(1,-v/8)
 a.air=+!ground;a.vy=ground||v>0&&d.y<.001?0:v
 if(ground)a.floor=a.y
 }
}
