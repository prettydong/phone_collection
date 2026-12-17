import { box, ramp, spot, text } from '../screens.js'

// Hand-drawn 2007 home screen. All drawing coordinates are physical pixels.
function status(c,light=false) {
  const ink=light?'#121c24':'#fff'
  box(c,light?ramp(c,0,0,0,20,'#a4aab2','#e5e8ec','#ced5dc'):'#0d0f13',0,0,320,20)
  for(let i=0;i<5;i++) box(c,light?'#297db1':'#fff',5+i*4,14-i*2.5,3,3+i*2.5)
  text(c,'AT&T',46,15,12,ink,'center',600)
  for(let i=0;i<3;i++) {
    c.strokeStyle=light?'#247db8':'#eee'; c.lineWidth=1.8
    c.beginPath(); c.arc(74,15,3+i*3,3.94,5.5); c.stroke()
  }
  text(c,'9:42 AM',160,15,13,ink,'center',600)
  c.lineWidth=1.1
  c.strokeStyle=light?'#446184':'#969699'
  c.stroke(new Path2D('M276 6L283 13L279 16V3L283 6L276 13'))
  box(c,'#bbb',289,5,23,11,2)
  box(c,'#333',290,6,21,9)
  box(c,light?'#62cb2c':'#fff',291,7,18,7)
  box(c,ink,313,8,2,5)
}

const names=['Text','Calendar','Photos','Camera','YouTube','Stocks','Maps','Weather','Clock','Calculator','Notes','Settings','Phone','Mail','Safari','iPod']
const colors=['#04c531','#ed3332','#1f9ee5','#868c94','#ad7744','#203863','#c2d9c0','#1689ea','#151c2b','#30363c','#ffea8b','#85888f','#16c634','#1e88eb','#1482c0','#ff9101']

