"""Nhân vật manga màu, nét mực và đổ bóng phẳng trên nền trong suốt."""
from pathlib import Path
from PIL import Image, ImageDraw
import sys

out=Path(sys.argv[1]); out.mkdir(parents=True,exist_ok=True)
INK='#343044'
PAL={
 'female':('#b96477','#49354b','#eeb894'),
 'male':('#507fa5','#343044','#dca37e'),
 'young':('#568c78','#333448','#e6af88'),
 'old':('#787e93','#a6a7b5','#d6a17f'),
 'child':('#d89b48','#49374a','#edb98c')
}

def draw_character(name,mood):
    shirt,hair,skin=PAL[name]
    im=Image.new('RGBA',(900,1400))
    d=ImageDraw.Draw(im)
    def poly(pts,col,outline=INK):
        pts=[(int(x*2),int(y*2)) for x,y in pts]
        d.polygon(pts,fill=col,outline=outline,width=5)
    def ellipse(box,col,outline=None,w=2):
        d.ellipse(tuple(int(v*2) for v in box),fill=col,outline=outline,width=w*2)
    def line(pts,col=INK,w=3):
        d.line([(int(x*2),int(y*2)) for x,y in pts],fill=col,width=w*2,joint='curve')
    def arc(box,a,b,col,w=3):
        d.arc(tuple(int(v*2) for v in box),a,b,fill=col,width=w*2)
    ellipse((98,648,351,684),(31,33,48,65))
    # Quần và giày, mảng bóng màu phẳng.
    poly([(150,470),(225,473),(211,644),(157,644)],'#414b69')
    poly([(223,473),(294,470),(300,644),(239,644)],'#505b79')
    poly([(187,485),(222,483),(208,638),(190,638)],'#343e59',None)
    poly([(267,483),(294,480),(299,638),(279,638)],'#3e4862',None)
    poly([(155,628),(210,628),(215,656),(204,666),(137,666),(137,651)],'#34364b')
    poly([(239,628),(293,628),(315,652),(315,667),(243,667)],'#38394e')
    line([(143,660),(205,660)],'#818195',2)
    line([(245,660),(310,660)],'#818195',2)
    # Tay, áo và cổ.
    poly([(153,257),(115,278),(88,422),(121,441),(166,331)],shirt)
    poly([(292,257),(329,278),(362,422),(330,441),(284,331)],shirt)
    ellipse((85,415,123,468),skin,INK)
    ellipse((326,415,364,468),skin,INK)
    poly([(147,257),(188,241),(260,241),(305,258),(318,400),(302,506),(149,506),(133,400)],shirt)
    poly([(276,258),(305,259),(318,400),(302,506),(259,506),(281,401)],'#555772',None)
    poly([(191,208),(256,208),(263,261),(225,289),(187,262)],skin)
    poly([(185,254),(224,286),(200,310),(171,270)],'#eee0ca')
    poly([(262,254),(224,286),(249,310),(277,270)],'#eee0ca')
    line([(225,289),(225,491)],INK,2)
    for y in (325,365,405,445): ellipse((221,y,228,y+7),'#f6dbad',INK,1)
    line([(151,328),(146,379),(153,394)],'#d7c4b5',2)
    line([(251,338),(281,338),(278,355)],INK,2)
    # Tóc sau và khuôn mặt.
    if name=='female':
        poly([(139,123),(130,213),(119,301),(154,330),(192,262),(269,261),(309,324),(329,285),(311,120)],hair)
    ellipse((126,55,323,258),hair,INK,4)
    ellipse((141,99,307,253),skin,INK,3)
    ellipse((132,157,155,199),skin,INK,2)
    ellipse((296,157,318,199),skin,INK,2)
    poly([(285,119),(307,147),(302,206),(281,236),(269,243),(286,210)],'#cb8d78',None)
    # Mái tóc phân mảng và nét sáng.
    poly([(130,147),(132,104),(154,74),(192,55),(249,59),(293,81),(317,125),
          (286,118),(260,99),(247,118),(222,103),(196,124),(177,111),(151,149)],hair)
    poly([(151,96),(186,72),(229,67),(207,79),(172,93)],'#78647c',None)
    line([(248,74),(270,84),(290,104)],'#847087',3)
    if name=='female':
        poly([(138,129),(153,143),(153,231),(163,268),(139,246),(130,184)],hair)
        poly([(299,123),(313,135),(317,210),(298,256),(292,227)],hair)
    # Mắt anime có tròng, phản quang và viền mí.
    for x in (179,268):
        ellipse((x-19,151,x+19,181),'#f8e8da',INK,2)
        ellipse((x-10,151,x+10,182),'#596785',INK,2)
        ellipse((x-5,155,x+5,175),INK)
        ellipse((x-7,155,x-1,162),'#fff2da')
        ellipse((x+3,172,x+7,176),'#c9d8df')
        arc((x-21,146,x+21,176),185,350,INK,4)
    if mood=='tense':
        line([(158,143),(193,150)],INK,4); line([(251,150),(286,141)],INK,4)
    else:
        line([(158,141),(178,136),(195,140)],INK,3)
        line([(250,140),(268,136),(286,141)],INK,3)
    line([(223,172),(217,193),(226,195)],'#a97065',2)
    ellipse((156,187,179,193),(207,123,114,115))
    ellipse((269,187,292,193),(207,123,114,115))
    if mood=='warm': arc((208,195,242,220),12,168,'#854b53',3)
    elif mood=='tense': line([(209,212),(222,207),(239,212)],'#854b53',3)
    else: line([(210,210),(239,210)],'#854b53',3)
    if name=='old':
        for x in (158,248):
            ellipse((x,150,x+42,183),(0,0,0,0),INK,2)
        line([(200,163),(248,163)],INK,2)
        line([(162,190),(181,195)],'#a97065',2)
        line([(266,195),(286,190)],'#a97065',2)
    im.resize((450,700),Image.Resampling.LANCZOS).save(out/(name+'-'+mood+'.png'))

for name in PAL:
    for mood in ('warm','tense','neutral'): draw_character(name,mood)
(out/'complete-manga-v1.txt').write_text('Manga color v1',encoding='utf-8')
