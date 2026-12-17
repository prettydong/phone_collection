// Unmodified Wikimedia Commons previews. The PNG retains its alpha channel.
export const creditsB={
  n95_back:{
    file:'n95_back.png',
    title:'Nokia N95 back.png',
    author:'Steve Jurvetson',
    license:'CC BY 2.0',
    licenseUrl:'https://creativecommons.org/licenses/by/2.0/',
    page:'https://commons.wikimedia.org/wiki/File:Nokia_N95_back.png',
    full:'https://upload.wikimedia.org/wikipedia/commons/b/bf/Nokia_N95_back.png',
  },
  a1200_angle:{
    file:'a1200_angle.jpg',
    title:'Motorola A1200.jpg',
    author:'Diego Salatino',
    license:'CC BY-SA 4.0',
    licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
    page:'https://commons.wikimedia.org/wiki/File:Motorola_A1200.jpg',
    full:'https://upload.wikimedia.org/wikipedia/commons/9/93/Motorola_A1200.jpg',
  },
}

export function addViewsB(references,shot){
  references.n95.push({
    ...shot('n95_back','背面',-1,[.5,.5,1,1],[-1.7784,219.089,-90.6874],'实拍为浅色版本，影音键滑盖和镜头盖均已打开。'),
    finish:1,subject:{scale:1.077,x:-.0152,y:.0308},focalPx:1178.41,
  })
  references.a1200.push({
    ...shot('a1200_angle','斜视',1,[.515,.5,.946,.917],[-19.2772,41.2178,66.7793],'实拍为打开翻盖后的息屏状态。'),
    subject:{scale:.9659,x:-.0066,y:-.0606},focalPx:846.07,
  })
}
