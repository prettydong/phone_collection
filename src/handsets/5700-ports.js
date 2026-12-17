import * as T from 'three'
import { canvasMap, disc, finish, group, print, slab, torus } from '../parts.js'
import { circle, cutOpening, outline, plate } from '../openings.js'
import { bore, miniB, usb } from '../ports.js'

// On the real unit the socket and the two strap holes share a single
// recessed window. Both turn together with the numerical keypad.
export function bottom(rotor, shell, m) {
  const bottom = group(rotor, 0, -54.10)
  bottom.rotation.x = Math.PI / 2
  bottom.userData.action = 'jack'
  bottom.name = '2.5 mm AV / strap'
  cutOpening(shell, bottom, outline(0, 0, 6.7, 7.48, .82), 3.07)
  const aperture = outline(0, -.04, 6.78, 7.60, .75)
  plate(bottom, m.white, aperture, [
    outline(0, 1.1, 6.43, 5.04, .83), ...[-1, 1].map(s => outline(s * 1.9, -2.58, 2.45, 2.04, .42))
  ], -3.09, -.089, .06)
  slab(bottom, m.shadow, 0, -2.48, 6.62, 2.44, .31, -3.4, -3.08, .07)
  const socket = group(bottom, 0, 1.08, -.39)
  plate(socket, m.gap, outline(0, 0, 6.45, 5.06, .79), [circle(0, 0, 1.37)], -3.5, 0, .057)
  torus(socket, m.graphite, 0, 0, -.025, 1.396, .131)
  bore(socket, 1.255, 9.1, true)
  for (const s of [0, Math.PI]) {
    const tab = new T.Shape()
    tab.absarc(0, 0, 2.4, -.56, .56)
    tab.absarc(0, 0, 2.01, .56, -.56, true)
    tab.closePath()
    plate(socket, m.chrome, tab, [], -.07, .074, .033).rotation.z = s
  }
  cutOpening(shell, bottom, outline(-10.96, -1.30, .85, .85, .424), 1.71)
  disc(bottom, m.gap, -10.96, -1.30, -1.72, .5, .07)
}

