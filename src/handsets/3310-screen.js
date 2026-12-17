// Pixel alphabet in five-dot columns. Draw at 84 × 48 directly so there
// are no antialiased glyph edges in the old monochrome STN display.
const alphabet = {
  ' ': [],
  ':': [36, 36],
  '.': [96, 96],
  '*': [20, 8, 62, 8, 20],
  '#': [20, 127, 20, 127, 20],
  0: [62, 65, 65, 65, 62],
  1: [66, 127, 64],
  2: [98, 81, 73, 73, 70],
  3: [34, 65, 73, 73, 54],
  4: [24, 20, 18, 127, 16],
  5: [39, 69, 69, 69, 57],
  6: [62, 73, 73, 73, 50],
  7: [1, 113, 9, 5, 3],
  8: [54, 73, 73, 73, 54],
  9: [38, 73, 73, 73, 62],
  A: [126, 9, 9, 9, 126],
  B: [127, 73, 73, 73, 54],
  C: [62, 65, 65, 65, 34],
  D: [127, 65, 65, 34, 28],
  E: [127, 73, 73, 73, 65],
  F: [127, 9, 9, 9, 1],
  G: [62, 65, 73, 73, 122],
  H: [127, 8, 8, 8, 127],
  I: [65, 127, 65],
  J: [32, 64, 65, 63, 1],
  K: [127, 8, 20, 34, 65],
  L: [127, 64, 64, 64, 64],
  M: [127, 2, 12, 2, 127],
  N: [127, 4, 8, 16, 127],
  O: [62, 65, 65, 65, 62],
  P: [127, 9, 9, 9, 6],
  Q: [62, 65, 81, 33, 94],
  R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50],
  T: [1, 1, 127, 1, 1],
  U: [63, 64, 64, 64, 63],
  V: [31, 32, 64, 32, 31],
  W: [63, 64, 48, 64, 63],
  X: [99, 20, 8, 20, 99],
  Y: [7, 8, 112, 8, 7],
  Z: [97, 81, 73, 69, 67],
  h: [127, 4, 4, 120],
  e: [56, 84, 84, 84, 24],
  n: [124, 4, 4, 120],
  u: [60, 64, 64, 124],
  a: [32, 84, 84, 120],
  l: [127],
  s: [72, 84, 84, 36],
  y: [28, 160, 160, 124],
  r: [124, 8, 4],
}
function word(c, label, y, x = 42, weight = 1) {
  const glyphs = Array.from(label, letter => alphabet[letter] || alphabet[letter.toUpperCase()] || [])
  x -= Math.floor((glyphs.reduce((n, g) => n + (g.length || 3) + weight, 0) - 1) / 2)
  for (const columns of glyphs) {
    for (const col of columns) {
      for (let i = 0; i < 8; i++) if ((col >> i) & 1) c.fillRect(x, y + i, weight, 1)
      x++
    }
    x += weight + (columns.length ? 0 : 3)
  }
}

export function mode(c, { number, song, progress, playing } = {}) {
  c.save()
  c.scale(240 / 84, 320 / 48)
  c.fillStyle = 'white'
  c.fillRect(0, 0, 84, 48)
  c.fillStyle = 'black'
  if (number) {
    word(c, number, 20)
    word(c, 'Call', 39, 42, 2)
  } else if (song) {
    word(c, song.toUpperCase(), 5)
    for (let i = 0; i < 26; i++) {
      const h = playing ? 1 + Math.floor(9 * (0.56 + 0.45 * Math.sin(i * 2.23 + progress * 117.24))) : 1
      c.fillRect(4 + i * 3, 27 - h, 2, h)
    }
    c.fillRect(4, 31, Math.round(76 * progress), 2)
    word(c, playing ? 'Pause' : 'Play', 39, 42, 2)
  } else {
    word(c, 'heyah', 7, 42, 2)
    word(c, 'Menu', 39, 42, 2)
    // Vertical strength and charge meters, antenna at the bottom left.
    for (let i = 0; i < 4; i++) {
      const w = 2 + Math.floor(i * 0.75)
      c.fillRect(2, 22 - i * 7, w, 6)
      c.fillRect(82 - w, 22 - i * 7, w, 6)
    }
    c.fillRect(4, 30, 1, 8)
    c.fillRect(2, 30, 5, 1)
    for (const [x, y] of [
      [1, 31],
      [5, 31],
      [2, 32],
      [4, 32],
      [3, 33],
    ])
      c.fillRect(x+1, y, 1, 1)
    c.fillRect(78, 31, 4, 7)
    c.fillRect(79, 30, 2, 1)
    c.fillStyle = 'white'
    c.fillRect(79, 32, 2, 5)
  }
  c.restore()
}
