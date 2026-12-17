"""Compare two sets of fixed W550i key areas. Read the captured
1028x642 side-by-side comparison without filtering or changing the file.
Use the light and dark flanks of every key, excluding the printed
legend. Positions are hand-registered, so this is a trend test only.
"""
import sys
from math import hypot
from statistics import mean
from PIL import Image

# 3x inspection grid at the corner of the tray. Keep separate centres
# so a displacement of one letter doesn't change its sampled brightness.
CENTRES = (
    [(119,187),(251,130),(353,61),(166,236),(293,172),(402,109),
     (213,286),(344,226),(454,156),(259,339),(385,270),(502,196)],
    [(116,190),(247,133),(359,62),(162,237),(294,179),(406,111),
     (210,289),(343,230),(455,163),(255,342),(391,277),(504,211)]
)
# Left and right ends of the inter-key metal separators
TIPS = (
    [(99,224),(187,189),(235,169),(312,126),(348,102),(411,58),
     (145,275),(237,236),(284,218),(359,172),(397,149),(458,101),
     (194,326),(286,288),(333,268),(410,217),(445,195),(506,148)],
    [(96,238),(181,189),(236,177),(314,131),(349,101),(408,59),
     (144,292),(224,240),(283,225),(361,181),(394,152),(461,107),
     (192,344),(278,296),(333,276),(409,231),(446,203),(520,158)]
)

def sample(img, side, xy, offset=0, r=2.3):
    x,y=xy
    x=(x+(624,2187)[side]+offset)/3
    y=(y+995-.52*offset)/3
    pixels=[]
    for u in range(round(x)-3,round(x)+4):
        for v in range(round(y)-3,round(y)+4):
            if hypot(u-x,v-y)<=r:
                p=img.getpixel((u,v))
                pixels.append((*p[:3],sum(a*b for a,b in zip(p,(.2126,.7152,.0722)))))
    return sorted(pixels,key=lambda p:p[-1])[int(len(pixels)*.58)]

def diagnostic(path):
    img=Image.open(path)
    assert img.width==1028 and abs(img.height-642)<3, img.size
    rows=[]
    for key,left,right in zip('123456789*0#',*CENTRES):
        n='123456789*0#'.index(key)
        distance=(32,29,26)[n%3]
        rows.append([(sample(img,side,pt,-distance),sample(img,side,pt,distance)) for side,pt in enumerate([left,right])])
    meas=[[[round(p[3]) for p in sides] for sides in pair] for pair in rows]
    print(path)
    for k,(a,b) in zip('123456789*0#',meas):
        print(k,'L R',' '.join(f'{x:3d}' for x in a),'  vs  ',' '.join(f'{x:3d}' for x in b))
    def errors(items):
        return [round(mean(abs(a[j]-b[j]) for a,b in items),2) for j in range(4)]
    tests=[(a[c],b[c]) for a,b in rows for c in (0,1)]
    nubs=[(sample(img,0,a,r=1.55),sample(img,1,b,r=1.55)) for a,b in zip(*TIPS)]
    print('RGB/Y flank MAE',errors(tests),'tips',errors(nubs))
    print('Mean colour offsets',*[round(mean(b[j]-a[j] for a,b in tests),2) for j in range(4)])
    for i in (0,1):
        print('mean outer key gradient',round(mean(abs(r[i][0]-r[i][1]) for j,r in enumerate(meas) if j%3!=1),1))
if __name__=='__main__':
    for file in sys.argv[1:]:
        diagnostic(file)
