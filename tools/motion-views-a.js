// Fixed focal lengths per row. Follow the actual half-travel used for
// centring sliders and rotors, keeping the chassis as the optical datum.
const shots={
  5300:['白壳与第一排',[-35,-54,-5],40,
    [[.05,'微开'],[.48,'滑开近半'],[.91,'接近止点']],
    t=>[11,-21-38.95*t/2,2.4]],
  5700:['旋转接缝',[-16,-61,7],39,
    [[1,'键盘面'],[.5,'转过 90°'],[.027,'近音乐面']],
    ()=>[12,-22.1,6.7]],
  7280:['滑芯与镜头',[19,156,2],34,
    [[0,'合拢'],[.5,'半程'],[1,'拉开']],
    ()=>[0,6.8,-7.2]],
  aura:['屏幕与旋盖',[22,-54,-10],51,
    [[0,'合上'],[.117,'约 21°'],[.5,'约 90°']],
    t=>[20*Math.sin(t*Math.PI)+8,24.65*(1-t),5]],
  ngage:['MMC 胶盖',[-121,16,0],43,
    [[0,'闭合'],[.27,'翻起'],[.451,'止点']],
    ()=>[10.96,-35.5,-1.61]],
  w550i:['数字键与盖沿',[-54,-24,2],34,
    [[.906,'163°'],[.9667,'174°'],[1,'180°']],
    t=>[-3-11.675*Math.sin(t*Math.PI),11.675*(1-Math.cos(t*Math.PI))-70.2,.412]],
}
export function motionA(s,phone,view){
  const row=shots[s.id]
  if(!row)return false
  const [name,pose,width,stages,centre]=row
  for(const [i,[t,caption]]of stages.entries()){
    const [x,y,z]=centre(t)
    view(3+i,name+'  /  '+caption,t,pose,{x,y,z,width,height:width*.88})
  }
  return true
}
