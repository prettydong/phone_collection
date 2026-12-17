import * as T from 'three'
import { finish, canvasMap, disc, group, form, mesh, print, slab, torus } from '../parts.js'
import { cutOpening, outline, plate } from '../openings.js'
import { panel, lens } from '../handset.js'
import { cameraLens } from './compact-optics.js'

export const PI = Math.PI

export function finishes() {
  return {
    graphite:finish(0x2a2c30,.38,.24),
    black:finish(0x090b0e,.41),
    gap:finish(0x050507,.64),
    trim:finish(0x535559,.326,.49),
    white:finish(0xf3f1eb,.32,.054),
    pearl:finish(0xd9d8d2,.308,.226),
    silver:finish(0xe1e2e2,.319,.41),
    steel:finish(0xb4b7be,.337,.63),
    chrome:finish(0xe8ebee,.215,.812),
    dark:finish(0x777c82,.39,.51),
    glass:finish(0x0c1016,.12,.58),
    gold:finish(0xe4b064,.281,.57),
    accent:finish(0xffffff,.33,.13),
    edge:finish(0xffffff,.41,.24),
  }
}

export function title(value, color='#e5e7eb', weight=600, italic=false) {
  return canvasMap(768,120,c=>{
    c.fillStyle=color
    c.textAlign='center'
    c.font=(italic?'italic ':'')+weight+' 100px Arial'
    c.fillText(value,384,97,752)
  })
}

// Compound resin and polished metal ball with a separate paint transfer.
export function emblem(parent,m,x,y,z,r=3) {
  const mark=group(parent,x,y,z)
  disc(mark,m.dark,0,0,.021,r,.12)
  disc(mark,m.chrome,0,0,.129,r*.977,.16)
  torus(mark,m.chrome,0,0,.196,r*.9,r*.08)
  const art=canvasMap(256,256,c=>{
    c.translate(128,128)
    c.beginPath(); c.arc(0,0,123,0,2*PI); c.clip()
    const tint=c.createRadialGradient(-41,-37,2,-3,1,129)
    tint.addColorStop(0,'#cbf375'); tint.addColorStop(.48,'#57b636')
    tint.addColorStop(.81,'#01783a'); tint.addColorStop(1,'#08432d')
    c.fillStyle=tint; c.fillRect(-128,-128,256,256)
    const silver=c.createLinearGradient(0,-126,86,114)
    for(const [t,color] of [[0,'#eff6fc'],[.33,'#dfe9fa'],[.47,'#868a93'],[.62,'#f9fbff'],[1,'#96979c']])silver.addColorStop(t,color)
    c.fillStyle=silver
    c.fill(new Path2D('M-140 39Q-112 -73 16 -138H72C-41 -81 -112 39 20 -12C120 -53 126 34 59 141H-16C119 24 67 -53 -35 19Q-93 52 -78 120Z'))
    c.fillStyle='#ffffff8a'; c.beginPath(); c.ellipse(-57,-57,43,24,-.73,0,7); c.fill()
  })
  print(mark,art,0,0,.236,r*1.82,r*1.82)
}

// Real air space between the panel and the inner edge of the mask. "z"
// is the display face, measured in the enclosing body section's frame.
export function screen(parent,m,shells,map,{y,z,w,h,windowW,windowH,mask,offset=0,r=.7,reflection=1,fascia}) {
  const frame=group(parent,0,y,z)
  frame.userData.action='slide'
  const open=outline(0,0,w+2.14,h+2.14,.46)
  for(const shell of shells) cutOpening(shell,frame,open,2.4)
  slab(frame,m.gap,0,0,w+2.31,h+2.31,.6,-2.52,-1.4,.074)
  const lcd=panel(frame,map,0,0,-1.329,w,h)
  plate(frame,m.trim,outline(0,0,w+2.29,h+2.29,.49),[outline(0,0,w+.28,h+.28,.179)],-1.44,-1.26,.044)
  plate(frame,m.black,outline(0,0,w+2.19,h+2.19,.58),[outline(0,0,w+1.19,h+1.19,.32)],-1.31,-.643,.045)
  plate(frame,mask,outline(0,offset,windowW-.11,windowH-.11,r),[outline(0,0,w+.62,h+.62,.351)],-.726,-.509,.034)
  // Some phones carry a single clear fascia over the surround as well
  // as the display. Its outline is independent of the black LCD mask.
  const cover=fascia
    ? lens(frame,0,fascia.y-y,0,fascia.w,fascia.h,fascia.r,.472,
        {reflection,bow:fascia.bow,steps:22,sideSteps:16,exponent:2.18})
    : lens(frame,0,offset,0,windowW,windowH,r,.472,{reflection})
  if(fascia)cover.material.uniforms.aperture.value.set(w/2,h/2,y-fascia.y)
  return {frame,cover,lcd}
}

