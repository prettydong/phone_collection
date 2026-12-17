import { Raycaster, Vector3 } from 'three'

export function inspectTop5300(handset, phone) {
  if (handset.id !== '5300') return null
  const {root} = phone
  const find = name => {
    const n = root.getObjectByName(name)
    if (!n) throw new Error('5300 missing ' + name)
    return n
  }
  const terminals = root.getObjectsByProperty('name','5300 Mini-B terminal')
  if (terminals.length !== 5) throw new Error('Expected five Mini-B contacts')
  const dc = find('Nokia DC')
  const power = find('5300 recessed power button')
  const eyelet = find('5300 lanyard recess')
  const bridge = find('5300 lanyard bridge')
  const floor = find('5300 lanyard floor')
  const ray = new Raycaster()
  function cast(frame, xyz, direction=[0,0,-1], limit=10) {
    ray.set(
      new Vector3(...xyz).applyMatrix4(frame.matrixWorld),
      new Vector3(...direction).transformDirection(frame.matrixWorld)
    )
    ray.far = limit
    return ray.intersectObject(root,true).find(({object}) => {
      if (object.material?.visible === false || object.material?.transparent) return false
      for (let p=object;p;p=p.parent) if (!p.visible) return false
      return true
    })
  }
  function requireHit(hit, test, detail) {
    if (!hit || !test(hit.object)) throw new Error('5300 blocked or missing ' + detail)
    return hit.distance
  }
  let visible = 0, dcVisible = 0, channels = 0
  let symbolDepth = Infinity, behindBridge = Infinity
  const poses = [0,.5,1]
  try {
    for (const pose of poses) {
      phone.slide(pose)
      root.updateMatrixWorld(true)
      for (const pin of terminals) {
        // Confirm the metal contact itself is visible, not its dark support.
        requireHit(cast(pin,[0,-.142,4]), n=>n===pin.children.at(-1),'Mini-B metal tip')
        visible++
      }
      requireHit(cast(dc,[-.43,0,2]), n=>n===dc.children[1].children.at(-1),'DC centre contact')
      dcVisible++
      const centre = requireHit(cast(power,[0,0,2]), n=>n.name==='5300 switch mark','switch mark')
      // Average two samples to cancel the linear tilt of the moulded end.
      const face = [-.46,.46].map(x=>
        requireHit(cast(power,[x,0,2]), n=>n.name==='5300 switch face','switch face'))
      symbolDepth=Math.min(symbolDepth, centre-(face[0]+face[1])*.5)
      const left = requireHit(cast(eyelet,[-1.51,0,3]), n=>n===floor,'left strap slot')
      const right = requireHit(cast(eyelet,[1.51,0,3]), n=>n===floor,'right strap slot')
      const underside = requireHit(cast(eyelet,[0,0,-2.32],[0,0,1]), n=>n.parent===bridge,'bridge underside')
      const bed = requireHit(cast(eyelet,[0,0,-2.32]), n=>n===floor,'floor under bridge')
      behindBridge=Math.min(behindBridge,underside+bed)
      if (Math.abs(left-right)>.02 || cast(eyelet,[-1.54,0,-2.32],[1,0,0],3.08))
        throw new Error('5300 strap path does not pass behind the bridge')
      channels++
    }
  } finally {
    phone.slide(handset.states[0].value)
    root.updateMatrixWorld(true)
  }
  if (!(symbolDepth>0 && behindBridge>0)) throw new Error('5300 recess check failed')
  return {
    topPoses: poses.length,
    visibleMiniBContacts: visible,
    visibleDCPins: dcVisible,
    strapPaths: channels,
    strapDepth: +behindBridge.toFixed(4),
    powerMarkDepth: +symbolDepth.toFixed(4),
  }
}
