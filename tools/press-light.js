import {dimReflections} from '../src/key-lighting.js'

// Low-angle comparisons use the real caps and stroke values. Leave
// lighting and the camera fixed in the first pair, then inspect the
// light guide from the opposite direction with the cap still depressed.
const controls={
  5300:['strip-clear','右软键',21,0],
  aura:['play','金属主键',29],
  7280:['dial-enter','中心确认',22,0],
  5700:['confirm','摇杆',21],
  ngage:['key:7','游戏键 7',20,0,[-35,39,2]],
  8800:['key:5','数字 5',23],
  '903sh':['exit','挂机键',22],
  n95:['key:5','数字 5',27],
  kg90:['key:5','数字 5',25],
  a1200:['clear','左通话键',21],
  w800i:['play','W 键',25,1,[-38,30,0]],
  w550i:['key:5','定位键 5',23,1,[-33,22,2]],
  k800i:['clear','右软键',24,1,[-24,-41,1]],
  t610:['prev','左软键',24,1,[-37,29,0]],
  7610:['key:5','定位键 5',30,1,[-28,39,-7]],
  3310:['play','Navi 键',25],
  v3:['play','确认键',23],
  v70:['key:5','数字 5',16],
  bold:['trackball','轨迹球',17],
  iphone:['home','Home 键',20],
}
export function inspectLitTravel(s,phone,view){
  const [id,label,field,open=1,angle=[-49,22,4]]=controls[s.id]
  const b=phone.buttons.get(id)
  if(!b||Math.abs(b.key.position.z)>.001)throw Error(s.id+' stroke '+id+' '+b?.key.position.z)
  const test={b,field}
  view(3,label+'   /   原位',open,angle,null,test)
  view(4,label+'   /   全压 '+(b.depth??.135).toFixed(3)+' mm',open,angle,null,test)
  const restore=s.backlight===false?null:dimReflections(phone.root)
  try{
    const pose=s.id==='w550i'?[16,-42,-8]:[26,-48,-6]
    view(5,label+'   /   '+(restore?'暗处按下':'反向按下'),open,pose,null,test)
  }finally{restore?.();b.key.position.z=0}
}
