import { form } from './parts.js'
import { windowMaterial } from './lens.js'

export { panel } from './display.js'

// Keep the clear window independent of the mask and LCD behind it. The
// bevel follows the outline of each model, and never filters the pixels.
export function lens(parent, x, y, z, w, h, radius, depth = .48, options = {}) {
  const material = windowMaterial(w / 2, h / 2, depth)
  material.uniforms.reflectionGain.value = options.reflection ?? 1
  material.uniforms.ior.value = options.ior ?? 1.50
  const lip = Math.min(.34, depth * .71, w * .025, h * .025)
  const cover = form(parent, material, x, y, w, h, radius, [
    [-depth, lip * .27], [-depth * .88, .01], [-depth * .68, 0],
    [-depth * .48, lip * .02], [-depth * .24, lip * .14],
    [-depth * .09, lip * .37], [-.01, lip * .67], [0, lip], [0, lip + .04],
  ], { steps: 14, exponent: 2, ...options })
  cover.name = 'Clear moulded cover'
  if(options.mirrorGain){
    material.defines.MIRROR_WINDOW=1
    material.uniforms.mirrorGain={value:options.mirrorGain}
    const env=material.uniforms.reflectedStudio={value:null}
    // This cube belongs to the viewer. Bind it for the draw only, so
    // disposing a handset cannot dispose the shared studio environment.
    cover.onBeforeRender=(_renderer,scene)=>{env.value=scene.environment}
    cover.onAfterRender=()=>{env.value=null}
  }
  cover.position.z = z
  cover.renderOrder = 3
  return cover
}
