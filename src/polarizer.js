import { Color } from 'three'

// Match the tint of a particular unlit photo where available. The other
// shades are illustrative estimates by panel type under the studio lamps.
export const polarizers={
  '7280_tag':0x1f191e, '5300_1':0x2b241e, bold_5:0x31332f, iphone_4:0x5f596c, ngage_1:0x8a867d,
  kg90_press:0x343335, n95_0:0x0d0d10, v70_1:0x19191d, v3_3:0x09080a,
  v3_0:0x1b1819, t610_2:0x161513, a1200_angle:0x191a19, '7610_bottom':0x534f4c, k800i_left:0x21242c,
}

const shades={
  5300:polarizers['5300_1'], bold:polarizers.bold_5, iphone:polarizers.iphone_4,
  ngage:polarizers.ngage_1, kg90:polarizers.kg90_press, n95:polarizers.n95_0,
  v70:polarizers.v70_1, v3:polarizers.v3_3, t610:polarizers.t610_2,
  7280:polarizers['7280_tag'], 3310:0xa8b790, 8800:0x11151a, aura:0x18191f,
  7610:0x534f4c, w550i:0x39383b, w800i:0x32373c, k800i:0x21242c,
  5700:0x25272f, a1200:0x191a19, '903sh':0x1a1b22,
}

// Suppress pixel drive in place. Leave the framebuffer, LCD air gap,
// cover, printed mask, key lighting and active handset state alone.
export function setPanelPower(root,id,on,photoKey) {
  const tint=new Color(polarizers[photoKey]??shades[id]??0x22232b)
  let count=0
  root.traverse(node=>{
    const idle=node.material?.uniforms?.unpowered
    if(!idle)return
    idle.value.set(tint.r,tint.g,tint.b,on?0:1)
    count++
  })
  return count
}
