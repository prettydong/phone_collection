// Uncropped Commons previews, except for the original W550i light image.
export const creditsA={
  "5300_back": {
    "file": "5300_back.jpg",
    "title": "Nokia 5300 - back.jpg",
    "author": "Alessandro Antonelli",
    "license": "Public domain",
    "licenseUrl": "",
    "page": "https://commons.wikimedia.org/wiki/File:Nokia_5300_-_back.jpg",
    "full": "https://upload.wikimedia.org/wikipedia/commons/1/17/Nokia_5300_-_back.jpg"
  },
  "ngage_back": {
    "file": "ngage_back.jpg",
    "title": "Nokia-NGage-QD-Back-Closed.jpg",
    "author": "Evan-Amos",
    "license": "Public domain",
    "licenseUrl": "",
    "page": "https://commons.wikimedia.org/wiki/File:Nokia-NGage-QD-Back-Closed.jpg",
    "full": "https://upload.wikimedia.org/wikipedia/commons/c/cd/Nokia-NGage-QD-Back-Closed.jpg"
  },
  "w550i_side": {
    "file": "w550i_side.jpg",
    "title": "Sony Ericsson W550i 01 fg.jpg",
    "author": "Erik Lundin",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "page": "https://commons.wikimedia.org/wiki/File:Sony_Ericsson_W550i_01_fg.jpg",
    "full": "https://upload.wikimedia.org/wikipedia/commons/2/25/Sony_Ericsson_W550i_01_fg.jpg"
  },
  "w550i_back": {
    "file": "w550i_back.jpg",
    "title": "Sony Ericsson W550i 02.jpg",
    "author": "Erik Lundin",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "page": "https://commons.wikimedia.org/wiki/File:Sony_Ericsson_W550i_02.jpg",
    "full": "https://upload.wikimedia.org/wikipedia/commons/3/3b/Sony_Ericsson_W550i_02.jpg"
  },
  "w550i_light": {
    "file": "w550i_light.jpg",
    "title": "Sonyericssonw550ia.jpg",
    "author": "Wutrich",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "page": "https://commons.wikimedia.org/wiki/File:Sonyericssonw550ia.jpg",
    "full": "https://upload.wikimedia.org/wikipedia/commons/b/bf/Sonyericssonw550ia.jpg"
  }
}

export function addViewsA(references,shot){
  references['5300'].push({
    ...shot('5300_back','背面',0,[.50,.5,.997,.956],[-30.84,216.63,56.08],'实拍为石墨黑，观察镜头、扬声器与侧键。'),
    finish:1,subject:{scale:1.11882,x:-0.04149,y:-0.09373},focalPx:1222.5
  })
  references.ngage.push({
    ...shot('ngage_back','背面',0,[.5,.494,.965,.966],[-27.05,169.4,-23.24]),
    subject:{scale:1.04308,x:-.02,y:-.0322},focalPx:2820.2
  })
  references.w550i.push(
    {...shot('w550i_back','背面',0,[.524,.415,.921,.707],[-6.43,153.31,-89.09],'观察背盖弧线、相机和扬声器。'),
      subject:{scale:0.9933,x:0.00298,y:0.00404},focalPx:1788.2},
    {...shot('w550i_side','侧视',0,[.523,.495,.925,.945],[-31.46,-39.85,-56.55],'按样机展示待机时钟。'),
      subject:{scale:1.04122,x:0.02659,y:-0.03559},focalPx:2182.9},
    {...shot('w550i_light','键灯',1,[.528,.496,.758,.881],[-31.81,33.27,44.29],'按样机打开按键背光，对照界面的蓝色壁纸为近似绘制。'),
      subject:{scale:0.97659,x:-0.05984,y:-0.08093},focalPx:1110.6,ambient:.228,table:true},
  )
}
