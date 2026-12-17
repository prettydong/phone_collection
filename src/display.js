import * as T from 'three'
import { group, mesh, slab, finish } from './parts.js'
import { addLens } from './lens.js'
import { cutOpening, outline, plate } from './openings.js'

// The line of sight is expressed in the panel's basis. The handset scales
// uniformly, so normalizing the transposed model-view rotation cancels scale.
const tftVertex = /* glsl */ `
  varying vec2 panelUV;
  varying vec3 localEye;
  void main() {
    vec4 eyePos = modelViewMatrix * vec4(position, 1.);
    panelUV = uv;
    localEye = -eyePos.xyz * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * eyePos;
  }
`

const tftFragment = /* glsl */ `
  uniform sampler2D pixels;
  uniform vec2 resolution;
  uniform vec2 activeRatio;
  uniform float levels;
  uniform vec4 unpowered;
  uniform float idleGradient;
  uniform float liftStart;
  uniform float ambientReturn;
  uniform float obliquity;
  varying vec2 panelUV;
  varying vec3 localEye;

  // Hold a cell's value across its aperture, filtering only the boundary.
  // For minification, use the unmodified gradients to select the mip level.
  vec3 drive(vec2 p, vec2 footprint) {
    vec2 d = fract(p) - .5;
    vec2 width = clamp(footprint, .001, 1.);
    vec2 blend = sign(d) * max(vec2(0.), .5 - (.5 - abs(d)) / width);
    vec2 texel = (floor(p) + .5 + blend) / resolution.yx;
    vec2 nativeUV = vec2(panelUV.y, 1. - panelUV.x);
    vec3 c = textureGrad(pixels, vec2(texel.y, 1. - texel.x),
                         dFdx(nativeUV), dFdy(nativeUV)).rgb;
    // Quantize to the panel depth, with filtering preserved at smaller scales.
    return floor(c * levels + .5) / levels;
  }

  // Unequal viewing cones. Across the panel the image loses saturation.
  // From below shadows lift, while the opposite side darkens and reverses.
  // These are visual response curves, not measured factory coefficients.
  vec3 transmittance(vec3 code, vec3 eye) {
    float theta = acos(clamp(eye.z, 0., 1.)) * obliquity;
    vec2 axis = eye.xy / max(length(eye.xy), .001);
    #ifdef MOBILE_ASV
    // The Sharp 903SH uses Mobile ASV. Opposing domains compensate for
    // each other's tilt, so the one-sided TN reversal below is absent.
    // Directional gamma drift, black leakage and the grazing falloff
    // are visual estimates, not a factory transfer curve.
    float diagonal=4.*axis.x*axis.x*axis.y*axis.y;
    float angleFade=smoothstep(.34,1.52,theta);
    float wash=angleFade*(.78+.22*diagonal);
    vec3 exponent=vec3(2.24)-vec3(.38,.44,.51)*wash;
    vec3 floorRGB=vec3(.0035,.0052,.010)+wash*vec3(.061,.058,.085);
    vec3 peakRGB=vec3(.954,.977,.996)-angleFade*vec3(.236,.21,.18);
    vec3 value=mix(floorRGB,peakRGB,pow(max(code,vec3(.0001)),exponent));
    float grey=dot(value,vec3(.213,.715,.072));
    value=mix(value,vec3(grey),.183*wash);
    return mix(value,vec3(.029,.034,.052),smoothstep(1.192,1.57,theta));
    #else
    float horizontal = axis.x * axis.x;
    float up = pow(max(axis.y, 0.), 2.);
    float down = pow(max(-axis.y, 0.), 2.);
    float side = horizontal * smoothstep(.405, 1.19, theta);
    float lift = down * smoothstep(liftStart, .98, theta);
    float crush = up * smoothstep(.24, .88, theta);

    vec3 gamma = vec3(2.24) + crush * vec3(1.47, 2.05, 1.25)
               - lift * vec3(1.19, 1.04, .86)
               - side * (vec3(.45) + axis.x * vec3(.38, .04, -.42));
    vec3 color = pow(max(code, vec3(.0001)), gamma);
    vec3 black = vec3(.0035, .0052, .010)
               + ambientReturn * (side * (vec3(.072, .081, .113) + axis.x * vec3(.031, .0, -.024))
               + lift * vec3(.185, .17, .159));
    vec3 white = vec3(.954, .977, .996) - side * vec3(.28, .29, .32)
               - lift * vec3(.085, .101, .13) - crush * vec3(.28, .32, .22);
    color = mix(black, white, color);

    // Phase reversal first appears in the midtones at steep vertical angles.
    vec3 phase = smoothstep(vec3(.69, .78, .72), vec3(1.03, 1.08, 1.15), vec3(theta));
    vec3 reversed = vec3(.32, .245, .39) * (1. - pow(code, vec3(.81, 1.12, .85)));
    color = mix(color, reversed, phase * crush);
    float luma = dot(color, vec3(.213, .715, .072));
    color = mix(color, vec3(luma), (.54 * side + .40 * lift)*sqrt(ambientReturn));

    // Beyond the viewing cone only the polarizer and cover remain visible.
    float cutoff = 1.365 - up * .09 - down * .19;
    float blind = smoothstep(cutoff - .43, cutoff, theta);
    vec3 polarizer = vec3(.025, .032, .049) + down * vec3(.067, .068, .071);
    return mix(color, polarizer, blind);
    #endif
  }

  vec3 aperture(vec2 p, vec2 footprint) {
    // Black matrix and RGB stripes are progressively averaged away below
    // the sampling limit. This avoids a moving moire pattern while dragging.
    vec2 phase = abs(fract(p) - .5);
    vec2 edge = smoothstep(vec2(.454) - .5 * footprint, vec2(.454) + .5 * footprint, phase);
    vec2 visible = 1. - smoothstep(vec2(.28), vec2(.61), footprint);
    vec2 grid = 1. - visible * edge * vec2(.48, .61);
    float stripes = 1. - smoothstep(.083, .215, footprint.x);
    vec3 rgb = 1. + .76 * stripes * cos(6.2831853 * (p.x - vec3(.16667, .5, .83333)));
    return grid.x * grid.y * rgb;
  }

  void main() {
    vec2 activeUV = (panelUV - .5) * activeRatio + .5;
    vec2 p = activeUV * resolution.yx;
    vec2 footprint = max(fwidth(p), vec2(.0001));
    vec3 eye = normalize(localEye);
    vec3 color = transmittance(drive(p, footprint), eye);
    vec2 edge = min(p, resolution.yx - p);
    float distanceToEdge = min(edge.x, edge.y);
    float vignette = 1. - .29 * exp(-.255 * max(0., distanceToEdge));
    float backlight = .982 + .018 * cos((panelUV.y - .38) * 5.1);
    vec3 outputRGB = color * aperture(p, footprint) * vignette * backlight;
    // The polarizer can extend beyond the illuminated pixel matrix.
    if (distanceToEdge < 0.) outputRGB = vec3(.0028,.0036,.0052);
    // Unpowered polarizer under the same housing and clear cover. An idle
    // reflective panel still picks up a broad band of light from the sky.
    float sky = smoothstep(-.35, .5, .62*eye.y + (panelUV.y-.5)*.87 - .28*(panelUV.x-.5));
    float incidence = pow(1. - clamp(eye.z,0.,1.), 3.);
    // Limit the angular contrast on the diffuse polarizer without
    // weakening specular reflection from the outside of the lens.
    float idleLight = .965 + .51 * (sky-.5) * idleGradient;
    vec3 polar = unpowered.rgb * idleLight * (1. - .25*exp(-.28*min(min(panelUV.x,1.-panelUV.x)*resolution.y,min(panelUV.y,1.-panelUV.y)*resolution.x))) + vec3(.10,.12,.135) * incidence;
    gl_FragColor = vec4(mix(outputRGB,polar,unpowered.a),1.);
    #include <colorspace_fragment>
  }
`

