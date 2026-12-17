import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { group, mesh, finish, slab, disc, torus, canvasMap, print } from '../parts.js'
import { outline, plate, cutOpening } from '../openings.js'

export const PI = Math.PI

export function metals() {
  const m = {
    paint: finish(0xffffff,.31,.42), trim: finish(0xffffff,.33,.32),
    chrome: finish(0xecf2fb,.188,.82), silver: finish(0xcfd6de,.31,.56),
    gun: finish(0x4a4d55,.28,.57), dark: finish(0x24262e,.32,.32),
    gasket: finish(0x090b12,.52), deep: new T.MeshBasicMaterial({ color: 0x03040b }),
    optic: finish(0x0b153a,.153,.62), gold: finish(0xdaa452,.24,.69),
    glow: finish(0x354472,.321,0,{ emissive: 0x67befa, emissiveIntensity: 0 }),
  }
  return {
    m, root: new T.Group(), buttons: new Map(), navLights: [m.glow],
    paint(f) {
      m.paint.color.set(f.shell || f.color)
      m.trim.color.set(f.trim)
    },
  }
}

// Closed lathed annuli make the shadow lines between stacked rings visible
// at grazing angles without burying a pixel plane under an opaque cap.
export function collar(p,mat,x,y,z,outer,inner,h,b=.09) {
  b = Math.min(b,h*.45,(outer-inner)*.4)
  const section = [[inner,b],[inner+b,0],[outer-b,0],[outer,b],[outer,h-b],[outer-b,h],[inner+b,h],[inner,h-b],[inner,b]]
  const g = new T.LatheGeometry(section.map(([r,z])=>new T.Vector2(r,z)),96)
  g.rotateX(PI/2)
  return mesh(p,g,mat,x,y,z)
}

export function mark(p,m,x,y,z,r,reverse=false) {
  const q=group(p,x,y,z)
  disc(q,reverse ? m.chrome : m.gun,0,0,0,r,.1)
  torus(q,m.chrome,0,0,.061,r-.052,.065)
  const wing=new T.Shape()
  wing.moveTo(-.85*r,-.53*r)
  wing.lineTo(-.425*r,.76*r)
  wing.lineTo(0,-.24*r)
  wing.lineTo(.425*r,.76*r)
  wing.lineTo(.85*r,-.53*r)
  wing.bezierCurveTo(.6*r,.17*r,.31*r,.11*r,0,-.459*r)
  wing.bezierCurveTo(-.31*r,.11*r,-.6*r,.17*r,-.85*r,-.53*r)
  mesh(q,new T.ShapeGeometry(wing),reverse ? m.gasket : m.chrome,0,0,.064)
  return q
}

export function legend(p,str,x,y,z,w,h,col='#fff',a=0,style='600') {
  const map=canvasMap(Math.max(64,Math.round(96*w/h)),96,(c,W,H)=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.font=style+' 80px Arial, "Hiragino Kaku Gothic ProN", sans-serif'
    c.fillStyle=col
    c.translate(W/2,H*.54)
    c.scale((W-6)/Math.max(c.measureText(str).width,1),1)
    c.fillText(str,0,0)
  })
  return print(p,map,x,y,z,w,h,a)
}

export function screw(p,m,x,y,z,r=.6) {
  disc(p,m.gasket,x,y,z,r+.12,.15)
  torus(p,m.gun,x,y,z+.095,r,.074)
  disc(p,m.silver,x,y,z+.102,r-.08,.087)
  for (let i=0;i<3;i++) slab(p,m.dark,x,y,r*1.27,.127,.06,z+.14,z+.168,.011,{steps:2}).rotation.z=i*PI/3
}

export function optic(p,m,x,y,z,r) {
  const glass=group(p,x,y,z)
  disc(glass,m.gasket,0,0,0,r,.53)
  collar(glass,m.chrome,0,0,.181,r,.88*r,.25)
  collar(glass,m.gun,0,0,.21,.86*r,.724*r,.139)
  disc(glass,m.deep,0,0,.327,.73*r,.115)
  torus(glass,m.gun,0,0,.387,.603*r,.046)
  const d=mesh(glass,new T.SphereGeometry(.5*r,48,16),m.optic,0,0,.374)
  d.scale.z=.086
  disc(glass,m.deep,0,0,.56,.199*r,.104)
  for(const [u,v,s,color] of [[-.254,.247,.093,0x9cb1ff],[.225,-.216,.046,0xb67382]]) {
    disc(glass,new T.MeshBasicMaterial({color}),u*r,v*r,.606,s*r,.048)
  }
  return glass
}

