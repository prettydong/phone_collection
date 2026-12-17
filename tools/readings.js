// Describe only the measured direction. Z clearances and image-plane
// distances are independent and must not be added together.
const names={
  railSeatZ:'圆导轨与固定导槽底部的厚度方向间距下界',railWallX:'圆导轨与侧壁的横向净距下界',
  trackPlateZ:'滑盖背板与固定承台',guideToTopZ:'导槽侧壁至滑盖底板',
  railToKeysY:'导轨末端至 1、3 键的纵向余量下界',railEngagementY:'轨条沿行程方向的最小重合长度',
  optics:'后摄光学组件',opticSamples:'镜面中央直径 95% 内的采样数',
  opticToGlass:'内镜片至保护窗最小轴向间距',opticToBlade:'内镜片至闭合叶片最小轴向间距',
  lockSlider:'侧面锁键',lockSteps:'行程取样数',lockTravelX:'滑钮往复的单向行程',
  lockBezelXY:'滑钮沿槽口的平面间距下界',lockRailZ:'滑钮底部至导轨的净距',
  portCover:'接口防尘盖',flapClosedZ:'盖片闭合到插座及壳体最小截面间距',
  flapSweepZ:'开合至固定件的最小截面间距',sleeveSweepZ:'活动轴套与壳体及座的最小截面间距',
  samples:'姿态取样数',gearContourPoints:'各轮齿廓取点数',crossed:'齿廓相交的姿态数',
  coverAboveKeys:'旋盖与按键的轴向净距下界',retainingClearance:'齿轮与窗座的轴向间距',
  hubToBore:'固定轴芯与贯通孔径向间距',screenToTrim:'显示背板与转动面板',
  bearingClearance:'轴套与动圈',coverAboveReturn:'旋盖与键盘围边的厚度方向净距下界',
  slideAboveKeys:'滑盖底板与键帽',plugRadial:'耳机插头径向间距',plugEnd:'插头端面与孔底',
  plugShoulder:'插头肩部与插座边沿',locatorRings:'5 键定位槽截面数',locatorMinStepX:'5 键下沿最小正向步长',
  inkAboveNotch:'5 键字样下缘至定位缺口的平面距离',
  contacts:'Mini-USB 触点数',contactPitch:'相邻触点中心距',ventPaths:'听筒两条狭槽内通往衬底的采样数',
  topPoses:'机顶测量的滑盖姿态数',visibleMiniBContacts:'射线直达 Mini-USB 金属触点的次数',
  visibleDCPins:'射线直达充电孔中心针的次数',strapPaths:'挂绳桥下允许横穿的姿态数',
  strapDepth:'挂绳桥背面与槽底的净距',powerMarkDepth:'电源图标相对键面下凹深度',
  inkSamples:'5 键定位条宽度内的印字样点数',inkToLocatorY:'印字至定位条的纵向余量',
  locatorToNextY:'定位条至 8 键上沿的纵向余量',
  rimAboveGuide:'旋转端面与导向条',cameraToSlidingLip:'相机与后盖回边',cardToSlotSide:'卡片与侧壁',
  cardToSlotFace:'卡片与槽口面板',lipAboveStops:'滑盖与止挡',trayBetweenGuides:'托板与导向条',
  sleeveAboveShoulder:'轴套与轴肩',maxAxisOffset:'轴线最大偏移',pinLength:'转轴长度',
  plateAboveRails:'滑盖与导轨',plateAboveKeys:'盖板与按键',screwsAboveMedia:'螺钉与影音键顶',
  plateAboveCarriage:'盖板与滑座',barrelBetweenCheeks:'铰链与两端的支臂',
  lcdToWindowZ:'液晶面到透明盖内侧',printSamples:'键帽印字取样数',printMisses:'未命中键帽的取样数',
  maskGapZ:'银框到透明窗内侧',printGapZ:'橙色印字到透明窗内侧',rockerClearanceXY:'镀铬导航环与面罩的平面净距下界',
  printMinZ:'印字最低处与键面间距',printMaxZ:'印字最高处与键面间距',
  adjacentKeysX:'相邻键帽横向净距',adjacentKeysY:'相邻键帽纵向净距',shutterBelowPlateZ:'镜头遮片与固定板',
  travel:'遮片行程',guideToTrackEndX:'导向件与槽端',guideBelowCoverZ:'导轨与镜盖',
  doorAboveSeatZ:'卡盖与安装座',doorSweepDegrees:'翻开角度',coverAboveKeycapsZ:'旋盖底面到键帽的轴向净距下界',
  pairs:'键帽与隔条的组合数',capToDividerY:'键帽与隔条的纵向净距',pressedToFloorZ:'数字键按到底与槽底的距离',
  middleColumnDropY:'中列向下错位',tray:'上盖到键盘托板的轴向净距下界',loop:'上盖到挂环的轴向净距下界',
  loopBeyondShellY:'中心线上挂环超出橙壳的长度',unobstructedLoopY:'挂环中心线可见长度',
  slotHeightY:'挂绳孔中心线净高',clearSlotHeightY:'挂绳孔无遮挡净高',trayCoveredY:'合盖遮住托板的纵向余量',
  openFirstRowCenterlinesY:'旋开后 1、2、3 键到橙壳下缘的投影间距',
  slices:'盖片取样截面数',poses:'盖片取样姿态数',sweepDegrees:'防尘盖开合角度',
  closedMinZ:'合盖到槽口的最小厚度方向间距',closedSeatMinZ:'盖片闭合至凹座',minSampleZ:'活动盖片至固定件的最小截面间距',
  tightestDegrees:'最小截面间距对应的开角',collarToLugY:'套筒至支耳的轴向距离',
  closedToCaseAtCenterY:'合盖中心线处与机壳间距',closedExposedAtCenterY:'合盖中心线处外露宽度',
  closedOverlapAtCenterX:'合盖对插口中心线两端的最小覆盖量',mouthAtCenterX:'插口中心线净宽',openMouthLowerBoundX:'打开后对插口的横向让位下界'
}
const buttons={prev:'左软键',next:'右软键',exit:'返回键',clear:'C 键',play:'中央确认键',
  'walkman-key':'Walkman','globe-key':'地球键','game-left':'左游戏键','game-right':'右游戏键',
  'volume-up':'音量上','volume-down':'音量下','camera-key':'快门键','side-play':'侧面播放键'}
