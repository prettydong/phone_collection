import * as T from 'three'
import { group, slab, canvasMap, mesh, nokiaMark } from '../parts.js'
import { cutOpening, outline } from '../openings.js'

// A double-faced woven label. The silver lettering is part of the weft:
// it follows both the weave and the curl of the cloth without a decal.
function weave() {
  const logo = nokiaMark()
  const map = canvasMap(960, 388, (c, w, h) => {
    c.fillStyle = '#151416'
    c.fillRect(0, 0, w, h)
    c.drawImage(logo.image, 111, 85, 738, 130)
    const pixels = c.getImageData(0, 0, w, h)
    const data = pixels.data
    let seed = 7280
    const noise = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
    for (let y=0; y<h; y++) {
      const weft = noise() * 6
      for (let x=0; x<w; x++) {
        const i = 4*(x + w*y)
        const yarn = data[i] / 255
        const cross = ((x >> 3) + (y >> 3)) % 2
        const ridges = Math.sin(Math.PI * (((cross ? x : y) & 7) + .5) / 8)
        const fibre = 7 * noise() + weft + 16 * ridges
        const silver = yarn * (116 + 56 * ridges + 23 * noise())
        data[i] = fibre + silver
        data[i+1] = fibre + silver * 1.021
        data[i+2] = fibre + 2 + silver * 1.045
      }
    }
    c.putImageData(pixels, 0, 0)
    // A tighter selvage at the two ends and a dark woven root.
    for (const x of [1, w-12]) {
      c.fillStyle = '#100f12a0'
      c.fillRect(x, 0, 11, h)
      for (let y=0; y<h; y+=8) {
        c.fillStyle = '#77747c55'
        c.fillRect(x, y, 10, 2)
      }
    }
    for (let x=2; x<w; x+=12) {
      c.fillStyle = '#0a0b0b6b'
      c.fillRect(x, 301, 8, 31)
    }
  })
  logo.dispose()
  return map
}

export function fashionTag(body,m,shell) {
  // With the dial to the right the tab projects about 4.6 mm above
  // the long edge. Its fixed end enters a narrow slot near the front.
  const tab = group(body, 45.18, 15.895, 4.16)
  tab.name = 'Nokia Fashion Collection · woven label'
  tab.userData.action = 'adapter'
  const seat=group(tab)
  seat.rotation.x=-Math.PI/2
  cutOpening(shell,seat,outline(0,0,13.63,.774,.279),1.073,m.joint)
  slab(seat,m.joint,0,0,13.701,.862,.282,-1.12,-.284,.125)
  const map = weave()
  const cloth = new T.MeshPhysicalMaterial({
    map, bumpMap: map, bumpScale: .025, roughness: .96, metalness: 0,
    sheen: .26, sheenColor: 0x9894a1, sheenRoughness: .81, side: T.DoubleSide
  })
  // Follow the two faces over a rounded fold. Leave the selvages at
  // the ends of the fold open, as on a looped clothing label.
  const across = 68, rows = 25, bend = 12
  const verts=[], uv=[], triangles=[]
  const count = rows*2+bend
  for (let j=0; j<=count; j++) {
    const a = Math.PI * T.MathUtils.clamp((j-rows)/bend,0,1)
    const s = Math.min(1,j/rows,(count-j)/rows)
    const d = .126 + .18*s**4
    for (let i=0; i<=across; i++) {
      const u = i/across, t = u*2-1
      const sag = .131*t*t - .064*t + .057*Math.cos(5*t+.4)
      const corner = .26*s**10*Math.abs(t)**16
      const x = 6.565*t - .372*s*s + .055*Math.sin(s*6+t) - .42*t*corner
      const y = -.63 + (4.734+sag)*s + d*Math.sin(a) - corner
      const z = d*Math.cos(a) + s*s*(.235*t + .091*Math.sin(t*4.7-.9) + 2.398) + .019*Math.cos(21*t)*s
      verts.push(x,y,z)
      uv.push(j>rows+bend/2 ? 1-u : u,s)
      if(i===0 || j===0) continue
      const k = j*(across+1)+i
      triangles.push(k-across-2,k-across-1,k-1, k-1,k-across-1,k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(triangles)
  g.computeVertexNormals()
  mesh(tab,g,cloth,0,0,0)
}
