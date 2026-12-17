// Original short, looping ringtones. Render to an audio buffer on first play
// so the tempo stays steady when the tab is backgrounded or the model moves.
const tracks = [
  {
    title: 'Blue Current', bpm: 112, roots: [50, 45, 47, 43],
    chords: [[66, 69, 74], [64, 69, 73], [66, 71, 74], [62, 67, 71]],
    lead: [78, 0, 76, 74, 0, 69, 71, 73, 76, 0, 73, 0, 69, 0, 0, 0,
      74, 0, 78, 81, 0, 78, 76, 74, 71, 74, 0, 76, 0, 74, 0, 0],
  },
  {
    title: 'Afterglow', bpm: 92, roots: [41, 43, 45, 40],
    chords: [[60, 64, 69], [62, 67, 71], [64, 69, 72], [59, 64, 67]],
    lead: [76, 0, 72, 0, 0, 69, 72, 0, 74, 0, 0, 67, 71, 0, 0, 0,
      72, 0, 76, 0, 0, 79, 76, 0, 71, 0, 0, 69, 67, 0, 0, 0],
  },
  {
    title: 'Pixel Rush', bpm: 133, roots: [45, 41, 48, 43],
    chords: [[64, 69, 72], [60, 65, 69], [64, 67, 72], [62, 67, 71]],
    lead: [81, 76, 72, 0, 76, 0, 79, 76, 77, 72, 69, 0, 72, 0, 76, 77,
      76, 79, 84, 0, 79, 0, 76, 72, 74, 71, 67, 0, 71, 0, 74, 79],
  },
]

function synthesize(ctx, track) {
  const rate = 32000, beat = 60 / track.bpm
  const buffer = ctx.createBuffer(1, Math.round(32 * beat * rate), rate)
  const samples = buffer.getChannelData(0)
  function note(at, pitch, length, volume, timbre) {
    const start = Math.round(at * beat * rate), duration = Math.round(length * beat * rate)
    const omega = Math.PI * 2 * 440 * 2 ** ((pitch - 69) / 12)
    for (let i = 0; i < duration; i++) {
      const t = i / rate, phase = omega * t
      const decay = Math.exp(-5.2 * i / duration)
      let sound
      if (timbre === 'kick') sound = Math.sin(315 * t + 23 * (1 - Math.exp(-36 * t)))
      else if (timbre === 'hat') sound = 2 * Math.random() - 1
      else if (timbre === 'bell') sound = Math.sin(phase + .9 * decay * Math.sin(phase * 2)) + .28 * Math.sin(phase * 2.002)
      else sound = Math.sin(phase) + .2 * Math.sin(phase * 2)
      const envelope = decay * Math.min(t * 240, 1, (duration - i) / 150)
      samples[(start + i) % samples.length] += volume * sound * envelope
    }
  }
  for (let i = 0; i < 64; i++) {
    const bar = Math.floor(i / 8) % 4
    const at = i * .5
    const melody = track.lead[i % 32]
    if (melody) {
      note(at, melody, 1.37, .205, 'bell')
      note(at + .75, melody, 1.3, .047, 'bell')
    }
    if (i >= 32) note(at, track.chords[bar][i % 3], .86, .064, 'bell')
    if (i % 4 === 0) {
      note(at, track.roots[bar] - 12, 2.21, .19)
      track.chords[bar].forEach(pitch => note(at, pitch - 12, 3, .065))
      note(at, 30, .5, .2, 'kick')
    }
    if (i % 2) note(at, 0, .16, .034, 'hat')
    if (i % 4 === 2) note(at, 0, .33, .058, 'hat')
  }
  return buffer
}

export function createPlayer() {
  let context, source, index = 0, start = 0, offset = 0
  const buffers = new Map()
  function pause() {
    if (!source) return
    offset = (context.currentTime - start) % source.buffer.duration
    source.stop()
    source.disconnect()
    source = null
  }
  function play() {
    context ??= new AudioContext()
    context.resume()
    if (!buffers.has(index)) buffers.set(index, synthesize(context, tracks[index]))
    source = context.createBufferSource()
    source.buffer = buffers.get(index)
    source.loop = true
    source.connect(context.destination)
    start = context.currentTime - offset
    source.start(0, offset)
  }
  return {
    control(action) {
      if (action === 'stop') {
        pause()
        offset = 0
      } else if (action === 'play' && source) pause()
      else {
        if (action !== 'play') {
          pause()
          index = (index + (action === 'next' ? 1 : -1) + tracks.length) % tracks.length
          offset = 0
        }
        play()
      }
    },
    get playing() { return !!source },
    status() {
      const length = buffers.get(index)?.duration ?? (32 * 60 / tracks[index].bpm)
      const time = source ? context.currentTime - start : offset
      return { song: tracks[index].title, track:index+1, count:tracks.length, duration:length, progress: (time / length) % 1, playing: !!source }
    },
  }
}
