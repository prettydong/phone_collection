// Roll off only the reflected light on a selected finish. Scaling RGB
// together preserves the pigment at glancing angles, while the printed
// key LEDs and low-light response retain their own radiance.
export function rollHighlights(material, knee=.69, limit=.978) {
  const before=material.onBeforeCompile
  const cache=material.customProgramCacheKey()
  const custom=material.isShaderMaterial
  const marker=custom?'#include <colorspace_fragment>':'#include <opaque_fragment>'
  const rgb=custom?'gl_FragColor.rgb':'outgoingLight'
  const light=custom?rgb:'max(outgoingLight-totalEmissiveRadiance,vec3(0.))'
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace(marker,`
      {
        vec3 reflected=${light};
        float peak=max(reflected.r,max(reflected.g,reflected.b));
        float excess=max(0.,peak-${knee});
        float reduced=excess/(1.+excess/${(limit-knee).toFixed(5)});
        ${rgb}-=reflected*((excess-reduced)/max(.001,peak));
      }
      ${marker}`)
  }
  material.customProgramCacheKey=()=>cache+'-highlight-'+knee+'-'+limit
  return material
}
