import * as T from 'three'
import { finish, form, slab, mesh, group, canvasMap, print, disc, torus } from '../parts.js'
import { cutOpening, outline, plate } from '../openings.js'
import { text, box, ramp } from '../screens.js'
import { PI, finishes, screen, shellHalf, dial, keyMaterial, glowMark, optic, symbol, plating } from './se-kit.js'
import { locator } from './key-locator.js'
import { squareWordmark as wordmark, rearEmblem } from './se-badges.js'
import { rollHighlights } from './coat-highlights.js'


const paints=[
  {name:'冰川银',color:'#e6e8e9',edge:'#99968e',ink:'#626568'},
  {name:'火山红',color:'#c3253c',edge:'#8c1634',ink:'#f6ece5'},
  {name:'深海蓝',color:'#154581',edge:'#172e54',ink:'#e5ecf8'},
]

const screenY=17.96, navY=-9.48
function standby(c) {
  // Early Sony Ericsson soft-key strip and its aquamarine tile theme.
  box(c,ramp(c,0,30,132,293,'#2868a3','#759ed8','#58c4e8','#4878b8'),0,0,240,320)
  const tiles=[[-3,156,-.785,.48],[190,87,-.44,.63],[115,211,.61,.70],[102,146,-.41,1]]
  for(const [x,y,a,s] of tiles) {
    c.save()
    c.translate(x,y)
    c.rotate(a);c.scale(s,s)
    c.globalAlpha=.75*s+.22
    c.shadowBlur=14; c.shadowColor='#a7f1ff'
    box(c,ramp(c,-69,-45,42,34,'#d2fffc','#86d8ed','#014693','#0c3e77'),-67,-47,134,94,21)
    box(c,ramp(c,-22,-51,3,49,'#508acf','#023674','#012159','#2892be'),-61,-42,124,84,18)
    c.shadowBlur=0
    c.fillStyle='#d9fbff85'
    c.fill(new Path2D('M-56 -32 Q-26 -58 49 -36L17 -31Q-3 -42 -56 -32Z'))
    c.restore()
  }
  box(c,ramp(c,0,0,0,31,'#fff','#b7c6dc'),0,0,240,29)
  box(c,ramp(c,0,287,0,320,'#fff','#c4ccda','#e1ecfa'),0,286,240,34)
  box(c,'#123769',0,28,240,2);box(c,'#123769',0,285,240,2)
  for(let i=0;i<5;i++)box(c,'#367dad',14+6*i,18-i*3,5,6+3*i)
  box(c,'#59767d',188,6,45,17,1.5)
  box(c,ramp(c,0,7,0,20,'#fafefd','#80b841','#608330'),191,8,39,13)
  box(c,'#396b8c',184,9,4,10)
  c.strokeStyle='#17418a';c.lineWidth=2.46
  c.stroke(new Path2D('M4 6H14L9 13ZM9 13V24'))
  c.stroke(new Path2D('M52 5L64 18L56 24V3L64 8L51 22'))
  c.fillStyle='#c32a2b'
  c.fill(new Path2D('M74 8H79L86 3V24L79 19H74Z'))
  c.strokeStyle='#c32a2b'
  c.stroke(new Path2D('M89 9L97 17M97 9L89 17'))
  c.save()
  c.shadowColor='#092547';c.shadowOffsetY=2;c.shadowOffsetX=1.5
  text(c,'中国移动',120,57,22,'#fff','center',600)
  text(c,'10:08',8,274,25,'#fff','left',600)
  text(c,'04-Mar-03',232,274,22,'#fff','right',600)
  c.restore()
  text(c,'通话',8,312,21,'#132449','left',600)
  text(c,'更多',232,312,21,'#132449','right',600)
  // The joystick shortcut is a small menu grid between the soft keys.
  c.save()
  c.scale(240/128,320/160)
  box(c,'#44546b',58,145,11,11)
  for(const x of [59,64])for(const y of [146,151]){
    box(c,x===64&&y===146?'#89c6e8':'#e1e9ee',x,y,4,4)
  }
  c.restore()
}