export function action(p,act) {
  p.userData.action=act
  return p
}

export function key(kit,p,id,x,y,z,w,h,r,mat,depth=.39,shape) {
  const q=group(p,x,y)
  const {m,buttons}=kit
  const back=slab(p,m.gasket,x,y,w+.194,h+.194,r,z-depth-.105,z-depth*.66,.089,{steps:5})
  const cap=slab(q,mat,0,0,w,h,r,z-depth,z,depth*.395,{steps:6})
  if(shape){
    shape(back.geometry)
    shape(cap.geometry)
  }
  if(id) {
    action(q,id)
    buttons.set(id,{key:q,depth:Math.min(.141,depth*.426)})
  }
  return q
}

// Lamps illuminate the transparent stencil only. The supplied callback
// paints in local mm from the centre, with canvas Y increasing downwards.
export function ink(kit,parent,x,y,z,w,h,draw,color='#fff',emission='#a0cfff') {
  const mask=canvasMap(Math.round(w*24),Math.round(h*24),(c,W,H)=>{
    c.translate(W/2,H/2)
    c.scale(W/w,H/h)
    c.fillStyle=c.strokeStyle='#fff'
    c.textAlign='center'
    c.textBaseline='middle'
    draw(c)
  })
  const material=finish(color,.45,0,{map:mask,transparent:true,depthWrite:false,emissive:emission,emissiveMap:mask})
  const face=mesh(parent,new T.PlaneGeometry(w,h),material,x,y,z)
  face.renderOrder=1
  kit.navLights.push(material)
  return face
}

export function bowSlot(p,m,x,y,z,w,h,r=h*.5) {
  slab(p,m.gun,x,y,w+.28,h+.27,r+.14,z-.17,z+.049,.056)
  slab(p,m.deep,x,y,w,h,r,z-.09,z+.074,.053)
}

// A cutout through the chassis, dark recessed interior, insulated tongue,
// and separately modelled spring contacts. Local +Z faces the plug.
export function socket(parent,m,shells,w,h,pins,{micro=false,lip=m.gun,radius}={}) {
  const slot=outline(0,0,w,h,.56)
  for(const shell of shells) cutOpening(shell,parent,slot,4.26)
  const path=new T.Path()
  if(micro) {
    path.moveTo(-w/2+.3,-h/2+.33)
    path.lineTo(w/2-.3,-h/2+.33)
    path.lineTo(w/2-.3,0)
    path.lineTo(w/2-1,h/2-.33)
    path.lineTo(-w/2+1,h/2-.33)
    path.lineTo(-w/2+.3,0)
    path.closePath()
  }
  const hole=micro ? path : outline(0,0,w-.79,h-.74,.34)
  const collar=plate(parent,lip,outline(0,0,w+.88,h+.75,.79),[slot],-1.19,.17,.079)
  const ferrule=plate(parent,m.chrome,slot,[hole],-3.95,.065,.049)
  if(radius){
    // Bend the lip along the crown, tapering to a straight receptacle.
    for(const part of [collar,ferrule]){
      const original=part.geometry
      part.geometry=new TessellateModifier(.728,8).modify(original)
      original.dispose()
      const {position,normal}=part.geometry.attributes
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),z=position.getZ(i)+part.position.z
        const arc=Math.sqrt(radius*radius-x*x)
        const scale=.739*T.MathUtils.smoothstep(z,-1.09,-.018)
        position.setZ(i,position.getZ(i)-scale*(radius-arc))
        normal.setX(i,normal.getX(i)+normal.getZ(i)*scale*x/arc)
      }
      part.geometry.normalizeNormals()
    }
  }
  slab(parent,m.deep,0,0,w,h,.47,-4.39,-3.82,.1)
  const tw=w*(micro ? .56 : .846),th=h*.268
  slab(parent,m.gasket,0,.241,tw+.48,th+.165,.13,-4.13,-.47,.047)
  const mat=m.gold
  for(let i=0;i<pins;i++) {
    slab(parent,mat,(i-(pins-1)/2)*tw/pins,.20-th*.5,tw/pins*.45,.18,.06,-3.98,-.352,.04,{steps:3})
  }
}

