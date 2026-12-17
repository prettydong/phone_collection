import { canvasMap } from './parts.js'

// Squared, softly rounded strokes from the Latin 5300 keypad. The master
// drawings are 100 units high, with the same baseline for digits and capitals.
const digits = {
  '1': 'M14 8H42V92',
  '2': 'M7 8H43Q65 8 65 25V28Q65 40 54 47L14 75Q7 80 7 92H66',
  '3': 'M8 8H42Q63 8 63 24V31Q63 49 46 49H15M46 49Q65 49 65 68V75Q65 92 45 92H7',
  '4': 'M57 93V11Q57 4 50 10L7 60V70H69',
  '5': 'M63 8H9V43H43Q64 43 64 64V72Q64 92 44 92H8',
  '6': 'M60 8H31Q8 8 8 32V70Q8 92 28 92H43Q64 92 64 73V62Q64 44 43 44H28Q8 44 8 60',
  '7': 'M6 8H65V13L22 92',
  '8': 'M29 48Q10 48 10 32V24Q10 8 28 8H44Q62 8 62 24V32Q62 48 43 48ZM29 48Q8 48 8 67V74Q8 92 28 92H44Q64 92 64 74V67Q64 48 43 48',
  '9': 'M12 92H41Q64 92 64 68V30Q64 8 44 8H29Q8 8 8 27V38Q8 56 29 56H44Q64 56 64 40',
  '0': 'M33 8H39Q64 8 64 34V66Q64 92 39 92H33Q8 92 8 66V34Q8 8 33 8Z',
  '*': 'M36 7V93M0 28L72 72M72 28L0 72',
  '#': 'M19 7V93M53 7V93M1 35H71M1 65H71',
}

const capitals = {
  A: 'M4 94L35 10Q38 1 42 10L74 94M15 68H63',
  B: 'M7 7H49Q69 7 69 25V30Q69 49 51 49H7V93H49Q72 93 72 74V69Q72 49 51 49M7 7V49',
  C: 'M69 7H40Q7 7 7 39V61Q7 93 40 93H69',
  D: 'M7 7H39Q71 7 71 39V61Q71 93 39 93H7Z',
  E: 'M69 7H7V93H69M7 49H62',
  F: 'M69 7H7V93M7 49H62',
  G: 'M69 7H40Q7 7 7 39V61Q7 93 40 93H70V51H46',
  H: 'M7 7V93M71 7V93M7 49H71',
  I: 'M7 7V93',
  J: 'M52 7V69Q52 93 29 93H5',
  K: 'M7 7V93M69 7L23 47L72 93',
  L: 'M7 7V93H64',
  M: 'M7 93V9Q7 3 12 8L49 65L86 8Q91 3 91 9V93',
  N: 'M7 93V8L71 92V7',
  O: 'M35 7H43Q72 7 72 37V63Q72 93 43 93H35Q6 93 6 63V37Q6 7 35 7Z',
  P: 'M7 93V7H48Q70 7 70 29V35Q70 57 48 57H7',
  Q: 'M72 93H35Q6 93 6 63V37Q6 7 35 7H43Q72 7 72 37V58Q72 84 58 92',
  R: 'M7 93V7H47Q70 7 70 27V32Q70 51 47 51H33L72 93',
  S: 'M68 7H27Q7 7 7 24Q7 36 22 42L58 58Q71 63 71 76Q71 93 51 93H7',
  T: 'M5 7H73M39 7V93',
  U: 'M7 7V64Q7 93 35 93H43Q71 93 71 64V7',
  V: 'M4 7L35 89Q39 99 43 89L74 7',
  W: 'M4 7L28 93L56 20L83 93L108 7',
  X: 'M6 7L72 93M72 7L6 93',
  Y: 'M5 7L39 55L73 7M39 55V93',
  Z: 'M6 7H72L6 93H72',
}

function number(ctx, value, x, y) {
  ctx.save()
  ctx.translate(x, y)
  const symbol = value === '*' || value === '#'
  ctx.scale(symbol ? .0225 : .0239, .0223)
  ctx.translate(-36, -50)
  ctx.lineWidth = symbol ? 12.6 : 14.2
  ctx.stroke(new Path2D(digits[value]))
  ctx.restore()
}

