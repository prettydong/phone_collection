import * as T from 'three'
import { baseShell, camera, face } from './kg90-shell.js'
import { canvasMap, finish, form, group, slab } from '../parts.js'
import { box, ramp, spot, text } from '../screens.js'

const finishes = [
  {name: '黑巧克力', color:'#101013', mask:'#07070a', key:'#19191b'},
  {name: '莓果红', color:'#80192f', mask:'#1c080e', key:'#581326', rearInk:'#d4bcbe'},
  {name: '珍珠白', color:'#e7e6df', mask:'#18191d', key:'#35353b', rearInk:'#484951'},
]
const travel = 35.12

// Native 176 × 220 Chocolate idle screen. Two clusters of red
// highlights sit behind the digital clock and the outlined soft keys.
function standby(c){
  c.save()
  c.scale(240/176,320/220)
  box(c,'#060407',0,0,176,220)
  let seed=530
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(const [x,y,r,n] of [[143,9,62,81],[118,156,88,494]]){
    c.save()
    c.globalAlpha=n<100?.37:1
    for(let i=0;i<n;i++){
      const theta=random()*Math.PI*2,d=Math.sqrt(random())
      const px=x+r*d*Math.cos(theta),py=y+r*d*Math.sin(theta)
      const size=(.035+random()*.046)*r
      const shine=.34+.34*d+.31*random()-.13*Math.sin(theta)
      const g=c.createRadialGradient(px-size*.25,py-size*.28,0,px,py,size)
      g.addColorStop(0,shine>.96?'#ffb768':'#ed2b13')
      g.addColorStop(.39,shine>.86?'#b82c15':'#741204')
      g.addColorStop(.84,'#4a0c056e')
      g.addColorStop(1,'#14050400')
      spot(c,g,px,py,size)
    }
    c.restore()
  }
  const ice='#cdeaff'
  c.lineWidth=1.13
  c.strokeStyle=ice
  c.stroke(new Path2D('M5 14V5M2 5H9L5 9Z M156 6H171V15H156ZM155 9H154V12H155'))
  for(let i=0;i<4;i++)box(c,ice,9+i*3,13-2*i,2,2+2*i)
  box(c,ice,158,8,11,5)
  text(c,'♪',144,15,14,ice,'center',700)
  text(c,'中国移动',86,30,11,ice)
  box(c,ramp(c,0,170,0,195,'#72add2','#234469','#070d17','#070606'),4,170,76,29,2)
  text(c,'10:08',42,195,25,ice,'center',700)
  c.shadowBlur=2
  c.shadowColor='#000'
  text(c,'AM',84,180,10,ice,'left',700)
  text(c,'04月17日 周一',84,197,12,ice,'left',500)
  text(c,'功能表',4,216,13,ice,'left')
  text(c,'电话本',172,216,13,ice,'right')
  c.restore()
}

function legends(i) {
  return canvasMap(390,211,c=>{
    c.fillStyle = '#000'
    c.fillRect(0,0,390,211)
    c.strokeStyle = c.fillStyle = '#edeae8'
    c.shadowColor = '#edbdcb'
    c.shadowBlur = 2.1
    c.textAlign = 'center'
    c.font='400 126px "Helvetica Neue", Arial'
    const symbols='123456789*0#'
    if(i===9){
      c.save()
      c.translate(118,106)
      c.lineWidth=13
      for(let n=0;n<3;n++){
        c.stroke(new Path2D('M-41 0H41'))
        c.rotate(Math.PI/3)
      }
      c.restore()
    }else c.fillText(symbols[i],120,149)
    c.font='500 55px Arial'
    c.lineWidth=8
    if (i>0 && i<9) c.fillText(['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'][i],247,129)
    else if (i===0) {
      const mail = new Path2D('M211 127H266')
      for (const x of [211,266]) { mail.moveTo(x+20,106); mail.arc(x,106,20,0,7) }
      c.stroke(mail)
    } else if (i===9) {
      c.stroke(new Path2D('M203 59A27 27 0 1 0 231 59M217 48V79'))
      c.fillText('.,',218,142)
    } else if (i===10) {
      c.fillText('+',222,103)
      c.stroke(new Path2D('M194 119V136H251V119'))
    } else {
      c.fill(new Path2D('M183 113L211 76L239 113H224V137H198V113Z M267 69H279V95H303V126H313L296 143L278 126H289V107H267Z'))
    }
  })
}

