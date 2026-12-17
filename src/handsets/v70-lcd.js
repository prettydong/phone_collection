import * as T from 'three'
import { mesh } from '../parts.js'

// Seven five-bit rows per glyph. Integer cell coordinates keep the
// clock, signal meter and song titles legible under a one-bit drive.
const rows={
  0:[14,17,17,17,17,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[6,8,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,2,12], '*':[0,4,21,14,21,4,0], '#':[10,10,31,10,31,10,10],
  ':':[0,0,4,0,4,0,0], A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30],
  C:[14,17,16,16,16,17,14], D:[28,18,17,17,17,18,28], E:[31,16,16,30,16,16,31],
  F:[31,16,16,30,16,16,16], G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17],
  I:[14,4,4,4,4,4,14], J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17],
  L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17],
  O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13],
  R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
  U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10],
  X:[17,17,10,4,10,17,17], Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  // The Chinese soft-key captions use an eleven-dot square cell.
  短:[512,991,512,1311,273,2015,256,394,586,512,1087],
  信:[272,383,512,574,1536,574,512,639,577,577,639],
  电:[64,1020,580,580,1020,580,580,1020,65,65,62],
  话:[518,312,8,1800,383,264,264,383,449,321,127],
  簿:[528,991,1188,638,146,1278,658,254,516,767,1100],
  保:[382,322,638,512,1552,767,568,596,658,785,528],
  存:[128,128,2047,256,382,516,1544,767,520,520,568],
  清:[528,382,16,1084,528,255,66,638,578,1150,1094],
  除:[1808,1320,1348,1666,1404,1296,1406,1552,1108,1170,1072],
}

export function drawV70(c,{number,song,progress=0,playing}={}) {
  c.save()
  c.scale(240/96,320/64)
  c.fillStyle='#000'
  c.fillRect(0,0,96,64)
  c.fillStyle='#fff'
  const word=(text,y,scale=1,center=48,width=5)=>{
    const pitch=(width+1)*scale
    let x=Math.floor(center-(text.length*pitch-scale)/2)
    for(const ch of text.toUpperCase()){
      rows[ch]?.forEach((bits,v)=>{
        for(let u=0;u<width;u++)if(bits&(1<<(width-u-1)))c.fillRect(x+scale*u,y+scale*v,scale,scale)
      })
      x+=pitch
    }
  }
  c.fillRect(4,3,5,1)
  c.fillRect(4,4,1,7)
  for(let i=1;i<4;i++)c.fillRect(8-i,3+i,1,1)
  for(let i=0;i<4;i++){
    c.fillRect(8+3*i,9-2*i,2,2+2*i)
    c.fillRect(81+3*i,6,2,3)
  }
  c.fillRect(79,4,14,1)
  c.fillRect(79,10,14,1)
  c.fillRect(79,5,1,5)
  c.fillRect(92,5,1,5)
  c.fillRect(93,6,1,3)
  word('GPRS',4)
  if(number)word(number,number.length<=8?24:27,number.length<=8?2:1)
  else if(song){
    word(song,19)
    c.fillRect(16,32,Math.round(progress*64),2)
    word(playing?'PLAY':'PAUSE',39)
  }else{
    word('MOTOROLA',18)
    word('10:08',31,2)
  }
  c.fillRect(4,49,88,1)
  for(let i=0;i<3;i++)c.fillRect(44,54+i*2,8,1)
  word(number?'保存':'短信',52,1,19,11)
  word(number?'清除':'电话簿',52,1,75,11)
  c.restore()
}