// The T610 has a passive-matrix colour STN display. Keep the same physical
// window and pixel memory as the newer phones, but use a lower-contrast,
// cool-tinted polarizer and a narrower vertical viewing cone. The 565 steps
// and viewing response are visual assumptions, not a device calibration.
const stn=/* glsl */ `
  uniform sampler2D pixels;
  uniform vec2 resolution;
  uniform vec4 unpowered;
  varying vec2 panelUV;
  varying vec3 localEye;

  void main() {
    vec2 p=panelUV * resolution.yx;
    vec2 footprint=max(fwidth(p),vec2(.00012));
    vec2 offset=fract(p)-.5;
    vec2 width=clamp(footprint,.001,1.);
    vec2 mixPixel=sign(offset)*max(vec2(0.),.5-(.5-abs(offset))/width);
    vec2 cell=(floor(p)+.5+mixPixel)/resolution.yx;
    vec2 nativeUV=vec2(panelUV.y,1.-panelUV.x);
    vec3 code=textureGrad(pixels,vec2(cell.y,1.-cell.x),dFdx(nativeUV),dFdy(nativeUV)).rgb;
    vec3 steps=vec3(31.,63.,31.);
    code=floor(code*steps+.5)/steps;
    vec3 eye=normalize(localEye);
    float angle=acos(clamp(eye.z,0.,1.));
    float offAxis=smoothstep(.12,.97,angle);
    float vertical=smoothstep(.21,.85,abs(eye.y));
    float washed=smoothstep(.16,.86,-eye.y);
    float invert=smoothstep(.42,.85,eye.y);
    vec3 tint=vec3(.056,.078,.121)+offAxis*vec3(.097,.111,.157);
    vec3 drive=pow(code,vec3(2.15)+vec3(-.58,.53,.9)*eye.x);
    drive=mix(drive,1.-drive,invert);
    vec3 polar=mix(tint,vec3(.878,.911,.974),drive);
    vec3 pale=vec3(.355,.406,.48)+washed*.14;
    vec3 color=mix(polar,pale,offAxis*.52+washed*.29);
    color=mix(color,tint*.56,smoothstep(.79,1.34,angle+.169*vertical));

    vec2 line=smoothstep(vec2(.415)-.46*footprint,vec2(.415)+.46*footprint,abs(offset));
    vec2 matrix=1.-vec2(.52,.66)*line*(1.-smoothstep(vec2(.29),vec2(.61),footprint));
    vec3 channels=1.+.67*(1.-smoothstep(.09,.221,footprint.x))*cos(6.283185*(p.x-vec3(.1667,.5,.8333)));
    vec2 edge=min(p,resolution.yx-p);
    float falloff=1.-.32*exp(-.31*min(edge.x,edge.y));
    float sky=smoothstep(-.6,.6,eye.y+panelUV.y-.31*panelUV.x-.3);
    vec3 idle=unpowered.rgb*(.91+.53*sky)+vec3(.085,.1,.121)*pow(1.-clamp(eye.z,0.,1.),3.);
    gl_FragColor=vec4(mix(color*matrix.x*matrix.y*channels,idle,unpowered.a)*falloff,1.);
    #include <colorspace_fragment>
  }
`

