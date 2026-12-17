import { Box3, Matrix4, Vector3 } from 'three'

// Compare actual vertex projections in the handset frame, or in the
// rotating bearing's frame for the swivel. Positive values guarantee
// separation along the chosen axis for these parts only.
function envelope(node, inverse) {
  const box = new Box3(), point = new Vector3(), local = new Matrix4()
  node.traverseVisible(part => {
    if (!part.isMesh || !part.material.visible) return
    local.multiplyMatrices(inverse, part.matrixWorld)
    const points = part.geometry.attributes.position
    for (let k = 0; k < points.count; ++k) {
      box.expandByPoint(point.fromBufferAttribute(points, k).applyMatrix4(local))
    }
  })
  if (box.isEmpty()) throw new Error('No geometry in ' + node.name)
  return box
}

function lateral(body, left, right) {
  return Math.min(body.min.x - left.max.x, right.min.x - body.max.x)
}

const checks = {
  '8800'(span) {
    const lip = span('Arte moving lip')
    const tray = span('Arte sliding key tray')
    return {
      lipAboveStops: lip.min.z - Math.max(span('Arte stop -1').max.z, span('Arte stop 1').max.z),
      trayBetweenGuides: lateral(tray, span('Arte guide -1'), span('Arte guide 1')),
    }
  },
  n95(span) {
    const plate = span('N95 sliding plate')
    const screws = [-1, 1].flatMap(s => [-1, 1].map(end => span('N95 screw rim ' + s + ' ' + end)))
    return {
      plateAboveRails: plate.min.z - Math.max(span('N95 runner -1').max.z, span('N95 runner 1').max.z),
      plateAboveKeys: plate.min.z - span('N95 numeric key tray').max.z,
      screwsAboveMedia: Math.min(...screws.map(s => s.min.z)) - span('N95 media strip').max.z,
    }
  },
  kg90(span) {
    const plate = span('KG90 moving plate')
    return {
      plateAboveCarriage: plate.min.z - span('KG90 fixed carriage').max.z,
      plateAboveKeys: plate.min.z - span('KG90 numeric key tray').max.z,
    }
  },
  a1200(span) {
    return {
      barrelBetweenCheeks: lateral(span('A1200 hinge barrel'), span('A1200 hinge cheek -1'), span('A1200 hinge cheek 1')),
    }
  },
  '903sh'(span, find) {
    const sleeve = span('903SH swivel sleeve')
    const shoulder = span('903SH stationary shoulder')
    const shaft = find('903SH swivel pin')
    const pin = envelope(shaft, shaft.matrixWorld.clone().invert())
    // Transverse offset of both ends of the pin in the sleeve frame.
    // Exclude the through-pin from the axial clearance measurement.
    const intoSleeve = find('903SH swivel sleeve').matrixWorld.clone().invert().multiply(shaft.matrixWorld)
    const center = pin.getCenter(new Vector3())
    const offset = z => {
      const p = new Vector3(center.x, center.y, z).applyMatrix4(intoSleeve)
      return Math.hypot(p.x, p.y)
    }
    return {
      sleeveAboveShoulder: sleeve.min.z - shoulder.max.z,
      maxAxisOffset: Math.max(offset(pin.min.z), offset(pin.max.z)),
      pinLength: pin.max.z - pin.min.z,
    }
  },
}

export function inspectB(handset, phone) {
  const { id, states } = handset
  if (!Object.hasOwn(checks, id)) return null
  const { root } = phone
  const find = name => {
    const node = root.getObjectByName(name)
    if (!node) throw new Error(id + ' missing ' + name)
    return node
  }
  const frame = id === '903sh' ? find('903SH swivel bearing') : root
  const start = Math.min(...states.map(s => s.value))
  const end = Math.max(...states.map(s => s.value))
  const samples = id === '903sh' ? 361 : 73
  const limits = {}
  try {
    for (let i = 0; i < samples; i++) {
      phone.slide(start + (end-start)*i/(samples-1))
      root.updateWorldMatrix(true, true)
      const inverse = frame.matrixWorld.clone().invert()
      const values = checks[id](name => envelope(find(name), inverse), find)
      for (const [key, value] of Object.entries(values)) {
        if (!Number.isFinite(value)) throw new Error(id + ' invalid ' + key)
        const bound = key === 'maxAxisOffset' ? Math.max : Math.min
        limits[key] = bound(limits[key] ?? value, value)
      }
    }
  } finally {
    phone.slide(states[0].value)
    root.updateWorldMatrix(true, true)
  }
  return { samples, ...Object.fromEntries(Object.entries(limits).map(([k,v]) => [k, Number(v.toFixed(6))])) }
}
