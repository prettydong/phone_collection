// Keep the exact images that went to the reviewer. Never use rescaled
// crops as evidence for the dimensions in the model notes.
import {mkdirSync,readFileSync,existsSync,writeFileSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
const [dir,...names]=process.argv.slice(2)
if(!dir||!names.length)throw Error('node tools/archive-walk.mjs directory pass [pass...]')
const dest='docs/fit/w550i'
mkdirSync(dest,{recursive:true})
for(const id of names){
  const parsed=id.match(/^(back|side|port|lamp|studio)?(\d+[a-z]?)$/)
  if(!parsed)throw Error('Expected review number')
  const [,part='',n]=parsed
  const log=join(dir,'walk'+part+'Review'+n)
  if(readFileSync(log+'.err','utf8').trim())throw Error('Check stderr '+id)
  const report=readFileSync(log+'.txt','utf8').trim()
  if(report.length<80)throw Error('Incomplete review '+id)
  const body=report.replace(/\[([^\]]+)\]\(file:\/\/[^)]+\)/g,'$1').replaceAll('**','').replaceAll(dir+'/','')
  if(!part||part==='studio')for(const i of (part?[3,4,5]:[0,1,2])){
    const img=join(dir,(part||'walk')+n+'-w550i-'+i+'.png')
    if(!existsSync(img))throw Error('Missing pose '+i)
    copyFileSync(img,join(dest,id+'-'+i+'.png'))
  }
  const heading='W550i · '+({side:'侧边',back:'背面',port:'FastPort 与侧键',lamp:'暗处背光',studio:'背面、侧视与键灯'}[part]||'正面三种姿态')+' · agy / Gemini 4 Neon High\n\n以下保留看图意见，移除本机临时路径与格式标记。文字里的比例只代表目测建议，请结合实拍和网格量测判断。'
  writeFileSync(join(dest,id+'.txt'),heading+'\n\n'+body+'\n')
  console.log('W550i archive',id)
}
