// Archive completed agy read-only reviews separately from the sheets
// and the project-side findings. Keep the original order and captions.
import {readFileSync,writeFileSync,copyFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const partial=process.argv.includes('--partial')
const [source,...rounds]=process.argv.slice(2).filter(arg=>arg!=='--partial')
if(!source||!rounds.length)throw Error('node tools/record-review.mjs audit-directory round [round...]')
const groups={
  a:['aura','5300','7280','5700','ngage'],
  b:['8800','903sh','n95','kg90','a1200'],
  c:['w800i','w550i','k800i','t610','7610'],
  d:['3310','v3','v70','bold','iphone']
}
const folder='docs/fit/frames'
mkdirSync(folder,{recursive:true})
for(const phase of rounds){
  if(!/^\d+$/.test(phase)||+phase<4)throw Error('Expected a new round')
  const inputs=[],pending=[]
  const observations=Object.entries(groups).map(([g,ids])=>{
    const report=join(source,'cycle'+phase+g)
    const failure=readFileSync(report+'.err','utf8').trim()
    const raw=readFileSync(report+'.txt','utf8').trim()
    for(const id of ids){
      const file='p'+phase+'-'+id+'.jpg',photo=join(source,file)
      if(!existsSync(photo))throw Error('Missing '+file)
      inputs.push([photo,join(folder,'r'+phase+'-'+id+'.jpg')])
    }
    if(partial && failure.includes('RESOURCE_EXHAUSTED')&&!raw){
      pending.push(...ids)
      return g.toUpperCase()+' 组 · '+ids.join('、')+'\n尚无 Neon 看图结果。该组遇到额度不足（429）。'
    }
    if(failure)throw Error('Check error output for '+g)
    if(raw.length<60||!raw.includes('漏读'))throw Error('Incomplete report for group '+g)
    return raw.replace(/\[([^\]]+)\]\(file:\/\/[^)]+\)/g,'$1').replaceAll('**','')
  })
  const intro='第 '+phase+' 轮 · agy / Gemini 4 Neon (High)'+(pending.length?' · 部分完成，已审 '+(20-pending.length)+' 款，待审 '+pending.length+' 款':'')+
    '\n\n保留逐机看图意见，已清理本地临时链接和加粗标记。上排左侧为实拍或厂商图片，右侧为本轮调整前的模型。'+
    ([31,32,33,34].includes(+phase)?'下排是上排两侧相同区域的局部放大，左侧为原图，右侧为模型。':[15,16].includes(+phase)?'下排为三组分界对照，实拍分别在左侧、上方、下方。':'若附有细节图，均为同机模型。')+
    '画面中的反光、阴影和遮挡可能造成误判，具体修改见机型记录。'
  for(const [from,to] of inputs)copyFileSync(from,to)
  writeFileSync('docs/fit/round-'+phase+'.txt',[intro,...observations].join('\n\n')+'\n')
  writeFileSync('docs/fit/round-'+phase+'.json',JSON.stringify({pending})+'\n')
  console.log('Archived',phase,inputs.length,'sheets')
}