const groups={coverLowerBoundZ:'上盖净距',closedCenterline:'合盖与挂环',fastPort:'FastPort 防尘盖',fascia:'连续透明面罩'}
function add(parent,tag,text=''){
  const e=document.createElement(tag)
  e.textContent=text
  parent.appendChild(e)
  return e
}
function table(parent,...labels){
  const t=add(parent,'table')
  const head=add(t,'tr')
  for(const label of labels)add(head,'th',label)
  return t
}
function grid(parent,rows){
  const t=table(parent,'检查项','模型测量值')
  for(const [key,val] of rows){
    const tr=add(t,'tr')
    const name=names[key]||key
    const unit=name.endsWith('数')?'':key.endsWith('Degrees')?'°':' mm'
    add(tr,'td',name)
    add(tr,'td',(Array.isArray(val)?val.join(' / '):String(val))+unit)
  }
}
function showKeys(parent,data){
  add(parent,'h3','按键到槽底的距离')
  add(parent,'small','单位为毫米。色条表示按下后还剩多少空间，占原位距离的比例。')
  const t=table(parent,'按键','原位','按到底','释放')
  t.className='measure'
  for(const [key,{rest,pressed,released}] of Object.entries(data)){
    const tr=add(t,'tr')
    add(tr,'td',buttons[key]||key)
    add(tr,'td',rest.floorZ)
    const cell=add(tr,'td',pressed.floorZ)
    const bar=add(cell,'div')
    bar.className='strip'
    add(bar,'span').style.width=Math.max(0,100*pressed.floorZ/rest.floorZ)+'%'
    add(tr,'td',released.floorZ)
  }
}
export function showReadings(spec,values){
  const card=add(document.querySelector('main'),'article')
  const header=add(card,'header')
  add(header,'h2',spec.brand+' '+spec.model)
  const links=add(header,'div')
  add(links,'a','原图对照').href='../?phone='+spec.id+'#compare'
  add(links,'span','　')
  add(links,'a','侧缝透光').href='seams.html?ids='+spec.id
  if(spec.id==='5300'){
    add(links,'span','　')
    add(links,'a','插头剖面').href='plug.html'
  }
  if(spec.backlight!==false){
    add(links,'span','　')
    add(links,'a','暗处背光').href='../?phone='+spec.id+'&night=1#keypad'
  }
  const entries=Object.entries(values)
  if(values.controls)showKeys(card,values.controls)
  grid(card,entries.filter(([k,v])=>Array.isArray(v)||typeof v!=='object'))
  for(const [key,value] of entries){
    if(key==='controls'||Array.isArray(value)||typeof value!=='object')continue
    add(card,'h3',groups[key]||key)
    grid(card,Object.entries(value))
  }
}
