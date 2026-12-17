// The initial and previous snapshots are kept frozen. tools/capture.js
// refreshes just the current model, reference, and unlit views.
// It is intentionally separate from the application and opens without Vite.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {reviews} from './review-data.mjs'

const credits=JSON.parse(readFileSync('src/references/sources.json','utf8'))
const image=(id,kind,optional=false)=>{
  const path='docs/review/'+kind+'-'+id+'.jpg'
  if(optional && !existsSync(path)) return null
  return 'data:image/jpeg;base64,'+readFileSync(path).toString('base64')
}
const items=reviews.map(([id,model,key,resolution,body,screen])=>({
  id,model,resolution,body,screen,credit:credits[key],
  before:image(id,'before'), first:image(id,'previous/after'), neon:image(id,'neon/after'),
  previous:image(id,'before-fit/after'),
  after:image(id,'after'), photo:image(id,'photo'), off:image(id,'dark',true)
}))
if (new Set(items.map(i=>i.id)).size!==20) throw Error('Missing review')
const template=readFileSync('tools/review-template.html','utf8')
writeFileSync('docs/visual-review.html',template.replace('/* reviews */',()=>JSON.stringify(items).replaceAll('<','\\u003c')))
