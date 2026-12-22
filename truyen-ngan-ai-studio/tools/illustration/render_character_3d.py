"""Dựng nhân vật 3D cách điệu, chiếu thành tranh trong suốt cho video."""
from PIL import Image, ImageDraw
from pathlib import Path
import math, sys

out=Path(sys.argv[1]); out.mkdir(parents=True,exist_ok=True)
L=(-.42,-.66,.78)
ln=math.sqrt(sum(v*v for v in L)); L=tuple(v/ln for v in L)

def portrait(name,shirt,hair,mood):
    faces=[]
    yaw={"male":-.12,"female":.13,"old":-.08,"child":.08,"young":.15}[name]
    co,si=math.cos(yaw),math.sin(yaw)
    def rotate(p):
        x,y,z=p
        return (co*x+si*z,y,-si*x+co*z)
    def surface(point,normal,nu,nv,color):
        for j in range(nv):
            for i in range(nu):
                uv=[(i/nu,j/nv),((i+1)/nu,j/nv),((i+1)/nu,(j+1)/nv),(i/nu,(j+1)/nv)]
                pts=[rotate((point(u,v)[0]-225, point(u,v)[1], point(u,v)[2])) for u,v in uv]
                n=rotate(normal((i+.5)/nu,(j+.5)/nv))
                length=math.sqrt(sum(q*q for q in n)) or 1
                n=tuple(q/length for q in n)
                diffuse=max(0,sum(a*b for a,b in zip(n,L)))
                rim=max(0,1-abs(n[2]))*.09
                brightness=.62+.44*diffuse+rim
                col=tuple(max(0,min(255,int(c*brightness+8*diffuse))) for c in color)
                faces.append((sum(p[2] for p in pts)/4,[(225+p[0],p[1]) for p in pts],col))
    def ell(x,y,z,rx,ry,rz,color,angle=0):
        ca,sa=math.cos(angle),math.sin(angle)
        def unit(u,v):
            t=math.pi*v; p=2*math.pi*u
            return (math.sin(t)*math.cos(p),-math.cos(t),math.sin(t)*math.sin(p))
        def point(u,v):
            a,b,c=unit(u,v); xx=a*rx; yy=b*ry
            return (x+ca*xx-sa*yy,y+sa*xx+ca*yy,z+c*rz)
        def normal(u,v):
            a,b,c=unit(u,v); xx=a/rx; yy=b/ry
            return (ca*xx-sa*yy,sa*xx+ca*yy,c/rz)
        surface(point,normal,36,24,color)
    def limb(a,b,r,depth,color):
        x,y,z=a; X,Y,Z=b
        angle=math.atan2(-(X-x),Y-y)
        ell((x+X)/2,(y+Y)/2,(z+Z)/2,r,math.hypot(X-x,Y-y)/2+r*.55,depth,color,angle)
    skin=(224,166,125) if name!="old" else (199,150,111)
    dark=(44,51,66)
    ell(189,557,-3,35,99,30,dark)
    ell(261,557,-3,35,99,30,dark)
    ell(184,656,12,41,19,38,(45,43,48))
    ell(267,656,12,41,19,38,(45,43,48))
    limb((151,280,0),(113,410,7),30,28,shirt)
    ell(109,438,12,19,31,18,skin,-.15)
    if mood=="warm":
        limb((295,280,0),(338,366,5),29,27,shirt)
        limb((338,366,5),(272,329,35),25,24,shirt)
        ell(262,323,42,22,16,15,skin,-.5)
    elif mood=="tense":
        limb((295,280,0),(330,377,6),29,27,shirt)
        limb((330,377,6),(280,401,35),25,24,shirt)
        ell(263,407,40,23,16,16,skin,.2)
    else:
        limb((295,280,0),(336,410,7),30,28,shirt)
        ell(340,438,12,19,31,18,skin,.15)
    profile=[(250,38,27),(274,84,39),(310,88,45),(385,70,43),(455,77,43),(505,82,39)]
    def radius(v):
        yy=250+255*v
        for k in range(len(profile)-1):
            a,b=profile[k],profile[k+1]
            if yy<=b[0]:
                t=(yy-a[0])/(b[0]-a[0])
                return yy,a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])
        return yy,82,39
    def torso(u,v):
        yy,rx,rz=radius(v); angle=2*math.pi*u
        return (225+rx*math.cos(angle),yy,rz*math.sin(angle))
    def torso_n(u,v):
        angle=2*math.pi*u
        return (math.cos(angle),0,math.sin(angle)*1.7)
    surface(torso,torso_n,48,32,shirt)
    ell(225,244,0,31,43,29,skin)
    if name=="female":
        ell(225,179,-34,101,153,51,hair)
    headscale=1.12 if name=="child" else 1
    ell(225,157,-13,89*headscale,102*headscale,70,hair)
    ell(225,166,3,78*headscale,91*headscale,65,skin)
    ell(146,167,0,14,25,17,skin)
    ell(304,167,0,14,25,17,skin)
    # Tóc nổi khối, mái lệch và các lọn tóc.
    ell(222,93,-1,85,42,63,hair,-.09)
    for i in range(6):
        ell(160+i*23,110-i*2,30,20,32,18,hair,-.52)
    if name=="female":
        ell(148,186,0,17,91,25,hair,-.12)
        ell(300,190,0,17,95,25,hair,.12)
    for x in (192,258):
        ell(x,164,58,19,10,9,(240,223,196))
        ell(x,164,67,8,10,6,(61,49,43))
        ell(x-3,160,72,3,3,3,(255,240,206))
        tilt=(-.18 if x==192 else .18) if mood=="tense" else 0
        ell(x,147,58,22,4,6,hair,tilt)
    ell(225,184,65,10,16,11,skin)
    ell(225,213,59,17,6 if mood=="tense" else 3.5,5,(140,76,68))
    # Cổ áo và nút áo.
    ell(199,268,31,15,29,12,tuple(min(255,c+28) for c in shirt),-.55)
    ell(251,268,31,15,29,12,tuple(min(255,c+28) for c in shirt),.55)
    for y in (318,351,384,417):
        ell(225,y,48,4,4,4,(213,194,157))
    im=Image.new("RGBA",(900,1400))
    d=ImageDraw.Draw(im)
    d.ellipse((130,1290,770,1380),fill=(18,26,38,65))
    for _,pts,col in sorted(faces,key=lambda f:f[0]):
        d.polygon([(int(x*2),int(y*2)) for x,y in pts],fill=col+(255,))
    detail=Image.new("RGBA",im.size)
    pen=ImageDraw.Draw(detail)
    def line(points,col,width=2):
        pen.line([(int(x*2),int(y*2)) for x,y in points],fill=col,width=width*2,joint="curve")
    cx=225+si*40
    line([(cx,294),(cx+1,370),(cx+2,484)],(35,43,55,115),2)
    for side in (-1,1):
        line([(cx+side*54,284),(cx+side*62,305),(cx+side*60,348)],(235,216,185,75),2)
        line([(cx+side*20,339),(cx+side*49,339),(cx+side*48,356)],(235,216,185,85),1)
    # Nét sáng trên tóc theo khối đầu.
    for k in range(5):
        x=155+k*23+si*35
        line([(x,98),(x+8,83),(x+20,78)],(190,159,137,58),1)
    im=Image.alpha_composite(im,detail)
    im.resize((450,700),Image.Resampling.LANCZOS).save(out/(name+"-"+mood+".png"))

if not (out/"complete-3d-v4.txt").exists():
    for name,shirt,hair in [
        ("male",(61,112,136),(42,38,42)),("female",(151,86,86),(48,35,39)),
        ("old",(102,115,97),(163,162,151)),("child",(176,130,60),(60,44,38)),
        ("young",(69,110,94),(38,35,39))]:
        for mood in ("warm","tense","neutral"): portrait(name,shirt,hair,mood)
    (out/"complete-3d-v4.txt").write_text("3D portrait v1",encoding="utf8")
