import { finish, slab } from '../parts.js'

// A polished, convex selfie mirror with a rolled edge. z is the pole,
// so the mirror can nest in a sliding cover with a known depth limit.
export function selfieMirror(parent, x, y, z, width, height, depth, rise) {
  const mirror = finish(0xf2f6ff, .094, .953, {envMapIntensity: 1.48})
  const bevel = Math.min((depth-rise)*.4, .092)
  const face = slab(parent, mirror, x, y, width, height, Math.min(width,height)/2,
    -depth, 0, bevel, {steps:20, exponent:2})
  face.name = 'Convex selfie mirror'
  face.position.z = z
  const { position, normal } = face.geometry.attributes
  // Keep the underside flat on its gasket. Tip the normals continuously
  // across the polished section, including the straight sides of a capsule.
  for (let i=0; i<position.count; i++) {
    if (position.getZ(i) < -bevel-.00001) continue
    const u = 2*position.getX(i)/width, v = 2*position.getY(i)/height
    // At the corners of a capsule u²+v² can exceed one. The glass
    // must stop at the rim instead of folding back over its lower edge.
    position.setZ(i,position.getZ(i)-rise*Math.min(1,u*u+v*v))
    const slope = 4*rise*normal.getZ(i)
    normal.setXY(i,normal.getX(i)+slope*u/width,normal.getY(i)+slope*v/height)
  }
  face.geometry.normalizeNormals()
  mirror.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      // Broad studio walls and a ceiling strip remain visible when
      // the little mirror points away from the front softbox.
      float horizon=smoothstep(-.26,.25,r.y+.34*r.x);
      float sky=.5+.5*cos(5.5*r.y-2.3*r.x+.3);
      float wall=.5+.5*cos(8.2*r.x+3.7*r.z-.86);
      float strip=1.-smoothstep(.012,.108,abs(r.y+.29*r.x-.128));
      vec3 cards=vec3(.84,.91,1.)*(.048+.154*horizon+.142*sky+.093*wall)
                 +vec3(.96,.95,.91)*(.16*wall*sky+.59*strip);
      outgoingLight=.26*outgoingLight+cards;
      #include <opaque_fragment>`)
  }
  return face
}