function legacyPort(root,m,body) {
  const base=group(root,0,-51,.379)
  base.rotation.x=PI/2
  base.name='Ericsson data and charging connector'
  base.userData.action='top'
  cutOpening(body,base,outline(0,0,24.62,6.273,.168),4.786)
  slab(base,m.gap,0,0,24.591,6.244,.146,-4.86,-4.57,.066)
  // One mouth, with wide empty latch slots outboard of the contacts.
  // The far right pair sit closer to each other than to the ninth pin.
  const mouth=outline(0,.375,22.696,4.57,.168)
  plate(base,m.black,outline(0,0,24.474,6.124,.118),[mouth],-4.7,-.374,.086)
  slab(base,m.graphite,-4.64,.375,9.06,4.515,.127,-4.68,-1.991,.076)
  for(let i=0;i<8;i++) {
    const x=-8.21+i*1.022
    slab(base,m.gap,x,.299,.912,3.542,.103,-2.166,-1.752,.071)
    slab(base,m.gold,x,.505,.649,2.154,.116,-1.831,-1.229,.14)
    slab(base,m.steel,x,-.832,.408,.514,.103,-1.779,-1.475,.078)
  }
  for (const x of [2.61,6.19,8.24]) {
    slab(base,m.graphite,x,.375,1.68,4.515,.129,-4.69,-1.93,.131)
    slab(base,m.gold,x,.465,.784,2.169,.201,-2.125,-1.271,.171)
  }
  // The end wall bows away from the pin block. Recess the microphone
  // into it and lay the two printed signs on the same radius.
  const mic=outline(-15.551,-1.991,2.54,1.189,.571)
  cutOpening(body,base,outline(-15.551,-1.991,2.737,1.389,.662),2.4)
  // Roll the microphone mouth onto the same curved surface as the
  // headset mark. Keep the narrow throat and the rear cavity separate.
  const rim=plate(base,finish(0xabadb0,.421,.37),outline(-15.551,-1.991,2.618,1.27,.614),
    [outline(-15.551,-1.991,2.456,1.092,.54)],-.415,-.012,.077)
  const micRim=rim.geometry.attributes.position
  for(let i=0;i<micRim.count;i++)micRim.setZ(i,micRim.getZ(i)-1.482*(micRim.getX(i)/22)**2)
  rim.geometry.computeVertexNormals()
  plate(base,m.trim,mic,[outline(-15.551,-1.991,2.154,.839,.407)],-2.413,-.951,.057)
  slab(base,m.gap,-15.551,-1.991,2.54,1.189,.571,-2.503,-2.355,.042)
  const signs=canvasMap(810,136,c=>{
    c.scale(20,20);c.translate(20.25,3.4)
    c.fillStyle=c.strokeStyle='#343433';c.lineWidth=.217
    c.stroke(new Path2D('M-17.59 -.05V-.76A1.727 1.727 0 1 1 -14.136 -.76V-.05M-17.07 -.95V.366H-17.72V-.95ZM-14.09 -.95V.366H-14.747V-.95Z'))
    c.fill(new Path2D('M16.338 -2.574L14.937 .108H16.193L15.53 2.418L17.328 -.748H16.153L17.45 -2.574Z'))
  })
  const ink=print(base,signs,0,0,.032,40.5,6.8)
  ink.geometry.dispose()
  ink.geometry=new T.PlaneGeometry(40.5,6.8,48,1)
  const pos=ink.geometry.attributes.position
  for(let i=0;i<pos.count;i++) pos.setZ(i,-1.482*(pos.getX(i)/22)**2)
}

// Circular parts have continuous normals through the four cardinal points.
function turned(parent,material,x,radius,profile,open=false) {
  const points=profile.map(([z,inset])=>new T.Vector2(radius-inset,z))
  if(!open) {
    points.unshift(new T.Vector2(0,points[0].y))
    points.push(new T.Vector2(0,points.at(-1).y))
  }
  mesh(parent,new T.LatheGeometry(points,96).rotateX(PI/2),material,x,0,0)
}

// The Glacier Silver sample carries an operator mark around the lower
// roll. Project its ink onto the actual end profile, including the bow.
function carrierMark(root,chin) {
  const art=canvasMap(840,156,c=>{
    c.fillStyle='#85858b'
    for(const x of [10,113,184,251,803])c.fillRect(x,68,31,31)
    c.font='bold 154px "Times New Roman",serif'
    c.fillText('Mobile',287,131,510)
    c.fillStyle='#c4156b'
    c.font='bold 171px "Times New Roman",serif'
    c.fillText('T',10,139,133)
  })
  const mark=print(root,art,0,-47.27,8.824,20.66,4.3,0,.82)
  mark.name='T610 operator mark'
  mark.geometry.dispose()
  mark.geometry=new T.PlaneGeometry(20.66,4.3,48,24)
  const p=mark.geometry.attributes.position
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,0,-1)
  chin.updateWorldMatrix(true,false)
  for(let i=0;i<p.count;i++) {
    ray.ray.origin.set(p.getX(i),mark.position.y+p.getY(i),12)
    const hit=ray.intersectObject(chin,false)[0]
    if(hit)p.setZ(i,hit.point.z-mark.position.z+.015)
  }
  return mark
}