function app(c,index,x,y) {
  const color=colors[index]
  c.save()
  c.translate(x,y)
  box(c,color,0,0,57,57,11)
  c.clip()
  box(c,ramp(c,0,0,0,57,'#0002','#0000','#fff2'),0,0,57,57)
  c.strokeStyle='#fff'
  c.lineWidth=2
  c.fillStyle='white'
  switch(index) {
    case 0:
      c.beginPath(); c.ellipse(28,27,23,17,0,0,7);c.fill()
      c.fill(new Path2D('M14 36L8 48L24 42Z'))
      text(c,'SMS',28,32,14,'#049527','center',700)
      break
    case 1:
      box(c,ramp(c,0,16,0,57,'#b7b6b4','#fff','#fff','#dedede'),0,16,57,41)
      box(c,'#a2070f',0,15,57,1)
      text(c,'Tuesday',28,12,10,'white','center',700)
      text(c,'9',28,51,39,'#1a1616','center',600)
      break
    case 2:
      box(c,ramp(c,0,0,0,57,'#51b0e7','#acd7f1','#eef9ff'),0,0,57,57)
      c.fillStyle='#498524';c.fill(new Path2D('M25 57L26 30H29L29 57Z M29 44Q41 53 52 43Q43 59 29 44Z'))
      for(let j=0;j<32;j++){
        c.save(); c.translate(27,26); c.rotate(j*Math.PI/16)
        c.fillStyle=ramp(c,0,-26,0,-8,j%2?'#fff04f':'#ffc712','#ffb100','#9c4605')
        c.scale(1,j%2?1.03:.92)
        c.fill(new Path2D('M0 -8Q-7 -18 1 -26Q7 -21 0 -8')); c.restore()
      }
      spot(c,'#652506',27,26,12);spot(c,'#3b1906',27,26,9)
      for(let j=0;j<75;j++){
        const r=1.27*Math.sqrt(j)
        spot(c,'#d5852380',27+r*Math.cos(2.4*j),26+r*Math.sin(2.4*j),.67)
      }
      break
    case 3:
      box(c,ramp(c,0,0,0,57,'#f7f7f7','#bdc0c2','#909297'),0,0,57,57)
      for(const [r,t] of [[19,'#191e24'],[16,'#343b45'],[15,'#0d121b'],[12,'#173048'],[10,ramp(c,20,18,34,37,'#1c2936','#6ec7f2','#284b62')]])spot(c,t,28,28,r)
      spot(c,'#bbebff',23,22,2.4)
      spot(c,'#5678c9',32,35,1.9)
      break
    case 4:
      box(c,ramp(c,0,0,0,57,'#975827','#b26b29','#ebcba3'),0,0,57,57)
      for(let j=0;j<57;j+=2)box(c,'#31130142',0,j,57,.55)
      box(c,'#43331d',4,4,49,43,12)
      box(c,ramp(c,0,6,0,46,'#dee1d4','#899b81','#424b35','#89917a'),5,5,47,41,12)
      for (const u of [10,47]) {
        spot(c,'#342118',u,50,4.3)
        spot(c,ramp(c,u-2,47,u+2,53,'#cea07a','#3a1e15'),u,50,3)
      }
      for(let j=-3;j<=3;j++) box(c,'#554434',28+2*j,47+Math.abs(j)*.53,1,6-Math.abs(j))
      break
    case 5:
      box(c,ramp(c,0,0,0,57,'#23c7ff','#147ec0','#14bcdb'),0,0,57,57)
      for(let i=1;i<7;i++)box(c,'#93e9ff60',0,i*6+9,57,.63)
      for(const x of [17,41])box(c,'#ffffff71',x,3,.83,54)
      c.lineWidth=1.6
      c.stroke(new Path2D('M-1 31Q3 23 6 30T12 29L17 23L25 30Q28 34 31 27L37 16L44 28Q47 34 51 25L58 19'))
      for(const [s,x] of [['July',6],['Aug',28],['Sep',51]])text(c,s,x,55,6,'#fff')
      break
    case 6:
      box(c,'#dfd4bc',0,0,57,57)
      for(const [w,color] of [[4.5,'#b7aa91'],[2.3,'#f7f0db']]){
        c.strokeStyle=color;c.lineWidth=w
        c.stroke(new Path2D('M8 0V57M16 0V57M25 0V57M38 16V57M-1 47H27Q38 47 38 34M27 51H52'))
      }
      box(c,'#f9b72d',0,13,57,8)
      c.fillStyle='#0750ae';c.fill(new Path2D('M24 6H50V16Q50 22 37 26Q24 22 24 16Z'))
      box(c,'#d9262b',24,6,26,5,1);text(c,'280',37,20,10,'white','center',700)
      c.strokeStyle='#63311f'; c.lineWidth=2
      c.stroke(new Path2D('M13 49V32'));spot(c,ramp(c,10,29,16,37,'#ff9390','#dc0903','#830202'),13,33,5.3)
      spot(c,'#ffebd8',11,31,1.2)
      break
    case 7:
      c.shadowColor='#fff79b';c.shadowBlur=10
      spot(c,ramp(c,28,6,28,36,'#fff7bc','#ffd700','#ff9612'),29,21,15)
      c.shadowBlur=0
      text(c,'73°',29,52,17,'#fff','center',600)
      break
    case 8:
      box(c,'#151518',0,0,57,57)
      spot(c,'#f3f2ef',28,28,23)
      for(let i=1;i<=12;i++)text(c,String(i),28+19*Math.sin(i*Math.PI/6),30-19*Math.cos(i*Math.PI/6),5.8,'#131315','center',700)
      c.lineWidth=1.9;c.lineCap='round';c.strokeStyle='#19171b'
      c.stroke(new Path2D('M19 18L28 28L44 30'))
      c.lineWidth=.9;c.strokeStyle='#ad2320';c.stroke(new Path2D('M28 33V12'))
      spot(c,'#9a1d20',28,28,1.45)
      break
    case 9:
      box(c,ramp(c,0,0,0,57,'#fafafa','#c2c1bc','#838581'),0,0,57,57)
      for(const [j,symbol] of ['+','−','×','÷'].entries()){
        const u=16+j%2*25,v=16+Math.floor(j/2)*25
        spot(c,'#3a332a',u,v,11.7)
        spot(c,ramp(c,0,v-12,0,v+12,'#81776a','#544739','#322b21'),u,v,10.9)
        text(c,symbol,u,v+4.7,16)
      }
      break
    case 10:
      box(c,ramp(c,0,0,0,13,'#ae7c5e','#65402e','#381b10'),0,0,57,13)
      for(let j=0;j<15;j++)box(c,'#e0b282',4*j,9,2,1)
      for(let i=0;i<6;i++) box(c,'#a89d55',0,19+7*i,57,.8)
      box(c,'#d67b65',9,13,1,44)
      break
    case 11:
      c.save(); c.translate(28,28)
      spot(c,'#22252f',0,0,27)
      for(let i=0;i<24;i++){ c.rotate(Math.PI/12);box(c,'#cbcdd1',-1.6,16,3.2,9) }
      spot(c,ramp(c,0,-20,0,20,'#fff','#888','#ddd'),0,0,20)
      spot(c,'#35373c',0,0,16)
      for(let i=0;i<6;i++){ c.rotate(Math.PI/3);box(c,'#b1b2b7',-1.8,0,3.6,17) }
      spot(c,'#e1e2e3',0,0,7);spot(c,'#34373b',0,0,4)
      c.restore()
      break
    case 12:
      c.fill(new Path2D('M14 6L22 17L18 23Q23 35 34 39L40 34L52 42Q45 55 32 48Q12 39 7 18Q5 10 14 6Z'))
      break
    case 13:
      box(c,'#f2f4f7',5,13,47,33,2)
      c.strokeStyle='#8fa0b6'
      c.stroke(new Path2D('M5 14L28 32L52 14M5 46L22 28M52 46L35 28'))
      break
    case 14:
      spot(c,'#eee',28,28,26);spot(c,ramp(c,4,2,49,51,'#133255','#24aff2','#124583'),28,28,23)
      c.save(); c.translate(28,28)
      for(let i=0;i<48;i++){box(c,'white',-.5,-22,1,i%3?2:4);c.rotate(Math.PI/24)}
      c.restore()
      for(const [s,u,v] of [['N',28,17],['S',28,45],['W',14,31],['E',42,31]]) text(c,s,u,v,8)
      c.fill(new Path2D('M7 48L24 23L32 31Z'));c.fillStyle='#f42b28';c.fill(new Path2D('M49 7L24 23L32 31Z'))
      break
    case 15:
      box(c,'white',12,4,33,49,4)
      box(c,'#ee8d19',15,7,27,17,2)
      spot(c,'#ef8b14',28,38,10);spot(c,'white',28,38,4.2)
  }
  c.fillStyle=ramp(c,0,0,0,30,'#ffffff85','#ffffff16')
  c.fill(new Path2D('M0 0H57V22Q26 37 0 22Z'))
  c.restore()
}
export function standby(c) {
  c.scale(.75,2/3)
  box(c,'#020305',0,0,320,480)
  status(c)
  box(c,ramp(c,0,390,0,480,'#797b7f','#b2b4b8','#74767a'),0,390,320,90)
  for(let y=391;y<480;y+=3)for(let x=(y%2)*1.5;x<320;x+=3)box(c,'#1011169e',x,y,1.27,1.22)
  for(let j=0;j<16;j++){
    const x=19+75*(j%4), y=j>11?400:39+90*Math.floor(j/4)
    app(c,j,x,y)
    if (j>11) {
      c.save();c.globalAlpha=.13;c.translate(0,916);c.scale(1,-1);app(c,j,x,y);c.restore()
    }
    c.shadowColor='#000';c.shadowBlur=3
    text(c,names[j],x+28,y+72,12,'#fff','center',600)
    c.shadowBlur=0
  }
}

