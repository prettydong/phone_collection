import * as T from 'three'

// A low-light reference photographed on a desk. The original photo is
// never sampled here. The receiver and the two shadow projections are
// in the same local coordinates as the assembled phone.
export function makeTable(root,{renderer,scene}){
  const caster=new T.Scene(),ink=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
  const box=new T.Box3(),v=new T.Vector3()
  root.updateMatrixWorld(true)
  const local=root.matrixWorld.clone().invert()
  root.traverseVisible(object=>{
    if(!object.isMesh||![object.material].flat().some(m=>m.visible&&m.colorWrite&&!m.transparent))return
    const solid=new T.Mesh(object.geometry,ink)
    solid.matrixAutoUpdate=false
    solid.matrix.multiplyMatrices(local,object.matrixWorld)
    caster.add(solid)
    const p=solid.geometry.attributes.position
    for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(solid.matrix))
  })
  const origin=box.getCenter(new T.Vector3())
  origin.z=box.min.z-.05
  const size=box.getSize(new T.Vector3()).length()*1.48
  function project(dir){
    const camera=new T.OrthographicCamera(-size/2,size/2,size/2,-size/2,1,4*size)
    camera.position.copy(origin).addScaledVector(dir,2*size)
    camera.lookAt(origin)
    const target=new T.WebGLRenderTarget(768,768,{
      minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:false
    })
    renderer.setRenderTarget(target)
    renderer.render(caster,camera)
    const matrix=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
    return {target,matrix}
  }
  const old=renderer.getRenderTarget()
  let top,rake
  try{
    top=project(new T.Vector3(0,0,1))
    rake=project(new T.Vector3(.536,-.104,1).normalize())
  }finally{
    renderer.setRenderTarget(old)
    ink.dispose();caster.clear()
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false, toneMapped:false,
    uniforms:{
      overhead:{value:top.target.texture},oblique:{value:rake.target.texture},
      matrixA:{value:top.matrix},matrixB:{value:rake.matrix},origin:{value:origin},
      crop:{value:new T.Vector4()},opacity:{value:1}
    },
    vertexShader:`
      uniform mat4 matrixA,matrixB;
      uniform vec3 origin;
      varying vec2 a,b;
      varying vec3 image;
      void main(){
        vec4 world=vec4(position+origin,1.);
        a=(matrixA*world).xy*.5+.5;
        b=(matrixB*world).xy*.5+.5;
        gl_Position=projectionMatrix*modelViewMatrix*world;
        image=gl_Position.xyw;
      }`,
    fragmentShader:`
      varying vec2 a,b;
      varying vec3 image;
      uniform sampler2D overhead,oblique;
      uniform float opacity;
      uniform vec4 crop;
      float sampleShadow(sampler2D source,vec2 uv,float radius){
        if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
        // A small symmetric filter in the mip pyramid. The oblique
        // penumbra is wider than the occlusion near contact.
        float sum=textureLod(source,uv,radius).r*2.;
        vec2 d=vec2(exp2(radius)*.68/768.,0.);
        sum+=textureLod(source,uv+d.xy,radius).r+textureLod(source,uv-d.xy,radius).r;
        sum+=textureLod(source,uv+d.yx,radius).r+textureLod(source,uv-d.yx,radius).r;
        return sum/6.;
      }
      void main(){
        vec2 screen=image.xy/image.z*vec2(.5,-.5)+.5;
        if(any(lessThan(screen,crop.xy))||any(greaterThan(screen,crop.zw)))discard;
        float contact=sampleShadow(overhead,a,2.81);
        float penumbra=sampleShadow(oblique,b,4.22);
        float diffuse=sampleShadow(overhead,a,5.46);
        vec2 uv=(screen-crop.xy)/(crop.zw-crop.xy)-.5;
        float light=.239-.099*dot(uv,uv)+.013*uv.x;
        vec3 table=light*vec3(.984,1.,.98);
        table*=1.-.303*diffuse;
        table*=1.-vec3(.543,.621,.649)*penumbra;
        table*=1.-.677*contact;
        gl_FragColor=vec4(table,opacity);
        #include <colorspace_fragment>
      }`
  })
  const plane=new T.Mesh(new T.PlaneGeometry(size*9,size*9),mat)
  plane.matrixAutoUpdate=false
  plane.frustumCulled=false
  plane.renderOrder=-10
  scene.add(plane)
  return {
    draw(enabled,x,y,w,h){
      root.updateMatrixWorld(true)
      plane.matrix.copy(root.matrixWorld);plane.matrixWorldNeedsUpdate=true
      // On a rear or grazing view leave the comparison free to rotate.
      const facing=plane.matrix.elements[10]
      mat.uniforms.opacity.value=T.MathUtils.smoothstep(facing,.31,.671)
      mat.uniforms.crop.value.set(x,y,x+w,y+h)
      plane.visible=enabled&&mat.uniforms.opacity.value>0
    },
    dispose(){
      plane.removeFromParent()
      plane.geometry.dispose();mat.dispose()
      top.target.dispose();rake.target.dispose()
    }
  }
}