function buttonsAndControl(root,m,buttons,navLights) {
  for (let i=0;i<12;i++) {
    const col=i%3-1, row=Math.floor(i/3)
    // The stagger of the middle column tapers off towards the chin.
    const x=col*12.559, y=-19.805-row*6.96-(col===0?.933-.17*row:0)
    const b=dial(root,buttons,i,x,y)
    slab(root,m.edge,x,y,9.79,4.844,2.418,8.41,8.896,.181)
    slab(root,m.graphite,x,y,9.48,4.68,2.331,8.718,8.966,.101)
    // The satin keytops remain brighter than the blue light passing
    // through their smoked legends throughout the backlight transition.
    b.material=keyMaterial(i,'#e1e3e6','#242939','#194293',false,.481)
    b.material.userData.lowLightRadiance='4.75*totalEmissiveRadiance'
    b.material.roughness=.175
    b.material.metalness=.501
    b.material.envMapIntensity=1.38
    rollHighlights(b.material,.65,.943)
    const cap=form(b.key,b.material,0,0,9.342,4.412,2.197,[
      [9.194,.077],[9.242,.016],[9.308,.025],[9.363,.102],
      [9.425,.186],[9.614,.374],[9.761,.682],[9.862,1.058],[9.927,1.722],[9.939,2.018],
    ],{steps:16,exponent:2.016})
    if(i===4)for(const side of [-1,1])locator(cap,m.steel,side*3.274,0,.243,.143)
    b.depth=.184
  }
  const nav=group(root,0,navY,-.157)
  slab(nav,m.chrome,0,0,36.38,10.64,5.28,8.316,8.945,.27)
  slab(nav,m.black,0,0,36.117,10.377,5.18,8.844,9.077,.089)
  for(const side of [-1,1]) for(const half of [-1,1]) {
    const cap=group(nav,side*11.895,half*2.469)
    // Outer end is half a pill. Inner edge traces the joystick bezel.
    const wing=group(cap)
    wing.scale.set(side,half,1)
    const path=new T.Path()
    // The extruded bevel grows towards the centre. Follow a true arc
    // outside the 7.31 mm stationary shoulder for the complete stroke.
    const r=7.516,upper=4.872,lower=.371
    path.moveTo(Math.sqrt(r*r-lower*lower)-11.895,lower-2.469)
    path.lineTo(5.829,lower-2.469)
    path.bezierCurveTo(5.784,.603,3.634,upper-2.469,1.64,upper-2.469)
    path.lineTo(Math.sqrt(r*r-upper*upper)-11.895,upper-2.469)
    path.absarc(-11.895,-2.469,r,Math.asin(upper/r),Math.asin(lower/r),true)
    path.closePath()
    const action=half===1?side<0?'prev':'next':side<0?'exit':'clear'
    cap.userData.action=action
    plate(wing,m.piano,path,[],9.256,9.568,.126).name='T610 cap'
    glowMark(cap,navLights,half===1?'soft':side<0?'back':'C',.02,0,9.583,half===1?4.263:3.217,2.276,0xc4c9d1,0x86b9ff).name='T610 legend'
    buttons.set(action,{key:cap,depth:.139})
  }
  const control=group(nav)
  control.userData.action='play'
  turned(control,m.graphite,0,7.318,[[8.824,.15],[8.986,.009],[9.069,.066],[9.128,.196]])
  turned(control,m.black,0,7.189,[[9.037,.105],[9.196,.011],[9.303,.092],[9.33,.198]])
  // The dipped annulus faces the side lights rather than the viewer.
  // Its grazing highlights track the rim as the handset rotates.
  const bowl=m.piano.clone()
  bowl.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float strip=1.-smoothstep(.009,.088,abs(abs(ray.x)-.719));
      outgoingLight+=vec3(.264,.267,.271)*strip*smoothstep(.18,.7,ray.z);
      #include <opaque_fragment>`)
  }
  turned(control,bowl,0,7.043,[
    [9.252,.38],[9.533,.063],[9.64,.052],[9.772,.231],
    [9.787,.421],[9.677,.839],[9.363,1.66],[9.101,2.056],[9.043,2.138],
  ],true)
  disc(control,m.gap,0,0,9.276,4.713,.253)
  const plunger=group(control)
  const stick=group(plunger,0,0,.267)
  disc(stick,m.steel,0,0,9.698,2.711,.338)
  turned(stick,plating(0x9e9ea4,.619,.031),0,3.726,[
    [9.493,.584],[9.773,.138],[9.936,.046],[10.122,.074],[10.353,.245],[10.61,.578],[10.72,.91],[10.753,1.627],
  ])
  slab(stick,m.chrome,0,0,2.974,2.974,.653,10.664,10.811,.063)
  slab(stick,m.trim,0,0,2.431,2.431,.544,10.779,10.825,.019)
  const light=finish(0x101017,.313,.081,{emissive:0x708eff,emissiveIntensity:0})
  slab(stick,light,0,0,1.896,1.896,.349,10.791,10.84,.028)
  navLights.push(light)
  buttons.set('play',{key:plunger,depth:.31})
}

