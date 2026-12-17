import { standby, mode } from './screens.js'
import { NoColorSpace } from 'three'
import { canvasMap } from './parts.js'

const cyan = ['#071561', '#0842b1', '#1689f6', '#11dfff', '#0380e5', '#0a3cac', '#00154f']

function gradient(ctx, y, h, colors) {
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

// Physical framebuffer in landscape memory order. The display module is
// mounted a quarter-turn, giving the portrait UI a 240 by 320 drawing area.
export const LCD_WIDTH = 320
export const LCD_HEIGHT = 240

function wallpaper(ctx) {
  ctx.fillStyle = gradient(ctx, 0, 320, cyan)
  ctx.fillRect(0, 0, 240, 320)
  const glow = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, '#0560d300')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 240, 320)
  }
  glow(37, 74, 143, '#009dff')
  glow(212, 109, 91, '#001b82')
  const wave = (path, y, h, colors) => {
    ctx.fillStyle = gradient(ctx, y, h, colors)
    ctx.fill(new Path2D(path + ' L250 325 L-10 325Z'))
  }
  wave('M-10 107 C80 137 140 256 250 87', 114, 96, ['#062dd155','#75eaff83','#051bbbba'])
  wave('M-10 146 C89 93 185 270 250 154', 131, 117, ['#008aeb96','#24cbff','#00198e'])
  wave('M-10 187 C71 239 175 236 250 104', 142, 126, ['#dcffff','#37edff','#027ad0','#001b93'])
  wave('M-10 150 C80 188 97 268 250 165', 175, 92, ['#dbffff','#34d2ff50','#0344c8'])
  wave('M-10 138 C121 155 106 247 250 215', 156, 130, ['#061c9acc','#0238b9aa','#008af6b3','#032d9a'])
  wave('M-10 231 C85 159 158 319 250 218', 203, 117, ['#13c6f7','#0260d8','#000f68'])
  wave('M-10 192 C80 248 150 299 250 259', 201, 104, ['#081a9099','#0035ae99','#000e58b5'])
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 24; i++) {
    const f = i / 23
    ctx.strokeStyle = 'rgba(141,243,255,' + (.64 - f * .54) + ')'
    ctx.lineWidth = i ? .42 : 1.16
    ctx.beginPath()
    ctx.moveTo(-10, 151 - f * 57)
    ctx.bezierCurveTo(80, 194 + f * 22, 144, 276 - f * 116, 250, 105 + f * 47)
    ctx.stroke()
  }
  glow(157, 197, 23, '#7bfffe')
  glow(33, 143, 45, '#009eff')
  ctx.globalCompositeOperation = 'source-over'
}

function status(ctx) {
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1.65
  ctx.stroke(new Path2D('M11 22V7 M6 7H16L11 14Z'))
  for (let i = 0; i < 5; i++) ctx.fillRect(15.5 + i * 4.4, 20 - i * 2.75, 3.2, 3 + i * 2.75)
  ctx.strokeRect(203, 9, 27, 12)
  ctx.fillRect(231, 12, 2.5, 6)
  for (let i = 0; i < 5; i++) ctx.fillRect(204.8 + i * 4.9, 10.8, 3.9, 8.4)
}

const font = 'Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
function text(ctx, value, x, y, size, weight = 500, align = 'center') {
  ctx.fillStyle = 'white'
  ctx.textAlign = align
  ctx.font = weight + ' ' + size + 'px ' + font
  ctx.fillText(value, x, y)
}