// The 96 × 64 inverse display has one aperture per dot. The shared
// canvas stores rows sideways, so reverse the rotation when addressing it.
const vertexShader = /* glsl */ `
  varying vec2 uvPanel;
  varying vec3 eyePanel;
  void main() {
    vec4 view = modelViewMatrix * vec4(position,1.);
    eyePanel = -view.xyz * mat3(modelViewMatrix);
    uvPanel = uv;
    gl_Position = projectionMatrix * view;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D pixels;
  uniform vec2 resolution;
  uniform vec4 unpowered;
  varying vec2 uvPanel;
  varying vec3 eyePanel;

  float dotState(vec2 cell) {
    cell = clamp(cell,vec2(0.),resolution-1.);
    ivec2 address = ivec2(cell.y,resolution.x-1.-cell.x);
    return step(.37,texelFetch(pixels,address,0).g);
  }

  // Threshold before filtering. Antialias only the part of a projected
  // pixel that straddles neighbouring cells. At a distance the mip chain
  // supplies an area average, preventing shimmer as the dial turns.
  float dotCoverage(vec2 p,vec2 footprint) {
    vec2 cell = floor(p-.5);
    vec2 w = clamp((fract(p-.5)-.5)/min(footprint,vec2(1.))+.5,0.,1.);
    float a = mix(dotState(cell),dotState(cell+vec2(1.,0.)),w.x);
    float b = mix(dotState(cell+vec2(0.,1.)),dotState(cell+1.),w.x);
    float average = texture2D(pixels,vec2(uvPanel.y,1.-uvPanel.x)).g;
    return mix(mix(a,b,w.y),average,smoothstep(.84,1.51,max(footprint.x,footprint.y)));
  }

  void main() {
    vec2 p = uvPanel*resolution;
    vec2 footprint = max(vec2(.001),fwidth(p));
    vec2 phase = abs(fract(p)-.5);
    vec2 grid = smoothstep(.426-.5*footprint,.426+.5*footprint,phase);
    // Resolve each axis separately. At a steep tilt the row pitch can
    // disappear before the columns, especially on a downsampled canvas.
    grid *= 1.-smoothstep(vec2(.127),vec2(.357),footprint);
    float aperture = (1.-.84*grid.x)*(1.-.84*grid.y);
    float code = dotCoverage(p,footprint);

    // Directional response is an estimate. The negative polarizer
    // washes out from below and reverses earlier from above. Every
    // cell filters the same blue lamp, including during inversion.
    vec3 eye = normalize(eyePanel);
    float angle = acos(clamp(eye.z,0.,1.));
    float tilt = eye.y/max(length(eye.xy),.001);
    float up = max(0.,tilt)*max(0.,tilt);
    float down = max(0.,-tilt)*max(0.,-tilt);
    float side = (1.-up-down)*smoothstep(.33,1.23,angle);
    float wash = down*smoothstep(.23,1.08,angle);
    float reverse = up*smoothstep(.728,1.013,angle);
    float dark = .007+.049*side+.137*wash;
    float bright = .966-.53*side-.442*wash-.57*up*smoothstep(.24,.82,angle);
    float transmission = mix(mix(dark,bright,code),mix(.281,.037,code),reverse);
    vec2 border = min(p,resolution-p);
    float falloff = 1.-.213*exp(-.34*min(border.x,border.y));
    vec3 lamp = vec3(.459,.756,1.);
    vec3 ink = vec3(.0025,.004,.011);
    // Oblique leakage also illuminates the spaces between dark dots.
    float gridContrast = mix(.217,.96,mix(code,1.-code,reverse));
    vec3 lit = ink + lamp*transmission*mix(1.,aperture,gridContrast)*falloff;
    float blind = smoothstep(1.035-.096*up-.125*down,1.354-.108*up-.155*down,angle);
    float sky = smoothstep(-.31,.58,.51*eye.y+uvPanel.y-.5-.21*(uvPanel.x-.5));
    vec3 polar = mix(vec3(.016,.024,.042),unpowered.rgb,unpowered.a);
    polar *= (.698+.586*sky)*falloff;
    polar += vec3(.059,.072,.084)*pow(1.-clamp(eye.z,0.,1.),3.);
    gl_FragColor = vec4(mix(lit,polar,max(blind,unpowered.a)),1.);
    #include <colorspace_fragment>
  }
`

export function inversePanel(parent,map,x,y,z,width,height) {
  const material=new T.ShaderMaterial({
    uniforms:{
      pixels:{value:map},
      resolution:{value:new T.Vector2(map.image.height,map.image.width)},
      unpowered:{value:new T.Vector4(0,0,0,0)},
    },
    vertexShader,fragmentShader,toneMapped:false
  })
  const display=mesh(parent,new T.PlaneGeometry(width,height),material,x,y,z)
  display.name='96 × 64 blue inverse LCD'
  return display
}
