import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { canvasMap, disc, finish, form, group, mesh, slab, torus } from '../parts.js'
import { cutOpening, outline } from '../openings.js'
import { dial, figures } from './se-kit.js'

// All dimensions below are in the rotating tray's local coordinates.
// Each column has one rolled opening. The middle capsule sits lower.
const colPitch=13.10, pitch=6.09, offset=.90
const seatW=10.91, seatH=26.11, capW=9.586
const coreTop=-.312, skinTop=-.117
const terminal=(seatH-seatW+capW)/2
const margin=.186

// A row follows one shallow parabola across the three separate wells.
// Subtract the column centre's rise, already included in its placement.
const curvature=offset/(colPitch*colPitch)
const rise=(column,x)=>curvature*x*(2*column+x)

function legends(i,lit) {
  return canvasMap(432,288,(c,w,h)=>{
    const row=Math.floor(i/3)
    c.fillStyle=lit?'#ffffff':'#dee0e1'
    c.fillRect(0,0,w,h)
    if (!lit) {
      // Silver lacquer beneath the lightly tinted transparent outer skin.
      const grain=c.createImageData(w,h)
      let seed=550+i
      const rgba=grain.data
      for(let j=0;j<rgba.length;j+=4){
        const v=222+((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>27)-16
        rgba[j]=v
        rgba[j+1]=v
        rgba[j+2]=v-2
        rgba[j+3]=255
      }
      c.putImageData(grain,0,0)
      const shade=c.createLinearGradient(0,0,w,0)
      for(const [u,v] of [[0,'#18233973'],[.042,'#53597829'],[.17,'#66759608'],[.68,'#fffffd0b'],[.95,'#a0a7ba11'],[1,'#2b395455']])shade.addColorStop(u,v)
      c.fillStyle=shade;c.fillRect(0,0,w,h)
    }
    // The numerals are opaque reverse printing. The light guide floods
    // the silver resin around them, not the lettering itself.
    c.fillStyle=c.strokeStyle=lit?'#000':'#101d38'
    c.translate(w/2,row===0?49:row===3?36:43)
    const symbol=i===9?10:i===10?0:i===11?11:i+1
    c.lineWidth=7.37
    c.lineJoin='round'
    c.lineCap='square'
    c.save()
    c.scale(2.114,row===0||row===3?1.989:2.06)
    c.translate(-23,0)
    c.stroke(new Path2D(figures[symbol]))
    c.restore()
    c.lineWidth=7.5
    if(i===0) {
      c.strokeRect(-78,126,78,47)
      c.stroke(new Path2D('M-77 126L-39 155L-1 126M23 173H71'))
      for(const x of [23,71]){c.beginPath();c.arc(x,159,14,0,2*Math.PI);c.stroke()}
    } else if(i===11){
      c.stroke(new Path2D('M-76 142V164H-13V142M26 166V123L71 135V177M10 128L84 154'))
      for (const [x,y] of [[15,169],[60,182]]){
        c.beginPath();c.ellipse(x,y,14,9,-.26,0,2*Math.PI);c.fill()
      }
    } else if(i===10){
      c.lineWidth=12
      c.stroke(new Path2D('M-30 153H30 M0 123V183'))
    } else {
      c.scale(.782,1)
      c.textAlign='center'
      c.font='500 81px Arial, sans-serif'
      const label=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','a/A'][i]
      c.lineWidth=2.825
      c.strokeText(label,0,190)
      c.fillText(label,0,190)
    }
  })
}

// The outer keys end in true semicircles. The inner ends butt up to
// each separator with a small radius. A second surface encloses the ink.
function mould(row,skin,column) {
  const end=row===0||row===3
  const height=end?terminal-pitch-margin:pitch-2*margin
  const shrink=skin?0:.089, bevel=skin?.204:.124
  const w=capW-2*(bevel+shrink), h=height-2*(bevel+shrink)
  const profile=outline(0,0,w,h,row===0?w/2:.059,row===3?w/2:.059)
  const top=skin?skinTop:coreTop,base=skin?-.622:-.739
  const shape=new T.Shape()
  shape.curves=profile.curves
  const g=new T.ExtrudeGeometry(shape,{
    depth:top-base-2*bevel,curveSegments:14,
    bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,
  })
  const curved=new TessellateModifier(.953,9).modify(g)
  g.dispose()
  const {position:p,normal:n,uv}=curved.attributes
  const profileData=new T.BufferAttribute(new Float32Array(p.count*4),4)
  const direction=row===0?1:row===3?-1:0
  const straight=height-capW/2
  for(let j=0;j<p.count;j++){
    const x=p.getX(j), y=p.getY(j), z=p.getZ(j)+base+bevel
    // Stop the bend at the tangent to each round end. The circular tip
    // must still fit the ferrule, even on the steep outer columns.
    const blend=end?Math.max(0,1-(height/2+direction*y)/straight):1
    const dy=rise(column,x)*blend
    p.setY(j,y+dy)
    const slope=T.MathUtils.smoothstep(z,base+.03,top-.09)
    p.setZ(j,z-slope*(.0062*x*x+.0097*y*y))
    const nz=n.getZ(j)*slope
    const stretch=end&&blend>0?1-direction*rise(column,x)/straight:1
    const ny=(n.getY(j)+.0194*y*nz)/stretch
    n.setXY(j,n.getX(j)+.0124*x*nz-2*curvature*(column+x)*blend*ny,ny)
    // Keep rim shading in mould space and the print upright on the tray.
    profileData.setXYZW(j,x,y,height/2,direction)
    uv.setXY(j,.5+x/capW,.5+(y+dy)/height)
  }
  curved.setAttribute('keySection',profileData)
  curved.normalizeNormals()
  return curved
}

// Distance to the transparent return in physical mm. At the terminal
// ends, the section changes from a rectangle to a true semicircle.
function keySection(shader) {
  const vary='varying vec4 mouldPoint; varying vec3 crownU,crownV;\n'
  shader.vertexShader='attribute vec4 keySection;\n'+vary+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
      mouldPoint=keySection; crownU=normalMatrix[0]; crownV=normalMatrix[1];`)
  shader.fragmentShader=vary+`
    float rimDistance(){
      vec4 p=mouldPoint;
      float r=4.793;
      float d=min(r-abs(p.x),p.z-abs(p.y));
      if(p.w!=0. && p.w*p.y>p.z-r) d=r-length(vec2(p.x,p.w*p.y-p.z+r));
      return max(0.,d);
    }
  `+shader.fragmentShader
}

// The two feeders sit between adjacent columns. Each one lights the
// nearest ends of two separators and bleeds into their neighbouring
// caps. Evaluate the same function in mm on both sides of the joint.
const feeders=`
  float guideSpot(float x){
    float d=abs(x)-6.55;
    return exp(-.086*d*d)*(.964+.071*smoothstep(-4.,4.,x));
  }
`

export function keycaps(bed,m,buttons,lights){
  const deck=bed.getObjectByName('W550i keyboard tray')
  if(!deck)throw Error('W550i keyboard tray not mounted')
  // Keep the centre well at Y = .07, clear of the rotating chin.
  const rows=group(bed,0,.07+offset)
  const bronze=finish(0xe2c496,.248,.47,{envMapIntensity:1.44,emissive:0xffc131,emissiveIntensity:0})
  lights.push(bronze)
  bronze.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float barX; varying vec2 barPosition; varying vec3 alongBar;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nbarPosition=vec2(barX,position.x);alongBar=normalMatrix[0];')
    shader.fragmentShader=feeders+'varying vec2 barPosition; varying vec3 alongBar;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float xOnTray=barPosition.x;
      float spot=guideSpot(xOnTray);
      float angle=dot(normalize(vViewPosition),normalize(alongBar));
      float exitGain=1.-.492*angle*barPosition.y/4.93;
      outgoingLight-=totalEmissiveRadiance;
      totalEmissiveRadiance*=vec3(.373,.329,1.)+vec3(2.41,2.91,.294)*spot*exitGain;
      outgoingLight+=totalEmissiveRadiance;
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float strip=1.-smoothstep(.021,.133,abs(ray.x+.16*ray.y-.092));
      outgoingLight+=vec3(.94,.79,.565)*(.091+.373*strip+.097*spot);
      #include <opaque_fragment>`)
  }
  const ferrule=finish(0xebeae7,.212,.616,{envMapIntensity:1.45,emissive:0x632805,emissiveIntensity:0})
  const rim=finish(0x858689,.409,.324,{emissive:0x643807,emissiveIntensity:0})
  lights.push(ferrule,rim)
  const locator=finish(0xe2e0dd,.216,.181,{emissive:0xf7b53b,emissiveIntensity:0})
  lights.push(locator)
  const locatorLip=finish(0xd9d8cb,.317,.44,{emissive:0xd08714,emissiveIntensity:0})
  lights.push(locatorLip)
  const shell=new T.MeshPhysicalMaterial({
    color:0xe8edf2,metalness:0,roughness:.194,clearcoat:.53,
    clearcoatRoughness:.121,ior:1.49,opacity:.087,transparent:true,depthWrite:false,
    emissive:0xffad17,emissiveIntensity:0,
  })
  shell.userData.keySkin=true
  lights.push(shell)
  shell.onBeforeCompile=shader=>{
    keySection(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 view=normalize(vViewPosition),reflector=reflect(-view,normal);
      float grazing=1.-abs(dot(normal,view));
      float lip=smoothstep(.18,.78,grazing);
      float fresnel=.039+.961*pow(max(.0,grazing),5.);
      float line=abs(reflector.y+.376*reflector.x+.32);
      float keyEdge=1.-smoothstep(.018,.14+min(.134,fwidth(line)),line);
      float side=1.-smoothstep(.064,.223,abs(abs(reflector.x)-.74));
      float film=1.-exp(-fresnel*(.81+3.7*keyEdge+1.62*side));
      float d=rimDistance();
      float blur=min(.247,.51*fwidth(d));
      vec2 gradient=normalize(vec2(dFdx(d),dFdy(d))+vec2(.00001));
      float ridge=1.-smoothstep(.025,.148+blur,abs(d-.241));
      float diffuser=smoothstep(.086,.96,dot(gradient,vec2(.507,-.862)));
      float bevel=1.-smoothstep(.046,.608+blur,d);
      // Light trapped in the clear key skirt escapes through the roll.
      // The plane above the printed numerals must remain transparent.
      outgoingLight-=totalEmissiveRadiance;
      totalEmissiveRadiance*=lip*.593+bevel*(.649+.502*diffuser);
      vec3 reflection=vec3(.96,.955,.913)*(film+.363*keyEdge+ridge*(.154+1.23*diffuser));
      outgoingLight=outgoingLight*.61+reflection+totalEmissiveRadiance;
      diffuseColor.a+=min(.802,.215*lip+film*.71+bevel*.29+ridge*.16);
      #include <opaque_fragment>`)
  }
  for(let col=0;col<3;col++){
    const x=(col-1)*colPitch,y=col===1?-offset:0
    // Only the two interior keys of the same column share a mould.
    const moulds=new Map()
    function geometry(row,skin) {
      const key=(row===2?1:row)+(skin?4:0)
      if(!moulds.has(key))moulds.set(key,mould(row,skin,x))
      return moulds.get(key)
    }
    const well=group(rows,x,y)
    cutOpening(deck,well,outline(0,0,seatW-.085,seatH-.085,(seatW-.085)/2),1.53)
    slab(well,m.gap,0,0,seatW-.074,seatH-.074,5.408,-1.245,-.947,.104,{exponent:2,steps:20}).name='W550i well floor'
    // Continuous bright edge with the inner face rolled back into a
    // dark liner. Its centre is left open for the independent buttons.
    form(well,ferrule,0,0,seatW,seatH,seatW/2,[
      [-.984,.098],[-.832,.024],[-.715,.004],[-.613,.082],[-.558,.163],
      [-.524,.265],[-.541,.353],[-.664,.446],[-.934,.465],
    ],{hole:true,steps:24,exponent:2})
    form(well,rim,0,0,seatW,seatH,seatW/2,[
      [-.958,.455],[-.628,.448],[-.491,.457],[-.426,.499],[-.447,.542],[-.946,.549],
    ],{hole:true,steps:24,exponent:2})
    const bar=form(well,bronze,0,0,9.877,.304,.149,[
      [-.974,.054],[-.59,.016],[-.291,.006],[-.192,.009],[-.141,.028],[-.133,.051],
    ],{steps:8,exponent:2})
    // Subdivide the end faces as well as the edges before bending the bar.
    const blank=bar.geometry
    bar.geometry=new TessellateModifier(.8,9).modify(blank)
    blank.dispose()
    const {position:p,normal:n}=bar.geometry.attributes
    const localX=new Float32Array(p.count)
    for(let j=0;j<p.count;j++){
      localX[j]=x+p.getX(j)
      p.setY(j,p.getY(j)+rise(x,p.getX(j)))
      n.setX(j,n.getX(j)-2*curvature*localX[j]*n.getY(j))
    }
    bar.geometry.normalizeNormals()
    bar.geometry.setAttribute('barX',new T.BufferAttribute(localX,1))
    bar.name='W550i key divider'
    for(const sign of [-1,1]){
      const copy=bar.clone()
      copy.position.y=sign*pitch
      well.add(copy)
    }
    for(let row=0;row<4;row++){
      const i=col+row*3
      const centre=row===0||row===3?Math.sign(1.5-row)*(terminal+pitch+margin)/2:(1.5-row)*pitch
      const button=dial(rows,buttons,i,x,y+centre)
      button.depth=.126
      const core=button.material=finish(0xffffff,.319,.402,{
        map:legends(i,false),emissiveMap:legends(i,true),
        emissive:0xffffff,emissiveIntensity:0,
      })
      // Keep reflected softboxes on the pearlescent paint. The dark
      // reverse-printed characters transmit the backlight separately.
      core.onBeforeCompile=shader=>{
        keySection(shader)
        shader.uniforms.wKeyIndex={value:new T.Vector2(col,row)}
        // At oblique incidence the print is viewed through a curved
        // 0.195 mm skin. Use the difference between unrefracted and
        // transmitted ray slopes, in the local axes of the actual key.
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 N=normalize(vNormal),E=normalize(vViewPosition);
          vec3 Q=-refract(-E,N,1./1.49);
          vec3 shift=.195*(E/max(.39,dot(E,N))-Q/max(.66,dot(Q,N)));
          vec2 delta=vec2(dot(shift,normalize(crownU)),dot(shift,normalize(crownV)))/
            vec2(9.586,2.*mouldPoint.z);
          vec2 printedUv=clamp(vMapUv+delta*smoothstep(.22,.71,dot(N,E)),0.,1.);
          diffuseColor*=texture2D(map,printedUv);`)
          .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=texture2D(emissiveMap,printedUv).rgb;')
        shader.fragmentShader=feeders+'uniform vec2 wKeyIndex;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float resin=smoothstep(.043,.654,diffuseColor.g);
          vec3 reflected=outgoingLight-totalEmissiveRadiance;
          vec3 r=reflect(-normalize(vViewPosition),normal);
          float band=1.-smoothstep(.012,.118,abs(r.x+.19*r.y-.102));
          float bevel=1.-smoothstep(.032,.094,abs(abs(r.y)-.41));
          float rim=1.-smoothstep(.003,.12,.5-.5*abs(mouldPoint.y)/mouldPoint.z);
          float bright=1.-smoothstep(.015,.27,abs(r.x+.263*r.y+.47*vMapUv.x-.214));
          reflected=reflected*(.984+.237*bright)+vec3(.971,.977,1.)*(.189*band+.335*bevel-.119*rim);
          float hot=max(reflected.r,max(reflected.g,reflected.b));
          reflected/=1.+.761*max(0.,hot-.534);
          // In the low-light reference the hot regions run between
          // columns 1/2 and 2/3. Keep the falloff continuous across rows.
          float power=clamp(emissive.r/.72,0.,1.);
          float dx=abs(wKeyIndex.x-.977+(vMapUv.x-.5)*.754);
          float dy=(wKeyIndex.y+1.-vMapUv.y)*.5-1.051;
          float coupling=exp(-3.86*pow(abs(dx-.537),2.))*(1.-.59*dy*dy*dy*dy);
          // The two light lobes overlap under the centre strip. Use
          // their common spill to avoid a dark trough on 2 / 5 / 8 / 0.
          float overlap=(1.-smoothstep(.03,.43,dx))*(1.-.64*dy*dy);
          float flux=clamp(.126+1.094*coupling+.352*overlap,.0,1.);
          vec3 amber=mix(vec3(.586,.069,.001),vec3(1.473,1.405,.002),pow(flux,1.88));
          // At reduced drive, less of the pale diffuser is illuminated.
          // The peaks then read orange rather than yellow on the caps.
          float reduced=1.-smoothstep(.52,1.,power);
          amber*=mix(vec3(1.,.529,1.),vec3(1.713,.504,1.),reduced);
          amber.b+=.043*(1.-reduced)*flux;
          float outer=smoothstep(.795,1.33,dx);
          float middle=1.-smoothstep(.134,.913,abs(dy));
          amber+=reduced*vec3(-.36,.005,.081)*pow(1.-flux,1.4);
          amber*=mix(vec3(1.),vec3(1.16,1.189,.97),reduced*middle*flux);
          amber*=mix(vec3(1.),vec3(.548,1.33,.914),outer);
          float ends=smoothstep(.36,.89,abs(dy));
          amber*=1.-ends*flux*mix(.135,.386,smoothstep(.29,.754,dx));
          // Light exiting at each end of the metal divider is scattered
          // by the short translucent lip at the base of the cap.
          float fx=(wKeyIndex.x-1.)*13.10+mouldPoint.x;
          float gap=mouldPoint.z-(mouldPoint.w==0.?abs(mouldPoint.y):-mouldPoint.y*mouldPoint.w);
          float glimmer=guideSpot(fx)*exp(-1.361*gap);
          amber+=vec3(1.46,1.629,.042)*glimmer;
          amber=max(amber,vec3(0.));
          vec3 ink=vec3(.003,.009,.028)+vec3(.046,.015,.001)*power*flux;
          // Retain a trace of transmitted light around the rolled edges.
          float d=rimDistance();
          float blur=min(.182,.41*fwidth(d));
          float edgeLight=1.-smoothstep(.029,.206+blur,abs(d-.457));
          float recess=1.-smoothstep(.173,.603+blur,d);
          reflected*=1.-.405*recess;
          amber*=1.-.257*recess;
          totalEmissiveRadiance=min(totalEmissiveRadiance,vec3(.86))*amber+
            vec3(.137,.063,.009)*edgeLight*power*resin;
          outgoingLight=mix(ink,reflected*mix(1.,.295,power),resin)+totalEmissiveRadiance;
          #include <opaque_fragment>`)
      }
      mesh(button.key,geometry(row,false),core,0,0,0)
      const cap=mesh(button.key,geometry(row,true),shell,0,0,0)
      cap.renderOrder=2
      if(i===4)for(const side of [-1,1]){
        // The shallow locating pips sit next to 5, not at the outer
        // rim. The stem reaches the underprint through the clear skin.
        const x=side*2.935
        disc(button.key,rim,x,-.111,-.277,.361,.225)
        const pip=new T.SphereGeometry(1,42,16,0,Math.PI*2,0,Math.PI*.51)
        pip.rotateX(Math.PI/2);pip.scale(.379,.379,.134)
        mesh(button.key,pip,locator,x,-.111,-.179).name='W550i locator pip'
        torus(button.key,locatorLip,x,-.111,-.148,.368,.029)
      }
    }
  }
}