// The Series 40 playback view is drawn at 1:1 on the native portrait grid.
// The time display follows the local audio loop rather than a wall clock.
function musicPlayer(c,{song,playing=false,progress=0,duration=0,track=1,count=3,sample=false}) {
  const color='#102b65'
  const label=(s,x,y,size,align='left',bold=400)=>{
    c.font=bold+' '+size+'px '+font
    c.fillStyle=color
    c.textAlign=align
    c.fillText(s,x,y)
  }
  const tile=(x,y,w,h,r,stops)=>{
    c.fillStyle=gradient(c,y,h,stops)
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  const time=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(t=>String(t).padStart(2,'0')).join(':')
  tile(0,0,240,320,0,sample?['#467bea','#8cbcff','#5893fb','#8ebaff']:['#75a2ee','#cde9ff','#92c5f8','#c8e3ff'])
  for(let i=0;i<6;i++) {
    c.fillStyle=i%2?'#ffffff29':'#14458d1f'
    c.beginPath()
    c.ellipse(43*i+9,51+Math.cos(i*2)*31,20,32,-.36,0,Math.PI*2)
    c.fill()
  }
  c.strokeStyle='#1d426d'
  c.lineWidth=1.15
  c.stroke(new Path2D('M7 17V7H3L7 12L11 7H7'))
  for(let i=0;i<5;i++){
    c.fillStyle=i===4&&sample?'#6689c2':'#203965'
    c.fillRect(12+i*3.9,15-i*2.3,2.3,2+i*2.3)
  }
  tile(41,6,21,12,1,['#34518b','#314e82'])
  tile(42,7,19,10,0,['#8ab5eb','#6a9ad3'])
  tile(sample?54:45,7,sample?7:16,10,0,['#76b281','#39996c'])
  c.fillStyle='#365384';c.fillRect(39,9,2,6)
  label(sample?'03:07':'10:08',237,17,16,'right')
  label(sample?'Music player':'音乐播放器',4,38,17)
  label(track+'/'+count,237,38,16,'right')
  tile(13,46,214,149,15,['#2465bb','#70adf5'])
  tile(14,48,212,147,14,sample?['#3061dd','#0d5ff6','#279cff']:['#6ca9f5','#5591eb','#58bcf4'])
  label(song,120,sample?74:78,sample?19:21,'center',700)
  c.strokeStyle='#afe5ff'
  c.lineWidth=1.7
  c.stroke(new Path2D('M45 169H209Q223 169 223 183'))
  for(const x of [165,201,42]) {
    c.fillStyle=x===42?'#2475c6':'#8ed8ff99'
    c.beginPath();c.arc(x,169,x===42?16:11,0,Math.PI*2);c.fill()
    if(x===42)c.stroke()
  }
  c.fillStyle='#79edaa'
  c.fill(new Path2D(playing?'M36 161L50 169L36 177Z':'M36 162H40V176H36ZM44 162H48V176H44Z'))
  tile(10,197,220,126,12,sample?['#67a9ff','#5294ff','#8db6fc']:['#d5eaff','#a8d4ff','#d3e6ff'])
  tile(19,207,202,15,8,['#5f8fd5','#9ebff6','#bad6ff'])
  tile(27,213,186,5,2,['#648fd390','#7095d471'])
  tile(27,213,186*progress,3,1,['#335cba','#184892'])
  label(time(duration*progress),32,246,17)
  label(time(duration),218,246,17,'right')
  // Previous/next are above and below the centre. Seeking uses the
  // left and right double arrows. Keep the centre key in its own bevel.
  c.save()
  c.translate(123,270)
  tile(-37,-36,74,76,12,['#285a9f','#6599db'])
  tile(-35,-34,70,72,11,['#5f9afd','#3175db','#4486ed'])
  tile(-16,-14,32,30,5,['#195aaf','#3265ad'])
  tile(-15,-13,30,28,4,['#6daaff','#3974d7'])
  c.strokeStyle='#d7edff';c.lineWidth=1.26
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    for(const [x,y] of [[21,1], [26,1],[-5,side*25],[0,side*25]]){
      c.stroke(new Path2D(`M${x} ${y-3.5}l4.5 3.5 -4.5 3.5Z`))
    }
    c.fillStyle='#d7edff';c.fillRect(6,side*25-4,1.35,8)
    c.restore()
  }
  c.fillStyle='#e3f6ff'
  c.fill(new Path2D(playing?'M-5 -5H-1V7H-5ZM1 -5H5V7H1Z':'M-4 -5L6 1L-4 7Z'))
  c.restore()
  label(sample?'Options':'操作',4,314,17)
  label(sample?'Back':'返回',236,314,17,'right')
}