function marks() {
  return canvasMap(704, 92, (ctx, w, h) => {
    ctx.fillStyle = '#34363a'
    ctx.scale(w / 27, h / 3.6)
    ctx.translate(.2, .1)
    ctx.fill(new Path2D('M.45 .9H1.36V.27H2.14V.9H3.03V2.32H2.14V2.95H1.36V2.32H.45Z'))
    ctx.translate(8.56, .19)
    ctx.fill(new Path2D('M0 0H3L4.26 1.21V3H0V2.21H.33V1.71H0Z M1.12 .65V2.26H2.87Z'), 'evenodd')
    ctx.translate(11, 0)
    ctx.fill(new Path2D('M.36 1.6l1.24 .76V1.74H2.92L3.87 2.7H5.75V2.42H4L3.31 1.74H6.01V1.46H4.38L5.13 .73H5.75V.43H5.03L3.95 1.46H1.6V.84Z'))
    ctx.beginPath()
    ctx.arc(6.28, 1.59, .58, 0, 2 * Math.PI)
    ctx.arc(6.01, .56, .42, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillRect(5.64, 2.13, .83, .84)
  })
}

export function sidePorts(root, shell, m) {
  const side = group(root, 25.25, 3.03, .16)
  side.rotation.y = Math.PI / 2
  side.name = 'Mini-USB / microSD / charging'
  side.userData.action = 'top'
  const frame = outline(0, 0, 9.23, 38.18, 1.6)
  cutOpening(shell, side, frame, 3.72)
  // Rotate the shared Mini B outline so that the 5 contacts face the front.
  const tray = group(side, 0, 0, -1.12)
  tray.rotation.z = Math.PI / 2
  const offsetX = 14.62, offsetY = 1.9
  const slot = miniB(-.18)
  for (const curve of slot.curves) {
    for (const k of ['v0', 'v1', 'v2', 'v3']) {
      if (curve[k]) curve[k].add(new T.Vector2(offsetX, offsetY))
    }
  }
  const sections = [slot, outline(-1.33, 2.82, 13.76, 2.36, .27), outline(-15.54, 1.97, 4.29, 4.07, .35)]
  plate(tray, m.dark, outline(0, 0, 38.33, 9.31, 1.52), [outline(0, 0, 37.98, 8.77, 1.56)], -2.61, 1.035, .047)
  plate(tray, m.pearl, outline(0, 0, 38.27, 9.11, 1.52), sections, -2.55, -.22, .075)
  // A shaded ledge between the white insert and rim remains visible
  // through the release clearance around the closed rubber flap.
  plate(tray,m.dark,outline(0,0,38.1,9.026,1.55),
    [outline(0,.17,36.82,7.987,1.32)],-.27,-.057,.021)
  usb(group(tray, offsetX, offsetY, -.016), m)
  const card = group(tray, -1.33, 2.82)
  slab(card, m.gap, 0, 0, 13.86, 2.43, .21, -3.2, -.69, .08)
  for (let i = 0; i < 8; i++) slab(card, m.gold, (i - 3.5) * 1.04, .70, .39, .18, .083, -.89, -.57, .047)
  slab(card, m.graphite, 0, -.965, 12.27, .195, .08, -.95, -.36, .072)
  slab(card, m.steel, 0, -.965, 11.99, .052, .021, -.67, -.31, .018)
  const dc = group(tray, -15.54, 1.97, -.207)
  plate(dc, m.gap, outline(0, 0, 4.11, 3.96, .26), [circle(0, 0, 1.116)], -2.62, 0, .046)
  torus(dc, m.graphite, 0, 0, -.008, 1.09, .07)
  bore(dc, 1.05, 4.31, false)
  disc(dc, m.chrome, 0, 0, -2.34, .157, 2.79)
  disc(dc, m.gold, 0, 0, -.931, .136, .04)
  print(tray, marks(), .15, -1.775, -.20, 24.4, 3.18)
  // Tether the flap at the rear edge exactly where its two hinges emerge.
  const flap = group(side, 4.279, 0, .116)
  flap.name = 'Hinged rubber port cover'
  slab(flap, m.accent, -4.464, 0, 8.207, 37.234, 1.41, -.97, .059, .29)
  slab(flap, m.dark, -4.41, 0, 7.34, 35.88, 1.31, -1.166, -.776, .15)
  for (const y of [-14.02, 14.02]) {
    // Support each short knuckle at both ends, outside its swept volume.
    for(const s of [-1,1]){
      slab(side, m.dark, 4.332, y+s*2.078, .493, .387, .164, -1.49, .21, .117)
      disc(side,m.dark,4.279,y+s*2.078,.116,.215,.341).rotation.x=Math.PI/2
    }
    disc(flap,m.graphite,0,y,0,.127,4.27).rotation.x=Math.PI/2
    disc(flap,m.dark,0,y,0,.189,3.61).rotation.x=Math.PI/2
    slab(flap, m.dark, -.427, y, .961, 3.528, .211, -.231, .062, .095)
  }
  slab(flap, m.accent, -4.3, 0, 6.35, 24.22, .93, -1.219, -1.004, .1)
  // Small self-contained infrared window above the common rubber cover.
  slab(side, m.dark, 0, 25.12, 6.05, 8.66, 1.37, -.45, .038, .17)
  slab(side, m.glass, 0, 25.12, 5.54, 8.10, 1.19, -.19, .207, .181)
  let angle = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return (view, dt) => {
    const target = view === 'top' ? 2.34 : 0
    angle = reduced.matches ? target : T.MathUtils.damp(angle, target, 9, dt)
    if (Math.abs(angle - target) < .0004) angle = target
    flap.rotation.y = angle
    return angle !== target
  }
}
