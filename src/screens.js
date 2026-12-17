import { walkman as walkmanMark } from './handsets/w800i-keys.js'

// Original, locally drawn period themes. Coordinates use a 240 x 320
// design grid, rasterized once at each handset's physical pixel count.
const font = 'Arial, "PingFang SC", "Microsoft YaHei", sans-serif'

function text(c, value, x, y, size, color='#fff', align='center', weight=500) {
  c.fillStyle = color
  c.font = weight+' '+size+'px '+font
  c.textAlign = align
  c.fillText(value, x, y)
}
function ramp(c, x, y, x2, y2, ...stops) {
  const g = c.createLinearGradient(x,y,x2,y2)
  stops.forEach((col,i)=>g.addColorStop(i / (stops.length - 1),col))
  return g
}
function box(c, color, x, y, w, h, r=0) {
  c.fillStyle=color
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fill()
}
function spot(c,color,x,y,r) {
  c.fillStyle=color
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  c.fill()
}
function status(c, color='#fff') {
  c.fillStyle=c.strokeStyle=color
  c.lineWidth=2
  c.stroke(new Path2D('M11 21V7M6 7H16L11 14Z'))
  for (let i=0;i<5;i++) c.fillRect(16+i*4.4,20-i*3,3.4,3+i*3)
  c.strokeRect(203,9,26,12)
  c.fillRect(230,12,3,6)
  for (let i=0;i<4;i++) c.fillRect(205+i*5.8,11,4.7,8)
}
function bottom(c, left, right, color='#fff', center='') {
  text(c,left,9,311,17,color,'left',600)
  text(c,right,231,311,17,color,'right',600)
  text(c,center,120,311,18,color,'center',600)
}

function dialClock(c,x,y,r,ink) {
  c.save()
  c.translate(x,y)
  c.scale(r/30,r/30)
  spot(c,ramp(c,0,-29,0,30,'#fcffff','#496383','#b8d7f0'),0,0,30)
  spot(c,'#254160',0,0,27)
  spot(c,ramp(c,-14,-23,10,21,'#b0d7ef','#fbfdff','#d4e4f8'),0,0,25.5)
  for(let i=0;i<12;i++){
    box(c,ink,-1,-24,2,i%3===0 ? 5 : 3)
    c.rotate(Math.PI/6)
  }
  c.strokeStyle=ink
  c.lineWidth=2.4
  c.stroke(new Path2D('M-11 -8L0 0L15 -14'))
  c.strokeStyle='#b9242c'
  c.lineWidth=1.2
  c.stroke(new Path2D('M0 0L4 19'))
  spot(c,ink,0,0,2.6)
  c.restore()
}

function icon(c, i, x, y, size) {
  const colors = ['#d29c29','#30749c','#159588','#b84c25','#276abb','#8664a2']
  c.save()
  c.translate(x-size/2,y-size/2)
  c.scale(size/32,size/32)
  box(c,'#16233265',1,2,31,30,5)
  box(c,ramp(c,5,1,26,30,'#effdff',colors[i],'#1e2c4c'),0,0,30,29,5)
  switch(i) {
    case 0:
      box(c,'#fcf1cd',3,7,24,16,1)
      c.strokeStyle='#ac741f'; c.lineWidth=1.6
      c.stroke(new Path2D('M3 7L15 17L27 7M4 23L11 14M26 23L19 14'))
      break
    case 1:
      box(c,'#eee',6,4,18,22,2)
      spot(c,'#305885',15,11,4)
      box(c,'#305885',9,16,12,7,3)
      break
    case 2:
      spot(c,'#071e45',15,15,11)
      spot(c,'#65b8ff',15,15,8)
      spot(c,'#e6fbff',17,12,3)
      break
    case 3:
      box(c,'#fff',4,5,22,20,1)
      box(c,'#e63e21',4,5,22,5)
      text(c,'27',15,23,14,'#263753','center',700)
      break
    case 4:
      c.fillStyle='#effaff'
      c.fill(new Path2D('M9 8L23 4V21H20V10L12 12V23H9Z'))
      spot(c,'#fff',8,22,4)
      spot(c,'#fff',19,20,4)
      break
    default:
      spot(c,'#95e2ff',15,15,11)
      c.fillStyle='#276860'
      c.fill(new Path2D('M7 9L16 5L20 9L15 11L19 15L24 14L18 25L13 18L8 15Z'))
  }
  box(c,'#ffffff2a',1,1,28,11,4)
  c.restore()
}

