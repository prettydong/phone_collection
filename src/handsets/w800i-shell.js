import * as T from 'three'
import { finish, form, slab, group, canvasMap, print, torus, disc } from '../parts.js'
import { outline, cutOpening, plate } from '../openings.js'
import { lens, panel } from '../handset.js'
import { walkman } from './w800i-keys.js'
import { squareWordmark } from './se-badges.js'

// Twelve spring pads sit on a black bridge, recessed between two much
// deeper latch openings. The microphone is in its own slot on the left.
function fastPort(root,m,band) {
  const p=group(root,0,-50,-.08)
  p.rotation.x=Math.PI/2
  p.name='FastPort'
  p.userData.action='top'
  cutOpening(band,p,outline(0,0,19.86,4.56,.23),4.25)
  slab(p,m.gap,0,0,19.84,4.49,.19,-4.38,-4.19,.05)
  // Roll the leading edge back while preserving the clear throat.
  plate(p,m.graphite,outline(0,0,19.724,4.424,.178),[outline(0,0,18.886,3.766,.213)],-4.31,-.487,.095)
  slab(p,m.gap,0,0,11.46,3.91,.11,-4.28,-1.431,.079)
  slab(p,m.graphite,0,-.9,11.36,2.07,.07,-2.14,-.815,.066)
  for(const s of [-1,1]) {
    slab(p,m.graphite,s*5.38,.03,.78,3.72,.105,-4.17,-.583,.092)
    slab(p,m.steel,s*7.68,1.46,2.62,.147,.037,-4.21,-2.774,.036)
  }
  for(let i=0;i<12;i++) {
    const x=(i-5.5)*.826
    slab(p,m.gap,x,.64,.733,1.884,.049,-1.539,-1.218,.057)
    const spring=group(p,x,.64,-1.217)
    spring.rotation.x=-.137
    slab(spring,m.gold,0,0,.495,1.524,.108,-.059,.232,.116)
    slab(spring,m.lightGold,0,-.325,.314,.642,.11,.177,.245,.027)
  }
  cutOpening(band,p,outline(-15.26,-.42,3.42,1.92,.897),2.716)
  slab(p,m.gap,-15.26,-.42,3.43,1.94,.93,-2.82,-1.16,.14)
  plate(p,m.dark,outline(-15.26,-.42,3.37,1.88,.88),[outline(-15.26,-.42,2.75,1.34,.646)],-1.26,-1.047,.06)
}

function transfer(text,color,weight=600) {
  return canvasMap(762,120,c=>{
    c.fillStyle=color
    c.textAlign='center'
    c.font=weight+' 96px Arial'
    c.fillText(text,381,95,750)
  })
}

