// Keep these rotations independent of the marketing-photo calibration.
// Each entry gives the physical centre, the mechanism position and the
// three framing widths for a full cluster and two oblique inspections.
const controls={
  5300:[0,-25.98,11.07,0,47,32,22],
  aura:[0,-32.071,2.26,1,48,33,21],
  7280:[22.414,1.915,9.6,0,41,30,24],
  5700:[0,-16.266,10.38,1,53,30,17],
  ngage:[-35.892,7.02,11.6,0,36,28,21],
  8800:[0,-13.097,8.04,0,46,32,19],
  '903sh':[0,-25.95,-6.691,1,48,32,25],
  n95:[0,-35.17,10.845,0,47,33,19],
  kg90:[0,-11.76,7.899,1,45,36,25],
  a1200:[0,-62.29,2.468,1,43,29,17],
  w550i:[0,-27.978,10.28,0,46,33,24],
  w800i:[0,-8.98,10,1,47,30,18],
  k800i:[0,-18.188,10.18,1,47,31,22],
  t610:[0,-9.48,9.76,1,42,26,16],
  7610:[0,-21.51,8.85,1,49,32,24],
  3310:[0,-3.64,10.621,1,43,30,24],
  v3:[0,-18.87,-8.326,1,39,31,26],
  v70:[0,-19.31,5.5,1,31,24,16],
  bold:[0,-8.065,8.98,1,41,23,15],
  iphone:[0,-46.28,5.48,1,32,22,17],
}
export function inspectNavigation(s,view){
  const [x,y,z,open,...sizes]=controls[s.id]
  for(const [i,pose] of [[0,0,0],[37,18,-11],[-22,-41,9]].entries()){
    const p={x,y,z,width:sizes[i],height:sizes[i]*.85}
    if(s.id==='v70'&&i===1)Object.assign(p,{y:-16.61,z:9.14})
    if(s.id==='v70'&&i===2)Object.assign(p,{y:-23.44,z:1.91})
    const name=['主控区','键圈与壳面','中心键近景'][i]
    view(i+3,s.model+'   /   '+name,open,pose,p)
  }
}