export function addDisplay(parent, body, m, map) {
  const stack = group(parent, 0, 8.44, 10.26)
  stack.name = 'LCD and protective window'
  stack.userData.action = 'slide'
  // z = 0 is the outside of the lens. The polarizer sits 0.86 mm behind
  // the inner edge of the printed mask. Oblique views expose the inner rim.
  const face = -.58, panelZ = -1.44
  const displayY = -.65
  // The clear window and the silver keypad share one recess. A lip
  // of coloured case between their seats shows through the rolled edge.
  const top=23.885, bottom=-43.86
  cutOpening(body,stack,outline(0,(top+bottom)/2,37.19,top-bottom,.22,6.64),2.4)
  slab(stack, m.gap, 0, 0, 33.39, 43.45, .55, -2.53, panelZ - .04, .08)
  const rubber = finish(0x101319, .52)
  const graphite = finish(0x171b23, .30, .42)
  plate(stack, graphite, outline(0, displayY, 32.66, 42.66, .32),
    [outline(0, displayY, 30.25, 40.29, .106)], panelZ - .11, panelZ + .024, .027)
  plate(stack, rubber, outline(0, displayY, 33.46, 43.53, .5),
    [outline(0, displayY, 31.52, 41.56, .22)], panelZ - .03, face - .074, .072)

  // The shallow downward view in the open photograph retains deep
  // blue and black. Keep the steep-angle washout of the TN panel.
  panel(stack, map, 0, displayY, panelZ, 30.12, 40.16, {idleGradient:.24,liftStart:.496})

  plate(stack, m.bezel, outline(0, -.60, 37.36, 49.13, .26),
    [outline(0, displayY, 32.85, 42.89, .22)], -1.82, face - .07, .04)

  // The opaque border is on the back of the cover, with an open center.
  const ink = new T.MeshBasicMaterial({ color: 0x04060a })
  plate(stack, ink, outline(0, -.60, 37.24, 49.07, .25),
    [outline(0, displayY, 30.94, 40.98, .145)], face - .085, face, .026)
  addLens(stack, face, ink)
}

export function panel(parent, map, x, y, z, width, height, { bits = 6, obliquity = 1, margin = 0, mobileASV = false, idleGradient = 1, liftStart=.25 } = {}) {
  const resolution = new T.Vector2(map.image.width, map.image.height)
  const material = new T.ShaderMaterial({
    defines: mobileASV ? { MOBILE_ASV: 1 } : {},
    uniforms: {
      pixels: { value: map }, resolution: { value: resolution }, levels: { value: 2 ** bits - 1 },
      activeRatio: {value:new T.Vector2(1 + 2*margin/width,1 + 2*margin/height)},
      unpowered: {value: new T.Vector4(0,0,0,0)}, obliquity: {value:obliquity},
      idleGradient: {value:idleGradient}, liftStart:{value:liftStart},
      ambientReturn:{value:1},
    },
    vertexShader: tftVertex, fragmentShader: tftFragment, toneMapped: false,
  })
  const lcd = mesh(parent, new T.PlaneGeometry(width + 2*margin, height + 2*margin), material, x, y, z)
  lcd.name = resolution.x + ' × ' + resolution.y + ' TFT'
  return lcd
}
