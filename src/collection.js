// Display order is curated by silhouette and mechanism.
const entries = [
  ['5300','滑盖','红白侧键 · 推盖听歌'],
  ['aura','旋转','圆形屏幕 · 精密转轴'],
  ['7610','直板','不对称轮廓 · 扇形键盘'],
  ['v3','翻盖','双面屏幕 · 蓝光金属键盘'],
  ['8800','滑盖','金属滑盖 · 深色镜面'],
  ['w800i','直板','五向摇杆 · Walkman'],
  ['n95','滑盖','双向滑盖 · 横屏播放'],
  ['bold','直板','轨迹球 · 全键盘'],
  ['w550i','旋转','旋转上盖 · 音乐按键'],
  ['7280','特别设计','口红造型 · 旋转拨轮'],
  ['kg90','滑盖','红光触控 · 隐藏相机'],
  ['903sh','翻盖','旋转屏幕 · 双轴翻盖'],
  ['5700','旋转','旋转键盘 · 自拍镜头'],
  ['ngage','特别设计','横握机身 · 双侧按键'],
  ['iphone','直板','铝合金后壳 · 触屏拨号'],
  ['t610','直板','银黑双色 · 金属下盖'],
  ['v70','旋转','旋转面盖 · 圆形视窗'],
  ['3310','直板','单色屏幕 · 可换外壳'],
  ['k800i','直板','镜头滑盖 · Cyber-shot'],
  ['a1200','翻盖','透明翻盖 · 手写笔'],
]
const modules = import.meta.glob('./handsets/*.js',{eager:true})
export const collection = entries.map(([id, category, caption]) => {
  const phone = modules['./handsets/' + id + '.js']?.handset
  if (phone?.id !== id) throw new Error('Missing handset definition for ' + id)
  return {...phone,category,caption}
})