// The W550 and K800 expose the same 12-position connector. The housings
// around it are different, including the W550's tethered dust flap.
export function fastPort(p,m,shell) {
  p.name='FastPort'
  p.userData.action='top'
  cutOpening(shell,p,outline(0,0,20.19,4.92,.26),4.71)
  slab(p,m.gap,0,0,20.29,5.01,.266,-4.85,-4.57,.1)
  plate(p,m.graphite,outline(0,0,20.12,4.88,.25),[outline(0,0,18.97,3.97,.18)],-4.67,-.338,.071)
  plate(p,m.trim,outline(0,0,20.15,4.903,.25),[outline(0,0,19.81,4.565,.24)],-.96,-.222,.057)
  slab(p,m.gap,0,0,11.96,4.28,.119,-4.59,-1.18,.08)
  slab(p,m.graphite,0,-1.14,11.79,2.03,.062,-2.46,-.657,.045)
  for(const s of [-1,1]) {
    slab(p,m.graphite,s*5.55,.03,.82,3.99,.1,-4.54,-.45,.094)
    // Each upper latch tongue seats in the black back wall at z = -4.57.
    slab(p,m.trim,s*7.77,1.54,2.97,.151,.038,-4.59,-2.85,.036)
  }
  for(let i=0;i<12;i++) {
    const x=(i-5.5)*.835
    slab(p,m.black,x,.789,.75,2.079,.043,-1.28,-.948,.044)
    const tab=group(p,x,.79,-.972)
    tab.rotation.x=-.105
    slab(tab,m.gold,0,0,.514,1.73,.091,-.048,.283,.115)
  }
}

export function grille(parent,m,x,y,z,w,h,r,spacing=.969,metal=false) {
  const bezel=group(parent,x,y,z)
  slab(bezel,m.gap,0,0,w,h,r,-.41,.029,.148)
  const art=canvasMap(Math.round(w*25),Math.round(h*25),(c,tw,th)=>{
    c.translate(tw/2,th/2); c.scale(tw/w,th/h)
    c.beginPath(); c.roundRect(-w/2,-h/2,w,h,r); c.clip()
    c.fillStyle=metal?'#c4c4c1':'#35373a'
    c.fillRect(-w/2,-h/2,w,h)
    let even=false
    for(let v=-h/2;v<h/2+spacing;v+=spacing*.91){
      even=!even
      for(let u=-w/2+(even?spacing*.5:0);u<w/2+spacing;u+=spacing){
        c.fillStyle='#ffffff56';c.beginPath();c.arc(u,v+.05,spacing*.375,0,7);c.fill()
        c.fillStyle='#050507'; c.beginPath();c.arc(u,v,spacing*.36,0,7);c.fill()
      }
    }
  })
  print(bezel,art,0,0,.039,w-.09,h-.09)
  return bezel
}

// A shallow optical surface over the pupil. Reflections follow the view
// direction, so they can leave the centre clear as the phone turns.
export function cameraGlass(parent,r,seat,crown,opacity=.23) {
  const glass=new T.MeshPhysicalMaterial({
    color:0x8996a3,transparent:true,opacity,depthWrite:false,
    clearcoat:.96,clearcoatRoughness:.072,roughness:.125,ior:1.52,
    metalness:.417,envMapIntensity:1.81,
  })
  const cap=new T.SphereGeometry(r,64,22,0,2*PI,0,PI/2)
  // Keep the stronger curvature of the internal optic in the normals
  // while the actual protective window fits beneath the sliding cover.
  cap.rotateX(PI/2).scale(1,1,.487)
  const p=cap.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*(crown-seat)/(r*.487))
  return mesh(parent,cap,glass,0,0,seat)
}

export function optic(parent,m,x,y,z,r,{rearGlass}={}) {
  const port=group(parent,x,y,z)
  disc(port,m.black,0,0,0,r,.135)
  torus(port,m.trim,0,0,.074,r*.921,r*.069)
  if(rearGlass){
    // Subdued IR coating, with a much smaller entrance pupil than the
    // outer lens. Both retaining rings bear on the rear carrier.
    disc(port,m.glass,0,0,.083,r*.839,.074)
    for(const f of [.675,.747])torus(port,m.graphite,0,0,.118,r*f,r*.019)
    torus(port,m.trim,0,0,.127,r*.604,r*.022)
    disc(port,finish(rearGlass,.241,.326),0,0,.149,r*.588,.084)
    torus(port,m.graphite,0,0,.189,r*.409,r*.009)
    cameraLens(port,0,0,.187,r*.37,.086,{color:rearGlass,pupil:.465,reflection:.293})
    cameraGlass(port,r*.601,.17,.289)
    return port
  }
  disc(port,m.glass,0,0,.101,r*.839,.089)
  for(const f of [.67,.73]) torus(port,m.graphite,0,0,.177,r*f,r*.022)
  disc(port,finish(0x12233a,.103,.491),0,0,.196,r*.603,.078)
  disc(port,m.gap,0,0,.252,r*.323,.061)
  const flash=canvasMap(256,256,c=>{
    for(const [u,v,s,color] of [[67,81,61,'#7687fcaf'],[169,175,78,'#4de6b882'],[82,77,17,'#f2fcffdb']]){
      const g=c.createRadialGradient(u,v,0,u,v,s)
      g.addColorStop(0,color);g.addColorStop(1,'#22345000');c.fillStyle=g;c.fillRect(0,0,256,256)
    }
  })
  print(port,flash,0,0,.29,1.62*r,1.62*r)
  return port
}

