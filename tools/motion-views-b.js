// Fixed optics for each row. The targets follow the receiving part,
// so a slider's shared half-travel or a folding phone's centring shift
// cannot be mistaken for a change in the clearance.
const rows={
  8800:{
    anchor:'Arte stop 1',centre:[7,-18.7,3.9],angle:[-26,-51,-7],width:37,
    stages:[[0,'下巴套筒 · 合拢'],[.5,'下巴套筒 · 滑开一半'],[.95,'末排出槽 · 滑开 95%']],
  },
  n95:{
    anchor:'N95 media strip',centre:[9,40,1.4],angle:[32,-57,-7],width:37,
    stages:[[0,'影音端 · 合拢'],[-.5,'影音端 · 滑开一半'],[-1,'影音键 · 完全露出']],
  },
  kg90:{
    anchor:'KG90 numeric key tray',centre:[7,-29,1.4],angle:[-39,-47,-4],width:34,
    stages:[[.01,'下沿 · 微开 1%'],[.65625,'下沿经过定位条 · 66%'],[1,'下沿 · 完全滑开']],
  },
  '903sh':{
    anchor:'903SH swivel bearing',centre:[11,1,0],angle:[-12,-59,-5],width:46,
    stages:[[1.5,'外翻 · 屏幕转向外侧'],[1.75,'外翻合盖 · 半程'],[1.998,'外翻合盖 · 接近止点']],
  },
  a1200:{
    anchor:'A1200 hinge cheek 1',centre:[3,-26.5,8.5],angle:[-18,-66,-4],width:32,
    stages:[[0,'透明盖与摇杆 · 合拢'],[.009,'透明盖 · 微开 1.4°'],[.07,'透明盖 · 打开 11.2°']],
  },
}

export function motionB(s,phone,view){
  if(!Object.hasOwn(rows,s.id))return false
  const row=rows[s.id]
  const parent=phone.root.getObjectByName(row.anchor).parent
  const base=s.id==='903sh'?parent.parent:parent
  for(const [i,[state,label]] of row.stages.entries()){
    const [x,y,z]=row.centre
    const detail={x,y,z,width:row.width,height:row.width,
      onPose(){
        detail.y=y+base.position.y
        detail.z=z+base.position.z
      }}
    view(3+i,s.model+'   /   '+label,state,row.angle,detail)
  }
  return true
}
