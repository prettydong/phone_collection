// Each camera keeps a single framing for the entire stroke. The K800i
// glass is still mostly hidden halfway through the mechanical travel.
const moving = {
  w800i:{label:'镜片与拨钮',center:[3.4,11.6,-9.4],width:46.2,angle:[-9,14,1],middle:.5},
  k800i:{label:'镜头滑盖',center:[-.5,15.1,-9.6],width:45,angle:[-12,-16,1],middle:.70},
}
const fixed = {
  t610:{label:'后盖释放标',views:[
    [0,21,-9.18,42,[0,0,0]],
    [0,14.2,-9.18,22,[-38,25,-5]],
    [0,13.41,-9.33,14,[22,-37,3]],
  ]},
  '7610':{label:'后盖卡扣',views:[
    [0,-41.9,-9.15,31,[0,0,0]],
    [0,-44.7,-9.15,19,[-32,29,-4]],
    [0,-44.7,-9.15,14,[24,-39,4]],
  ]},
}

export function motionC(s,phone,view){
  const action=moving[s.id], detail=fixed[s.id]
  if(!action&&!detail)return false
  if(action){
    const {center:[x,y,z],width,angle,middle}=action
    for(const [i,travel]of [0,middle,1].entries()){
      const label=['闭合','行程 '+Math.round(middle*100)+'%','打开'][i]
      view(3+i,s.model+'  /  '+action.label+' · '+label,1-travel,angle,
        {x,y,z,width,height:width,yaw:Math.PI})
    }
  }else{
    for(const [i,[x,y,z,width,angle]]of detail.views.entries()){
      const label=['正视','斜视','近看'][i]
      view(3+i,s.model+'  /  '+detail.label+'（固定件）· '+label,1,angle,
        {x,y,z,width,height:width,yaw:Math.PI})
    }
  }
  return true
}