function symbian(c, red) {
  const ink=red?'#321b25':'#fff'
  if (red) {
    box(c,ramp(c,0,10,40,320,'#fff','#f6dfdd','#fcf3ec','#cf8e8e'),0,0,240,320)
    for (const [x,y,r,col] of [[41,170,97,'#ff5258'],[227,224,98,'#bc011a'],[133,213,71,'#eb101e'],[99,250,47,'#991426'],[36,295,53,'#e13332']]) {
      const g=c.createRadialGradient(x-r*.45,y-r*.66,3,x,y,r)
      g.addColorStop(0,'#fff8')
      g.addColorStop(.55,col+'46')
      g.addColorStop(.93,col+'de')
      g.addColorStop(1,col+'86')
      spot(c,g,x,y,r)
    }
    text(c,'10:08',25,40,29,ink,'left',700)
  } else {
    box(c,ramp(c,0,10,204,310,'#142058','#443c94','#95358b','#160745'),0,0,240,320)
    c.globalCompositeOperation='screen'
    for(let i=0;i<68;i++) {
      c.strokeStyle=i%13===0?'#ffe3ea85':'#dd78f729'
      c.lineWidth=i%13===0 ? 1.3 : 2
      c.beginPath()
      c.moveTo(-5,135+i*2.71)
      c.bezierCurveTo(74,251+i*.83,156,255-i*.91,253,38+i*2.2)
      c.stroke()
    }
    c.globalCompositeOperation='source-over'
    dialClock(c,50,32,28,'#302542')
  }
  c.fillStyle=ink
  for(let i=0;i<7;i++) for(const side of [-1,1]){
    const w=5+i
    c.fillRect(side<0 ? 5 : 235-w,45-i*5,w,4)
  }
  text(c,'3G',11,12,10,ink)
  box(c,ink,224,5,10,7,1)
  text(c,'中国移动',109,23,16,ink,'left',600)
  text(c,'2007/05/27',109,45,15,ink,'left')
  box(c,red?'#fff6':'#12194864',0,61,240,42)
  for(let i=0;i<6;i++) icon(c,i,22+i*39,83,31)
  box(c,red?'#fff8':'#20184f6b',0,105,240,57)
  icon(c,3,17,120,19)
  icon(c,4,17,147,19)
  text(c,'今天无日历项',34,126,16,ink,'left')
  text(c,'音乐播放器',34,153,16,ink,'left')
  box(c,red?'#fff6':'#130c295c',0,289,240,31)
  bottom(c,'信息','通讯录',ink)
}

function razr(c) {
  const blue='#213874'
  box(c,ramp(c,0,0,204,300,'#faf9fc','#96c5e6','#e7effd','#6975ad'),0,0,240,320)
  for(let i=0;i<44;i++) {
    c.strokeStyle=i%3 ? '#abd7fc96' : '#fff8'
    c.lineWidth=2.4
    c.beginPath()
    c.moveTo(262,65+i*1.46)
    c.bezierCurveTo(39,78+i*.22,148,253-i*.41,-10,233+i*1.6)
    c.stroke()
  }
  box(c,ramp(c,0,0,0,30,'#80c8fa','#144b97','#558bd4'),0,0,240,30)
  status(c)
  text(c,'GPRS   ♫',125,21,16,'#fff')
  text(c,'中国移动',120,58,19,blue,'center',700)
  const buttons=[[49,113],[49,185],[17,149],[81,149]]
  buttons.forEach(([x,y],i)=>icon(c,[1,0,3,5][i],x,y,30))
  spot(c,blue,49,149,14)
  text(c,'≡',49,156,21)
  dialClock(c,192,239,34,blue)
  text(c,'10/08/04',11,277,19,blue,'left',600)
  box(c,ramp(c,0,286,0,318,'#efffff','#acc8f9','#6994d7'),0,286,240,34)
  bottom(c,'电话簿','信息',blue,'≡')
}

function walkman(c) {
  box(c,ramp(c,54,0,47,320,'#af3504','#ff6210','#fdb214','#e14b06'),0,0,240,320)
  for(let i=0;i<28;i++) {
    c.strokeStyle=i%9===0 ? '#ffffffae' : '#fff37343'
    c.lineWidth=i%9===0 ? 1.7 : 2.7
    c.beginPath()
    c.moveTo(-8,203+i*2.65)
    c.bezierCurveTo(55,192-i*3,168,283-i*1.3,245,76+i*.82)
    c.stroke()
  }
  status(c)
  text(c,'中国移动',120,54,19)
  const logo = walkmanMark('#fff')
  c.drawImage(logo.image,54,105,132,67)
  logo.dispose()
  text(c,'WALKMAN',120,200,15,'#fff','center',700)
  text(c,'10:08',226,273,42,'#fff','right')
  box(c,ramp(c,0,285,0,320,'#8137064d','#471907bd'),0,285,240,35)
  bottom(c,'通话','菜单')
}