function flanks(root,m,band) {
  // White screen-print masks let each finish set a contrasting ink
  // without redrawing the artwork or touching the Walkman wordmark.
  const marks=[]
  function sideMark(parent,map,original,...placement) {
    const {material}=print(parent,map,...placement)
    material.color.set(original)
    marks.push({material,original})
    return material
  }
  for (const s of [-1,1]) {
    const flank=group(root,23*s,0,0)
    flank.rotation.y=s*Math.PI/2
    if(s<0) {
      flank.userData.action='adapter'
      const play=group(flank,0,36.98,0)
      play.userData.action='play'
      slab(play,m.dark,0,0,4.98,12.23,2.4,-.79,.149,.087)
      // Both photographs show the long button sitting almost flush
      // at its ends. Keep a flat central land for the printed symbol.
      form(play,m.accent,0,0,4.46,11.65,2.22,[
        [.065,.043],[.157,0],[.214,.012,{height:11.41}],
        [.303,.048,{height:10.38}],[.396,.13,{height:9.095}],[.438,.22,{height:8.616}],
      ],{steps:16,exponent:2})
      const mark=canvasMap(158,310,c=>{
        c.fillStyle=c.strokeStyle='#fff'; c.lineWidth=12
        c.stroke(new Path2D('M17 24H141L79 134Z'))
        c.fillRect(22,168,114,25); c.fillRect(22,224,114,25)
      })
      sideMark(play,mark,0x99370c,0,0,.457,2.91,6.24)
      for(const sign of [-1,1]) disc(play,m.deep,sign*3.89,0,.027,.545,.279)
      print(flank,walkman('#f6eee6'),0,18.955,.073,10.19,5.14,-Math.PI/2)
      print(flank,transfer('WALKMAN','#f4efe6'),-.712,.812,.078,24.96,3.22,-Math.PI/2)
      const slot=group(flank,2.91,-31.82)
      slot.rotation.z=-Math.PI/2
      slot.name='W800i memory door'
      const aperture=outline(0,-.244,27.68,5.487,.223,2.599)
      cutOpening(band,slot,aperture,1.116,m.dark)
      slab(slot,m.gap,0,-.244,27.712,5.522,[.224,2.6],-1.288,-.604,.096)
      plate(slot,m.dark,outline(0,-.244,27.633,5.421,.2,2.556),
        [outline(0,-.244,27.462,5.282,.164,2.486)],-.757,-.058,.041)
      // A moulded label picks up a narrow highlight on the opposite
      // edge from its shadow. The door follows all three case colours.
      const relief=canvasMap(1024,214,c=>{
        c.fillStyle='#b1b1b1';c.fillRect(0,0,1024,214)
        c.font='bold 79px Arial'
        c.textAlign='center'
        c.fillStyle='#111';c.fillText('MEMORY STICK DUO',512,134,845)
      })
      const rubber=finish(0xffffff,.468,.069,{bumpMap:relief,bumpScale:.241})
      rubber.color=m.accent.color
      slab(slot,rubber,0,-.244,27.19,5.057,[.139,2.394],-.671,.157,.144)
      const stamp=sideMark(slot,transfer('MEMORY STICK DUO','#fff',600),0x682a09,0,-.244,.171,22.44,2.18)
      stamp.opacity=.752
      const grip=finish(0xffffff,.423,.097)
      grip.color=m.accent.color
      slab(slot,grip,0,1.976,8.025,.644,.29,.093,.296,.084)
      slab(slot,m.deep,0,-2.711,8.756,.446,.192,-.516,.154,.078)
      slab(slot,m.deep,0,-4.63,2.15,.638,.27,-.11,.119,.073)
    } else {
      const zoom=group(flank,0,36.98)
      slab(zoom,m.dark,0,0,4.78,15.91,2.39,-.48,.144,.127)
      form(zoom,m.accent,0,0,4.31,15.38,2.14,[
        [.066,.041],[.158,0],[.232,.023,{height:15.17}],
        [.312,.06,{height:14.128}],[.369,.124,{height:13.13}],[.397,.204,{height:12.52}],
      ],{steps:16,exponent:2})
      for (const sign of [-1,1]) {
        disc(zoom,m.deep,sign*3.76,0,.034,.544,.28)
        slab(zoom,m.deep,0,sign*4.629,.372,2.47,.18,.347,.535,.069)
      }
      slab(zoom,m.deep,0,4.629,2.47,.372,.18,.347,.535,.069)
      const camera=group(flank,0,-16.05)
      camera.userData.action='slide'
      slab(camera,m.dark,0,0,5.17,12.7,2.57,-.54,.136,.134)
      slab(camera,m.chrome,0,0,4.65,11.96,2.31,.007,.475,.23)
      slab(camera,m.steel,0,0,4.09,11.15,2.01,.322,.766,.19)
      const stamp=canvasMap(186,144,c=>{
        c.strokeStyle='#fff'; c.lineWidth=9
        c.stroke(new Path2D('M15 36H64V20H115V36H165V125H15Z'))
        c.beginPath(); c.arc(91,81,30,0,7); c.stroke()
      })
      sideMark(camera,stamp,0xad3e07,0,9.72,.016,4.24,3.3,Math.PI/2)
      // Strap bridge at the lower right corner.
      const corner=group(root,20.37,-46.81,-.063)
      corner.rotation.x=Math.PI/2
      corner.rotation.y=.674
      cutOpening(band,corner,outline(0,0,5.24,3.99,.69),2.61)
      slab(corner,m.gap,0,0,5.29,4.03,.67,-2.67,-2.47,.064)
      // The transverse pin enters both walls instead of ending in domes.
      const pin=disc(corner,m.steel,0,0,-1.3195,.442,4.21)
      pin.rotation.x=Math.PI/2
    }
  }
  const top=group(root,0,50,-.08)
  top.rotation.x=-Math.PI/2
  slab(top,m.dark,10.92,0,9.85,3.614,1.75,-1.46,-.427,.2)
  slab(top,m.glass,10.92,0,9.52,3.31,1.62,-1.135,-.24,.33)
  slab(top,m.dark,0,0,5.87,1.38,.686,-.362,.013,.126)
  disc(top,m.dark,-10.12,0,-.588,2.599,.85)
  disc(top,m.accent,-10.12,0,-.221,2.278,.536)
  torus(top,m.deep,-10.12,0,.027,1.076,.13)
  slab(top,m.deep,-10.12,.822,.274,1.31,.115,-.103,.225,.11)
  return ink=>{
    for(const {material,original} of marks)material.color.set(ink??original)
  }
}