function details(root,m) {
  for(const s of [-1,1]) {
    const rail=group(root,21.896*s,0,0)
    rail.rotation.y=s*PI/2
    const pad=group(rail,0,40.873)
    if(s<0) {
      pad.userData.action='slide'
      // The raised silver collar is wider than the round black cap.
      turned(pad,m.pearl,0,4.136,[
        [-.231,.146],[.139,.008],[.296,.092],[.412,.301],
        [.463,.477],[.451,.634],[.396,.723],[.142,.758],
      ],true)
      disc(pad,m.trim,0,0,.087,3.601,.451)
      turned(pad,m.black,0,3.346,[
        [.18,.152],[.413,.009],[.542,.069],[.599,.227],[.621,.754],
      ])
      const badge=canvasMap(210,158,c=>{
        c.fillStyle='#dbdace'
        c.beginPath();c.roundRect(8,32,194,117,19);c.roundRect(71,13,68,38,11);c.fill()
        c.globalCompositeOperation='destination-out'
        c.beginPath();c.arc(105,88,34,0,2*PI);c.fill()
      })
      const ink=finish(0xffffff,.517,.109,{map:badge,transparent:true,depthWrite:false})
      mesh(pad,new T.PlaneGeometry(3.086,2.325),ink,0,0,.634)
      for (const sign of [-1,1]) {
        const key=group(rail,0,26.39+sign*3.915)
        key.userData.action='adapter'
        disc(key,m.trim,0,0,.06,2.971,.287)
        turned(key,m.polish,0,2.755,[
          [.131,.16],[.231,.021],[.342,.056],[.461,.244],[.513,.604],[.541,1.24],
        ])
        torus(key,m.steel,0,0,.45,2.483,.102)
        slab(key,m.graphite,0,0,2.61,.335,.154,.496,.555,.042)
        if(sign===1)slab(key,m.graphite,0,0,.335,2.61,.154,.496,.556,.042)
      }
    } else {
      disc(pad,m.trim,0,0,.014,3.841,.424)
      disc(pad,m.chrome,0,0,.219,3.656,.384)
      disc(pad,m.polish,0,0,.405,3.211,.313)
      print(pad,symbol('globe'),0,0,.58,6.273,4.073,PI/2).material.color.set(0x272b2d)
    }
  }
  const up=group(root,0,50.985)
  up.rotation.x=-PI/2
  slab(up,m.piano,0,0,16.315,2.595,1.264,-.434,.151,.257)
  disc(up,m.graphite,-11.782,0,-.221,2.552,.765)
  torus(up,m.steel,-11.782,0,.176,1.39,.132)
  slab(up,m.steel,-11.782,1.279,.281,1.855,.139,.137,.272,.042)
}