function chocolate(c) {
  box(c,ramp(c,80,0,141,300,'#303138','#070913','#0f0d13','#210711'),0,0,240,320)
  // Red lacquer ribbons over a charcoal field.
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=0;i<90;i++) {
    c.strokeStyle=i%17===0 ? '#ff5959aa' : '#ea071422'
    c.lineWidth=i%17===0 ? 1.1 : 2.2
    c.beginPath()
    c.moveTo(247,42+i*1.52)
    c.bezierCurveTo(135,196-i*1.32,42,122+i*2.15,-12,249-i*.73)
    c.stroke()
  }
  c.restore()
  status(c)
  text(c,'中国移动',119,22,16)
  text(c,'10:08',15,244,43,'#fff','left')
  text(c,'2006.04.17',18,269,17,'#d7d8dc','left')
  box(c,'#6a6569',0,285,240,1.5)
  bottom(c,'功能表','电话本')
}

const themes = {
  '5700': c => symbian(c,true), n95:c=>symbian(c,false), v3:razr, w800i:walkman, kg90:chocolate,
}
export function standby(c, id) {
  themes[id](c)
}

function camera(c) {
  box(c,ramp(c,0,0,70,320,'#10121d','#292636','#080911'),0,0,240,320)
  box(c,'#000',0,41,240,225)
  c.strokeStyle = '#abc4cb'
  c.lineWidth = 2
  c.stroke(new Path2D('M82 133V118H97 M143 118H158V133M82 175V190H97M143 190H158V175'))
  spot(c,'#cdd3cd',120,154,2)
  text(c,'相机',12,28,18,'#fff','left')
  text(c,'2M',224,28,16,'#fff','right')
  bottom(c,'选项','退出')
}

export function mode(c, spec, {state,number='',song,progress=0,playing=false}) {
  const landscape = spec.id==='n95' && state===-1
  if (spec.id==='5700' && state===.5) return camera(c)
  const width = landscape ? 320 : 240, height = landscape ? 240 : 320
  if (landscape) {
    c.translate(240,0)
    c.rotate(Math.PI/2)
  }
  // The canvas stays in its native orientation as the N95 turns on its side.
  const tint = {n95:'#713693', v3:'#1755a9', kg90:'#9d0827', w800i:'#e66304', '5700':'#ab0831'}[spec.id] ?? spec.accent
  box(c,ramp(c,0,-55,0,height,tint,'#171623','#0a0810'),0,0,width,height)
  if (!landscape) status(c)
  if (number && !landscape) {
    text(c,'输入号码',120,70,18)
    text(c,number.slice(-12),120,166,number.length>9?26:35)
    bottom(c,'选项','清除')
    return
  }
  const y = landscape?27:59
  const label = spec.id==='w800i' ? 'WALKMAN' : '音乐播放器'
  text(c,label,width/2,y,18,'#fff','center',600)
  const x = landscape ? 14 : 61
  const cover = ramp(c,x,y+14,x+94,y+119,'#f8e8d7',tint,'#120f22')
  box(c,cover,x,y+14,118,110,4)
  for (let i=0;i<9;i++) {
    c.strokeStyle='#fef2e650'
    c.lineWidth=1.5
    c.beginPath()
    c.arc(x+63,y+69,i*5+5,0,7)
    c.stroke()
  }
  text(c,'♫',x+60,y+91,63)
  const tx = landscape?224:120, ty = landscape ? 88 : 215
  text(c,song,tx,ty,22,'#fff','center',600)
  text(c,spec.series,tx,ty+22,15,'#d9d6eb')
  box(c,'#ffffff50',20,height-66,width-40,4)
  box(c,'#ffffff',20,height-66,(width-40)*progress,4)
  text(c,playing?'正在播放':'已暂停',width/2,height-36,15)
  text(c,'选项',10,height-10,16,'#fff','left')
  text(c,playing?'暂停':'播放',width/2,height-10,17)
  text(c,'返回',width-10,height-10,16,'#fff','right')
}

export { text, box, ramp, spot, status, bottom, dialClock, icon }