function keys(base, m) {
  const buttons = new Map()
  const bed = group(base,0,-27.996)
  bed.name='KG90 numeric key tray'
  // The tray follows the bowed rows, with a broader rolled lip below * 0 #.
  // Its crest stays below the moving steel guides (z = 1.36).
  const curve = (x,y) => (x/20.54)**2 * (.68-.015*y)
  const rim = {width:46.51,height:34.47,radius:3.89,y:-1.235}
  form(bed,m.shell,0,0,41.62,29.03,2.51,[
    [.827,.18,rim],[.939,0,rim],[1.071,.089,rim],[1.191,.301,rim],
    [1.249,.683,rim],[1.271,1.049,rim],[1.263,-.596],[1.223,-.291],
    [1.135,-.092],[.988,0],[.866,0],
  ], {curve,hole:true,steps:14})
  slab(bed,new T.MeshBasicMaterial({color:0x050507}),0,0,41.76,29.17,2.55,.82,.973,.053,{curve})
  for (const [i, digit] of [...'123456789*0#'].entries()) {
    const col = i%3-1, row = Math.floor(i/3)
    const x = col*13.69
    const key = group(bed,x,(1.5-row)*7.12)
    const corner = [2,0,9,11].map(n => n===i ? 2.11 : .26)
    key.userData.action = 'key:' + digit
    // The finish alternates all the way through the bottom row.
    // The more diffuse pads are 2, 4, 6, 8, * and #.
    const satin=(i&1)===1
    const material = new T.MeshPhysicalMaterial({
      roughness:satin ? .348 : .152,metalness:.038,
      clearcoat:satin ? .45 : .93,clearcoatRoughness:satin ? .234 : .085,
      map:canvasMap(390,211,()=>{}), emissiveMap:legends(i),
      emissive:0xdedbda, emissiveIntensity:0,
    })
    material.userData.satin=satin
    // The black key paint and the high-gloss clearcoat share a thin
    // moulding. At grazing angles it reflects a broad card, but the
    // card should not turn every black cap silver or obscure its ink.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 reflectedKey=max(vec3(0.),outgoingLight-totalEmissiveRadiance);
        float bare=1.-smoothstep(.105,.275,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        float grazing=smoothstep(.29,.64,1.-dot(normal,normalize(vViewPosition)));
        float peak=max(reflectedKey.r,max(reflectedKey.g,reflectedKey.b));
        float high=max(peak-.027,0.);
        outgoingLight-=bare*grazing*reflectedKey*(high-high/(1.+21.*high))/max(.001,peak);
        #include <opaque_fragment>`)
    }
    // Print light glyphs on matching dark key caps with an emissive stencil.
    const cap=form(key,material,0,0,13.302,6.746,corner,[
      [1.166,.094],[1.178,0],[1.191,.012],[1.203,.041],
      [1.219,.116],[1.237,.262],[1.261,.665],[1.308,1.589],[1.327,2.69],
    ], {curve:(u,v)=>curve(x+u,key.position.y+v),steps:9,sideSteps:10})
    // Maintain a continuous shallow crown across each face. Relying
    // on fan normals alone creates four hard diagonal reflections.
    const {normal:n,uv,position:p}=cap.geometry.attributes
    for(let j=0;j<n.count;j++){
      const face=T.MathUtils.smoothstep(p.getZ(j),1.182,1.306)
      if(!face)continue
      const u=uv.getX(j)*2-1, v=uv.getY(j)*2-1
      n.setXYZ(j,T.MathUtils.lerp(n.getX(j),.027*u,face),
        T.MathUtils.lerp(n.getY(j),.088*v,face),T.MathUtils.lerp(n.getZ(j),1,face))
    }
    cap.geometry.normalizeNormals()
    // The two location ribs extend through the sloping shoulder at
    // the edge of the 5 key. Their crests retain the measured height.
    if (i===4) for (const side of [-1,1]) slab(key,m.steel,side*5.72,0,.32,1.57,.15,1.212,1.377,.054)
    buttons.set(key.userData.action,{key,material,depth:.166})
  }
  return buttons
}