function reverse(root,m) {
  const back=group(root)
  back.rotation.y=PI
  const profile=[[4.491,.18],[5.058,.057],[6.154,.161],[7.418,.658],[8.212,1.268],[8.771,2.191],[9.023,3.09],[9.029,3.59]]
  // The two halves share a fine seam. On the back this sits just
  // under the first rib, independently of the front navigation keys.
  const seamY=10.15
  const housing=shellHalf(back,m.piano,{w:43.864,top:50.956,bottom:seamY+.045,r:4.749,profile,bow:1.64})
  const camera=group(back,0,22.596,9.07)
  camera.userData.action='jack'
  const bore=outline(0,0,7.184,7.184,3.591)
  cutOpening(housing,camera,bore,1.46)
  // The aluminium picks up the broad return just below the ribs.
  // Preserve the darker rolled end and the independent front finish.
  const aluminium=m.accent.clone()
  aluminium.color=m.accent.color
  aluminium.onBeforeCompile=shader=>{
    m.accent.onBeforeCompile.call(aluminium,shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float high=smoothstep(-31.,29.,casePoint.y);
      float across=1.-smoothstep(.129,.924,abs(r.y+.185*r.x-.409));
      float roll=smoothstep(26.417,30.253,-casePoint.y);
      float flank=smoothstep(17.49,21.79,abs(casePoint.x));
      float rim=1.-smoothstep(.062,.53,abs(abs(r.x)-.612));
      outgoingLight+=diffuseColor.rgb*(.072+.148*high)*(.55+.45*across);
      vec3 brushed=diffuseColor.rgb*(.796+.217*rim+.076*across);
      outgoingLight=mix(outgoingLight,brushed,.876*max(roll,flank));
      outgoingLight*=1.-roll*(.467+.256*across);
      #include <opaque_fragment>`)
  }
  rollHighlights(aluminium,.782,.994)
  shellHalf(back,aluminium,{w:43.864,top:seamY-.045,bottom:-50.956,r:4.697,profile,bow:1.64,upper:false})
  const brand=print(back,wordmark('#ffffff'),0,-39.847,9.045,24.364,2.942,0,.362)
  const ribFinish=finish(0x0d0e12,.173,.502,{envMapIntensity:1.622})
  ribFinish.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float shoulder=smoothstep(.08,.451,normal.y);
      outgoingLight+=vec3(.91,.942,1.)*.075*shoulder;
      #include <opaque_fragment>`)
  }
  for(let j=0;j<11;j++) {
    const y=seamY+.47+j*1.155
    // Rolled ends carry the ribs around the back cover.
    const rib=form(back,ribFinish,0,y,43.82,.706,.126,[
      [6.98,.13,{width:42.91}],[7.66,.046,{width:42.5}],
      [8.56,.013,{width:40.671}],[9.069,.035,{width:38.174}],
      [9.263,.142,{width:37.78}],[9.34,.235,{width:37.42}],
    ],{steps:3})
    // End the narrow ribs at both metal surrounds. The underlying
    // housing still supports the lens rim and the small portrait mirror.
    if(y>camera.position.y-6.66)cutOpening(rib,camera,outline(0,0,12.81,12.81,6.404),1.46)
    if(y>camera.position.y-3.18)cutOpening(rib,camera,outline(12.728,0,5.85,5.85,2.924),.07)
  }
  // Two ribs meet the flanks of the release triangle. The top edge
  // remains below the engraved camera surround.
  function triangle(width,top,point) {
    const path=new T.Path()
    path.moveTo(-width/2,top)
    path.lineTo(0,point)
    path.lineTo(width/2,top)
    path.closePath()
    return path
  }
  plate(back,m.dark,triangle(3.554,14.326,11.835),[],8.993,9.361,.074)
  plate(back,m.graphite,triangle(3.004,14.164,12.174),[],9.288,9.409,.053)
  // The smaller resin crescent faces the top left of this badge.
  const badge=rearEmblem(back,0,38.22,9.029,4.54,{color:0x008568,rise:.492})
  badge.rotation.z=-1.808
  const resin=badge.getObjectByName('Green inset').material
  const enamel=resin.onBeforeCompile
  resin.onBeforeCompile=shader=>{
    enamel(shader)
    shader.vertexShader='varying vec2 enamelXY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nenamelXY=position.xy;')
    shader.fragmentShader='varying vec2 enamelXY;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float sky=1.-smoothstep(.018,.723,length(enamelXY/4.54+.286*ray.xy));
      float rim=smoothstep(.52,.782,length(enamelXY)/4.54);
      outgoingLight=outgoingLight*(.72+.59*rim)+vec3(.017,.162,.103)*sky+vec3(.158)*pow(sky,7.);
      #include <opaque_fragment>`)
  }
  // The engraved ring is the high point. Recess the optics behind
  // its bevel and leave a dark stepped tunnel around the small lens.
  turned(camera,m.trim,0,6.402,[[-.175,.05],[.214,.03],[.286,2.843],[-1.432,2.843]],true)
  turned(camera,m.pearl,0,6.206,[[.113,.066],[.385,.017],[.44,.19],[.44,2.417],
    [.404,2.772],[.156,3.091],[-.499,3.164]],true)
  torus(camera,m.chrome,0,0,.397,6.041,.174)
  torus(camera,m.steel,0,0,.238,3.192,.084)
  disc(camera,m.black,0,0,-.831,3.41,.943)
  optic(camera,m,0,0,-.343,2.797,{rearGlass:0x36373b})
  const trim=canvasMap(385,385,c=>{
    c.translate(192.5,192.5)
    c.font='bold 43px Arial';c.textAlign='center'
    c.fillStyle='#393742'
    for(const [s,angle] of [['3.3 mm',PI/2],['1:2.8',-PI/2]]) {
      c.save()
      c.rotate(angle)
      const spacing=c.measureText(s).width/142
      c.rotate(-spacing/2)
      for(const ch of s) {
        const advance=c.measureText(ch).width/142
        c.rotate(advance/2)
        c.fillText(ch,0,-134)
        c.rotate(advance/2)
      }
      c.restore()
    }
  })
  print(camera,trim,0,0,.46,12.196,12.196)
  disc(camera,m.graphite,12.728,0,.081,2.913,.306)
  turned(camera,m.mirror,12.728,2.819,[
    [.17,.191],[.25,.034],[.394,.158],[.532,.553],[.639,1.157],[.686,1.906],
  ])
  torus(camera,m.chrome,12.728,0,.317,2.647,.152)
  return brand.material
}

