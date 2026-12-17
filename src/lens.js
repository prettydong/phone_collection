import * as T from 'three'
import { form } from './parts.js'

// Clear moulded plastic, with a nearly flat viewing area and a polished lip.
// The optical pass only reflects light. It never blurs or resamples the LCD.
const curvature = /* glsl */ `
  uniform vec2 halfSize;
  uniform vec3 aperture;
  uniform float thickness;
  const vec2 crown = vec2(.089, .055);
  const vec2 rolloff = vec2(.031, .014);
`

const vertexShader = /* glsl */ `
  ${curvature}
  varying vec3 sight;
  varying vec3 surfaceNormal;
  varying vec3 localPoint;
  varying vec3 axis;
  varying vec3 tangent;
  varying vec3 bitangent;
  void main() {
    // The crown is shallow enough for a flat rear face. Its continuously
    // varying surface normals bend the reflection across the whole window.
    vec2 t = position.xy / halfSize;
    vec2 t2 = t * t;
    float front = smoothstep(-.724, -.431, position.z / thickness);
    vec3 point = position;
    point.z += front * (.154 - dot(t2, crown) - dot(t2*t2*t2, rolloff));
    vec4 p = modelViewMatrix * vec4(point, 1.);
    sight = -p.xyz;
    surfaceNormal = normalMatrix * normal;
    tangent = normalMatrix[0];
    bitangent = normalMatrix[1];
    axis = normalMatrix * vec3(0., 0., 1.);
    localPoint = position;
    gl_Position = projectionMatrix * p;
  }
`

const fragmentShader = /* glsl */ `
  ${curvature}
  uniform float reflectionGain;
  #ifdef MIRROR_WINDOW
    uniform samplerCube reflectedStudio;
    uniform float mirrorGain;
  #endif
  varying vec3 sight;
  varying vec3 surfaceNormal;
  varying vec3 localPoint;
  varying vec3 axis;
  varying vec3 tangent;
  varying vec3 bitangent;

  // A polished dielectric reflects very little straight on. Solve both
  // polarizations at the air/plastic boundary, especially for grazing rays.
  uniform float ior;
  float fresnel(float c) {
    float transmitted = sqrt(1. - (1. - c*c) / (ior*ior));
    float s = (c - ior * transmitted) / (c + ior * transmitted);
    float p = (ior * c - transmitted) / (ior * c + transmitted);
    return .5 * (s*s + p*p);
  }

  // Project the reflected ray onto strip lights in the fixed studio.
  // The bright narrow edge and the dimmer diffuser move together as a unit.
  float reflector(vec3 ray, vec2 direction, vec2 slope, float offset, float width) {
    float z = dot(ray.xz, direction);
    vec2 p = vec2(dot(ray.xz, vec2(direction.y, -direction.x)), ray.y);
    p /= max(z, .25);
    float d = dot(p, slope) - offset;
    float aa = clamp(.64 * fwidth(d), .0006, .009);
    #ifdef MIRROR_WINDOW
      aa = max(aa, .013);
    #endif
    float bounds = 1. - smoothstep(.27, .36, abs(dot(p, vec2(-slope.y, slope.x))));
    float edge = smoothstep(-aa, aa, d);
    float card = edge * (1. - smoothstep(.10 * width, width, d));
    float seam = 1. - smoothstep(.00044, .00044 + aa, abs(d - .003));
    #ifdef MIRROR_WINDOW
      seam *= .19;
    #endif
    float falloff = 1. - smoothstep(.02, .21, abs(p.y - .10));
    return (card * (.48 + .52 * falloff) + 1.03 * seam * falloff) * bounds * step(.65, z);
  }

  float studio(vec3 ray) {
    float key = reflector(ray, vec2(0., 1.), vec2(-.73, .683), .051, .074);
    float fill = reflector(ray, vec2(.847, .532), vec2(-.68, .733), .045, .074);
    float left = reflector(ray, vec2(-.770, .638), vec2(-.83, .557), .108, .091);
    float rim = reflector(ray, vec2(.872, -.490), vec2(.907, .421), .041, .042);
    float bounce = reflector(ray, vec2(0., 1.), vec2(.993, -.114), .077, .036);
    // A much dimmer bank of ceiling lights catches intermediate rotations.
    float ceiling = smoothstep(.026, .031, ray.y) * (1. - smoothstep(.05, .16, ray.y));
    #ifdef MIRROR_WINDOW
      ceiling = smoothstep(-.031, .067, ray.y) * (1. - smoothstep(.067, .17, ray.y));
    #endif
    float shade = .5 + .5 * sin(22. * ray.x + 9. * ray.y);
    return key * 5.25 + left * 5.04 + bounce * 3.1 + fill * 5.6 + rim * 2.55
         + ceiling * (.16 + .96 * shade);
  }

  void main() {
    vec3 eye = normalize(sight);
    vec3 face = normalize(axis);
    // Evaluate the slope per fragment so the bend is continuous even at
    // the steep transition from the viewing area to the moulded edge.
    vec2 t = localPoint.xy / halfSize;
    vec2 t2 = t*t;
    vec2 slope = (2. * crown + 6. * rolloff * t2 * t2) * t / halfSize;
    vec3 n = normalize(surfaceNormal + (slope.x * tangent + slope.y * bitangent)
                      * max(dot(normalize(surfaceNormal), face), 0.));
    float cosI = clamp(dot(eye, n), 0., 1.);
    float f = fresnel(cosI);
    vec3 ray = reflect(-eye, n);
    float direct = studio(ray);

    // The inner face reflects a second, much fainter image. It is visible
    // through the clear area only, not behind the printed black perimeter.
    vec2 edge = aperture.xy - abs(localPoint.xy - vec2(0., aperture.z));
    float clear = smoothstep(-.05, .05, min(edge.x, edge.y));
    vec3 inside = refract(-eye, n, 1. / ior);
    vec3 exitRay = refract(reflect(inside, face), -n, ior);
    float ghost = clear * studio(exitRay) * .20 * (1. - f) * (1. - f);

    // The steep roll around the perimeter picks up the bright studio walls.
    float bevel = 1. - smoothstep(.96, .9998, dot(n, face));
    float wall = smoothstep(.18, .53, abs(ray.x) + max(ray.y, 0.));
    float line = abs(ray.z - .42);
    float gleam = 1. - smoothstep(.08, .28 + .36 * fwidth(line), line);
    float edgeLight = bevel * (.46 + wall * (2.1 + 17. * gleam));
    // The low rib is backed by dark ink. Keep its shoulder glints
    // narrower and dimmer than the exposed outside edge.
    float rib = smoothstep(.0, .035, localPoint.z);
    // Suppress the reflected strip on the optical aperture. Keep it
    // strong around the polished lip, with a much quieter secondary image.
    // The harder camera windows show an additional broad softbox.
    // Keep this independent from the diffuse LCD and the printed surround.
    float wash = smoothstep(.005,.019,ray.x+.54*ray.y)
               * (1.-smoothstep(.027,.175,ray.x+.54*ray.y))*smoothstep(.41,.95,ray.z);
    float light = (direct + .53*ghost) * mix(.81,.44,clear) * reflectionGain
                + max(0.,reflectionGain-1.) * (wash*.96+.25*wall)
                + edgeLight * mix(1., .23, rib);
    #ifdef MIRROR_WINDOW
      // Return the same studio image that is visible on the bezel.
      // The cover stays clear; filtering affects only the reflected ray.
      vec3 worldRay=normalize(ray*mat3(viewMatrix));
      vec3 environment=textureLod(reflectedStudio,worldRay,.89).rgb;
      float skyReturn=dot(environment,vec3(.213,.715,.072));
      float grazing=1.-smoothstep(.15,.91,cosI);
      // A long return at the edge of the softbox can still be seen
      // where the normal points between the two main studio lights.
      vec2 direction=vec2(.972,.235);
      float x=dot(worldRay.xz,vec2(direction.y,-direction.x));
      float sideRay=x+.37*worldRay.y-.089;
      float sideBank=(1.-smoothstep(.005,.114,abs(sideRay)))
        *(1.-smoothstep(.13,.375,abs(worldRay.y-.235)))
        *smoothstep(.72,.94,dot(worldRay.xz,direction));
      light=light*.62+mirrorGain*((1.+grazing)*skyReturn+1.18*sideBank);
    #endif
    float reflection = 1. - exp(-f * light);
    float strength = clamp(reflection + f * .25, 0., .94);
    vec3 tint = mix(vec3(.54, .65, .76), vec3(.95, .98, 1.), smoothstep(.25, 2.5, light));
    gl_FragColor = vec4(tint, strength);
    #include <colorspace_fragment>
  }
`

