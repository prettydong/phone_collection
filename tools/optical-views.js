// Three orbits about the rear optic (or the exposed rear assembly on
// the three models without a camera). Spans are in handset coordinates.
const optics={
  5300:['back',32,22,16,{x:10.61,y:36.396,z:-10.38,open:0}],
  aura:['jack',39,26,19,{y:7.44,open:1}],
  7280:['jack',29,18,13,{y:7.3,open:1}],
  5700:['adapter',46,38,31,{yaw:0,pitch:0,open:.5}],
  ngage:['adapter',92,84,70],
  8800:['jack',39,27,23],
  '903sh':['jack',57,45,33],
  n95:['adapter',54,42,36],
  kg90:['jack',48,34,29],
  a1200:['jack',35,30,24],
  w550i:['jack',47,35,27,{x:4.74,y:18.44}],
  w800i:['jack',54,44,39],
  k800i:['jack',52,43,38],
  t610:['jack',45,37,29],
  7610:['jack',45,34,30],
  3310:['adapter',71,61,54],
  v3:['adapter',46,32,25,{pitch:0,yaw:0}],
  v70:['adapter',59,51,38,{open:1}],
  bold:['adapter',46,37,31],
  iphone:['back',35,18,13,{x:22.87,y:47.36,z:-5.81,open:1}]
}
export function inspectOptics(s,phone,view){
  const [key,...shots]=optics[s.id]
  const base=key==='back'?{yaw:Math.PI}:s.views[key]
  if(s.id==='n95')phone.action('shutter')
  const title=({ngage:'背盖',3310:'电池仓',v70:'天线与转轴'})[s.id]||'相机'
  for(const [i,angle] of [[0,0,0],[-23,31,0],[28,-39,7]].entries()){
    const p={...base,...shots[3],width:shots[i],height:shots[i]*.84}
    const side=['正视','低角度','反向斜视'][i]
    view(i+3,s.model+'   /   '+title+' · '+side,p.open??s.states[0].value,angle,p)
  }
}
