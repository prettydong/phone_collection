// Three views of the *same* joint. Camera spans are in the millimetre
// coordinates used by the model. Angles rotate around the local preset.
const fixtures={
  aura:['top',31,23,17],
  5300:['top',49,29,37],
  7280:['top',39,32,23],
  5700:['top',54,53,48],
  ngage:['top',45,41,32],
  8800:['top',30,25,36],
  '903sh':['adapter',67,61,67],
  n95:['adapter',42,36,35],
  kg90:['top',29,34,34],
  a1200:['top',24,18,21],
  w550i:['top',42,45,35],
  w800i:['top',43,36,26],
  k800i:['top',47,39,30],
  t610:['top',46,40,32],
  7610:['top',53,44,35],
  3310:['top',47,39,33],
  v3:['top',30,21,17],
  v70:['top',38,32,26],
  bold:['top',42,37,28],
  iphone:['top',67,54,35],
}
const angles={
  '903sh':[[-15,-36],[0,0],[-5,34]],
  n95:[[0,0],[17,-26],[-24,29]],
  kg90:[[0,0],[19,20],[-20,-38]],
  a1200:[[0,0],[24,-31],[-31,29]],
  5300:[[1,0],[8,6],[-18,-14]],
}
const hinges={5700:9,w550i:16,kg90:13,ngage:12}

export function inspectConnector(spec,phone,view){
  const id=spec.id
  const [part,...spans]=fixtures[id]
  for(let i=0;i<3;i++){
    const key=id==='5300'?['top','jack','adapter'][i]:part
    const span=spans[i],base=spec.views[key]
    const descriptor={...base,inspection:key,width:span,height:span*.87}
    if(id==='5300'&&i===1)Object.assign(descriptor,{y:36.3,z:-3.22})
    if(id==='5300'&&i===2)Object.assign(descriptor,{x:-29,y:46,z:-3.22})
    const open=id==='903sh'?[1,1.25,1.5][i]:(base.open??spec.states[0].value)
    const [x,y]=(angles[id]||[[0,0],[25,-24],[-29,29]])[i]
    let label=['正面','左侧斜视','右侧斜视'][i]
    if(id==='903sh')label=['掀开','横向转动','横屏'][i]
    if(id==='n95'||hinges[id])label=['闭合','打开途中','完全打开'][i]
    if(id==='5300')label=['机顶','2.5 mm','AD-50 接合'][i]
    view(3+i,spec.model+'   /   '+label,open,[x,y,0],descriptor)
  }
}

export function setJointPose(id,phone,i){
  if(id==='n95'){
    if(i===1)phone.action('shutter')
    phone.tick(i===1?Math.LN2/14.3:1)
  }else{
    if(hinges[id])phone.focus(i?'top':'',i===1?Math.LN2/hinges[id]:1)
    phone.tick?.(2)
  }
}
