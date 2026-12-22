"""Bối cảnh bổ sung cho truyện bí ẩn."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import random
import sys

out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
random.seed(17)
w,h=1920,1080
im=Image.new("RGB",(w,h))
p=im.load()
for y in range(h):
    if y<510:
        t=y/510; a=(19,32,59); b=(105,124,142)
    else:
        t=(y-510)/570; a=(81,108,124); b=(17,39,60)
    c=tuple(int(a[k]*(1-t)+b[k]*t) for k in range(3))
    for x in range(w): p[x,y]=c
d=ImageDraw.Draw(im)
for i in range(140):
    x=random.randrange(w); y=random.randrange(30,360); r=random.choice([1,1,2])
    d.ellipse((x,y,x+r,y+r),fill=(155,168,181))
d.ellipse((1320,140,1430,250),fill="#cbd7d3")
for base,amp,col in [(500,170,"#465b70"),(520,120,"#344d60"),(535,78,"#263e51")]:
    points=[(0,base)]
    for x in range(0,w+30,30):
        import math
        y=base-amp*(.5+.28*math.sin(x*.008+base)+.19*math.sin(x*.019))
        points.append((x,int(y)))
    d.polygon(points+[(w,base+12),(0,base+12)],fill=col)
for x in range(360,920,48):
    y=random.randrange(480,505); ht=random.randrange(18,34)
    d.rectangle((x,y-ht,x+34,y),fill="#4e5156")
    d.polygon([(x-5,y-ht),(x+17,y-ht-13),(x+39,y-ht)],fill="#293947")
    d.rectangle((x+12,y-15,x+19,y-7),fill="#e7b36c")
for i in range(750):
    y=random.randrange(543,h); x=random.randrange(w); width=random.randrange(3,55)*(y/700)
    col=random.choice(["#547385","#375a70","#608092","#284b61"])
    d.line((x,y,x+width,y),fill=col,width=random.choice([1,1,2]))
for i in range(110):
    y=random.randrange(544,760); x=random.randrange(350,920)
    d.line((x,y,x+random.randrange(3,20),y),fill="#a28b72",width=1)
fog=Image.new("RGBA",(w,h))
fd=ImageDraw.Draw(fog)
fd.ellipse((-250,450,2100,560),fill=(166,186,197,72))
im=Image.alpha_composite(im.convert("RGBA"),fog.filter(ImageFilter.GaussianBlur(28))).convert("RGB")
im.save(out/"lake-night.png")
hall=Image.new("RGB",(w,h),"#1b2939")
d=ImageDraw.Draw(hall)
d.polygon([(0,0),(800,365),(1120,365),(1920,0)],fill="#303c4a")
d.polygon([(0,0),(800,365),(800,695),(0,1080)],fill="#45515c")
d.polygon([(1920,0),(1120,365),(1120,695),(1920,1080)],fill="#3b4957")
d.polygon([(0,1080),(800,695),(1120,695),(1920,1080)],fill="#283747")
d.rectangle((800,365,1120,695),fill="#27394a")
for t in (.12,.28,.48,.72,.9):
    for side in (0,1920):
        x=int(side+(960-side)*t); top=int(60+305*t); bottom=int(1000-305*t)
        d.line((x,top,x,bottom),fill="#202e3b",width=9)
        d.rectangle((x-8,top+50,x+8,top+62),fill="#d2aa73")
d.rectangle((900,470,1020,695),fill="#192636",outline="#76808a",width=4)
for x in range(0,w,120): d.line((960,695,x,h),fill="#394b5b",width=2)
hall.save(out/"hall-night.png")
