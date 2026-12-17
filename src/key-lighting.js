// Attenuate reflected light after all handset-specific chrome, resin and
// paint shaders. Merely lowering scene light intensities would leave the
// simulated softboxes and printed surfaces bright in a dark room.
export function dimReflections(root,level=.04) {
  const gain=Math.min(1,Math.max(0,level)).toFixed(4)
  const saved=new Map()
  root.traverse(o=>{
    if(!o.isMesh)return
    for(const mat of [o.material].flat()){
      if(!mat||saved.has(mat)||mat.uniforms?.pixels)continue
      const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey
      const original=cache.call(mat)
      // A key with a painted layer and a light guide may need a different
      // transmitted-light term once the studio reflections are removed.
      const light=mat.userData.lowLightRadiance??
        (mat.emissive?'totalEmissiveRadiance':'vec3(0.)')
      saved.set(mat,{before,cache})
      mat.customProgramCacheKey=()=>original+'-low-light:'+light+':'+gain
      mat.onBeforeCompile=function(shader,renderer){
        before.call(this,shader,renderer)
        if(mat.isShaderMaterial){
          shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
            'gl_FragColor.rgb *= '+gain+';\n#include <colorspace_fragment>')
          return
        }
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight = mix('+light+', outgoingLight, '+gain+');\n#include <opaque_fragment>')
      }
      mat.needsUpdate=true
    }
  })
  return ()=>{
    for(const [mat,{before,cache}] of saved){
      mat.onBeforeCompile=before
      mat.customProgramCacheKey=cache
      mat.needsUpdate=true
    }
    saved.clear()
  }
}
