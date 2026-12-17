// From the Vite gallery run playwright-cli run-code --filename=tools/check-window-c.js.
// Section the assembled window at rest and at full button travel.
// Distances in mm are sampled directional separations,
// not the minimum 3-D distance between arbitrary pairs of triangles.
async page => page.evaluate(async () => {
  const url = performance.getEntriesByType('resource').map(e=>e.name)
    .find(u=>/\/three(?:\.module)?\.js(?:\?|$)/.test(u))
  const T = await import(url)
  const {collection} = await import('/src/collection.js')
  const {makeLCD} = await import('/src/lcd.js')
  const {disposePhone} = await import('/src/dispose.js')
  const {profiles, profileGap} = await import('/tools/w550i-fit.js')
  const identity = new T.Matrix4()
  const report = {}

  for (const id of ['w800i','k800i','t610','7610']) {
    const spec = collection.find(h=>h.id===id)
    const lcd = makeLCD(spec), phone = spec.createPhone(lcd.map)
    const {root, buttons} = phone
    try {
      phone.paint(spec.finishes[0])
      phone.slide(1)
      phone.tick?.(2)
      root.updateMatrixWorld(true)
      let lens, pixels
      const opaque = []
      root.traverseVisible(n => {
        if (!n.isMesh || !n.material.visible) return
        if (n.material.uniforms?.pixels) pixels=n
        if (n.name==='Clear moulded cover' &&
            new T.Vector3(0,0,1).transformDirection(n.matrixWorld).z>.9) lens=n
        if (!n.material.transparent) opaque.push(n)
      })
      if (!lens || !pixels) throw Error(id+' missing clear cover or display')
      const cover = new T.Box3().setFromObject(lens,true)
      const panel = new T.Box3().setFromObject(pixels,true)
      const x = Array.from({length:481},(_,i)=>T.MathUtils.lerp(cover.min.x+.003,cover.max.x-.003,i/480))
      // The rolled lip of the K800i falls between regular sections.
      // Densely probe the final 0.08 mm at both outer edges.
      for (let j=1;j<=80;j++) {
        if (j!==3) x.push(cover.min.x+j*.001,cover.max.x-j*.001)
      }
      const lo = cover.min.y-.4, hi = panel.min.y+.5
      const close = opaque.filter(n => {
        // This liner is the notch's cut surface and coincides with the window.
        if (n.parent.name==='W800i window cut edge') return false
        n.geometry.computeBoundingBox()
        const b=n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld)
        return b.max.z>cover.min.z-.25 && b.max.y>=lo && b.min.y<hi &&
          b.max.x>cover.min.x && b.min.x<cover.max.x
      })
      const project = n => {
        const part=n.clone(false)
        part.matrixWorld.copy(n.matrixWorld)
        const z=[],y=[]
        for (const lines of profiles([part],root,x,'x')) {
          const depth=[], height=[]
          for (let [a,b] of lines) {
            if (a.y>b.y) [a,b]=[b,a]
            if (a.y>hi || b.y<lo) continue
            if (a.y<lo) a=a.clone().lerp(b,(lo-a.y)/(b.y-a.y))
            if (b.y>hi) b=b.clone().lerp(a,(hi-b.y)/(a.y-b.y))
            depth.push([{x:a.y,y:0,z:a.z},{x:b.y,y:0,z:b.z}])
            height.push([{x:a.z,y:0,z:a.y},{x:b.z,y:0,z:b.y}])
          }
          const top=([a,b],[c,d])=>Math.max(c.z,d.z)-Math.max(a.z,b.z)
          z.push(depth.sort(top))
          y.push(height.sort(top))
        }
        return {z,y}
      }
      const window = project(lens)
      const m = report[id] = {slices:x.length, parts:close.length}
      for (const [pose,t] of [['rest',0],['pressed',1]]) {
        for (const [name,b] of buttons) {
          if (!name.startsWith('key:')) b.key.position.z=-t*(b.depth??.135)
        }
        root.updateMatrixWorld(true)
        let y=Infinity,z=Infinity
        for (const part of close) {
          const fixed=project(part)
          for (const axis of ['y','z']) {
            const d=profileGap(fixed[axis],window[axis],identity)
            if (d<-.0001) throw Error(id+' '+pose+' '+axis+' penetration '+d+' '+part.name)
            if (axis==='y') y=Math.min(y,d)
            else z=Math.min(z,d)
          }
        }
        if (!(isFinite(y)&&isFinite(z))) throw Error(id+' incomplete sections')
        m[pose]={alongY:+y.toFixed(5),alongZ:+z.toFixed(5)}
      }
      for(const b of buttons.values())b.key.position.z=0
      root.updateMatrixWorld(true)
      const ray = new T.Raycaster()
      ray.far=4
      const rays=opaque.filter(n=>new T.Box3().setFromObject(n).max.z>panel.min.z-1)
      let count=0
      for(const [pitch,yaw,roll] of [[0,0,0],[-38,21,-5],[15,-58,4],[15,58,4]]){
        const q=new T.Quaternion().setFromEuler(new T.Euler(...[pitch,yaw,roll].map(T.MathUtils.degToRad),'ZXY'))
        const eye=new T.Vector3(0,0,1).applyQuaternion(q.invert())
        for(let j=0;j<=40;j++)for(const y of [.21,-.14,-.43,-.62]){
          const x=T.MathUtils.lerp(panel.min.x+.4,panel.max.x-.4,j/40)
          const p=new T.Vector3(x,panel.min.y+y,panel.min.z)
          ray.set(p.addScaledVector(eye,2),eye.clone().negate())
          if(!ray.intersectObjects(rays,false).length) throw Error(id+' missing opaque backing near '+x)
          count++
        }
      }
      m.backingRays=count
    } finally {
      disposePhone(phone,lcd)
    }
  }
  return report
})