function text(ctx, word, x, y, width) {
  const advance = letter => ({ I: 14, J: 60, L: 70, M: 98, W: 112 })[letter] ?? 78
  const units = [...word].reduce((w, c) => w + advance(c) + 15, -15)
  ctx.save()
  ctx.translate(x - width / 2, y - .64)
  ctx.scale(width / units, .0128)
  ctx.lineWidth = 13.6
  for (const letter of word) {
    ctx.stroke(new Path2D(capitals[letter]))
    ctx.translate(advance(letter) + 15, 0)
  }
  ctx.restore()
}

// [digit, digit x, capitals, capitals x, word width]. The right column
// reads from the inside out. Long groups use the wider part of each cap.
const keys = [
  ['1', -2.45], ['2', -1.96, 'ABC', 1.22, 3.48], ['3', 2.75, 'DEF', -1, 3.39],
  ['4', -2.45, 'GHI', 1.16, 2.96], ['5', -1.96, 'JKL', 1.22, 3.07], ['6', 2.75, 'MNO', -1.03, 4.08],
  ['7', -2.58, 'PQRS', 1.19, 4.81], ['8', -1.96, 'TUV', 1.22, 3.47], ['9', 2.68, 'WXYZ', -1.09, 4.88],
  ['*', -1.28], ['0', -1.66], ['#', 2.42],
]

function symbols(ctx, digit, glowing) {
  ctx.save()
  ctx.lineWidth = .20
  if (digit === '1') {
    // Voice mailbox, two reels joined by a straight tape.
    const reels = new Path2D()
    for (const x of [-.41, 1.31]) reels.roundRect(x, -.28, 1.09, 1.09, .43)
    reels.moveTo(.11, .81)
    reels.lineTo(1.88, .81)
    ctx.stroke(reels)
  } else if (digit === '*') {
    ctx.stroke(new Path2D('M1.65 .5H2.62M2.135 .015V.985'))
  } else if (digit === '0') {
    ctx.stroke(new Path2D('M.78 1.01V1.28H2.46V1.01'))
    ctx.translate(1.59, -.77)
    if (!glowing) ctx.fillStyle = '#4c90ba'
    const web = new Path2D('M-.68 -.85C-2.02 -.47 -1.84 .91 0 .95C1.88 .89 2.01 -.5 .7 -.85C1.5 -.34 1.1 .28 .58 .36C.06 .45 .24 -.12 .51 -.48C-.22 -.36 -.71 -.15 -.67 .4C-1.3 .28 -1.48 -.34 -.68 -.85Z')
    web.moveTo(.57, -.78)
    web.ellipse(.21, -.78, .36, .255, 0, 0, Math.PI * 2)
    ctx.fill(web)
  } else if (digit === '#') {
    ctx.translate(-2.75, .09)
    const mute = new Path2D('M.22 .63V-1.1L.98-.65')
    mute.moveTo(-.87, -.96)
    mute.lineTo(.98, .62)
    ctx.stroke(mute)
    ctx.beginPath()
    ctx.ellipse(-.23, .69, .568, .39, -.52, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = .15
    ctx.stroke(new Path2D('M1.96 .29L2.57 -.22L3.19 .29H3V.85H2.14V.29Z'))
  }
  ctx.restore()
}

export function keyMaps(i, width, height, light, spread=6) {
  const [digit, x, word, wordX, wordWidth] = keys[i]
  function makeMap(glow) {
    return canvasMap(552, 240, (ctx, w, h) => {
      ctx.fillStyle = glow ? '#000' : '#fff'
      ctx.fillRect(0, 0, w, h)
      ctx.translate(w / 2, h / 2)
      ctx.scale(w / width, h / height)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'square'
      ctx.strokeStyle = ctx.fillStyle = glow ? (light ?? '#419aff') : '#424965'
      if (glow) {
        ctx.shadowColor = light ?? '#166bfa'
        ctx.shadowBlur = spread
      }
      const dy = i === 4 ? -.35 : 0
      number(ctx, digit, x, dy - (i === 10 ? 0 : .16))
      if (word) text(ctx, word, wordX, dy + .32, wordWidth)
      else symbols(ctx, digit, glow)
    })
  }
  return { map: makeMap(false), emissiveMap: makeMap(true) }
}
