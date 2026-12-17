import * as T from 'three'

export function group(parent, x = 0, y = 0, z = 0) {
  const result = new T.Group()
  result.position.set(x, y, z)
  parent.add(result)
  return result
}

export function mesh(parent, geometry, material, x, y, z) {
  const result = new T.Mesh(geometry, material)
  result.position.set(x, y, z)
  parent.add(result)
  return result
}

export const finish = (color, roughness = .4, metalness = 0, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })

// Contours are sampled in matching order so the bevel can change along the depth
// of the housing. Radii can be specified per end, or counterclockwise
// from the top right for key tiles with just one radiused outer corner.
function contour(w, h, radius, inset, exponent, steps, bottomEdge, sideSteps) {
  const a = w * .5 - inset
  const b = h * .5 - inset
  const corners = Array.isArray(radius) ? radius : [radius, radius]
  const corner = k => Math.max(.001, Math.min(a - .001, b - .001,
    corners[corners.length === 4 ? k : k >> 1] - inset))
  const points = []
  for (let k = 0; k < 4; k++) {
    const sx = k === 0 || k === 3 ? 1 : -1
    const sy = k < 2 ? 1 : -1
    const r = corner(k)
    const power = v => Math.pow(Math.abs(v), 2 / exponent)
    for (let j = 0; j <= steps; j++) {
      const t = Math.PI / 2 * (k + j / steps)
      points.push([sx * (a - r + r * power(Math.cos(t))), sy * (b - r + r * power(Math.sin(t)))])
    }
    // Extra edge samples allow a shallow bow across the ends of the moulding.
    if (bottomEdge && k === 2) {
      points.push(...bottomEdge(inset, -b))
    } else if (k === 0 || k === 2) {
      const span = 2 * a - r - corner(k + 1)
      for (let i = 1; i < 16; i++) points.push([sx * (a - r - span * i / 16), sy * b])
    } else if (sideSteps) {
      const span = 2 * b - r - corner((k + 1) % 4)
      for (let i = 1; i < sideSteps; i++) points.push([sx * a, sy * (b - r - span * i / sideSteps)])
    }
  }
  return points
}

/** Loft rounded rectangles from the back to the front. A profile entry
 *  [z, inset, section?] can change the outline while retaining shared edges. */
export function form(parent, material, x, y, w, h, radius, profile, options = {}) {
  const { exponent = 2.18, steps = 10, bow = 0, hole = false, curve, uv, bottomEdge } = options
  const positions = [], uvs = [], indices = []
  let count
  const vertex = (px, py, z) => {
    const y1 = py - bow * (2 * px / w) ** 2 * (2 * py / h)
    const dy = curve ? curve(px, y1) : 0
    positions.push(px, y1 + dy, z)
    uvs.push(...(uv ? uv(px, y1 + dy) : [px / w + .5, y1 / h + .5]))
  }
  for (const [z, inset, section] of profile) {
    const points = contour(section?.width ?? w, section?.height ?? h,
      section?.radius ?? radius, inset, exponent, steps, bottomEdge, options.sideSteps)
    count = points.length
    for (const [px, py] of points) vertex(px, py + (section?.y ?? 0), z)
  }
  const length = count * profile.length
  for (let i = 0; i < length - (hole ? 0 : count); i++) {
    const j = (i + 1) % count ? i + 1 : i + 1 - count
    const k = (i + count) % length, l = (j + count) % length
    indices.push(i, j, k, j, l, k)
  }
  if (!hole) {
    for (const side of [0, 1]) {
      const offset = side ? length - count : 0
      if (bottomEdge) {
        // The outline can be concave. A triangle fan would bridge a cutout.
        const loop = Array.from({ length: count }, (_, i) => {
          const j = 3 * (offset + i)
          return new T.Vector2(positions[j], positions[j + 1])
        })
        for (const [a, b, c] of T.ShapeUtils.triangulateShape(loop, [])) {
          indices.push(offset + a, offset + (side ? b : c), offset + (side ? c : b))
        }
        continue
      }
      const center = positions.length / 3
      const [z, , section] = side ? profile.at(-1) : profile[0]
      vertex(0, section?.y ?? 0, z)
      for (let i = 0; i < count; i++) {
        const a = offset + i, b = offset + (i + 1) % count
        indices.push(center, side ? a : b, side ? b : a)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(parent, geo, material, x, y, 0)
}

export function slab(parent, mat, x, y, w, h, r, back, front, bevel = .1, options) {
  const e = Math.min(bevel, (front - back) * .47, w * .32, h * .32)
  return form(parent, mat, x, y, w, h, r, [
    [back, e], [back + e * .3, e * .28], [back + e, 0],
    [front - e, 0], [front - e * .3, e * .28], [front, e], [front, e + .015],
  ], options)
}

export function disc(parent, material, x, y, z, r, depth) {
  const geometry = new T.CylinderGeometry(r, r, depth, 48).rotateX(Math.PI / 2)
  return mesh(parent, geometry, material, x, y, z)
}

export function torus(parent, material, x, y, z, r, tube) {
  return mesh(parent, new T.TorusGeometry(r, tube, 12, 64), material, x, y, z)
}

export function canvasMap(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function print(parent, map, x, y, z, w, h, rotation = 0, opacity = 1) {
  const ink = new T.MeshBasicMaterial({
    map, opacity, transparent: true, depthWrite: false, toneMapped: false,
  })
  const label = mesh(parent, new T.PlaneGeometry(w, h), ink, x, y, z)
  label.rotation.z = rotation
  return label
}

// The wide geometric lettering used on the pre-2011 side and battery covers.
export function nokiaMark(color = '#fff') {
  return canvasMap(800, 140, ctx => {
    ctx.fillStyle = color
    ctx.scale(2, 2)
    ctx.fill(new Path2D('M2 4H37L72 48V4H94V66H60L24 22V66H2Z M208 4H231V29L264 4H296L256 33L300 66H265L231 39V66H208Z M301 4H323V66H301Z'))
    const o = new Path2D()
    o.roundRect(104, 3, 94, 64, 17)
    o.roundRect(127, 19, 48, 32, 6)
    ctx.fill(o, 'evenodd')
    ctx.fill(new Path2D('M329 66L353 4H379L400 66H378L374 55H351L347 66ZM356 41H370L363 20Z'), 'evenodd')
  })
}
