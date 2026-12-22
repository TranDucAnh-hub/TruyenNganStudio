"""Minh họa 2.5D cho video. Chạy với Pillow."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import random, math, sys

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "assets" / "illustrated"
OUT.mkdir(parents=True, exist_ok=True)

def shade_shape(img, points, base, ellipse=False):
    mask = Image.new("L", img.size)
    d = ImageDraw.Draw(mask)
    if ellipse: d.ellipse(points, fill=255)
    else: d.polygon(points, fill=255)
    box = mask.getbbox()
    if not box: return
    l,t,r,b = box
    layer = Image.new("RGBA",(r-l,b-t))
    pix = layer.load()
    for y in range(b-t):
        for x in range(r-l):
            u=x/max(1,r-l); v=y/max(1,b-t)
            light=.79+.35*math.exp(-((u-.27)**2/.16+(v-.25)**2/.42))-.12*v
            pix[x,y]=tuple(max(0,min(255,int(c*light+12*max(0,1-v)))) for c in base)+(255,)
    img.paste(layer,(l,t),mask.crop(box))

def portrait(name, shirt, hair, age, mood):
    im=Image.new("RGBA",(450,700)); d=ImageDraw.Draw(im)
    skin=(235,180,142) if age!="old" else (207,158,123)
    outline=(50,42,50,255)
    d.ellipse((65,640,390,690),fill=(15,20,30,65))
    shade_shape(im,[(151,474),(224,474),(213,650),(158,650)],(45,58,77))
    shade_shape(im,[(224,474),(297,474),(297,650),(240,650)],(50,65,83))
    d.rounded_rectangle((140,632,215,667),15,fill="#263243")
    d.rounded_rectangle((237,632,315,667),15,fill="#263243")
    shade_shape(im,[(143,258),(112,280),(78,435),(111,451),(166,334)],shirt)
    shade_shape(im,[(300,258),(334,280),(369,435),(337,451),(285,334)],shirt)
    shade_shape(im,(77,424,117,475),skin,True)
    shade_shape(im,(332,424,372,475),skin,True)
    shade_shape(im,[(145,257),(188,241),(262,241),(305,257),(317,397),(301,510),(148,510),(133,397)],shirt)
    shade_shape(im,[(193,211),(255,211),(264,266),(225,289),(185,265)],skin)
    d.line([(185,263),(222,288),(200,306),(173,272)],fill="#b6b2a4",width=4)
    d.line([(262,263),(224,288),(248,305),(274,272)],fill="#a5a59b",width=4)
    d.line((225,293,225,490),fill=(45,54,66,130),width=3)
    for y in (325,365,405,445): d.ellipse((221,y,227,y+6),fill="#ddd0b7")
    # Tóc phía sau vai và phần bóng ở cổ tạo chiều sâu.
    if name == "female":
        shade_shape(im,[(140,130),(127,230),(118,318),(150,343),(192,270),(280,271),(320,337),(331,267),(310,125)],hair)
    shade_shape(im,(128,65,322,252),hair,True)
    shade_shape(im,(142,100,308,256),skin,True)
    shade_shape(im,(130,151,158,197),skin,True)
    shade_shape(im,(295,151,321,197),skin,True)
    d=ImageDraw.Draw(im)
    d.polygon([(137,146),(139,104),(158,77),(197,62),(254,69),(294,92),(313,129),(277,116),(243,101),(200,115),(166,142)],fill=hair)
    for i in range(7):
        d.arc((150+i*15,75+i*2,220+i*12,133+i*2),190,315,fill=tuple(min(255,c+32) for c in hair),width=2)
    brow=5 if mood=="tense" else 0
    d.line((163,149+brow,198,145),fill=outline,width=5)
    d.line((250,145,284,149+brow),fill=outline,width=5)
    for x in (180,267):
        d.ellipse((x-16,157,x+16,174),fill="#f2e3d5")
        d.ellipse((x-8,157,x+8,176),fill="#493d3a")
        d.ellipse((x-4,159,x+1,165),fill="#fff0da")
        d.arc((x-17,153,x+17,176),185,350,fill=outline,width=3)
    d.line((223,168,217,191,228,194),fill="#b47860",width=3)
    d.arc((210,174,230,198),15,100,fill="#f1c29f",width=3)
    for x in (160,265):
        d.ellipse((x,181,x+21,187),fill=(196,132,111,110))
    # Nếp áo, đường may và ánh sáng ở vai.
    d.line([(150,279),(145,331),(151,367)],fill=(205,206,187,130),width=3)
    d.line([(300,279),(309,332),(302,365)],fill=(39,49,65,130),width=3)
    d.arc((148,384,202,456),20,115,fill=(215,201,178,95),width=3)
    d.line((247,325,281,325,280,350),fill=(210,194,172,120),width=3)
    if name == "female":
        d.arc((126,98,167,266),100,260,fill="#75616a",width=3)
        d.arc((286,98,320,266),280,70,fill="#75616a",width=3)
    if age == "old":
        d.line((164,147,200,141),fill="#bdb8ae",width=6)
        d.line((250,141,283,147),fill="#bdb8ae",width=6)
    if mood=="warm": d.arc((204,193,246,219),10,170,fill="#834c49",width=4)
    elif mood=="tense": d.line((208,212,223,207,240,212),fill="#834c49",width=4)
    else: d.line((209,210,239,210),fill="#935951",width=3)
    if age=="old":
        for x in (164,249): d.arc((x,177,x+33,192),0,155,fill="#9c725c",width=2)
    im.save(OUT / f"{name}-{mood}.png")

def street(night=False, nature=False):
    random.seed(42+int(night)+int(nature)*3)
    w,h=1920,1080
    im=Image.new("RGB",(w,h)); px=im.load()
    top=(24,35,63) if night else (103,157,181)
    horizon=(173,121,107) if night else (238,204,155)
    for y in range(h):
        t=min(1,y/590)
        c=tuple(int(top[k]*(1-t)+horizon[k]*t) for k in range(3))
        for x in range(w): px[x,y]=c
    d=ImageDraw.Draw(im)
    d.ellipse((1350,220,1450,320),fill="#e9c997")
    for i in range(24):
        x=random.randrange(w); y=random.randrange(60,360)
        d.ellipse((x,y,x+random.randrange(60,200),y+random.randrange(3,11)),fill=(105,111,131) if night else (186,191,180))
    vp=(960,470)
    d.polygon([(0,470),(960,425),(1920,470),(1920,1080),(0,1080)],fill="#777775")
    d.polygon([(0,1080),(1920,1080),(1040,470),(880,470)],fill="#454f59" if night else "#747a7b")
    for x in range(-800,2800,180): d.line((960,470,x,1080),fill="#89908d",width=2)
    for y in (540,590,660,760,900,1060): d.line((0,y,1920,y),fill="#697577",width=2)
    for side in (-1,1):
        for i in range(9):
            scale=(i+2)/10
            inner=960+side*(75+ i*i*9)
            width=side*(45+55*scale)
            bottom=490+i*i*7
            height=80+i*39
            x1,x2=sorted((inner,inner+width))
            col=random.choice([(181,151,112),(157,137,112),(165,174,151),(165,129,112)])
            d.rectangle((x1,bottom-height,x2,bottom),fill=col,outline="#514b46",width=3)
            d.polygon([(x1-8,bottom-height),(x2+8,bottom-height),(x2-4,bottom-height-18),(x1+6,bottom-height-18)],fill="#654c43")
            for yy in range(int(bottom-height+14),int(bottom-12),max(18,int(36*scale))):
                for xx in range(int(x1+8),int(x2-10),max(15,int(25*scale))):
                    d.rectangle((xx,yy,xx+max(8,int(15*scale)),yy+max(10,int(22*scale))),fill="#dfb67a" if night else "#536c70",outline="#726451",width=2)
                    d.line((xx-2,yy+20,xx+19,yy+20),fill="#bca88a",width=3)
            d.rectangle((x1,bottom-28,x2,bottom),fill="#4d5657")
            d.polygon([(x1-5,bottom-32),(x2+5,bottom-32),(x2+9,bottom-21),(x1-9,bottom-21)],fill="#527e77" if i%2 else "#ad765c")
    for y in range(520,1050,55):
        t=(y-470)/610
        d.line((960,y,960,y+int(7+20*t)),fill="#e2c58d",width=max(2,int(5*t)))
    for side in (-1,1):
        for i in range(6):
            x=960+side*(140+i*i*20); y=510+i*i*15
            d.line((x,y,x,y-65-i*9),fill="#554b42",width=4)
            for j in range(5):
                xx=x+random.randrange(-22,23); yy=y-65-i*9+random.randrange(-18,19)
                d.ellipse((xx-16,yy-12,xx+16,yy+12),fill=random.choice(["#596e4c","#72825b","#465d45"]))
    if nature:
        for i in range(45):
            x=random.choice([random.randrange(0,240),random.randrange(1680,1920)])
            y=random.randrange(390,850)
            d.ellipse((x-25,y-20,x+25,y+20),fill="#526b4b")
    im.save(OUT / ("street-night.png" if night else "street-day.png"))

if not (OUT / "complete-v2.txt").exists():
    for name,shirt,hair,age in [
        ("male",(64,119,139),(43,39,44),"adult"),
        ("female",(155,93,91),(51,38,43),"adult"),
        ("old",(106,119,101),(177,174,162),"old"),
        ("child",(187,142,66),(59,43,39),"child"),
        ("young",(73,115,98),(38,36,40),"adult")]:
        for mood in ("warm","tense","neutral"): portrait(name,shirt,hair,age,mood)
    street(); street(True)
    (OUT / "complete-v2.txt").write_text("2.5D v2",encoding="utf8")
    (OUT / "complete.txt").write_text("2.5D v2",encoding="utf8")
