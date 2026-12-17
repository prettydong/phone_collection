// Reconstruct the outstanding read-only image batches from the archive.
// Listing work is local. --run invokes agy one group at a time and
// leaves the original review untouched while the results are checked.
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const live=process.argv.includes('--run')
const dir=resolve('output','neon','round-16')
const variants={a:['aura','5300','7280','5700','ngage'],b:['8800','903sh','n95','kg90','a1200'],
  c:['w800i','w550i','k800i','t610','7610'],d:['3310','v3','v70','bold','iphone']}
const {pending}=JSON.parse(readFileSync('docs/fit/round-16.json','utf8'))
const model='gemini-4-neon-high'
for(const [g,ids] of Object.entries(variants)){
  const names=ids.filter(id=>pending.includes(id))
  if(!names.length)continue
  const work=join(dir,g)
  const inputs=names.map(id=>{
    const path='docs/fit/frames/r16-'+id+'.jpg'
    const contents=readFileSync(path)
    if(contents.length<1000||contents[0]!==255||contents[1]!==216)throw Error(path)
    return {path,file:'p16-'+id+'.jpg',sha256:createHash('sha256').update(contents).digest('hex')}
  })
  const request=inputs.map(i=>i.file).join('、')
  const prompt='第 16 轮补审。用 read_file 逐一只读检查 '+request+'。'+
    '上方左实拍或产品照，右为对应模型。下方三格蓝线分别标示竖向、上段与下段的实拍/模型分界，实拍依次在左、上、下。'+
    '每个文件单独列出文件名、材料和反光差异、按键位置与屏框、外壳、接缝、活动件的可确认问题，区分取景、版本和遮挡。'+
    '无确定问题写保留。不写文件或执行命令，逐一确认有无漏读，600 字以内。'
  const result=join(work,'review.json')
  if(existsSync(result)){
    const saved=JSON.parse(readFileSync(result,'utf8'))
    if(saved.model!==model||JSON.stringify(saved.inputs)!==JSON.stringify(inputs))throw Error('Input revision mismatch '+work)
    console.log(g,'already received, verify observations',result)
    continue
  }
  console.log(g,model,request)
  if(!live)continue
  mkdirSync(work,{recursive:true})
  for(const input of inputs)copyFileSync(input.path,join(work,input.file))
  const review=spawnSync('agy',['--model',model,'--mode','plan','--print-timeout','360s','--print',prompt],
    {cwd:work,encoding:'utf8',timeout:390000,maxBuffer:1024*1024})
  if(review.error||review.status!==0||!review.stdout.trim()){
    const reason=review.stderr||review.error||'No response'
    throw Error('Stopped at '+g+' without retrying: '+String(reason).split('\n')[0])
  }
  const report=review.stdout.replaceAll(work+'/','').trim()
  writeFileSync(result,JSON.stringify({model,inputs,prompt,report},null,2)+'\n',{flag:'wx'})
  console.log(report)
}
