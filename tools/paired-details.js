// Coordinates in one 507 px half of the comparison. Do not realign
// or rescale one half independently; the small offsets are evidence.
const controls={
  aura:[254,509,246],5300:[258,450,305],7280:[387,292,223],
  5700:[253,475,286],ngage:[370,362,204],
  8800:[269,357,261],'903sh':[251,480,267],n95:[253,502,246],
  kg90:[247,474,266],a1200:[253,536,226],
  w800i:[247,467,298],w550i:[292,423,294],k800i:[292,488,268],
  t610:[247,483,285],7610:[262,501,295],
  3310:[237,480,258],v3:[253,454,245],v70:[263,312,273],
  bold:[249,465,350],iphone:[257,550,217],
}

const upper={
  aura:[254,192,250],5300:[247,172,231],7280:[182,364,285],
  5700:[252,167,242],ngage:[139,334,226],
  8800:[155,277,225],'903sh':[248,218,213],n95:[251,201,248],
  kg90:[247,224,242],a1200:[263,189,245],
  w800i:[244,195,300],w550i:[215,168,236],k800i:[241,190,275],
  t610:[245,197,245],7610:[239,201,264],
  3310:[258,194,248],v3:[247,209,224],v70:[265,245,249],
  bold:[246,228,339],iphone:[238,203,314],
}
const alternate={
  aura:[291,228,303],5300:[186,300,299],7280:[320,427,319],
  5700:[258,491,311],ngage:[281,359,311],
  8800:[198,328,306],'903sh':[253,203,301],n95:[337,347,315],
  kg90:[253,471,248],a1200:[197,294,303],
  w800i:[246,247,354],w550i:[365,327,261],k800i:[246,274,328],
  t610:[309,245,315],7610:[257,465,369],
  3310:[256,372,399],v3:[360,356,273],v70:[251,411,259],
  bold:[314,379,347],iphone:[355,350,281],
}
const edges={
  aura:[207,368,291],5300:[298,394,297],7280:[192,353,318],
  5700:[251,366,278],ngage:[191,416,280],
  8800:[339,400,295],'903sh':[253,205,291],n95:[274,322,355],
  kg90:[256,388,214],a1200:[334,428,277],
  w800i:[248,364,305],w550i:[303,414,336],k800i:[261,270,300],
  t610:[221,486,298],7610:[284,455,297],
  3310:[189,356,276],v3:[365,363,259],v70:[256,467,352],
  bold:[190,274,317],iphone:[165,351,269],
}
export function pairedDetail(ctx,source,top,s,variant){
  if(source.width!==2056||source.height!==1330)throw Error('Capture the paired view with scale=2')
  const [cx,cy,span]=({31:controls,32:upper,33:alternate,34:edges})[variant][s.id]
  const width=ctx.canvas.width/2,side=width-6
  const x=cx-span/2,y=cy-span/2
  if(x<0||x+span>507||y<43||y+span>665)throw Error('Invalid crop on '+s.id)
  for(const [index,title] of ['原图局部','模型同位置'].entries()){
    const left=width*index
    ctx.fillStyle='#ecf0f4'
    ctx.fillRect(left,top,width-2,30)
    ctx.fillStyle='#202932'
    ctx.font='600 16px system-ui, sans-serif'
    ctx.fillText(s.model+'   /   '+title,left+12,top+21)
    ctx.drawImage(source,2*(x+index*521),2*y,span*2,span*2,left+3,top+33,side,side)
  }
}
