import {Raycaster} from 'three'
import {form,slab} from '../parts.js'
import {outline,cutOpening} from '../openings.js'

// Sample the untouched outer wall before clipping it. A flat grille in
// the handset's bounding plane would poke through the rolled end cap.
export function shellVent(shell,frame,w,h,r,edge,fabric,depth,name){
  shell.updateWorldMatrix(true,false)
  frame.updateWorldMatrix(true,false)
  const ray=new Raycaster()
  ray.ray.direction.set(0,0,-1).transformDirection(frame.matrixWorld)
  const at=(x,y)=>{
    ray.ray.origin.set(x,y,7).applyMatrix4(frame.matrixWorld)
    const hit=ray.intersectObject(shell,false)[0]
    if(!hit)throw Error(name+' has no case under the opening')
    return 7-hit.distance
  }
  const cols=8,rows=4
  const grid=Array.from({length:rows+1},(_,j)=>
    Array.from({length:cols+1},(_,i)=>at(w*(i/cols-.5),h*(j/rows-.5))))
  function level(x,y){
    const u=(x/w+.5)*cols,v=(y/h+.5)*rows
    const i=Math.max(0,Math.min(cols-1,Math.floor(u)))
    const j=Math.max(0,Math.min(rows-1,Math.floor(v)))
    const row=k=>grid[k][i]+(grid[k][i+1]-grid[k][i])*(u-i)
    return row(j)+(row(j+1)-row(j))*(v-j)
  }
  function conform(part){
    const g=part.geometry,pos=g.attributes.position
    for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+level(pos.getX(i),pos.getY(i)))
    g.computeVertexNormals()
    return part
  }
  const cut=outline(0,0,w,h,r)
  cutOpening(shell,frame,cut,depth+.239-Math.min(...grid.flat()),null)
  const border=conform(form(frame,edge,0,0,w+.233,h+.233,r+.116,[
    [-depth-.083,.011],[-.143,.011],[-.019,.032],[.009,.075],
    [.003,.132],[-.046,.175],[-.115,.206],[-depth-.077,.226],
  ],{hole:true,exponent:2,steps:14,sideSteps:4}))
  border.name=name+' lip'
  const bed=conform(slab(frame,fabric,0,0,w+.061,h+.061,r+.03,-depth-.171,-depth,.037,
    {exponent:2,steps:13,sideSteps:5}))
  bed.name=name
  bed.userData.samples=Array.from({length:11},(_,i)=>[(w-.64)*(i/10-.5),0])
  return bed
}
