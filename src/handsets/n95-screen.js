import { box, text as caption, ramp, spot } from '../screens.js'

// S60 active standby, redrawn on the native 240 × 320 grid.
export function standby(c, photo=false) {
  const ink = '#0a254d'
  const paint = (d, color) => {
    c.fillStyle = color
    c.fill(new Path2D(d), 'evenodd')
  }
  const grad = (y, bottom, ...stops) => {
    const g = c.createLinearGradient(0, y, 0, bottom)
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color))
    return g
  }
  const text = (value, x, y, size, color = ink, weight = 400) => {
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px Arial, "PingFang SC", sans-serif'
    c.fillText(value, x, y)
  }
  c.fillStyle = grad(0, 320, '#9dcdf9', '#c3e1ff', '#eefaff', '#c0e3ff')
  c.fillRect(0, 0, 240, 320)
  paint('M0 0H125L154 65L83 178L0 205Z', '#f3fbff55')
  paint('M0 92L79 76L240 66V108L0 167Z', '#edf9ff76')
  paint('M0 171L240 116L219 185L240 259L117 311L0 276Z', '#f6fcff88')
  paint('M0 275L181 320H0Z', grad(275, 320, '#81baf8', '#538aee'))
  paint('M240 255L79 320H240Z', grad(255, 320, '#c4e5ff8c', '#4c8eefd9'))
  c.fillStyle = ink
  for (let i = 0; i < 7; i++) {
    const w = 12 - i * 1.45
    for (const x of [2, 238 - w]) c.fillRect(x, 2 + i * 5.5, w, 4)
  }
  paint('M4 42H14L10 47V53H8V47ZM7 43L9 46L11 43Z M229 53V43H231V41H235V43H237V53ZM231 45V51H235V45Z', ink)
  c.save()
  c.scale(.463, 1)
  text(photo?'14:11':'10:08', 42, 52, 54, '#2747a8')
  c.restore()
  text(photo?'dna':'中国移动', 86, 30, photo?22:17, ink, 600)
  text(photo?'Ma 12.05.2014':'2007/05/27', 87, 54, 16)
  c.fillStyle = '#ffffff99'
  c.fillRect(0, 77, 240, 1)
  c.fillRect(16, 81, 34, 34)
  c.strokeStyle = '#6596c9'
  c.strokeRect(16.5, 81.5, 34, 34)
  // Address book, messages, browser, clock, gallery and maps.
  paint('M24 87H42V110H24Z', '#fcffff')
  paint('M25 87L39 90V110L25 107Z', grad(87, 110, '#37cfff', '#1852ab'))
  paint('M30 93H35V98H30ZM28 104V99H37V104Z', '#e7fdff')
  paint('M56 91H78V106H56Z', grad(91, 106, '#eff592', '#e8a91d'))
  paint('M56 91L67 99L78 91V93L67 101L56 93Z', '#93653c')
  paint('M56 106L64 99L67 101L70 99L78 106Z', '#fff4ce')
  const earth = c.createRadialGradient(97, 91, 1, 101, 98, 11)
  earth.addColorStop(0, '#c1ffff')
  earth.addColorStop(0.6, '#168af9')
  earth.addColorStop(1, '#0c3991')
  c.fillStyle = earth
  c.beginPath()
  c.arc(101, 98, 11, 0, Math.PI * 2)
  c.fill()
  paint('M91 95L96 90L101 92L98 95L101 98L96 98L95 101ZM98 100L104 101L100 108Z M106 89L109 93L106 99L103 94Z', '#64d64b')
  c.fillStyle = '#f0faff'
  c.beginPath()
  c.arc(135, 98, 10, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#4184c3'
  c.lineWidth = 2
  c.stroke()
  c.stroke(new Path2D('M135 90V98L130 103M127 89L124 92M143 89L146 92'))
  for (const [i, color] of ['#ec5557', '#68a6ed', '#7ed17a', '#fbc749'].entries()) {
    c.fillStyle = color
    c.fillRect(159 + (i % 2) * 11, 88 + Math.floor(i / 2) * 11, 9, 9)
  }
  paint('M191 105L197 89L206 93L215 91L211 107L203 109Z', '#eef8aa')
  paint('M197 89L206 93L203 109L195 106Z', '#73c87e')
  paint('M206 93L215 91L211 107L203 109Z', '#599cdd')
  paint('M192 101L204 96L211 100V103L204 99L192 104Z', '#fcffff')
  c.beginPath()
  c.arc(12, 127, 5, 0, Math.PI * 2)
  c.stroke()
  c.stroke(new Path2D('M8 131L3 136'))
  c.fillStyle = '#fff'
  c.fillRect(4, 145, 15, 13)
  c.fillStyle = '#407dcc'
  c.fillRect(4, 145, 15, 3)
  text(photo?'12':'27', 6, 157, 9, '#b74428')
  paint('M4 180L10 168L16 180Z M9 171V165H12V171Z', '#186dc7')
  text(photo?'Haku: Internet ja Oma sisältö':'搜索互联网和我的内容',25,135,15)
  text(photo?'Tälle päivälle ei merkint.':'今天无日历项',25,157,15)
  text(photo?'WLAN-haku ei käytössä':'无线局域网扫描已关闭',25,179,15)
  text(photo?'Viestit':'信息',5,314,16,ink,600)
  c.textAlign='right'
  text(photo?'Soitin':'通讯录',235,314,16,ink,600)
}

