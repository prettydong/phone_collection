import * as T from 'three'

// A grid between two U-shaped outlines. The inside and outside corners
// have different centres, so use equal arc parameters on both curves.
// Adjacent strips, rolled ends and both faces share their boundary indices.
export function pearlReturn(w,top,bottom,outer,inside,heel,inner,back,face,bevel,arc) {
  const legs=18,corners=28,span=104,across=36
  const end=2*(legs+corners)+span,n=end+1
  const positions=[],indices=[],mix=T.MathUtils.lerp,step=T.MathUtils.smoothstep
  function vertex(j,k,offset,z) {
    const t=j/across
    const radius=mix(inner-offset,outer+offset,t)
    const cx=mix(inside-inner,w/2-outer,t),cy=mix(heel+inner,bottom+outer,t)
    const i=Math.min(k,end-k)
    let x,y
    if(i<=legs){
      x=cx+radius;y=mix(top+offset,cy,i/legs)
    }else if(i<legs+corners){
      const a=(i-legs)*Math.PI/(2*corners)
      x=cx+radius*Math.cos(a);y=cy-radius*Math.sin(a)
    }else{
      x=cx*(1-(i-legs-corners)*2/span);y=cy-radius
    }
    const a=x-inside+inner,b=heel+inner-y
    const d=Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(Math.max(a,b),0)-inner
    const rise=.274*step(-y,-top,17.1)*(1-step(d,1.428,2.412))*step(z,back,face)
    const index=positions.length/3
    positions.push(k<end/2?-x:x,y+arc(x),z+rise)
    return index
  }
  const perimeter=[]
  for(let j=0;j<across;j++)perimeter.push([j,0])
  for(let k=0;k<end;k++)perimeter.push([across,k])
  for(let j=across;j>0;j--)perimeter.push([j,end])
  for(let k=end;k>0;k--)perimeter.push([0,k])
  function surface(z,front) {
    const start=positions.length/3
    for(let j=0;j<=across;j++)for(let k=0;k<=end;k++){
      const i=vertex(j,k,0,z)
      if(j&&k){
        const a=i-n-1,b=i-1,c=i-n
        if(front)indices.push(a,b,c,c,b,i)
        else indices.push(a,c,b,c,i,b)
      }
    }
    return perimeter.map(([j,k])=>start+j*n+k)
  }
  let previous=surface(face,true)
  function connect(next){
    for(let i=0;i<previous.length;i++){
      const j=(i+1)%previous.length
      indices.push(previous[i],next[i],previous[j],previous[j],next[i],next[j])
    }
    previous=next
  }
  for(const front of [true,false]){
    for(let m=1;m<=6;m++){
      const a=(front?m:7-m)*Math.PI/12
      const offset=bevel*Math.sin(a),depth=bevel*(1-Math.cos(a))
      connect(perimeter.map(([j,k])=>vertex(j,k,offset,front?face-depth:back+depth)))
    }
  }
  connect(surface(back,false))
  const result=new T.BufferGeometry()
  result.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  result.setIndex(indices)
  result.computeVertexNormals()
  return result
}