export function symbol(code) {
  return canvasMap(245,160,c=>{
    c.fillStyle=c.strokeStyle='#fff'; c.lineWidth=13
    if(code==='back') {
      c.fill(new Path2D('M80 72L16 41L80 10V31H166C244 31 247 138 161 138H46V119H162C219 119 219 51 166 51H80Z'))
    } else if(code==='soft') c.fillRect(13,73,219,17)
    else if(code==='camera') {
      c.stroke(new Path2D('M23 44H79V23H142V44H222V139H23Z'))
      c.beginPath();c.arc(122,90,34,0,7);c.stroke()
    } else if(code==='globe') {
      c.beginPath();c.arc(123,80,70,0,7);c.stroke()
      c.beginPath();c.ellipse(123,80,33,69,0,0,7);c.stroke()
      c.stroke(new Path2D('M57 56H188M57 104H188'))
    } else if(code==='play') c.fill(new Path2D('M14 17L112 80L14 143Z M132 19H164V141H132Z M193 19H225V141H193Z'))
    else if(code==='activity') c.fill(new Path2D('M38 9H110V72H38ZM130 9H202V72H130ZM38 89H110V152H38ZM130 89H202V152H130Z'))
    else {c.font='600 142px Arial';c.textAlign='center';c.fillText(code,122,134)}
  })
}

export function glowMark(p,navLights,code,x,y,z,w,h,ink,glow,angle=0) {
  const mat=finish(ink,.39,.068,{map:symbol(code),alphaTest:.17,emissive:glow,emissiveIntensity:0})
  const mark=mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z)
  mark.rotation.z=angle
  navLights.push(mat)
  return mark
}

export function dial(parent,buttons,i,x,y) {
  const cap=group(parent,x,y)
  cap.userData.action='key:'+'123456789*0#'[i]
  cap.name='Key '+cap.userData.action.slice(-1)
  const button={key:cap}
  buttons.set(cap.userData.action,button)
  return button
}

// Digit strokes use the square gothic forms printed on the original caps.
export const figures = [
  'M12 2Q5 2 5 10V42Q5 50 12 50H34Q41 50 41 42V10Q41 2 34 2Z',
  'M13 3H26V50',
  'M5 5Q5 2 11 2H33Q41 2 41 9V18Q41 25 33 25H12Q5 25 5 33V50H41',
  'M5 2H34Q41 2 41 10V18Q41 25 34 25H14M34 25Q41 25 41 32V42Q41 50 34 50H5',
  'M35 50V2H30L3 34V37H44',
  'M40 2H6V24H34Q41 24 41 32V42Q41 50 33 50H7',
  'M40 3H13Q5 3 5 12V42Q5 50 13 50H34Q41 50 41 42V31Q41 24 34 24H5',
  'M4 2H42V5L17 50',
  'M13 2Q5 2 5 10V17Q5 25 13 25H34Q41 25 41 17V10Q41 2 34 2ZM13 25Q5 25 5 33V42Q5 50 13 50H34Q41 50 41 42V33Q41 25 34 25',
  'M5 49H33Q41 49 41 41V10Q41 2 33 2H12Q5 2 5 10V20Q5 27 12 27H41',
  'M2 26H44M12 6L34 46M34 6L12 46',
  'M14 3V49M32 3V49M3 15H43M3 37H43',
]

