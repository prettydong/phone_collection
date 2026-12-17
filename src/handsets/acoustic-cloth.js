import * as T from 'three'
import { canvasMap } from '../parts.js'

// Subdued woven detail behind a real opening. The mip chain merges
// the strands into the shadow of the throat at normal viewing sizes.
export function acousticCloth(){
  const map=canvasMap(256,256,c=>{
    c.fillStyle='#050609'
    c.fillRect(0,0,256,256)
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const u=x*16+8,v=y*16+8
      c.fillStyle='#111215'
      c.fillRect(u-1.5,v-8,3,16)
      c.fillRect(u-8,v-1.5,16,3)
      c.fillStyle='#242429'
      if((x+y)%2)c.fillRect(u-1.5,v-5,3,10)
      else c.fillRect(u-5,v-1.5,10,3)
    }
  })
  return new T.MeshBasicMaterial({map,toneMapped:false})
}