export function windowMaterial(x, y, depth, aperture = new T.Vector3(x, y, 0)) {
  return new T.ShaderMaterial({
    uniforms: {
      halfSize: { value: new T.Vector2(x, y) }, thickness: { value: depth }, aperture: { value: aperture },
      reflectionGain: { value: 1 }, ior: { value: 1.50 },
    },
    vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false,
  })
}

export function addLens(stack, back, ink) {
  const material = windowMaterial(18.74, 24.635, -back, new T.Vector3(15.47, 20.49, -.05))
  material.uniforms.reflectionGain.value = 1.22
  // The grip is a low fillet on the lens itself. All its rings share
  // vertices with the window, so the crown and highlights run into it.
  const grip = { width: 31.62, height: 1.28, radius: .64, y: -22.40 }
  const centerY = -.60
  const cover = form(stack, material, 0, centerY, 37.48, 49.27, .37, [
    [back, .12], [back + .055, .025], [back + .14, 0], [-.32, 0],
    [-.248, .008], [-.18, .033], [-.118, .074], [-.067, .126],
    [-.03, .19], [-.008, .254], [0, .324], [0, .41],
    [0, 0, grip], [0, .078, grip], [.009, .148, grip],
    [.039, .212, grip], [.114, .281, grip], [.164, .35, grip],
    [.192, .42, grip], [.205, .506, grip], [.206, .568, grip],
  ], { steps: 14, exponent: 2 })

  // Seat the full lower border against the bezel and taper it up to the
  // ridge. This fills the sightline under the grip at grazing angles.
  const foot = { ...grip, y: 0 }
  const seat = form(stack, ink, 0, centerY + grip.y, 36.24, 3.722, .18, [
    [back - .07, 0], [-.33, 0], [-.29, .05],
    [-.08, 0, foot], [.004, .14, foot],
  ], { exponent: 2 })
  seat.name = 'Black grip backing'
  cover.name = 'Clear plastic display lens'
  cover.renderOrder = 3
}
