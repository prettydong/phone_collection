// Commons provides these intact JPEG previews. The original files and
// release terms remain available through the comparison's credit links.
export const creditsC={
  '7610_bottom':{
    file:'7610_bottom.jpg',title:'Nokia 7610.jpg',author:'r3wind',
    license:'CC BY 2.0',licenseUrl:'https://creativecommons.org/licenses/by/2.0/',
    page:'https://commons.wikimedia.org/wiki/File:Nokia_7610.jpg',
    full:'https://upload.wikimedia.org/wikipedia/commons/5/5f/Nokia_7610.jpg',
  },
  k800i_open:{
    file:'k800i_open.jpg',title:'Sony Ericsson K800i (Velvet Black) - Back (camera slider open).jpg',author:'Beamish4',
    license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
    page:'https://commons.wikimedia.org/wiki/File:Sony_Ericsson_K800i_(Velvet_Black)_-_Back_(camera_slider_open).jpg',
    full:'https://upload.wikimedia.org/wikipedia/commons/c/cf/Sony_Ericsson_K800i_%28Velvet_Black%29_-_Back_%28camera_slider_open%29.jpg',
  },
  k800i_left:{
    file:'k800i_left.jpg',title:'SE-K800i-left.edge.jpg',author:'Julo',
    license:'Public domain',licenseUrl:'',
    page:'https://commons.wikimedia.org/wiki/File:SE-K800i-left.edge.jpg',
    full:'https://upload.wikimedia.org/wikipedia/commons/e/ea/SE-K800i-left.edge.jpg',
  },
  k800i_right:{
    file:'k800i_right.jpg',title:'SE-K800i-right.edge.jpg',author:'Julo',
    license:'Public domain',licenseUrl:'',
    page:'https://commons.wikimedia.org/wiki/File:SE-K800i-right.edge.jpg',
    full:'https://upload.wikimedia.org/wikipedia/commons/f/f6/SE-K800i-right.edge.jpg',
  },
  w800i_closed:{
    file:'w800i_closed.jpg',title:'Sony Ericsson W800i - Back.jpg',author:'Beamish4',
    license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
    page:'https://commons.wikimedia.org/wiki/File:Sony_Ericsson_W800i_-_Back.jpg',
    full:'https://upload.wikimedia.org/wikipedia/commons/1/1f/Sony_Ericsson_W800i_-_Back.jpg',
  },
}

export function addViewsC(references,shot){
  references[7610].push(
    {...shot('7610_bottom','底端',1,[.533,.531,.72,.902],[-56.322,18.98,23.188],'实拍为深灰外壳和银色键盘，重点对照底部接口。'),subject:{scale:1.07023,x:-0.11519,y:-0.1114},fov:41.601},
  )
  references.k800i.push(
    {...shot('k800i_open','镜盖打开',0,[.509,.528,.493,.74],[2.606,164.781,-1.748]),subject:{scale:0.92224,x:-0.00565,y:-0.00524},fov:14.698},
    {...shot('k800i_left','左侧',0,[.437,.517,.50,.901],[-2.457,80.215,-0.25]),turn:-90,subject:{scale:0.96839,x:-0.00185,y:0.00424},fov:17.514},
    {...shot('k800i_right','右侧',1,[.472,.534,.542,.919],[-0.278,-102.775,-0.017]),turn:-90,subject:{scale:0.96097,x:-5e-05,y:-0.00185},fov:16.389},
  )
  references.w800i.push(
    {...shot('w800i_closed','镜盖闭合',1,[.462,.475,.556,.75],[-6.374,190.002,4.295]),subject:{scale:0.96053,x:-0.01064,y:-0.0041},fov:12.523},
  )
}
