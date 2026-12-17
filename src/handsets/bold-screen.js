import {box, spot, text, ramp} from '../screens.js'

export function berries(c,x,y,w,ink) {
  c.save()
  c.translate(x,y)
  c.scale(w/50,w/50)
  c.fillStyle=ink
  for(const [u,v] of [[3,0],[20,0],[1,13],[18,13],[35,7],[33,20],[15,26]]) {
    c.save()
    c.translate(u,v)
    c.fill(new Path2D('M2 0H10C17 0 16 9 8 9H0Z'))
    c.restore()
  }
  c.restore()
}

function signals(c) {
  box(c,ramp(c,0,0,0,79,'#191d2a','#182437b3','#020717b3'),0,-4,480,80,14)
  text(c,'10:08',231,38,30)
  text(c,'AM',282,38,11)
  text(c,'Wednesday, July 9',240,61,16)
  text(c,'3G',378,22,16)
  berries(c,391,10,18,'#ecf4ff')
  c.strokeStyle='#eee';c.lineWidth=1.3
  c.stroke(new Path2D('M419 23V10M414 10H424L419 16'))
  for(let i=0;i<5;i++) box(c,'#fff',432+8*i,20-3.1*i,5,4+i*3.1)
  box(c,'#ededed',13,11,39,12,2)
  for(let i=0;i<5;i++) box(c,'#708093',16+7*i,13,5,8)
  box(c,'#ddd',52,14,3,5)
  c.lineWidth=1.8
  c.stroke(new Path2D('M13 43H18L26 36V58L18 51H13Z M31 42Q36 47 31 52 M35 38Q44 47 35 56'))
  text(c,'3',84,52,17)
  box(c,'#ecc687',93,38,20,14,2)
  c.strokeStyle='#94633a'
  c.stroke(new Path2D('M94 39L103 46L112 39'))
  spot(c,'#b5201f',113,38,6);text(c,'✳',113,41,9)
  spot(c,'#327eaf',395,44,11)
  c.strokeStyle='#d4f3ff';c.lineWidth=1.2
  c.stroke(new Path2D('M391 39L400 48L395 52V36L400 40L391 49'))
  box(c,'#fff',429,35,36,17,6)
  text(c,'Wi Fi',447,48,13,'#101419','center',700)
}

function dock(c) {
  box(c,ramp(c,0,217,0,320,'#080d1300','#0b0f16e3','#020613'),0,210,480,110)
  text(c,'(3) Messages',240,216,20)
  c.save()
  c.translate(42,267)
  c.lineWidth=2.2
  for(let i=0;i<6;i++) {
    box(c,ramp(c,0,-36,0,36,'#01061599','#00000ce8'),-36,-35,72,71,9)
    if(!i) {
      c.shadowColor='#62aaff';c.shadowBlur=7
      box(c,'#d9efff',-36,-35,72,71,9)
      c.shadowBlur=0
      box(c,'#0b1428',-34,-33,68,67,7)
    }
    const shapes = [
      'M-24 -14H24V16H-24ZM-24 -14L0 4L24 -14M-24 16L-7 -2M24 16L7 -2',
      'M-17 -20H20V20H-17ZM-19 -16L5 -24V13L-19 21Z M10 -14H16M10 -4H16M10 6H16',
      'M-22 -18H22V22H-22ZM-22 -8H22M-13 -23V-14M11 -23V-14M-10 -8V22M0 -8V22M11 -8V22M-22 2H22M-22 12H22',
      'M-21 0H21M0 -23V23M-18 -11H18M-18 11H18',
      'M-3 -22H22V4H-3Z M-2 -7L5 -14L14 -4L18 -9L22 -4',
      'M0 -27L4 -18H-4Z M0 27L4 18H-4Z M-27 0L-18 4V-4Z M27 0L18 4V-4Z',
    ]
    c.strokeStyle=i===1?'#9cc9f0':'#e3e9f5'
    c.stroke(new Path2D(shapes[i]))
    if(!i) {spot(c,'#ff2828',16,-16,11);text(c,'✳',16,-10,17)}
    if(i===2) box(c,'#49b354',1,-6,9,11)
    if(i===3||i===5) {
      c.beginPath()
      c.arc(0,0,22,0,7)
      c.stroke()
      if(i===3) {
        c.beginPath();c.ellipse(0,0,11,22,0,0,7);c.stroke()
        c.strokeStyle='#f4c859';c.beginPath();c.ellipse(0,0,29,9,-.44,0,5.5);c.stroke()
        c.fillStyle='#f4c859';c.fill(new Path2D('M19 -16L10 -19L12 -10Z'))
      }else{
        text(c,'N',0,-9,9)
        c.fillStyle='#f15536';c.fill(new Path2D('M7 -15L-3 0L3 2Z'))
        c.fillStyle='#e0e6ec';c.fill(new Path2D('M-7 15L-3 0L3 2Z'))
      }
    }
    if(i===4){
      c.beginPath();c.arc(-8,8,16,-.18,4.87);c.stroke()
      c.beginPath();c.arc(-8,8,5,0,7);c.stroke()
      text(c,'♪',13,21,35,'#55bbf7')
    }
    c.translate(79.3,0)
  }
  c.restore()
}

export function standby(c) {
  c.scale(.5,1)
  box(c,ramp(c,0,0,60,320,'#1b2439','#386bb0','#1c395f','#000513'),0,0,480,320)
  for (let row=0;row<5;row++) for (let col=-1;col<9;col++) {
    box(c,'#bbcfff25',col*62+row*19,row*30+86,30,17,[1,9,9,1])
  }
  for(let i=0;i<2;i++){
    c.fillStyle=ramp(c,35,121,44,239,i?'#5ab0eecc':'#90c7f5ac','#00316088','#172644dc')
    c.fill(new Path2D(i?'M-5 128C148 118 300 296 490 147V320H-5Z':'M-10 162Q102 89 248 180Q395 247 490 140V320H-10Z'))
  }
  berries(c,287,104,88,'#e7edf7c0')
  for(const [x,y] of [[109,99],[443,174]]){
    const glow=c.createRadialGradient(x,y,0,x,y,20)
    glow.addColorStop(0,'#eafaff');glow.addColorStop(.18,'#89d3ff85');glow.addColorStop(1,'#81ccff00')
    spot(c,glow,x,y,20)
  }
  signals(c)
  dock(c)
}

export function mode(c,data) {
  c.scale(.5,1)
  box(c,ramp(c,0,0,25,320,'#254673','#172434','#080c17'),0,0,480,320)
  signals(c)
  if(data.number) {
    const phone=/^[0-9*#]+$/.test(data.number)
    box(c,'#fff',10,93,460,179,9)
    text(c, phone?'Phone':'Compose  •  Draft',26,125,21,'#28598f','left',600)
    box(c,'#ccd3df',24,139,427,1)
    const input=data.number.slice(-54)
    for(let i=0;i<3;i++) text(c,input.slice(18*i,18*i+18),26,176+i*39,24,'#17202a','left')
    text(c,'Delete',451,305,19,'white','right')
  } else {
    text(c,'♫',95,212,94,'#85c8fa')
    text(c,data.song,179,164,32,'white','left',600)
    text(c,data.playing?'Now playing':'Paused',179,209,21,'#c7ddfb','left')
    box(c,'#647385',34,266,412,6)
    box(c,'#92d9ff',34,266,412*data.progress,6)
  }
}
