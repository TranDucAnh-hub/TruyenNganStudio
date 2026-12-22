"""Bối cảnh không chữ cho từng cảnh phim. Tạo ảnh và lớp khí quyển trong suốt."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import sys, random, math, unicodedata
dest=Path(sys.argv[1]); dest.mkdir(parents=True,exist_ok=True)
theme=sys.argv[2] if len(sys.argv)>2 else 'city'
index=int(sys.argv[3]) if len(sys.argv)>3 else 1
details=sys.argv[5].lower() if len(sys.argv)>5 else ''
key=unicodedata.normalize('NFKD',theme.lower()).encode('ascii','ignore').decode()
random.seed(sum(map(ord,key))+index*137)
W,H=1280,720
night=any(t in (key+' '+details) for t in ['night','midnight','neon','clock','cloud','observ','horror','interior','dem','sunken'])
warm=any(t in key for t in ['sunset','cafe','lantern','temple','school'])
top=(19,31,58) if night else (84,140,165)
horizon=(124,104,137) if night else ((242,177,122) if warm else (220,207,167))
im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
for y in range(H):
    t=min(1,y/420)
    d.line((0,y,W,y),fill=tuple(int(top[k]*(1-t)+horizon[k]*t) for k in range(3)))
glow=Image.new('RGBA',(W,H)); g=ImageDraw.Draw(glow)
sx=900-index*33; sy=155+index*9
g.ellipse((sx-100,sy-100,sx+100,sy+100),fill=(247,192,131,88))
im=Image.alpha_composite(im.convert('RGBA'),glow.filter(ImageFilter.GaussianBlur(46))).convert('RGB')
d=ImageDraw.Draw(im)
d.ellipse((sx-28,sy-28,sx+28,sy+28),fill='#e9d4aa')
for i in range(32):
    x=random.randrange(-100,W); y=random.randrange(25,245)
    d.line((x,y,x+random.randrange(15,100),y),fill=(115,125,151) if night else (170,189,188),width=random.choice([1,2]))
for layer in range(3):
    base=335+layer*25
    pts=[(0,base)]
    for x in range(0,W+20,20):
        y=base-(32-layer*6)*(1+math.sin(x*.011+layer*2)+.4*math.sin(x*.028+layer))
        pts.append((x,int(y)))
    pts.extend([(W,base+35),(0,base+35)])
    d.polygon(pts,fill=[('#475771' if night else '#869c9c'),('#354b61' if night else '#668383'),('#263c51' if night else '#4f6b70')][layer])
ground=390
d.rectangle((0,ground,W,H),fill='#293747' if night else '#69777c')
# Vân mặt đường và phản chiếu ánh sáng.
vp=(640+index*9-25,ground-12)
for x in range(-1000,2400,90):
    d.line((vp[0],vp[1],x,H),fill='#3b4958' if night else '#818b88',width=1)
for y in (404,422,449,487,536,601,688):
    d.line((0,y,W,y),fill='#344352' if night else '#566970',width=2)
def building(x,base,w,h,side=1):
    front=random.choice(['#526273','#68717a','#766b67','#465a6a'] if night else ['#ad947d','#c2a883','#9ca8a0','#b58f76'])
    face=[(x,base-h),(x+w,base-h-5),(x+w,base),(x,base+5)]
    d.polygon(face,fill=front,outline='#35404b')
    dx=side*max(8,w*.2)
    edge=x if side<0 else x+w
    d.polygon([(edge,base-h),(edge+dx,base-h-12),(edge+dx,base-8),(edge,base)],fill='#394657' if night else '#756e67')
    d.polygon([(x-5,base-h),(x+w+5,base-h-5),(x+w+dx+5,base-h-17),(x+dx-5,base-h-12)],fill='#3c444e')
    for y in range(int(base-h+13),int(base-15),22):
        d.line((x+2,y+17,x+w-2,y+13),fill='#85817b',width=2)
        for xx in range(x+8,x+w-8,18):
            c=random.choice(['#dfb87a','#b9a4a0','#34495c']) if night else random.choice(['#52717b','#74878c','#a5a296'])
            d.rectangle((xx,y,xx+10,y+13),fill=c,outline='#35434e')
            d.line((xx+5,y,xx+5,y+13),fill='#8d8a7e',width=1)
    d.rectangle((x+3,base-16,x+w-3,base),fill='#354858')
    d.polygon([(x-3,base-20),(x+w+3,base-24),(x+w+8,base-15),(x-7,base-12)],fill=random.choice(['#966b5a','#58817a','#a07e58']))
def clocktower(cx,base):
    d.rectangle((cx-47,base-220,cx+47,base),fill='#887767',outline='#49444a',width=3)
    d.polygon([(cx-57,base-220),(cx,base-272),(cx+57,base-220)],fill='#414855')
    d.ellipse((cx-32,base-207,cx+32,base-143),fill='#cbb891',outline='#554b45',width=5)
    d.line((cx,base-175,cx-13,base-193),fill='#403f44',width=3)
    d.line((cx,base-175,cx+19,base-172),fill='#403f44',width=3)
    for y in range(base-125,base-20,27):
        d.rectangle((cx-22,y,cx+22,y+14),fill='#d1a66d',outline='#514d4c',width=2)
if 'school' in key:
    # Sân thượng trường với hàng rào thép, mái và tán phượng.
    d.rectangle((0,390,W,420),fill='#9b796e',outline='#654e4d',width=3)
    d.polygon([(0,420),(W,420),(W,H),(0,H)],fill='#92756a')
    for x in range(-700,2000,120):
        d.line((640,414,x,H),fill='#715c55',width=2)
    for y in (445,477,520,578,655):
        d.line((0,y,W,y),fill='#765f58',width=2)
    for x in range(0,W,76):
        d.line((x,390,x,290),fill='#504d50',width=4)
    for y in (295,343,385):
        d.line((0,y,W,y),fill='#5b5153',width=3)
    for x in range(-100,W,16):
        d.line((x,295,x+90,385),fill='#8c7370',width=1)
        d.line((x,385,x+90,295),fill='#8c7370',width=1)
    for cx in (85,1160):
        d.line((cx,400,cx-12,280),fill='#5b4642',width=12)
        for j in range(85):
            x=cx+random.randrange(-105,106); y=random.randrange(225,305)
            r=random.randrange(5,15)
            d.ellipse((x-r,y-r,x+r,y+r),fill=random.choice(['#a8443f','#c55a45','#d9734b','#87433b']))
elif any(t in key for t in ['penthouse','skyline']):
    # Căn phòng cao tầng nhìn ra thành phố, đổi góc theo cảnh.
    for x in range(-60,W,100):
        building(x,390,75,random.randrange(65,215),1)
    d.rectangle((0,0,W,38),fill='#303c4a')
    d.polygon([(0,400),(W,400),(W,H),(0,H)],fill='#46505a')
    for x in range(-1000,2200,100):
        d.line((640,395,x,H),fill='#59616a',width=2)
    for y in (440,490,560,650):
        d.line((0,y,W,y),fill='#535e68',width=2)
    for x in range(0,W+1,240):
        d.rectangle((x-6,35,x+6,408),fill='#273644')
        d.line((x+7,36,x+7,404),fill='#81909a',width=2)
    d.rectangle((0,396,W,410),fill='#34434d')
    if index%2:
        d.polygon([(0,505),(245,465),(335,510),(45,570)],fill='#725d50',outline='#463e3c',width=3)
        d.line((45,560,45,675),fill='#443c38',width=12)
        d.line((290,520,290,615),fill='#443c38',width=9)
    else:
        d.rectangle((1030,445,1240,550),fill='#5b6975',outline='#38444f',width=4)
        d.line((1040,548,1030,625),fill='#303c47',width=8)
elif any(t in key for t in ['cyber','neon']) and 'cafe' not in key:
    for side in (-1,1):
        for i in range(7,0,-1):
            x=550-i*78 if side<0 else 710+i*53
            building(x,ground+20+i*20,60+i*5,110+i*30,side)
    for side in (-1,1):
        for i in range(4):
            x=75+i*90 if side<0 else 925+i*85
            y=245+((i+index)%3)*29
            col=random.choice(['#42b6bf','#b95894','#ac7965','#548ed0'])
            d.rounded_rectangle((x,y,x+12,y+90),4,fill=col)
            d.line((x+17,y+8,x+17,y+70),fill=col,width=3)
            for k in range(5):
                yy=475+k*30+random.randrange(-8,8)
                d.line((x-15-k*4,yy,x+20+k*4,yy),fill=col,width=2)
elif 'clocktower' in key:
    for x in range(0,W,105):
        building(x,390,82,random.randrange(70,160),1)
    cx=640
    d.polygon([(cx-90,420),(cx-72,205),(cx+72,205),(cx+90,420)],fill='#65717b',outline='#303e4d',width=4)
    d.rectangle((cx-77,170,cx+77,250),fill='#596572',outline='#33414e',width=5)
    d.polygon([(cx-90,172),(cx,85),(cx+90,172)],fill='#394958',outline='#263747',width=4)
    d.ellipse((cx-48,174,cx+48,270),fill='#d1bd8c',outline='#3b4650',width=5)
    for j in range(12):
        a=j*math.pi/6
        d.line((cx+35*math.sin(a),222-35*math.cos(a),cx+41*math.sin(a),222-41*math.cos(a)),fill='#5e5546',width=3)
    d.line((cx,222,cx-19,204),fill='#4a4944',width=4)
    d.line((cx,222,cx+23,204),fill='#4a4944',width=3)
    for y in (287,330,374):
        d.rectangle((cx-25,y,cx+25,y+23),fill='#b09770',outline='#45505a',width=3)
    for y in range(450,H,13):
        x=random.randrange(W)
        d.line((x,y,x+random.randrange(15,85),y),fill='#465a69',width=2)
elif any(t in key for t in ['lighthouse','hai_dang','coastal']):
    d.polygon([(0,460),(300,410),(570,450),(760,510),(0,570)],fill='#374554')
    cx=380+index*12; base=470
    d.polygon([(cx-32,base),(cx-20,base-175),(cx+20,base-175),(cx+32,base)],fill='#a99b8c',outline='#485365')
    for y in range(base-145,base-15,42):
        d.polygon([(cx-25,y),(cx+25,y-4),(cx+26,y+13),(cx-26,y+17)],fill='#985e53')
    d.rectangle((cx-25,base-201,cx+25,base-175),fill='#e3b879',outline='#504850',width=3)
    d.polygon([(cx-31,base-201),(cx,base-224),(cx+31,base-201)],fill='#414856')
    for i in range(45):
        y=random.randrange(455,H); x=random.randrange(W)
        d.line((x,y,x+random.randrange(12,80),y),fill='#668092',width=2)
elif any(t in key for t in ['railway','train','tau','ga_tau']):
    for x in (370,500,790,920):
        d.line((vp[0],vp[1],x,H),fill='#a0a3a0',width=5)
    for y in range(410,720,15):
        t=(y-ground)/(H-ground)
        d.line((vp[0]-260*t,y,vp[0]+280*t,y),fill='#4c4b4d',width=5)
    for i in range(4): building(30+i*95,420+i*10,85,65+i*15,-1)
    d.rounded_rectangle((690,365,920,445),12,fill='#557a86',outline='#263a4c',width=4)
    for x in range(705,900,25): d.rectangle((x,378,x+16,397),fill='#d3b483')
elif any(t in key for t in ['bamboo','temple','lantern','river','lake','village']):
    for i in range(70):
        x=random.randrange(0,250) if i%2 else random.randrange(1040,W)
        y=random.randrange(310,510)
        d.line((x,y,x+random.randrange(-15,15),y-random.randrange(25,115)),fill='#36544d' if night else '#55735c',width=4)
    cx=390+index*20
    d.rectangle((cx-75,330,cx+75,431),fill='#7c6557')
    for y,w in [(330,95),(306,72),(284,46)]:
        d.polygon([(cx-w,y),(cx,y-23),(cx+w,y),(cx+w-7,y+7),(cx-w+7,y+7)],fill='#41434a',outline='#b29a76')
    for x in range(cx-53,cx+55,22): d.rectangle((x,356,x+12,396),fill='#b98d61')
    for y in range(440,H,7):
        x=random.randrange(W); d.line((x,y,x+random.randrange(8,75),y),fill=random.choice(['#455e70','#526c7a','#657a84']),width=2)
    for i in range(10):
        x=random.randrange(140,1140); y=random.randrange(430,600)
        d.ellipse((x,y,x+11,y+8),fill='#e1a560')
        d.line((x+5,y+12,x+random.randrange(2,20),y+25),fill='#a4876a',width=2)
elif any(t in key for t in ['interior','cafe','call','phone']):
    d.rectangle((0,170,W,460),fill='#465263' if night else '#9f8774')
    for x in range(35,W,185):
        d.rectangle((x,215,x+132,395),fill='#263a51',outline='#9f8a76',width=7)
        d.line((x+66,215,x+66,395),fill='#9f8a76',width=5)
        d.line((x,307,x+132,307),fill='#9f8a76',width=4)
        d.ellipse((x+36,165,x+95,183),fill='#d6a76e')
    for x in (90,350,940,1190):
        d.ellipse((x-75,480,x+75,510),fill='#8f7461',outline='#4a4141',width=3)
        d.line((x,505,x,620),fill='#51464a',width=10)
else:
    for side in (-1,1):
        for i in range(7,0,-1):
            x=(560-i*77 if side<0 else 720+i*51)
            building(x,ground+22+i*17,55+i*7,72+i*32,side)
    if any(t in key for t in ['clock','banh_rang']): clocktower(640,420)
    elif any(t in key for t in ['penthouse','skyline','observatory']):
        building(575,405,120,210,1)
        if 'observ' in key:
            d.pieslice((582,148,686,230),180,360,fill='#7c8290')
    for x in range(50,W,65):
        if x%3:
            y=ground+35+random.randrange(35,95)
            d.line((x,y,x,y-70),fill='#4c4b46',width=5)
            d.ellipse((x-22,y-85,x+22,y-45),fill='#425d58' if night else '#557459')
# Ánh sáng tiền cảnh và hạt mịn.
for i in range(18000):
    x=random.randrange(W); y=random.randrange(H)
    c=im.getpixel((x,y)); delta=random.choice([-5,-3,3,5])
    d.point((x,y),fill=tuple(max(0,min(255,v+delta)) for v in c))
im.save(dest/'background.png')
overlay=Image.new('RGBA',(W,H)); o=ImageDraw.Draw(overlay)
rain=any(t in (key+' '+details) for t in ['rain','mua','neon','midnight','night','clock','call'])
if rain:
    for i in range(240):
        x=random.randrange(W); y=random.randrange(H); ln=random.randrange(8,29)
        o.line((x,y,x-5,y+ln),fill=(177,206,228,random.randrange(40,110)),width=1)
elif 'school' in key:
    for i in range(95):
        x=random.randrange(W); y=random.randrange(H); r=random.randrange(2,6)
        o.ellipse((x,y,x+r*2,y+r),fill=(235,93,68,random.randrange(100,210)))
else:
    for i in range(110):
        x=random.randrange(W); y=random.randrange(H); r=random.choice([1,1,2])
        o.ellipse((x,y,x+r,y+r),fill=(247,214,161,random.randrange(35,110)))
overlay.save(dest/'atmosphere.png')
(dest/'effect.txt').write_text('rain' if rain else 'dust')

# Đạo cụ riêng theo cảnh, nền trong suốt.
props=set(sys.argv[4].split(',')) if len(sys.argv)>4 else set()
prop=Image.new('RGBA',(400,260)); q=ImageDraw.Draw(prop)
kind=''
if 'paper_plane' in props:
    kind='paper_plane'
    q.polygon([(28,121),(369,49),(245,206),(191,151)],fill='#f5e1b6',outline='#745d50',width=4)
    q.polygon([(28,121),(191,151),(369,49)],fill='#fff1cd',outline='#745d50',width=3)
    q.polygon([(191,151),(245,206),(226,149),(369,49)],fill='#bfa17f',outline='#745d50',width=3)
elif 'briefcase' in props:
    kind='briefcase'
    q.rounded_rectangle((143,45,257,100),13,outline='#5b4538',width=9)
    q.rounded_rectangle((89,85,311,199),12,fill='#72564a',outline='#483e39',width=5)
    q.line((95,132,305,132),fill='#4e3e38',width=4)
    q.rounded_rectangle((189,122,211,143),3,fill='#c6a36c')
elif 'hologram' in props:
    kind='hologram'
    for r in (65,78):
        q.ellipse((200-r,130-r,200+r,130+r),outline=(73,205,231,210),width=4)
    for j in range(12):
        a=j*math.pi/6
        q.line((200+52*math.cos(a),130+52*math.sin(a),200+72*math.cos(a),130+72*math.sin(a)),fill=(177,105,222,210),width=3)
elif 'gears' in props:
    kind='gear'
    pts=[]
    for j in range(64):
        a=j*math.pi/32; r=82 if j%4 in (0,1) else 68
        pts.append((200+r*math.cos(a),130+r*math.sin(a)))
    q.polygon(pts,fill='#a9814d',outline='#624c35',width=3)
    q.ellipse((148,78,252,182),fill=(0,0,0,0),outline='#785737',width=5)
    for j in range(6):
        a=j*math.pi/3
        q.line((200,130,200+49*math.cos(a),130+49*math.sin(a)),fill='#ac854f',width=9)
    q.ellipse((187,117,213,143),fill='#a9814d')
elif props & {'notebook','letter','ticket'}:
    kind='notebook'
    q.rounded_rectangle((83,42,302,215),12,fill='#6e4546',outline='#49383b',width=4)
    q.polygon([(92,53),(281,42),(298,191),(105,207)],fill='#ead5ae',outline='#a38465',width=3)
    q.line((108,58,120,199),fill='#af6557',width=3)
    for y in range(80,185,17): q.line((130,y,268,y-9),fill='#b6a587',width=2)
elif props & {'station_clock','pocket_watch'}:
    kind='clock'
    q.ellipse((112,35,282,205),fill='#c99d60',outline='#544539',width=5)
    q.ellipse((124,47,270,193),fill='#eee0bd',outline='#80684e',width=3)
    for i in range(12):
        a=i*math.pi/6
        q.line((197+57*math.sin(a),120-57*math.cos(a),197+66*math.sin(a),120-66*math.cos(a)),fill='#635245',width=4)
    q.line((197,120,170,88),fill='#53443a',width=5)
    q.line((197,120,233,97),fill='#53443a',width=4)
elif 'coffee_cup' in props:
    kind='coffee_cup'
    q.ellipse((102,180,294,215),fill='#a78f78',outline='#67564c',width=4)
    q.ellipse((231,91,292,155),fill='#e6cfac',outline='#766253',width=5)
    q.ellipse((245,104,278,141),fill=(0,0,0,0))
    q.rounded_rectangle((119,83,248,190),22,fill='#e3c8a1',outline='#756153',width=4)
    q.ellipse((119,72,248,103),fill='#f1d7b2',outline='#756153',width=4)
    q.ellipse((129,78,238,97),fill='#614536')
    for x in (160,188,212):
        q.arc((x-10,32,x+10,72),70,270,fill=(238,215,188,150),width=3)
elif props & {'lantern','lotus_lantern'}:
    kind='lantern'
    q.line((200,22,200,55),fill='#73523d',width=4)
    q.ellipse((138,53,262,188),fill='#d9914d',outline='#825639',width=4)
    for x in (160,180,200,220,240):
        q.arc((x-18,55,x+18,185),70,290,fill='#b97542',width=2)
    q.rectangle((170,49,230,59),fill='#72513a')
    q.rectangle((170,181,230,191),fill='#72513a')
    q.line((200,191,200,225),fill='#bd7542',width=4)
elif 'drone' in props:
    kind='drone'
    q.rounded_rectangle((135,104,265,158),16,fill='#516778',outline='#263b4b',width=4)
    for x in (103,297):
        q.line((200,125,x,92),fill='#354c5e',width=9)
        q.ellipse((x-40,85,x+40,92),fill='#87bac5')
    q.ellipse((177,126,223,165),fill='#273746',outline='#8daab5',width=3)
    q.ellipse((189,137,211,159),fill='#66c8dd')
elif 'umbrella' in props:
    kind='umbrella'
    q.arc((193,118,224,222),0,180,fill='#735a48',width=5)
    q.line((194,121,194,200),fill='#735a48',width=5)
    q.pieslice((86,38,314,201),180,360,fill='#517b96',outline='#344c60',width=4)
    for x in (120,160,240,280):
        q.line((200,40,x,120),fill='#7ca3b5',width=2)
elif 'compass' in props:
    kind='compass'
    q.ellipse((115,38,285,208),fill='#c69a60',outline='#584737',width=5)
    q.ellipse((127,50,273,196),fill='#e4d4ae',outline='#80684e',width=3)
    q.polygon([(200,62),(216,125),(199,181),(185,120)],fill='#a95347',outline='#654a3d')
elif 'key' in props:
    kind='key'
    q.ellipse((105,68,168,131),fill='#b58c51',outline='#685039',width=4)
    q.ellipse((120,83,153,116),fill=(0,0,0,0))
    q.line((158,113,268,165),fill='#b58c51',width=15)
    q.line((248,155,238,175,255,184),fill='#b58c51',width=10)
elif 'vintage_train' in props:
    kind='train'
    q.rounded_rectangle((18,70,380,172),12,fill='#536d70',outline='#35494e',width=4)
    q.rectangle((25,147,375,162),fill='#b08755')
    for x in range(40,355,42):
        q.rounded_rectangle((x,84,x+29,126),4,fill='#dfbd86',outline='#425558',width=3)
    for x in (65,105,290,335): q.ellipse((x-13,159,x+13,185),fill='#34434b')
prop.save(dest/'prop.png')
(dest/'prop.txt').write_text(kind)