export function keyMaterial(i,background,ink,glow,column=false,metal=.09) {
  const tSeries=background==='#e1e3e6'
  function legend(lit) {
    return canvasMap(column?330:454,column?303:217,(c,w,h)=>{
      c.fillStyle=lit?'#000':background
      c.fillRect(0,0,w,h)
      if(lit){c.shadowColor=glow;c.shadowBlur=10}
      c.fillStyle=c.strokeStyle=lit?glow:ink
      const upper=column?i<3?24:i>8?-7:4:0
      c.save()
      c.translate(column?w*.5-29:85,column?48+upper:61)
      c.scale(column?1.39:1.836,column?1.893:1.843)
      c.lineWidth=tSeries?5.39:column?6.61:4.63
      c.lineCap='square'; c.lineJoin='round'
      c.stroke(new Path2D(figures[i===9?10:i===10?0:i===11?11:i+1]))
      c.restore()
      c.lineWidth=6
      c.textAlign='center'
      const letters=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','a/A','+','↵'][i]
      if(i===0) {
        const x=column?166:286,y=column?188+upper:111
        const line=new Path2D()
        if(!tSeries) {
          c.strokeRect(x-75,y-18,73,44)
          c.stroke(new Path2D('M'+(x-75)+' '+(y-18)+'l36 26 37 -26'))
        }
        line.moveTo(x+11,y+16);line.lineTo(x+52,y+16)
        for(const a of [11,52]) {line.moveTo(x+a+13,y+4);line.arc(x+a,y+4,13,0,7)}
        c.stroke(line)
      } else if(tSeries && i===11) {
        // The T610 has just the open space mark beside #.
        c.lineWidth=9
        c.stroke(new Path2D('M229 92V120H322V92'))
      } else {
        const py=column?216+upper:132
        c.font=(column?'600 ':'500 ')+(i===10?78:column?68:59)+'px "Arial Narrow",Arial'
        c.fillText(letters,column?i===11?134:166:i===11?219:275,py,column?172:147)
      }
      if(i===11&&!tSeries){
        c.save()
        c.translate(column?206:310,column?190+upper:109);c.scale(.837,.837)
        c.stroke(new Path2D('M-26 11V-31L21 -13V31 M-48 -22L42 15'))
        for(const [x,y] of [[-36,17],[11,34]]){c.beginPath();c.ellipse(x,y,15,9,-.21,0,7);c.fill()}
        c.restore()
      }
    })
  }
  return finish(0xffffff,.345,metal,{map:legend(false),emissiveMap:legend(true),emissive:0xffffff,emissiveIntensity:0})
}
// Rounded short ends and a square, flush mating edge on two-tone covers.
export function shellHalf(parent,mat,{w,top,bottom,r,profile,bow=0,upper=true}) {
  const h=top-bottom, sign=upper?1:-1
  const curve=(x,y)=>-sign*bow*(2*x/w)**2*(.5+sign*y/h)
  const loops=profile.map(([z,inset])=>[z,inset,{height:h+inset,y:-sign*inset/2}])
  return form(parent,mat,0,(top+bottom)/2,w,h,upper?[r,.16]:[.16,r],loops,{curve,steps:16})
}

// Smooth metallised plastic reflects much narrower light strips than the
// satin cases. The polished keys share a camera-space studio, so highlights
// travel with the surface normal and stay continuous across a row.
export function plating(tone = 0x555357, gain = 1, grain = .045) {
  return new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color(tone)},gain:{value:gain},grain:{value:grain}},
    vertexShader:`
      varying vec3 positionEye;
      varying vec3 normalEye;
      varying vec3 surface;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        positionEye=p.xyz;
        normalEye=normalMatrix*normal;
        surface=position;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      uniform vec3 tone;
      uniform float gain;
      uniform float grain;
      varying vec3 positionEye;
      varying vec3 normalEye;
      varying vec3 surface;
      float panel(float p, float size, float width) {
        return 1.-smoothstep(size-width,size+width,abs(p));
      }
      void main(){
        vec3 v=normalize(-positionEye);
        vec3 n=normalize(normalEye);
        vec3 r=reflect(-v,n);
        vec2 q=r.xy+positionEye.xy/159.;
        float f=1.-clamp(dot(n,v),0.,1.);
        float diag=q.x-.34*q.y;
        float side=panel(abs(diag)-.477,.033,.024)+.64*panel(diag+.797,.117,.077);
        float top=panel(q.y+.18*q.x-.535,.104,.062)+.61*panel(q.y+.632,.029,.011);
        float fill=panel(q.y-.06*q.x-.201,.091,.064);
        float bounce=panel(q.x+.17*q.y-.25,.019,.021);
        float wall=.51+.31*cos(7.51*diag+1.23)+.18*sin(q.y*22.7+1.7);
        float line=fract(sin(dot(floor(surface.xy*vec2(14.,119.)),vec2(8.124,32.185)))*39801.);
        float brushing=1.+(line-.5)*grain;
        vec3 base=tone*(.56+wall*.97)*brushing;
        vec3 glint=mix(vec3(.855,.91,1.),vec3(1.,.975,.926),smoothstep(-.3,.5,q.y));
        float shine=(side*1.41+top*.952+fill*.109+bounce*.196)*gain;
        float rim=pow(f,1.58)*(.287+.5*wall);
        gl_FragColor=vec4(base+glint*(1.-exp(-shine-rim)),1.);
        #include <colorspace_fragment>
      }
    `
  })
}
