import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { canvasMap, finish, group, mesh } from '../parts.js'

// The squared-off lettering on the early T series.
export function squareWordmark(ink) {
  return canvasMap(1110,140,c=>{
    c.scale(5,5)
    c.translate(8,2)
    c.lineWidth=3.3
    c.lineJoin='round'
    c.strokeStyle=ink
    c.stroke(new Path2D(`
      M16 1.7H6Q1.7 1.7 1.7 6T6 10.5H12Q16 10.5 16 15T12 19.5H1
      M24 7H30Q34 7 34 11V16Q34 19.5 30 19.5H24Q20 19.5 20 16V11Q20 7 24 7Z
      M39 21V7H48Q52 7 52 11V21 M57 5.5V16Q57 19.5 61 19.5H70M70 5.5V20Q70 24.5 66 24.5H57
      M99 1.7H89Q85 1.7 85 6V15Q85 19.5 89 19.5H99 M85 10.5H98
      M104 21V11Q104 7 108 7H115 M119 5.5V21M119 0V3
      M136 7H129Q124 7 124 11V16Q124 19.5 129 19.5H136
      M153 7H144Q140 7 140 10T144 13H149Q153 13 153 16.3T149 19.5H140
      M170 7H161Q157 7 157 10T161 13H166Q170 13 170 16.3T166 19.5H157
      M178 7H184Q188 7 188 11V16Q188 19.5 184 19.5H178Q174 19.5 174 16V11Q174 7 178 7Z
      M193 21V7H202Q206 7 206 11V21`))
  })
}

// The ink mask and the narrow foil highlight share the same letter
// outlines. No second, offset copy of the lettering can detach in profile.
export function foilWordmark(parent,x,y,z,width,height,color) {
  const map=squareWordmark('#fff')
  const foil=finish(color,.217,.486,{map,transparent:true,depthWrite:false})
  foil.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec2 d=vec2(2.5/1110.,2.5/140.);
      float raised=texture2D(map,vMapUv+d).a-texture2D(map,vMapUv-d).a;
      float card=1.-smoothstep(.014,.22,abs(ray.x-.32*ray.y-.251));
      vec3 base=mix(diffuseColor.rgb,outgoingLight,.362);
      outgoingLight=base*(.958+.216*card+.47*raised)+vec3(.561)*max(0.,raised);
      #include <opaque_fragment>`)
  }
  const label=mesh(parent,new T.PlaneGeometry(width,height),foil,x,y,z)
  label.rotation.z=Math.PI/2
  label.name='Sony Ericsson foil'
  return label
}

// Local +Y points to the earpiece. The two green areas follow a common
// spherical crown, leaving a polished silver web between their edges.
export function rearEmblem(parent,x,y,z,radius,{color=0x00735f,rise=.532}={}) {
  const badge=group(parent,x,y,z)
  badge.name='Sony Ericsson rear emblem'
  const green=new T.MeshPhysicalMaterial({
    color,roughness:.241,metalness:.255,clearcoat:.811,clearcoatRoughness:.086,envMapIntensity:1.148,
  })
  const silver=finish(0xd5d8d6,.201,.741,{envMapIntensity:1.42})
  const seat=finish(0x252527,.439,.195)
  green.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      vec2 key=ray.xy-vec2(.287,.277);
      vec2 fill=ray.xy+vec2(.346,.137);
      float facing=smoothstep(.12,.883,ray.z);
      float glare=exp(-dot(key*key,vec2(28.,103.)))+.42*exp(-dot(fill*fill,vec2(84.,24.)));
      float line=1.-smoothstep(.014,.071,abs(ray.x+.419*ray.y-.529));
      float edge=pow(1.-clamp(dot(eye,normal),0.,1.),1.48);
      outgoingLight=outgoingLight*(1.-.591*edge)+diffuseColor.rgb*(.147+.49*glare)
        +vec3(.882,.987,1.)*(.269*glare+.077*line)*facing;
      #include <opaque_fragment>`)
  }
  const profile=(mat,path)=>{
    const pts=path.map(([r,h])=>new T.Vector2(radius*r,h))
    mesh(badge,new T.LatheGeometry(pts,128).rotateX(Math.PI/2),mat,0,0,0)
  }
  profile(seat,[[0,-.089],[.969,-.089],[1,-.018],[.993,.061],[.968,.101],[0,.101]])
  const fall=rise-.109
  const face=r=>rise-fall*(r/.951)**2
  const crown=[[0,.031],[.953,.032],[.972,.082]]
  for(let i=40;i>=0;i--){
    const r=.951*i/40
    crown.push([r,face(r)])
  }
  profile(silver,crown)
  silver.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float band=1.-smoothstep(.016,.173,abs(ray.x+.478*ray.y+.146));
      float sheen=.5+.5*cos(ray.x*6.9-ray.y*4.12);
      float rail=1.-smoothstep(.016,.173,abs(ray.y-.308*ray.x-.391));
      outgoingLight=outgoingLight*.477+vec3(.96,.973,1.)*(.11+.335*sheen+.388*band+.387*rail);
      #include <opaque_fragment>`)
  }
  const lobes=[
    [[.035,-.761],[.176,-.429,-.147,-.158,-.294,.099],
      [-.498,.445,-.325,.725,-.024,.778],[.435,.891,.865,.473,.804,-.113],
      [.756,-.501,.372,-.804,.035,-.761]],
    [[-.786,.038],[-.726,.241,-.472,.136,-.304,-.038],
      [-.114,-.241,-.062,-.483,-.171,-.602],[-.383,-.838,-.887,-.28,-.786,.038]],
  ]
  const tessellate=new TessellateModifier(.224,7)
  for(const [at,...segments] of lobes){
    const path=new T.Shape()
    path.moveTo(at[0]*radius,at[1]*radius)
    for(const points of segments)path.bezierCurveTo(...points.map(v=>v*radius))
    path.closePath()
    const blank=new T.ExtrudeGeometry(path,{
      depth:.021,curveSegments:12,bevelSegments:3,bevelSize:.039,bevelThickness:.027,
    })
    const part=tessellate.modify(blank)
    blank.dispose()
    const {position:p,normal:n}=part.attributes
    for(let i=0;i<p.count;i++){
      const px=p.getX(i),py=p.getY(i)
      p.setZ(i,p.getZ(i)+face(Math.hypot(px,py)/radius))
      const tilt=n.getZ(i)*2*fall/(radius*.951)**2
      n.setXY(i,n.getX(i)+px*tilt,n.getY(i)+py*tilt)
    }
    part.normalizeNormals()
    mesh(badge,part,green,0,0,0).name='Green inset'
  }
  return badge
}