function createPhone(map) {
  const root = new T.Group(), base=group(root), slider=group(root)
  const m = {
    shell:new T.MeshPhysicalMaterial({color:0x131316,roughness:.204,metalness:.046,clearcoat:1,clearcoatRoughness:.083}),
    dark:finish(0x06060a,.51), wall:finish(0x131316,.28,.16),
    rearInk:new T.Color(0x898b91),
    steel:finish(0x5b606a,.33,.59), chrome:finish(0xf5f6fa,.142,.72),
    silver:finish(0xdedee1,.29,.64), glass:finish(0x1b2234,.124,.6),
    mask:new T.MeshBasicMaterial({color:0x070709}), hit:new T.MeshBasicMaterial({visible:false}),
  }
  // Keep the bright nickel belt continuous over the top and sides.
  // Compress only its hottest reflections, leaving the black acrylic
  // and the capacitive legends on their own response curves.
  m.silver.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float high=max(peak-.51,0.);
      outgoingLight*=1.-(high-high/(1.+2.03*high))/max(peak,.001);
      #include <opaque_fragment>`)
  }
  const flap = baseShell(base,m)
  const buttons = keys(base,m)
  camera(slider,m)
  const lights = face(slider,m,map)
  let opening = 1
  function slide(value) {
    opening = value
    base.position.y = -value * travel/2
    slider.position.y = value * travel/2
  }
  function glow(value) {
    lights(value * T.MathUtils.smoothstep(opening,0,.42),opening)
  }
  function focus(detail, dt) {
    const target = detail === 'top' ? Math.PI*.71 : 0
    flap.rotation.y = T.MathUtils.damp(flap.rotation.y,target,13,dt)
    if (Math.abs(target-flap.rotation.y) < .001) flap.rotation.y = target
    return flap.rotation.y !== target
  }
  function paint({color,mask,key,rearInk='#898b91'}) {
    m.shell.color.set(color)
    m.rearInk.set(rearInk)
    m.mask.color.set(mask)
    for (const {material} of buttons.values()) {
      const ctx = material.map.image.getContext('2d')
      const tint = new T.Color(key)
      // Tint the substrate only, leaving the reverse-printed stencil
      // and its illuminated copy identical across both finishes.
      ctx.fillStyle = material.userData.satin ? tint.multiplyScalar(2.31).getStyle() : key
      ctx.fillRect(0,0,390,211)
      // The reverse-printed legend reflects less light than its lit
      // stencil. Leave the emissive mask at full intensity.
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.globalAlpha = .658
      ctx.drawImage(material.emissiveMap.image,0,0)
      ctx.restore()
      material.map.needsUpdate = true
    }
  }
  return {root,slide,paint,buttons,glow,focus,navLights:[]}
}

export const handset = {
  id:'kg90', brand:'LG', model:'KG90', series:'Chocolate', accent:'#cf0b24',
  pixels:[176,220], finishes, createPhone, standby, light:1,
  home:{pitch:-.141, yaw:-.42, roll:.178, zoom:.987},
  states:[
    {value:1,label:'打开滑盖'},
    {value:0,label:'合上滑盖',keypad:false,zoom:1.23},
  ],
  views:{
    lcd:{y:12.81, z:6.33, width:52, height:55,open:0},
    keypad:{y:-27.996-travel/2, z:1.2, width:55, height:51,open:1},
    navigation:{y:-29.32+travel/2,z:7.54,width:55,height:47,open:1,label:'红光触控'},
    top:{pitch:.14,yaw:-1.78,roll:-Math.PI/2,x:24,y:29,z:-3.61,width:44,height:34,open:0,label:'多功能接口'},
    jack:{yaw:Math.PI,y:39.01+travel/2,z:-.52,width:54,height:36,open:1,label:'隐藏相机'},
    adapter:{yaw:Math.PI,y:24+travel/2,z:.8,width:61,height:57,open:1,label:'滑轨'},
  },
}
