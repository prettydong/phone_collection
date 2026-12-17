// Centre-line artwork measured on the steel keypad. Small bridges in
// closed figures are part of this stencil, including the broken zero.
const marks={
  '1':'M-5 -21H2V22',
  '2':'M-12 -16C-4 -27 14 -21 12 -9Q12 -4 6 3L-12 21H11',
  '3':'M-7 -22H8L1 -11C11 -10 17 1 12 13Q4 28 -13 16',
  '4':'M8 -22L-15 8H-5 M7 -6V21 M7 7H13',
  '5':'M12 -22H1L-9 -7H1C19 -6 18 21 1 22Q-8 23 -14 15',
  '6':'M3 -22L-9 -4C-23 17 -2 28 10 17Q22 1 7 -9',
  '7':'M-12 -22H14L-15 22',
  '8':'M-6 -21V-13Q-6 -6 0 -6Q6 -6 6 -13V-21 M-6 21C-22 13 -14 -6 0 -6C15 -6 21 13 6 21',
  '9':'M-5 6C-22 -1 -14 -24 2 -21Q15 -20 14 -7Q14 0 1 21',
  '0':'M-6 -21Q-16 -16 -16 0Q-16 16 -6 21 M6 -21Q16 -16 16 0Q16 16 6 21',
  '*':'M0 0V-20 M0 0L19 -6 M0 0L-19 -6 M0 0L12 16 M0 0L-12 16',
  '#':'M-7 -18V-6 M7 -18V-6 M-18 -8H18 M-18 8H18 M-7 6V18 M7 6V18',
  'OK':'M-16 -12Q-29 0 -16 12 M-6 -12Q5 0 -6 12 M9 -12V12 M12 1L24 -12 M14 -1L25 12',
  '–.@':'M-30 3H-24 M-12 8L-10 3 M10 -12C-10 3 6 16 22 10 M19 -12C32 -8 27 5 18 5Q10 5 14 -3H21',
  '+↑':'M-12 -9V8 M-20 -1H-4 M12 8V-8 M7 -2L12 -9L17 -2',
  '␣':'M-11 -3Q-10 2 -6 2H6Q10 2 11 -3',
  '♬':'M-12 -12H-6Q-1 -12 2 -5L6 4Q8 11 12 11H17 M-15 3V-2 M15 -3V2 M-3 5L4 -2',
}
const paths=new Map(Object.entries(marks).map(([text,d])=>[text,new Path2D(d)]))

export function engrave(c,text,w,size){
  const path=paths.get(text)
  if(path){
    const large=/^[0-9*#]$/.test(text)
    c.save()
    c.lineJoin=c.lineCap='round'
    const scale=large?size/62:text==='OK'?.061:.051
    c.scale(scale,scale)
    c.lineWidth=large?8.1:text==='OK'?8.8:7.6
    c.stroke(path)
    c.restore()
    return
  }
  c.font='600 '+size+'px Arial, sans-serif'
  c.fillText(text,0,.053,w-.122)
}
