import { box, bottom, mode, ramp, spot, text } from '../screens.js'

const ink = '#241e26'

// The 5700's music library uses the full S60 portrait grid, with the
// reception and charge indicators flanking the application title.
function title(c, label) {
  box(c, ramp(c, 0, 0, 60, 320, '#fbebe3', '#fffaf3', '#f7e2d7'), 0, 0, 240, 320)
  for (const [x, y, w, h, color] of [
    [99, 21, 88, 60, '#d4473d86'], [65, 86, 112, 76, '#d77b641f'],
    [5, 236, 92, 108, '#e68c794a'], [217, 269, 80, 87, '#c44d455e'],
  ]) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, .47, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 7; i++) {
    box(c, '#243344', 5, 7 + i * 4, 10, 3)
    box(c, ink, 225, 7 + i * 4, 10, 3)
  }
  text(c, '3G', 10, 45, 11, ink, 'center', 700)
  box(c, ink, 226, 36, 8, 10, 1)
  box(c, ink, 228, 34, 4, 2)
  box(c, '#fff2dc', 228, 38, 4, 6)
  const gold = ramp(c, 23, 10, 47, 45, '#ffe6b3', '#ae4325', '#fa9163')
  c.fillStyle = gold
  const note = new Path2D('M26 37V16L49 10V36H46V18L29 22V37Z')
  c.lineWidth = 2
  c.strokeStyle = '#fff8e8'
  c.stroke(note)
  c.fill(note)
  spot(c, gold, 24, 38, 5)
  spot(c, gold, 44, 36, 5)
  spot(c, ramp(c, 45, 31, 60, 48, '#fff', '#91adba'), 51, 39, 11)
  c.fillStyle = '#158771'
  c.fill(new Path2D('M48 33L57 39L48 45Z'))
  text(c, label, 70, 30, 18, ink, 'left', 600)
}

function libraryIcon(c, i, y) {
  const blue = ramp(c, 7, y - 8, 21, y + 7, '#beeaff', '#497fba', '#173267')
  if (i === 1) {
    box(c, blue, 10, y - 7, 11, 14, 2)
    for (let j = -1; j <= 1; j++) box(c, '#eff8fa', 12, y + 3 * j, 7, 1)
  } else if (i === 3) {
    spot(c, blue, 15, y, 7)
    spot(c, '#f3e1b4', 15, y, 3)
    spot(c, '#30477c', 15, y, 1)
  } else if (i === 2 || i === 5) {
    box(c, blue, 10, y - 2, 10, 10, [5, 5, 2, 2])
    spot(c, '#d29760', 15, y - 5, 4)
  } else {
    text(c, '♫', 15, y + 6, 17, i ? blue : '#c8902f', 'center', 700)
  }
}

export function library(c) {
  title(c, 'Music menu')
  box(c, ramp(c, 0, 97, 0, 122, '#7975794d', '#57484c60'), 3, 97, 224, 25, 4)
  const items = ['All songs', 'Playlists', 'Artists', 'Albums', 'Genres', 'Composers']
  items.forEach((item, i) => {
    libraryIcon(c, i, 84 + i * 25)
    text(c, item, 31, 91 + i * 25, 19, ink, 'left', 600)
  })
  box(c, '#988887', 232, 56, 2, 227)
  box(c, ink, 231, 56, 4, 213, 2)
  bottom(c, 'Options', 'Phone', ink)
}

// The dark handset on the perforated table uses a translucent green
// music menu. Paint the soft background and small icons separately so
// the text is still sampled on the same native grid as the player.
function greenLibrary(c){
  c.save()
  box(c,ramp(c,0,0,148,320,'#044829','#063624','#102632','#176346'),0,0,240,320)
  for(const [x,y,r,colour] of [[94,159,51,'#da443a'],[142,181,29,'#f58736'],[89,158,20,'#d9ecdc'],[178,187,19,'#ff5031']]){
    const g=c.createRadialGradient(x,y,3,x,y,r)
    g.addColorStop(0,colour)
    g.addColorStop(1,colour+'00')
    spot(c,g,x,y,r)
  }
  for(let j=0;j<9;j++)for(let i=0;i<7;i++){
    const x=(i+.5*(j%2))*39+7*Math.sin(i*4.3+j*3.2)
    const y=j*39+9*Math.cos(j*2.1+i*3.7)
    if(Math.abs(y-158)<49&&Math.abs(x-117)<78)continue
    const r=34+9*Math.sin(i+j*3.1)
    const ring=c.createRadialGradient(x,y,0,x,y,r)
    ring.addColorStop(0,'#075937b8')
    ring.addColorStop(.41,'#089448a7')
    ring.addColorStop(.62,'#51b85aba')
    ring.addColorStop(1,'#10392500')
    spot(c,ring,x,y,r)
  }
  box(c,'#1020314f',0,0,240,320)
  for(const y of [34,291])box(c,ramp(c,0,y,0,y+14,'#c9f9de87','#a8dec438'),0,y,240,14)
  box(c,ramp(c,0,58,0,83,'#d1f4f58f','#688d9b96'),4,58,224,25,2)
  const note=new Path2D('M25 37V13L52 6V33H47V17L30 21V37Z')
  c.fillStyle='#d94b74'
  c.strokeStyle='#fff'
  c.lineWidth=2
  c.stroke(note)
  c.fill(note)
  spot(c,'#e07782',22,37,6)
  spot(c,'#eff4fb',53,36,11)
  c.fillStyle='#239b73'
  c.fill(new Path2D('M50 30L59 36L50 42Z'))
  c.shadowColor='#10201a'
  c.shadowOffsetY=1
  text(c,'Music menu',74,26,17,'#fffff6','left',600)
  for(const [i,word] of ['All songs','Playlists','Artists','Albums','Genres','Composers'].entries()){
    libraryIcon(c,i,69+i*26)
    text(c,word,34,76+i*26,18,'#f0fff7','left',600)
  }
  box(c,'#d6f8efb9',231,58,4,223,2)
  bottom(c,'Options','Phone','#fff')
  c.restore()
}

export function display(c, data, spec) {
  if(data.photoKey==='5700_3')return greenLibrary(c)
  if (data.camera || data.number) return mode(c, spec, data)
  if (!data.playing && !data.progress) return library(c)
  title(c, 'Music player')
  text(c, data.track + '/' + data.count, 224, 70, 15, ink, 'right')
  spot(c, ramp(c, 78, 90, 163, 180, '#5f1928', '#ce5e5e', '#813449'), 120, 130, 47)
  for (let r = 20; r < 47; r += 5) {
    c.strokeStyle = '#ffffff44'
    c.beginPath()
    c.arc(120, 130, r, 0, Math.PI * 2)
    c.stroke()
  }
  text(c, '♫', 120, 148, 54, '#fff8ec')
  text(c, data.song, 120, 207, 22, ink, 'center', 600)
  text(c, spec.series, 120, 227, 15, ink)
  box(c, '#b69086', 18, 246, 204, 5, 2)
  box(c, '#882038', 18, 246, 204 * data.progress, 5, 2)
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  text(c, clock(data.progress * data.duration), 18, 270, 15, ink, 'left')
  text(c, clock(data.duration), 222, 270, 15, ink, 'right')
  bottom(c, 'Options', 'Back', ink, data.playing ? 'Pause' : 'Play')
}
