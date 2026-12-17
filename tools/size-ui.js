import {collection} from '../src/collection.js'
import {createScene} from '../src/studio.js'
import {dimensions} from './size-specs.js'
import {assembled,measureCase,sections,mm} from './size-readings.js'
import {renderCase,ruler,guide} from './size-view.js'

const get=(q,p=document)=>p.querySelector(q)
const params=new URLSearchParams(location.search)
const {scene,renderer}=createScene()
const cache=new Map()
const main=get('main')
const specs=new Map(collection.map(s=>[s.id,s]))
const label=s=>s.brand+' '+s.model
const chosen=[params.get('id'),params.get('other')]
let face=params.get('face')==='back'?'back':'front'
let tableStarted=false
if(!specs.has(chosen[0]))chosen[0]='w550i'
if(!specs.has(chosen[1]))chosen[1]=chosen[0]==='5300'?'w550i':'5300'
function url(){
  const u=new URL(location.href)
  u.searchParams.set('id',chosen[0]);u.searchParams.set('other',chosen[1])
  if(face==='back')u.searchParams.set('face',face)
  else u.searchParams.delete('face')
  history.replaceState(null,'',u)
  for(const b of document.querySelectorAll('[data-face]'))b.setAttribute('aria-pressed',b.dataset.face===face)
  for(const r of document.querySelectorAll('tbody tr'))r.toggleAttribute('data-active',chosen.includes(r.dataset.id))
}
function load(id,draw=true){
  const prior=cache.get(id)
  if(prior&&(!draw||prior.frames))return prior
  const spec=specs.get(id)
  const sample=assembled(spec)
  try{
    const data=measureCase(spec,sample.phone)
    const {full,skin,outer,horizontal}=data
    const map=sections(data)
    const result={full,skin,peak:map.max.depth,count:map.count}
    if(draw){
      scene.add(sample.phone.root)
      result.frames={}
      for(const name of ['front','side','back'])result.frames[name]=renderCase(scene,renderer,sample.phone,data,name,8)
      Object.assign(result,{map,outer,horizontal})
      // Keep only the active pair's pixel grids and bitmaps. The table
      // uses light numerical summaries for every other device.
      for(const [key,r] of cache)if(!chosen.includes(key)&&r.frames){
        cache.set(key,{full:r.full,skin:r.skin,peak:r.peak,count:r.count})
      }
    }
    cache.set(id,result)
    return result
  } finally {sample.dispose();renderer.renderLists.dispose()}
}
const scale=3.408,center=174,profile=404,bottom=429
const positions=new WeakMap()
function drawCard(node,id){
  const s=specs.get(id)
  const model=load(id)
  const {frames,map,outer,horizontal,full}=model
  const [actual,source,link,note,alt]=dimensions[id]
  const field=selector=>get(selector,node)
  field('select').value=id
  field('.live').href='../?phone='+id
  field('.spec').textContent=actual.join(' × ')
  field('.core').textContent=model.skin.map(mm).join(' × ')
  field('.outer').textContent=full.map(mm).join(' × ')
  field('.maximum').textContent=mm(model.peak)+' mm'
  field('.detail').textContent=note
  field('.source').replaceChildren('规格来源　')
  for(const [title,href]of [[source,link],['PhoneArena',alt]]){
    if(!href)continue
    const a=document.createElement('a')
    a.href=href;a.target='_blank';a.rel='noopener';a.textContent=title
    field('.source').append(a,'　')
  }
  const canvas=field('canvas'),ctx=canvas.getContext('2d')
  const line=(x,y,u,v,color='#1e6391',width=1)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  const midY=bottom-full[0]*scale*.5
  const mid=axis=>(outer.min[axis]+outer.max[axis])*.5
  const a=horizontal?'y':'x',b=horizontal?'x':'y'
  const flip=(horizontal?-1:1)*(face==='back'?-1:1)
  function draw(point,peak=false){
    positions.set(node,{id,point,peak})
    canvas.dataset.position=[point.x,point.y].join(',')
    ctx.setTransform(2,0,0,2,0,0)
    ctx.fillStyle='#f5f7f8';ctx.fillRect(0,0,520,473)
    ctx.font='600 13px system-ui,sans-serif';ctx.fillStyle='#435468';ctx.textAlign='center'
    ctx.fillText(face==='back'?'背面':'正面',center,18)
    ctx.fillText('侧面',profile,18)
    ruler(ctx,8,bottom,504,410,scale)
    guide(ctx,frames[face],center,bottom,scale)
    guide(ctx,frames.side,profile,bottom,scale,true)
    const x=center+flip*(point[a]-mid(a))*scale,y=midY-(point[b]-mid(b))*scale
    const tip=profile-(point.front-mid('z'))*scale
    const heel=profile-(point.back-mid('z'))*scale
    const blue='#0080a2',red='#af3125'
    ctx.setLineDash([3,3]);line(x,y,tip,y,blue,1.3);ctx.setLineDash([])
    line(tip,y,heel,y,red,3.8)
    for(const edge of [tip,heel])line(edge,y-7,edge,y+7,red,2)
    ctx.beginPath();ctx.arc(x,y,4.8,0,Math.PI*2)
    ctx.fillStyle=blue;ctx.fill();ctx.lineWidth=1.9;ctx.strokeStyle='white';ctx.stroke()
    field('output').textContent=mm(point.depth)+' mm'
    field('.reading span').textContent=peak?'最厚截面':'选定截面'
  }
  const reset=()=>draw(map.max,true)
  function probe(e){
    const box=canvas.getBoundingClientRect()
    const x=((e.clientX-box.left)*520/box.width-center)/scale*flip+mid(a)
    const y=(midY-(e.clientY-box.top)*473/box.height)/scale+mid(b)
    const target=horizontal?map.read(y,x):map.read(x,y)
    if(target)draw(target)
  }
  canvas.onpointermove=probe
  canvas.onpointerdown=probe
  canvas.onkeydown=e=>{
    if(e.key==='Enter'||e.key==='Home'){e.preventDefault();reset();return}
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
    if(!delta||e.altKey||e.ctrlKey||e.metaKey)return
    e.preventDefault()
    const {point}=positions.get(node)
    const step=map.pitch*(e.shiftKey?4:1)
    const x=point[a]+delta[0]*flip*step,y=point[b]+delta[1]*step
    const target=horizontal?map.read(y,x):map.read(x,y)
    if(target)draw(target)
  }
  field('.peak').onclick=reset
  const last=positions.get(node)
  if(last?.id===id)draw(last.point,last.peak)
  else reset()
}
const cards=chosen.map((value,i)=>{
  const node=get('#sheet').content.firstElementChild.cloneNode(true)
  const select=get('select',node)
  select.setAttribute('aria-label','机型 '+(i+1))
  for(const spec of collection)select.add(new Option(label(spec),spec.id))
  select.onchange=()=>choose(i,select.value)
  main.appendChild(node)
  return node
})
function choose(i,id){
  chosen[i]=id
  drawCard(cards[i],id)
  url()
}
for(const tab of document.querySelectorAll('[data-face]'))tab.onclick=()=>{
  face=tab.dataset.face;url()
  cards.forEach((node,i)=>drawCard(node,chosen[i]))
}
const table=get('tbody')
const details=get('details')
details.ontoggle=async()=>{
  if(!details.open||tableStarted)return
  tableStarted=true
  for(const s of collection){
    const {full,skin,peak}=load(s.id,false)
    const tr=table.insertRow()
    tr.dataset.id=s.id
    for(const v of [label(s),dimensions[s.id][0].join(' × '),skin.map(mm).join(' × '),full.map(mm).join(' × '),mm(peak)])tr.insertCell().textContent=v
    const actions=tr.insertCell()
    chosen.forEach((_,i)=>{
      const button=document.createElement('button')
      button.textContent='机型 '+(i+1)
      button.setAttribute('aria-label',label(s)+' 设为机型 '+(i+1))
      button.onclick=()=>{choose(i,s.id);cards[i].scrollIntoView({block:'nearest'})}
      actions.append(button)
    })
    get('summary small').textContent=table.rows.length+' / '+collection.length
    await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  url()
  document.body.dataset.table='yes'
}
cards.forEach((node,i)=>drawCard(node,chosen[i]))
url()
document.body.dataset.ready='yes'
