// Build the local evidence browser from the recorded, unmodified review
// sheets. It does not require Vite or network access when opened from disk.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {reviews} from './review-data.mjs'
const focus={
  aura:'看齿轮窗的深度、旋盖中轴和拉丝圆键。重算齿形后，半圈 361 个采样位置都未发现两组齿廓相交。',
  5300:'对比红色胶条和亮白壳的反光，再看滑盖掠过数字键时的间隙。键帽倒角已重新成形。',
  5700:'看扭转接缝和银色摇杆。镜头和闪光灯的透明罩分别落在外围托圈上。',
  7280:'看底端白线和挂绳桥。饰线改为在漆面内转弯，背面相机滑槽补了深色挡边。',
  ngage:'外圈与卡盖增加了随壳体移动的细纹。打开 MMC 卡槽，可看到胶盖背后的密封凸台。',
  '903sh':'双轴增加轴肩，旋屏接缝仍可活动。看红色弧面键帽的印字与凹入的闪光灯座。',
  a1200:'烟色盖片去除了多余的内层高光。合盖时靠橡胶止垫限位，保留摇杆上方的净空。',
  8800:'看黑钢和镀铬的明暗变化。导向座与限位块让出托板行程，底部银带平滑绕过插口。',
  n95:'注意扬声器的嵌入网孔、底端孔壁和导轨。压低导轨底座后，滑板内面与轨顶留有间隙。',
  kg90:'看 OK 键银框的高度、黑色透明窗和滑盖背面的自拍镜。校正键盘托板的高度。',
  '3310':'检查蓝色壳纹和键帽文字。拆盖时先抬起后盖，再分离电池。前两轮图下方中格是拆开状态，旧图的通用收起标注有误。',
  v3:'对比金属箔键盘和银色外壳。转轴附近保留活动缝，Mini-USB 外框向机身内收。',
  v70:'查看表圈与旋盖内侧的间距。按键置入有倒角的开孔，留出转盘座和盖片的旋转空间。',
  bold:'检查镀铬中框、乳白轨迹球和后盖皮纹。侧键的高光沿弧面移动。',
  iphone:'看侧边一体式音量摇杆和铝壳喷砂。保留底部黑色天线盖及两侧转角。',
  w800i:'看镀层功能键、橙框和后壳闪光灯。镜头遮片沿斜向让开通光孔，灯框随壳体收边。',
  w550i:'看黑铬导航环、银色键盘托板与合盖间隙。检查 FastPort 盖片的短轴。',
  k800i:'检查枪灰色导航条、前面板与镜头滑盖。减薄滑盖，补全导轨回钩。',
  t610:'黑色亮面与拉丝铝壳分开处理，降低功能键区台阶，核对插口开孔。',
  '7610':'看屏盖与外框的高度。三层外壳开孔，盖板下沉，印字跟随叶片键帽起伏。'
}
const sources=JSON.parse(readFileSync('src/references/sources.json'))
const data=reviews.map(([id,name,key])=>{
  for(let n=1;n<=4;n++)if(!existsSync('docs/fit/frames/p'+n+'-'+id+'.jpg'))throw Error(id)
  if(!focus[id])throw Error(id)
  const {author,page,license,licenseUrl}=sources[key]
  return {id,name,note:focus[id],author,page,license,licenseUrl}
})
const template=readFileSync('tools/fit-review-template.html','utf8')
writeFileSync('docs/fit/index.html',template.replace('/* handsets */',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
