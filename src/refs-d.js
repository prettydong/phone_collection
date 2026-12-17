// Source pages carry the authors' credits and the full-resolution originals.
const commons='https://commons.wikimedia.org/wiki/File:'
const original='https://upload.wikimedia.org/wikipedia/commons/'
function photo(file,title,author,path,version='4.0') {
  const name=title.replaceAll(' ','_')
  return {
    file:file+'.jpg',title,author,
    license:'CC BY-SA '+version,
    licenseUrl:'https://creativecommons.org/licenses/by-sa/'+version+'/',
    page:commons+name,full:original+path+'/'+name,
  }
}
export const creditsD={
  bold_hand:photo('bold_hand','BlackBerry Bold in Hand.jpg','Cheon Fong Liew','a/ac','2.0'),
  v3_left:photo('v3_left','Motorola RAZR V3-92003.jpg','© Raimond Spekking','7/7a'),
  v3_right:photo('v3_right','Motorola RAZR V3-92004.jpg','© Raimond Spekking','3/38'),
  '3310_edge':photo('3310_edge','Nokia 3310 grey base.jpg','Multicherry','6/63'),
}

export function addViewsD(references,shot) {
  references.bold.push({
    ...shot('bold_hand','手持',1,[.5625,.506,.822,1.012],[-11.45,9.85,52.26],'实拍是手持亮屏状态，模型保留中文界面。'),
    subject:{scale:1.0705,x:-.0205,y:-.0161},focalPx:1066.9,
  })
  references.v3.push(
    {...shot('v3_left','左侧',0,[.493,.492,.93,.671],[-1.167,76.04,90.031]),subject:{scale:.9996,x:.0122,y:-.0433},focalPx:5095.45},
    {...shot('v3_right','右侧',0,[.5,.514,.955,.701],[-1.584,-75.761,-90.154]),subject:{scale:.9873,x:-.0131,y:-.035},focalPx:4927.54},
  )
  references['3310'].push({
    ...shot('3310_edge','底部',1,[.501,.518,.826,.661],[-83.301,9.378,8.481],'实拍为 2001 年灰色机壳。'),
    finish:2,subject:{scale:1.1331,x:-.0222,y:-.0583},focalPx:4333.08,
  })
}