// Native portrait pixel bounds, shared by the dialler, hit testing and
// the blue pressed state. The last row keeps the gallery's demo actions.
export const dialCells=Array.from({length:15},(_,i)=>{
  const column=i%3,row=Math.floor(i/3)
  const x=[0,107,213,320],y=[94,163,231,299,367,431]
  const glyph='123456789*0#'[i]
  return {
    x:x[column],y:y[row],width:x[column+1]-x[column],height:y[row+1]-y[row],
    id:glyph?'key:'+glyph:['key:+','exit','clear'][column],glyph,
    letters:['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''][i],
  }
})

function handset(c,x,y) {
  c.save()
  c.translate(x,y)
  c.fillStyle='#fff'
  c.fill(new Path2D('M-10-10Q-7-12-6-9L-4-5Q-3-4-6-2Q-4 4 2 6Q4 3 5 4L10 6Q13 8 10 10Q6 14-4 7Q-14-2-10-10Z'))
  c.restore()
}

function dialTab(c,i) {
  const x=32+64*i
  c.save()
  c.translate(x,450)
  if(i===3)box(c,ramp(c,0,-16,0,26,'#505155','#19191c'),-30,-17,60,45,5)
  const fill=i===3?ramp(c,0,-11,0,10,'#bce3ff','#1ca1ed'):ramp(c,0,-11,0,10,'#aaa','#656568')
  c.fillStyle=c.strokeStyle=fill
  c.lineWidth=2.7
  if(i===0)c.fill(new Path2D('M0-14L4-5H14L6 2L9 12L0 6L-9 12L-6 2L-14-5H-4Z'))
  if(i===1){
    c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.stroke()
    c.stroke(new Path2D('M0-8V0H7'))
  }
  if(i===2)c.fill(new Path2D('M-12 12V8Q-11 6-4 3V1Q-7-2-7-7Q-7-13 0-13Q7-13 7-7Q7-2 4 1V3Q11 6 12 8V12Z'))
  if(i===3)for(const y of [-9,0,9])for(const x of [-9,0,9])box(c,fill,x-3.1,y-3.1,6.2,6.2,1.5)
  if(i===4){
    for(const x of [-9,9]){c.beginPath();c.arc(x,0,6.76,0,Math.PI*2);c.stroke()}
    c.fillRect(-9,5.39,18,2.74)
  }
  text(c,['Favorites','Recents','Contacts','Keypad','Voicemail'][i],0,26,10,i===3?'#eeffff':'#aaa','center',600)
  c.restore()
}

function dialler(c,number){
  box(c,ramp(c,0,20,0,94,'#4a617f','#203c61','#10294c'),0,20,320,74)
  box(c,'#07184188',0,58,320,36)
  if(number)text(c,number,160,70,Math.min(37,461/number.length),'#fff','center',600)
  for(const {x,y,width:w,height:h,glyph,letters} of dialCells){
    const centre=x+w/2, call=!glyph&&x===107
    const bg=glyph?ramp(c,0,y,0,y+h,'#1e2330','#0d111c'):
      call?ramp(c,0,y,0,y+h,'#80e76e','#12bc03','#18a700'):
      ramp(c,0,y,0,y+h,'#24324a','#06142a')
    box(c,bg,x,y,w,h)
    box(c,'#ffffff19',x,y,w,1)
    if(x)box(c,'#9399ae43',x,y,1,h)
    if(glyph){
      if(glyph==='*'||glyph==='#'){
        c.save();c.translate(centre,y+26);c.strokeStyle='#fff';c.lineWidth=4.35;c.lineCap='round'
        c.stroke(new Path2D(glyph==='*'?'M-10 0H10M-5-9L5 9M-5 9L5-9':'M-10-4H10M-10 4H10M-4-9V9M4-9V9'))
        c.restore()
      }else text(c,glyph,centre,y+37,33,'#f5f6f9','center',700)
      if(letters)text(c,letters,centre,y+55,14,'#9ca1ac','center',700)
      continue
    }
    box(c,'#ffffff0e',x,y,w,h/2)
    if(call){
      handset(c,centre-28,y+32)
      text(c,'Call',centre+12,y+41,24,'#fff','center',600)
    }else if(!x){
      text(c,'+',centre-14,y+39,21,'#ced2db','center',700)
      c.fillStyle='#ced2db'
      c.fill(new Path2D('M46 410V406Q47 404 53 402V399Q50 396 51 392Q51 388 57 388Q63 388 63 392Q64 396 61 399V402Q67 404 68 406V410Z'))
    }else{
      c.fillStyle='#c9ced9'
      c.fill(new Path2D('M250 399L260 389H282V409H260Z'))
      c.strokeStyle='#0d192d';c.lineWidth=2.9
      c.stroke(new Path2D('M265 394L275 404M265 404L275 394'))
    }
  }
  box(c,ramp(c,0,431,0,480,'#333','#0e0e10','#030305'),0,431,320,49)
  box(c,'#ffffff14',0,431,320,20)
  for(let i=0;i<5;i++)dialTab(c,i)
}

export function mode(c,{number='',song,playing,progress}) {
  c.scale(.75,2/3)
  box(c,'#1e2734',0,0,320,480)
  status(c,!song)
  if(song) {
    box(c,ramp(c,130,13,80,153,'#9faabc','#263e59'),0,20,320,70)
    text(c,song,160,54,21)
    text(c,'iPod',160,75,14)
    box(c,ramp(c,0,96,195,362,'#ffd14e','#d96206','#601c03'),37,97,246,248,2)
    text(c,'♫',158,290,176)
    box(c,'#788290',35,375,250,6,3);box(c,'#f5f6f8',35,375,250*progress,6,3)
    text(c,playing?'Ⅱ':'▶',160,440,28)
    text(c,'◀◀',65,440,17);text(c,'▶▶',255,440,17)
    return
  }
  dialler(c,number)
}
