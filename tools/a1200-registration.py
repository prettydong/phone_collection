"""A1200 comparison RMS in unscaled 960 x 1552 photograph pixels."""
from math import sqrt
landmarks = (
 'flap top', 'flap left at receiver', 'flap right at receiver',
 'ear', 'slot left', 'slot right', 'screw left', 'screw right',
 'hinge left', 'hinge right', 'LCD TL', 'LCD TR', 'LCD BL', 'LCD BR',
 'answer symbol', 'end symbol', 'answer', 'end', 'stick',
 'stop left', 'stop right', 'mic', 'chin',
)
photo = [(459,20),(251,211),(675,211),(463,210),(419,210),(504,206),(368,635),(571,634),
         (326,719),(623,719),(309,840),(644,835),(317,1270),(663,1263),(369,1296),(612,1292),
         (371,1348),(615,1344),(493,1351),(358,1398),(630,1392),(496,1456),(492,1535)]
# Full .compare-layout at viewport 1250x957. Each photo in its original aspect.
readings=[
 ('before',84.13,59.88,360.36,[(759,69),(683,148),(835,148),(760,148),(744,148),(776,147),(733,314),(805,313),
 (716,337),(822,336),(714,377),(833,375),(717,537),(838,534),(736,547),(820,545),
 (736,569),(821,567),(779,569),(730,586),(827,581),(780,605),(778,632)]),
 ('calibrated',77.31,66.36,354.52,[(769,67),(695,144),(844,144),(770,144),(754,144),(785,144),(737,311),(809,310),
 (721,332),(826,332),(714,376),(835,374),(717,536),(841,533),(736,546),(824,544),
 (736,565),(824,563),(780,564),(731,583),(830,580),(781,609),(780,639)]),
]
def rms(errors):
 return sqrt(sum(dx*dx+dy*dy for dx,dy in errors)/len(errors))
for name,x,y,w,points in readings:
 assert len(points)==len(landmarks)==len(photo)
 diffs=[((u-x-521)*960/w-a,(v-y)*960/w-b) for (u,v),(a,b) in zip(points,photo)]
 print(name, 'RMS',round(rms(diffs),1),'LCD',round(rms(diffs[10:14]),1),'controls',round(rms(diffs[14:19]),1))
 for label, (dx,dy) in zip(landmarks,diffs):
  print(' ',label,round(dx,1),round(dy,1))