export function makeLCD(spec) {
  const { pixels: [width, height], id } = spec
  const bg = document.createElement('canvas')
  bg.width = width
  bg.height = height
  const background = bg.getContext('2d')
  background.scale(width / LCD_HEIGHT, height / LCD_WIDTH)
  if (id === '5300') wallpaper(background)
  else if (spec.standby) spec.standby(background)
  else standby(background, id)
  const map = canvasMap(height, width, () => {})
  // The TFT shader needs the original channel codes, before gamma decoding.
  map.colorSpace = NoColorSpace
  const ctx = map.image.getContext('2d')
  ctx.setTransform(0, width / 240, -height / 320, 0, height, 0)

  function draw(data = {}) {
    const { number = '', song = null } = data
    ctx.drawImage(bg, 0, 0, 240, 320)
    if (data.sample && spec.sample) {
      ctx.save()
      spec.sample(ctx,data)
      ctx.restore()
      map.needsUpdate=true
      return
    }
    if (id !== '5300') {
      if (number || song || data.camera || data.dial) {
        ctx.save()
        if (spec.mode) spec.mode(ctx, data)
        else mode(ctx, spec, data)
        ctx.restore()
      }
      map.needsUpdate = true
      return
    }
    if (song) {
      ctx.save()
      musicPlayer(ctx,data)
      ctx.restore()
      map.needsUpdate=true
      return
    }
    ctx.save()
    ctx.shadowColor = '#001a59c9'
    ctx.shadowOffsetX = -1
    ctx.shadowBlur = 1.15
    status(ctx)
    text(ctx, '中国移动', 43, 22, 15, 600, 'left')
    let menu = ['捷径', '功能表', '通讯录']
    if (number) {
      ctx.fillStyle = '#00135498'
      ctx.fillRect(0, 66, 240, 181)
      text(ctx, number.slice(-12), 120, 169, number.length > 9 ? 26 : 36)
      menu = ['操作', '号码', '清除']
    } else {
      text(ctx, '10:08', 228, 72, 44, 500, 'right')
      text(ctx, '2006.09.26', 226, 93, 15.5, 500, 'right')
    }
    ctx.fillStyle = gradient(ctx, 280, 40, ['#00175900', '#000c3c90'])
    ctx.fillRect(0, 280, 240, 40)
    text(ctx, menu[0], 8, 311, 17, 600, 'left')
    text(ctx, menu[1], 120, 312, 20, 700)
    text(ctx, menu[2], 232, 311, 17, 600, 'right')
    ctx.restore()
    map.needsUpdate = true
  }
  // The texture stores the TFT sideways. Fit the entire guest framebuffer
  // before the handset's own optical stack and pixel quantization.
  function drawFrame(source, state) {
    const sideways = spec.states.some(s => s.value === state && s.roll === Math.PI / 2)
    const w = sideways ? height : width, h = sideways ? width : height
    const scale = id === 'aura' ? width * .98 / Math.hypot(source.width, source.height)
      : Math.min(w / source.width, h / source.height)
    const sw = Math.round(source.width * scale), sh = Math.round(source.height * scale)
    ctx.save()
    ctx.setTransform(0, 1, -1, 0, height, 0)
    if (sideways) {
      ctx.translate(width, 0)
      ctx.rotate(Math.PI / 2)
    }
    ctx.fillStyle = '#05080d'
    ctx.fillRect(0, 0, w, h)
    ctx.imageSmoothingEnabled = scale < 1
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, Math.floor((w - sw) / 2), Math.floor((h - sh) / 2), sw, sh)
    ctx.restore()
    map.needsUpdate = true
  }
  draw()
  return { map, draw, drawFrame }
}
