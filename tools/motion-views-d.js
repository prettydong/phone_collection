// Keep the same lens and direction along each mechanical sequence.
// The camera follows only the fixed receiver's centring translation.
const views={
  v3:{
    receiver:root=>root.getObjectByName('Flip').parent,
    centre:[17.6,-2.46,.83],width:31,angle:[-19,-57,2],
    frames:[[.012,'轴端 · 微开 2°'],[.5,'轴端 · 半开'],[1,'轴端 · 展开']],
  },
  v70:{
    receiver:root=>root.getObjectByName('Moving sleeve').parent.parent,
    centre:[-11.14,-10.52,4.12],width:40,angle:[-26,51,1],
    frames:[[.014,'转轴 · 刚离开止点'],[.5,'转轴 · 旋开 90°'],[.986,'转轴 · 接近全开']],
  },
  '3310':{
    receiver:root=>root.getObjectByName('3310 ivory insert').parent,
    centre:[-7,24.6,-9.97],width:34,angle:[5,97,3],
    frames:[[.90,'后盖 · 抬起'],[.84,'电池 · 触点分离'],[.69,'电池 · 退出机身']],
  },
  bold:{
    receiver:root=>root,centre:[18.23,-16.34,7.24],width:29,angle:[-42,-24,5],
    frames:[[1,'返回与删除 · 原位'],[1,'返回键 · 按下'],[1,'删除键 · 按下']],
  },
}
const rocker=[
  ['静音与音量 · 固定展示',33,40,[0,0,0]],
  ['静音槽 · 固定展示',42.65,14,[22,13,2]],
  ['音量摇杆 · 固定展示',26.89,26,[-26,-16,0]],
]

export function motionD(s,phone,view){
  if(s.id==='iphone'){
    for(const [i,[label,y,width,angle]] of rocker.entries())
      view(i+3,s.model+'   /   '+label,1,angle,
        {x:-30.48,y,z:0,yaw:Math.PI/2,roll:Math.PI/2,width,height:width})
    return true
  }
  if(!Object.hasOwn(views,s.id))return false
  const {receiver,centre,width,angle,frames}=views[s.id]
  const base=receiver(phone.root)
  const keys=s.id==='bold'?['back-key','clear'].map(k=>phone.buttons.get(k)):[]
  const rest=keys.map(b=>b.material?.color.clone())
  const reset=()=>keys.forEach((b,i)=>{
    b.key.position.z=0
    if(b.material)b.material.color.copy(rest[i])
  })
  try{
    for(const [i,[open,label]] of frames.entries()){
      const [x,y,z]=centre
      const detail={width,height:width,onPose(){
        detail.x=x+base.position.x
        detail.y=y+base.position.y
        detail.z=z+base.position.z
        reset()
        const held=keys[i-1]
        if(held){
          held.key.position.z=-held.depth
          held.material?.color.multiplyScalar(1-held.depth*1.4)
        }
      }}
      view(i+3,s.model+'   /   '+label,open,angle,detail)
    }
    return true
  }finally{reset()}
}