function display(root,m,casement,map) {
  const stack=group(root,0,21.846,9.42)
  stack.userData.action='slide'
  for(const layer of casement) cutOpening(layer,stack,outline(0,0,31.83,39.24,.48),2.12)
  slab(stack,m.gap,0,0,32.04,39.57,.58,-2.242,-1.314,.064)
  panel(stack,map,0,0,-1.229,28.77,35.9625)
  plate(stack,m.graphite,outline(0,0,31.88,39.32,.44),[outline(0,0,28.97,36.19,.28)],-1.365,-1.165,.041)
  plate(stack,m.gap,outline(0,0,31.94,39.415,.51),[outline(0,0,29.588,36.822,.35)],-1.19,-.651,.035)
  plate(stack,finish(0x8a8988,.316,.634),outline(0,0,33.586,40.21,.58),[outline(0,0,30.91,38.25,.235)],-.753,-.535,.065)
  // Black reverse print and silver trim are separate. Only the clear
  // window above the ink contributes a polished surface reflection.
  const ink=new T.MeshBasicMaterial({color:0x0c0e14,toneMapped:false})
  plate(stack,ink,outline(0,0,31.23,38.71,.35),[outline(0,0,29.195,36.41,.32)],-.657,-.531,.023)
  const dots=canvasMap(1008,1368,c=>{
    c.scale(24,24)
    c.translate(21,26.721)
    // The top line runs above the three bores. Follow the taper of
    // the moulded window so no dots extend outside its underside.
    for(let i=-13;i<=13;i++) for (let j=-17;j<=19;j++) {
      const x=i*1.515,y=j*1.485-.14+(j===-17?.598*(x/14)**2:j===-16&&Math.abs(i)===13?.386:0)
      if (Math.abs(x)<17.39 && y>=-20.7) continue
      if (Math.abs(x)<10.42 && y<-20.81 && y>-23.56) continue
      if (j===-17 && Math.abs(i)>9) continue
      if (j===-16 && Math.abs(i)<=2) continue
      c.fillStyle='#697885'
      c.beginPath(); c.arc(x,y,.202,0,Math.PI*2); c.fill()
    }
  })
  const texture=print(stack,dots,0,-1.771,-.507,42,57)
  texture.renderOrder=1
  const name=print(stack,squareWordmark('#495969'),.039,21.894,-.505,21.187,2.521)
  name.renderOrder=1
  const window=lens(stack,0,-2.341,0,41.53,56.218,[2.794,.122],.47,{reflection:1.617,curve:(x,y)=>-1.139*(x/20.76)**2*Math.max(0,y/28.109)})
  // Lower edge of the transparent face follows the soft keys. Cut the
  // recess into the cover to keep the joystick and key shoulders exposed.
  const notch=group(stack,0,-27.809,.24)
  notch.name='W800i window cut edge'
  cutOpening(window,notch,outline(0,0,35.596,11.55,3.28),.776)
  for (const x of [-2.994,0,2.994]) {
    const opening=group(stack,x,24.365,.17)
    const r=.681
    cutOpening(window,opening,outline(0,0,2*r,2*r,r-.001),.743)
    disc(opening,m.graphite,0,0,-.699,r,.092)
    // The rolled ferrule bears on the bore. The outer edge catches
    // light while the throat remains dark around the grille.
    torus(opening,m.silver,0,0,-.207,r,.103)
    for(let n=-3;n<=3;n++) {
      const x=n*.169
      const height=2*Math.sqrt(r*r-(Math.abs(x)+.036)**2)
      slab(opening,m.groove,x,0,.072,height,.022,-.673,-.57,.013,{steps:2})
    }
  }
}

export function body(root,m,map) {
  const bend={bow:1.734,steps:16,exponent:2.25}
  const band=form(root,m.accent,0,0,46,100,4.78,[
    [-5.764,.414],[-5.55,.128],[-5.302,.03],[-4.899,0],[4.904,0],[5.27,.071],[5.47,.196],[5.56,.343],
  ],bend)
  slab(root,m.deep,0,0,45.032,99.507,4.79,5.373,5.685,.119,bend)
  const bezel=form(root,m.white,0,0,45.094,99.66,4.915,[
    [5.57,.239],[5.74,.106],[6.08,.027],[6.76,.074],[7.34,.22],[7.942,.569],
    [8.308,.951],[8.481,1.452],[8.517,1.837],
  ],bend)
  const satin=slab(root,m.steel,0,0,42.74,96.19,4.057,8.334,8.563,.101,bend)
  const casement=form(root,m.pearl,0,0,42.28,95.77,3.76,[
    [8.371,.265],[8.529,.077],[8.662,.036],[8.799,.219],[8.844,.522],[8.849,.807],
  ],bend)
  // The lip of the keypad surrounds the straight lower edge of the window.
  // Align the exposed shoulders with the sides of the clear fascia.
  // Keep the existing floor below the independent number-key travel.
  form(root,m.white,0,-28.126,41.53,38.911,[.387,4.94],[
    [8.682,.162],[8.748,.044],[8.826,0],[8.904,.014],[8.976,.056],
    [9.018,.127],[9.028,.219],
  ],{curve:(x,y)=>1.576*(x/21)**2*(.5-y/38.911),steps:18})
  display(root,m,[casement,satin,bezel],map)
  fastPort(root,m,band)
  return flanks(root,m,band)
}