// The sideways RM-15 photograph shows the S60 grid, with Maps selected.
// The actual player stays separate and continues to follow the audio.
export function sample(c,{photoKey}){
  if(photoKey!=='n95_16')return standby(c,true)
  c.translate(240,0)
  c.rotate(Math.PI/2)
  const dark='#09284a'
  box(c,ramp(c,0,0,0,240,'#6fc9ee','#a4e4ff','#68afe1'),0,0,320,240)
  const fill=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
  fill('M0 143L253 13L320 78L0 209Z','#ffffff21')
  fill('M320 155L4 229L14 240H320Z','#468ecd55')
  caption(c,'3G',4,16,11,dark,'left',600)
  caption(c,'Valikko',27,17,15,dark,'left',600)
  caption(c,'Poistu',316,16,14,dark,'right',600)
  caption(c,'Valinnat',316,236,14,dark,'right',600)
  const items=['Osoitekirja','Viestit','Kalenteri','Soitin','Galleria','Kartat','Haku','Web','Lataa!','Työkalut','Sovellukset','Toimisto']
  for(const [i,label] of items.entries()){
    c.save()
    c.translate(45+(i%4)*76,46+Math.floor(i/4)*64)
    if(i===5){
      box(c,'#dbfaff5c',-37,-25,74,60)
      c.strokeStyle='#4e84b3';c.lineWidth=1;c.strokeRect(-36.5,-24.5,73,59)
    }
    const blue=ramp(c,-12,-14,9,14,'#88eaff','#1b95d4','#124e9b')
    const gold=ramp(c,-10,-12,9,12,'#fffdb6','#eed751','#af6b19')
    c.shadowColor='#31557e77';c.shadowOffsetY=1.4;c.shadowBlur=1.7
    if(i===0){
      box(c,'#efffff',-12,-14,24,28,2)
      fill('M-12 -14L5 -11V16L-12 13Z',blue)
      spot(c,'white',-4,-3,3.4)
      box(c,'#e5f5ff',-9,1,10,7,3)
    }else if(i===1){
      box(c,gold,-17,-10,34,21,2)
      fill('M-16 -9L0 4L16 -9Z','#fdf7bc')
    }else if(i===2){
      box(c,'#fff',-12,-11,24,24,2)
      box(c,'#5997be',-12,-10,24,5)
      for(let k=-1;k<=1;k++)box(c,dark,7*k,-13,2,5)
      caption(c,'30',0,9,13,dark,'center',700)
    }else if(i===3||i===4){
      if(i===4)box(c,blue,-11,-10,26,21,4)
      caption(c,'♫',0,11,35,'#b3631b','center',700)
      if(i===3)fill('M9 -1L19 5L9 12Z','#3cb744')
    }else if(i===5||i===9){
      fill('M-17 12L-10 -11L0 -7L13 -12L16 9L1 14L-7 10Z',gold)
      fill('M-7 10L-4 -9L2 -7L2 14Z','#79c46c')
      fill('M2 -7L13 -12L16 9L2 14Z',blue)
      c.strokeStyle='#fff';c.lineWidth=2
      c.stroke(new Path2D(i===5?'M-13 7L1 -1L15 4':'M-8 -13L13 12'))
    }else if(i===6){
      c.strokeStyle=dark;c.lineWidth=4;c.stroke(new Path2D('M3 4L14 14'))
      spot(c,blue,-4,-3,11);spot(c,'#c2ecff',-4,-3,8)
    }else if(i===7){
      spot(c,blue,0,0,14)
      fill('M-13 -5L-7 -11L1 -10L-4 -5L-2 -2L-6 4ZM3 3L11 -4L13 3L6 9Z','#6bc678')
    }else{
      box(c,i===11?gold:blue,-14,-11,24,21,3)
      box(c,i===11?'#fff':blue,-8,-5,25,19,2)
      if(i===11)caption(c,'30',5,10,11,dark,'center',700)
      if(i===8)fill('M-2 -15H4V-7H9L1 2L-7 -7H-2Z','#f2fbff')
    }
    c.shadowColor='transparent'
    caption(c,label,0,29,12,dark)
    c.restore()
  }
}
