import * as T from 'three'
import { finish, mesh } from '../parts.js'

// The rim of the spherical cap sits on the barrel at z. The pole at
// z + rise must clear the *inside* face of the protective window.
export function cameraLens(parent, x, y, z, radius, rise, {
  color = 0x172337, pupil = .48, reflection = 1,
} = {}) {
  const curvature = (radius * radius + rise * rise) / (2 * rise)
  const angle = 2 * Math.atan2(rise, radius)
  const geometry = new T.SphereGeometry(curvature, 56, 16, 0, 2*Math.PI, 0, angle)
  geometry.rotateX(Math.PI / 2).translate(0, 0, rise - curvature)
  const coating = finish(color, .178, .254, {envMapIntensity: .38})
  coating.onBeforeCompile = shader => {
    shader.uniforms.optic = {value: new T.Vector3(radius, pupil, reflection)}
    shader.vertexShader = 'varying vec2 lensPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nlensPoint = position.xy;')
    shader.fragmentShader = 'varying vec2 lensPoint; uniform vec3 optic;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float r = length(lensPoint) / optic.x;
        float aa = max(.014, .52*fwidth(r));
        float aperture = smoothstep(optic.y-aa, optic.y+aa, r);
        vec3 ray = reflect(-normalize(vViewPosition), normal);
        // Two studio reflections travel with the surface normal.
        float key = length(ray - normalize(vec3(.084,-.063,1.)));
        float fill = length(ray - normalize(vec3(-.117,.079,1.)));
        float rim = smoothstep(.81,.994,r);
        vec3 ring = vec3(.024,.028,.032) * rim;
        vec3 glint = vec3(.83,.88,1.) * (1. - smoothstep(.007,.045,key))
                   + vec3(.48,.39,.27) * (1. - smoothstep(.003,.028,fill));
        outgoingLight = (.16+.84*aperture) * outgoingLight / (1.+1.6*outgoingLight)
                      + optic.z * (ring + glint);
        #include <opaque_fragment>`)
  }
  const surface = mesh(parent, geometry, coating, x, y, z)
  surface.name = 'Convex camera element'
  return surface
}
