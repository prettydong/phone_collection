// Run from the project's Vite site (main page or tools/inspection.html):
// playwright-cli run-code --filename=tools/check-lamps-c.js
// The default set is w800i,k800i,t610,7610. To test other dial pads open
// /?ids=ngage,5300,5700 first. Only the default set has the additional
// group-C geometry probe. Only use this with 12-key, backlit handsets.
//
// Each output/playwright/lamps-c/<id>.png shows keypad and navigation
// close-ups: indoor off, indoor on, dim room on. The report gives the
// same three contrast readings per key. W800i starts with backlight on.
// The readings compare median rendered ink and keycap luminance using
// a 2.2 gamma approximation. They are diagnostics for this camera and
// lighting, not measurements of a physical phone or accessibility scores.
async source=>{
  const site=source.url().split(/[?#]/)[0].replace(/(?:\/tools\/[^/]+|\/index\.html|\/)$/, '')
  const page=await source.context().newPage()
  const errors=[], readings={}
  const requested=await source.evaluate(()=>new URLSearchParams(location.search).get('ids'))
  const groupC=['w800i','k800i','t610','7610']
  const ids=requested?[...new Set(requested.split(',').map(s=>s.trim()).filter(Boolean))]:groupC
  page.on('pageerror',error=>errors.push(String(error)))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  try{
    await page.goto(site+'/tools/inspection.html?id=w800i')
    await page.waitForSelector('body[data-ready=yes]')
    if(!ids.length)throw Error('No handset ids supplied')
    for(const id of ids){
      const result=await page.evaluate(async ({id,probe})=>{
        // Use the same Three.js module as the current Vite build.
        const threeURL=performance.getEntriesByType('resource')
          .map(entry=>entry.name).find(url=>/\/three(?:\.module)?\.js(?:\?|$)/.test(url))
        if(!threeURL)throw Error('Open the Vite development site to run the lamp checks')
        const T=await import(threeURL)
        const {createScene}=await import('../src/studio.js')
        const {collection}=await import('../src/collection.js')
        const {makeLCD}=await import('../src/lcd.js')
        const {dimReflections}=await import('../src/key-lighting.js')
        const {disposePhone}=await import('../src/dispose.js')
        const {inspectC}=await import('./probe-c.js')
        const spec=collection.find(s=>s.id===id)
        if(!spec?.views.keypad||!spec.views.navigation||spec.backlight===false){
          throw Error(id+' needs a backlit keypad and navigation view')
        }
        const lcd=makeLCD(spec),phone=spec.createPhone(lcd.map)
        phone.paint(spec.finishes[0])
        const {root,buttons,navLights}=phone
        const {scene,renderer}=createScene()
        const symbols='123456789*0#'
        const hosts=new Map(Array.from(symbols,c=>{
          const button=buttons.get('key:'+c)
          if(!button)throw Error(id+' missing dial key '+c)
          return [button.key,c]
        }))
        const lamps=new Set([...navLights,...Array.from(buttons.values(),b=>b.material).filter(Boolean)])
        const width=832,height=912
        const camera=new T.PerspectiveCamera(15,width/height,1,1200)
        const canvas=document.createElement('canvas')
        canvas.width=width
        canvas.height=height
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        const sheet=document.createElement('canvas')
        sheet.width=1500
        sheet.height=1184
        const layout=sheet.getContext('2d')
        const labels=['室内 · 灭灯','室内 · 亮灯','暗室 · 亮灯']
        renderer.setSize(width,height)
        scene.add(root)

        function pose(view) {
          const preset=spec.views[view],open=preset.open??spec.states[0].value
          phone.slide(open)
          phone.tick?.(1)
          phone.focus?.(view,1)
          lcd.draw({state:open})
          root.rotation.set(preset.pitch??0,preset.yaw??0,preset.roll??0,'ZXY')
          root.rotateY(T.MathUtils.degToRad(-4))
          const at=new T.Vector3(preset.x||0,preset.y||0,preset.z||0).applyQuaternion(root.quaternion)
          root.position.copy(at).negate()
          const size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3())
          const field=Math.max(preset.width*height/width,preset.height)
          camera.position.z=field*.531/Math.tan(T.MathUtils.degToRad(camera.fov/2))
          camera.near=Math.max(1,camera.position.z-size.length()-at.length())
          camera.far=camera.position.z+size.length()+at.length()
          camera.updateProjectionMatrix()
        }
        function capture(background) {
          renderer.render(scene,camera)
          ctx.clearRect(0,0,width,height)
          if(background){
            ctx.fillStyle=background
            ctx.fillRect(0,0,width,height)
          }
          ctx.drawImage(renderer.domElement,0,0)
          return ctx.getImageData(0,0,width,height).data
        }
        function render(dark,power,slot) {
          for(const mat of navLights)mat.emissiveIntensity=.88*power
          for(const b of buttons.values())if(b.material)b.material.emissiveIntensity=.72*power
          phone.glow?.(power)
          const data=capture(dark?'#141922':'#f7f8fa')
          if(slot!==undefined){
            const x=slot%3*500,y=Math.floor(slot/3)*592
            layout.fillStyle='#e5e9ef'
            layout.fillRect(x,y,500,44)
            layout.fillStyle='#152030'
            layout.font='600 18px system-ui'
            layout.fillText(spec.model+'  /  '+(slot<3?'键盘':'导航')+'  /  '+labels[slot%3],16+x,y+29)
            layout.drawImage(canvas,x,y+44,500,548)
          }
          return data
        }

        // Red marks physical key surfaces. Green marks ink. Blue encodes
        // the keypad index in multiples of 16, with 255 reserved for LCD.
        // Use the printed colour map instead of the light map: a light
        // map can be missing ink or include a deliberate diffuse halo.
        function stencil(material,code) {
          const img=material.map.image
          const c=document.createElement('canvas')
          c.width=img.width
          c.height=img.height
          const painter=c.getContext('2d')
          painter.drawImage(img,0,0)
          const pixels=painter.getImageData(0,0,c.width,c.height),v=pixels.data
          const background=v[1]
          for(let j=0;j<v.length;j+=4){
            // SE keys bake letters into a solid background. Nokia uses
            // curved transparent decals with independent alpha masks.
            const ink=material.transparent?v[j+3]>140:Math.abs(v[j+1]-background)>62
            v[j]=255
            v[j+1]=ink?255:0
            v[j+2]=code
            v[j+3]=!material.transparent||ink?255:0
          }
          painter.putImageData(pixels,0,0)
          const map=new T.CanvasTexture(c)
          map.colorSpace=T.SRGBColorSpace
          map.magFilter=map.minFilter=T.NearestFilter
          map.generateMipmaps=false
          return map
        }
        function masks() {
          const saved=new Map(),decals=new Map(),temporary=[]
          function flat(color) {
            const mat=new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide})
            temporary.push(mat)
            return mat
          }
          const body=flat(0),control=flat(0xff0000),screen=flat(0x0000ff)
          const hide=flat(0)
          hide.visible=false
          try{
            root.traverseVisible(node=>{
              if(!node.isMesh)return
              const mat=node.material
              saved.set(node,mat)
              if(mat.visible===false){node.material=hide;return}
              if(mat.uniforms?.pixels){node.material=screen;return}
              let parent=node
              while(parent&&!hosts.has(parent))parent=parent.parent
              if(parent&&(lamps.has(mat)||node.name==='7610 cap')){
                const code=(symbols.indexOf(hosts.get(parent))+1)*16
                const id=flat(0xff0000+code)
                if(mat.map&&lamps.has(mat)){
                  id.map=stencil(mat,code)
                  temporary.push(id.map)
                  id.color.setHex(0xffffff)
                  id.alphaTest=.5
                }
                if(mat.transparent)decals.set(node,id)
                node.material=mat.transparent?hide:id
              }else if(mat.transparent||node.name.endsWith(' legend'))node.material=hide
              else if(node.name.endsWith(' cap')||lamps.has(mat))node.material=control
              else node.material=body
            })
            // Only the physical geometry is allowed to mask spill.
            const support=capture()
            for(const [node,mat]of decals)node.material=mat
            return {support,ids:decals.size?capture():support}
          }finally{
            for(const [node,mat]of saved)node.material=mat
            for(const item of temporary)item.dispose()
          }
        }

        const delta=(a,b,j)=>Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
        const luminance=(a,j)=>.2126*(a[j]/255)**2.2+.7152*(a[j+1]/255)**2.2+.0722*(a[j+2]/255)**2.2
        const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
        function inspect(view,row) {
          pose(view)
          const off=render(false,0,row*3),on=render(false,1,row*3+1)
          const restore=dimReflections(root)
          let night,unpowered
          try{
            night=render(true,1,row*3+2)
            unpowered=render(true,0)
          }finally{restore()}
          const restored=render(false,1)
          const {support,ids}=masks()
          const metrics={spillPixels:0,brightShellPixels:0,maxRestoreDifference:0,changedPixels:0,examples:[]}
          const stats=Array.from(symbols,()=>({gain:[],ink:[[],[],[]],cap:[[],[],[]]}))
          // Three device pixels allow for edge antialiasing at 832 x 912.
          function nearKeyOrLCD(j) {
            const x=j/4%width,y=Math.floor(j/4/width)
            for(let v=Math.max(0,y-3);v<=Math.min(height-1,y+3);v++){
              for(let u=Math.max(0,x-3);u<=Math.min(width-1,x+3);u++){
                const k=(v*width+u)*4
                if(support[k]>5||support[k+2]>242)return true
              }
            }
            return false
          }
          for(let j=0;j<ids.length;j+=4){
            // Compare each powered image with its own unpowered control.
            const indoorGain=delta(off,on,j),nightGain=delta(night,unpowered,j)
            metrics.maxRestoreDifference=Math.max(metrics.maxRestoreDifference,delta(restored,on,j))
            if(indoorGain>12||nightGain>12){
              metrics.changedPixels++
              if(!nearKeyOrLCD(j)){
                metrics.spillPixels++
                if(metrics.examples.length<4)metrics.examples.push([j/4%width,Math.floor(j/4/width),indoorGain,nightGain])
              }
            }
            if(support[j+3]===255&&!support[j]&&!support[j+2]&&luminance(night,j)>.32&&!nearKeyOrLCD(j)){
              metrics.brightShellPixels++
            }
            const code=ids[j+2]
            if(row||ids[j]!==255||code%16||!code||code>192)continue
            if(ids[j+1]!==255&&ids[j+1]!==0)continue
            const stat=stats[code/16-1],printed=ids[j+1]===255
            const levels=printed?stat.ink:stat.cap
            levels[0].push(luminance(off,j))
            levels[1].push(luminance(on,j))
            levels[2].push(luminance(night,j))
            if(printed)stat.gain.push(nightGain)
          }
          if(!row)metrics.keys=Object.fromEntries(stats.map(({gain,ink,cap},k)=>{
            if(!gain.length||!cap[0].length)throw Error(id+' no samples for '+symbols[k])
            const contrast=ink.map((a,i)=>{
              const x=median(a),y=median(cap[i])
              return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)
            })
            return [symbols[k],{inkPixels:gain.length,medianNightGain:median(gain),contrast}]
          }))
          return metrics
        }
        try{
          const checks=probe?inspectC(spec,phone):null
          const report={finish:spec.finishes[0].name,defaultLight:spec.light??0,
            printSamples:checks?.printSamples??null,printMisses:checks?.printMisses??null,
            keypad:inspect('keypad',0),navigation:inspect('navigation',1)}
          document.body.replaceChildren(sheet)
          document.body.style.cssText='margin:0;padding:0;max-width:none'
          sheet.style.cssText='display:block;width:1500px;height:1184px'
          return report
        }finally{
          disposePhone(phone,lcd)
          renderer.dispose()
        }
      },{id,probe:groupC.includes(id)})
      readings[id]=result
      await page.locator('body > canvas').screenshot({path:'output/playwright/lamps-c/'+id+'.png'})
      if(result.printMisses)errors.push(id+' missed '+result.printMisses+' print samples')
      for(const view of ['keypad','navigation']){
        const m=result[view]
        if(m.spillPixels)errors.push(id+' '+view+' spill '+JSON.stringify(m.examples))
        if(m.maxRestoreDifference>2)errors.push(id+' '+view+' room restoration changed')
      }
      for(const [key,reading]of Object.entries(result.keypad.keys)){
        if(!reading.medianNightGain)errors.push(id+' '+key+' did not light up')
      }
    }
    if(errors.length)throw Error(errors.join(' / '))
    return readings
  }finally{await page.close()}
}
