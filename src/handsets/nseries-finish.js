import * as T from 'three'

// A pair of narrow light cards reflected by lacquer, machined trim and
// pearl paint. The reflected vector is in view space and moves as the
// handset turns. It never contributes to the light coming from the LCD.
export function polish(material, strength=.2, grain=0, tone=1, diffusion=0) {
  material.onBeforeCompile = shader => {
    shader.uniforms.finishTuning = {value:new T.Vector3(strength,grain,tone)}
    shader.uniforms.cardDiffusion = {value:diffusion}
    shader.vertexShader='varying vec3 localFinish;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nlocalFinish=position;')
    shader.fragmentShader='varying vec3 localFinish; uniform vec3 finishTuning; uniform float cardDiffusion;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 Vp=normalize(vViewPosition);
      vec3 reflected=reflect(-Vp,normal);
      float incidence=clamp(dot(normal,Vp),0.,1.);
      float p=dot(reflected.xy,vec2(.472,.882))-.043*reflected.z;
      float q=dot(reflected.xy,vec2(.965,-.262))+.077*reflected.z;
      float aa=cardDiffusion+min(.028,max(.0008,fwidth(p)));
      float card=smoothstep(-aa,aa,p)*(1.-smoothstep(.003,.084+aa,p));
      float second=smoothstep(-aa,aa,q)*(1.-smoothstep(.002,.027+aa,q));
      float shine=(.115*card+.078*second)*smoothstep(.37,.91,reflected.z);
      float side=1.-smoothstep(.003,.074+aa,abs(abs(reflected.y)-.136));
      shine+=side*(.13+.87*pow(1.-incidence,3.))*(1.-smoothstep(-.65,1.,reflected.z));
      float rim=pow(1.-incidence,3.);
      shine+=.051*rim;
      // Stable mould grain. Fade it out once a grain falls below a pixel.
      vec3 samplePoint=localFinish*13.;
      vec3 hash=fract(floor(samplePoint)*vec3(.1031,.11369,.13787));
      hash+=dot(hash,hash.yzx+19.19);
      float metal=fract((hash.x+hash.y)*hash.z)-.5;
      float detail=1.-smoothstep(1.3,5.1,length(fwidth(samplePoint)));
      outgoingLight=outgoingLight*finishTuning.z*(1.+finishTuning.y*detail*metal)
          +vec3(.956,.977,1.)*shine*finishTuning.x;
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'polished-nokia-v1'
  return material
}

// A generalised cylindrical crown adds a shallow transverse ridge to a
// key face. Deform the normals with its analytical surface derivative.
export function arch(part, depth, width, height, cutoff=0) {
  const {position:p,normal:n}=part.geometry.attributes
  for(let i=0;i<p.count;i++){
    if(p.getZ(i)<cutoff)continue
    const x=2*p.getX(i)/width, y=2*p.getY(i)/height
    const nx=n.getX(i)+n.getZ(i)*depth*.64*x/width
    const ny=n.getY(i)+n.getZ(i)*depth*4*y/height
    const nz=n.getZ(i), l=Math.hypot(nx,ny,nz)
    p.setZ(i,p.getZ(i)+depth*(1.-.16*x*x-y*y))
    n.setXYZ(i,nx/l,ny/l,nz/l)
  }
  return part
}