export function border(parent,m,sign,y,z,width,height,actionName='') {
  const p=action(group(parent,sign*width/2,y,z),actionName)
  p.rotation.y=sign*PI/2
  slab(p,m.gasket,0,0,2.96,height+1,1.42,-1.15,.14,.212)
  slab(p,m.chrome,0,0,2.45,height,1.18,-.154,.604,.26)
  return p
}

export const digits='123456789*0#'

// Additional narrow strip lights for small polished parts. Evaluate them
// in reflection space, so a highlight walks around the case during a drag.
// A dim moving band on brushed metal preserves dark cutouts in the foil.
export function polished(mat, light=.18, lift=.09, metal=.6, grain=.025) {
  const controls=new T.Vector4(light,lift,metal,grain)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.motoFinish={value:controls}
    shader.vertexShader='varying vec3 motoPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n motoPoint=position;')
    shader.fragmentShader=`
      uniform vec4 motoFinish;
      varying vec3 motoPoint;
      float stripe(float d, float size){
        float blur=clamp(.55*fwidth(d),.0003,.037);
        return 1.-smoothstep(0.,size+blur,abs(d));
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      float grazing=1.-clamp(dot(eye,normal),0.,1.);
      float upper=ray.y+ray.x*.125;
      float lamp=1.3*stripe(ray.x-.61+.09*ray.y,.133)
         + 1.1*stripe(ray.x+.73-.061*ray.y,.091)
         + .73*stripe(upper-.62,.16)+.47*stripe(upper+.46,.17);
      lamp+=.55*stripe(ray.x-.53+.09*ray.y,.017)
         + .28*stripe(upper-.18,.066)+.7*stripe(ray.z+.35,.195);
      float film=clamp(.48+.22*sin(upper*21.)+.149*sin(upper*39.+.38)+.15*ray.x,.1,.97);
      vec3 colour=diffuseColor.rgb;
      vec3 lit=(outgoingLight-totalEmissiveRadiance);
      // Soft shoulder in the bright part of the response keeps anodized
      // edges distinct when they turn towards the main light.
      lit/=1.+.39*lit;
      float brush=motoFinish.z;
      float extra=motoFinish.y*(1.+brush*(1.73*film-.58));
      vec3 reflectivity=mix(vec3(.98,1.,1.036),colour,brush*.88);
      lit+=extra*colour+reflectivity*motoFinish.x*(lamp+.62*grazing*grazing);
      float n=dot(motoPoint,vec3(493.07,911.1,713.21));
      float sparkle=fract(52.982*fract(n*.0398))-.5;
      outgoingLight=lit*(1.+sparkle*motoFinish.w)+totalEmissiveRadiance;
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=> 'handset-studio-1'
  return mat
}

// A spun centre button catches a highlight on its tapered rim and has
// very fine turning marks on the shallow domed face.
export function turned(p,m,x,y,z,r,depth=.322) {
  const brushed=canvasMap(384,384,c=>{
    const g=c.createConicGradient(-.326,192,192)
    for(let i=0;i<=8;i++)g.addColorStop(i/8,i%2?'#999b9e':'#fefeff')
    c.fillStyle=g
    c.fillRect(0,0,384,384)
    for(let i=1;i<192;i++){
      c.beginPath()
      c.arc(192,192,i,0,PI*2)
      c.strokeStyle=i%2?'#2b323a22':'#ffffffe0'
      c.lineWidth=.51
      c.stroke()
    }
  })
  const cap=polished(finish(0xf7f6ef,.312,.41,{map:brushed}),.232,.229)
  const g=new T.SphereGeometry(r,56,12,0,2*PI,0,PI/2)
  g.rotateX(PI/2)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    g.attributes.uv.setXY(i,.5+pos.getX(i)/(2*r),.5+pos.getY(i)/(2*r))
    pos.setZ(i,pos.getZ(i)*depth/r)
  }
  g.computeVertexNormals()
  torus(p,m.chrome,x,y,z,r*.973,Math.min(.124,.048*r))
  return mesh(p,g,cap,x,y,z)
}