function createPhone(map) {
  const m=finishes(),root=new T.Group(),buttons=new Map(),navLights=[]
  m.piano=new T.MeshPhysicalMaterial({color:0x040507,roughness:.127,metalness:.378,clearcoat:1,clearcoatRoughness:.063,envMapIntensity:1.41})
  rollHighlights(m.piano,.76,.993)
  rollHighlights(m.chrome,.712,.969)
  m.polish=rollHighlights(plating(0xb4b7bb,1.094,.017),.607,.936)
  m.mirror=plating(0x5f646d,1.82,.079)
  // Horizontal grain, visible only in close-up on the metal lower half.
  m.accent=finish(0xe6e8e9,.241,.492,{envMapIntensity:1.34,map:canvasMap(384,1536,(c,w,h)=>{
    for(let y=0;y<h;y++) {
      const k=243+Math.round(5*Math.sin(y*8743.174)+3*Math.sin(y*331.219))
      c.fillStyle='rgb('+k+','+k+','+k+')';c.fillRect(0,y,w,1)
    }
    for(let i=1;i<=38000;i++) {
      const v=Math.sin(i*841.379)*4958.147
      const u=Math.cos(i*131.797)*2412.565
      c.fillStyle=i%4?'#080d1408':'#ffffff68'
      c.fillRect(w*(u-Math.floor(u)),h*(v-Math.floor(v)),.89,1.73)
    }
  })})
  m.accent.onBeforeCompile=shader=>{
    // The planar front UVs collapse at the end wall. Let the rolled
    // edge pick up its own run of brushed aluminium in the XZ plane.
    shader.vertexShader='varying vec3 casePoint; varying float endFace;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ncasePoint=position;endFace=abs(normal.y);')
    shader.fragmentShader='varying vec3 casePoint; varying float endFace;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      vec2 edgeUv=vec2(.5+casePoint.x/44.,.393+casePoint.z/55.);
      diffuseColor*=mix(texture2D(map,vMapUv),texture2D(map,edgeUv),smoothstep(.26,.79,endFace));
      `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float broad=1.-smoothstep(.012,.143,abs(r.y+.14*r.x+.15));
      float thin=1.-smoothstep(.005,.042,abs(r.y+.14*r.x-.112));
      float shoulder=1.-smoothstep(.014,.195,abs(abs(r.x)-.594));
      outgoingLight+=diffuseColor.rgb*(.089+.159*broad+.093*thin+.129*shoulder);
      #include <opaque_fragment>`)
  }
  const band=finish(0xd9dcdd,.407,.39,{envMapIntensity:.935})
  rollHighlights(m.accent,.731,.982)
  band.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 railSection;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nrailSection=vec3(position.yz,abs(normal.x));')
    shader.fragmentShader='varying vec3 railSection;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float side=smoothstep(.31,.91,railSection.z);
      float satin=.5+.5*cos(.413*railSection.y+.006*railSection.x-.673*ray.x);
      outgoingLight*=1.-side*(.291-.231*satin);
      vec3 glint=max(outgoingLight-.635,vec3(0.));
      outgoingLight=min(outgoingLight,vec3(.635))+glint/(1.+3.1*glint);
      #include <opaque_fragment>`)
  }
  const mid=slab(root,band,0,0,44,102,4.195,-5.747,5.814,1.599,{bow:1.482,steps:17})
  const profile=[[4.514,.182],[5.448,.064],[6.688,.188],[7.831,.591],[8.421,1.182],[8.694,2.129],[8.82,2.93],[8.824,3.47]]
  const face=shellHalf(root,m.piano,{w:43.916,top:50.936,bottom:navY+.031,r:4.449,profile,bow:1.642})
  const chin=shellHalf(root,m.accent,{w:43.916,top:navY-.031,bottom:-50.935,r:4.304,profile,bow:1.642,upper:false})
  const carrier=carrierMark(root,chin)
  // This window fits into the black fascia. The upper ring wraps
  // around its outside edge and the lower shelf carries the mask.
  const recess=group(root,0,screenY,9.187)
  recess.userData.action='slide'
  cutOpening(face,recess,outline(0,0,33.034,39.781,.87),2.413,m.black)
  plate(recess,m.graphite,outline(0,0,33.002,39.742,.843),
    [outline(0,0,32.887,39.618,.806)],-1.522,-.271,.026)
  plate(recess,m.black,outline(0,0,32.966,39.707,.852),
    [outline(0,0,30.814,37.982,.466)],-1.608,-.671,.038)
  // A smoked inner retaining ledge should not appear as a second
  // silver rectangle through the unpowered viewing window.
  const trim=finish(0x161820,.556,.437,{envMapIntensity:.453})
  const {lcd}=screen(root,{...m,trim},[],map,{y:screenY,z:9.187,w:28.672,h:35.84,windowW:32.711,windowH:39.439,mask:m.black,r:.738,reflection:1.19})
  lcd.name='128 × 160 CSTN'
  lcd.material.fragmentShader=stn
  print(root,wordmark('#acaeb5'),-.083,41.261,8.854,24.157,2.924)
  slab(root,m.graphite,0,46.042,15.797,3.179,1.537,8.551,8.96,.148)
  plate(root,m.piano,outline(0,46.042,15.477,2.931,1.447),[outline(0,46.042,13.588,1.575,.765)],8.886,9.142,.097)
  // The acoustic lining is recessed beneath the piano-black rim.
  const lining=finish(0x030409,.794,.811,{envMapIntensity:.138})
  const rib=finish(0x13141b,.563,.412,{envMapIntensity:.374})
  slab(root,lining,0,46.042,13.826,1.766,.877,8.86,8.997,.063)
  for(let i=-15;i<=15;i++)slab(root,rib,i*.403,46.042,.084,1.258,.037,8.969,9.055,.036,{steps:2})
  legacyPort(root,m,mid)
  buttonsAndControl(root,m,buttons,navLights)
  details(root,m)
  const rearInk=reverse(root,m)
  function paint({color,edge,ink}) {
    m.accent.color.set(color)
    m.edge.color.set(edge)
    rearInk.color.set(ink)
    carrier.visible=color===paints[0].color
  }
  paint(paints[0])
  return {root,buttons,navLights,paint,slide(){}}
}

export const handset={
  id:'t610',brand:'Sony Ericsson',model:'T610',series:'T Series',
  accent:'#3a669a',pixels:[128,160],finishes:paints,createPhone,standby,
  hint:'点左侧相机键转到背面，近看磨纹、镜头和银绿色徽标。',
  controlIcon:'turn',detailIcons:['camera','turn'],
  home:{pitch:-.171,yaw:.421,roll:-.201,zoom:1.253},
  states:[{value:1,label:'查看正面',yaw:.421,roll:-.201},{value:0,label:'查看背面',yaw:PI-.293,roll:.137,keypad:false}],
  views:{
    lcd:{y:screenY,z:7.858,width:48,height:57,open:1},
    keypad:{y:-30.665,z:9.53,width:49,height:46,open:1},
    navigation:{y:navY,z:9.76,width:47,height:39,open:1,label:'导航摇杆'},
    top:{pitch:-1.481,y:-50.436,z:.379,width:51.1,height:33,open:1,label:'数据接口'},
    jack:{yaw:PI,y:26.736,z:-9.22,width:54,height:55,open:0,label:'相机与徽标'},
    adapter:{yaw:1.448,roll:PI/2,x:-21.94,y:29.02,z:0,width:65,height:42,open:1,label:'相机与音量键'},
  }
}
