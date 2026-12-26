"""Reference-derived layered combat studies. Local rendering; no remote generation.
Requires Python 3, numpy, Pillow, OpenCV and ffmpeg.
The supplied reference illustrations are inputs, not independently authored assets.
"""
from pathlib import Path
import math, json, subprocess, wave, shutil
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT=Path(__file__).resolve().parent
OUT=ROOT/'output'; OUT.mkdir(exist_ok=True)
ASSETS=ROOT/'layers'; ASSETS.mkdir(exist_ok=True)
FPS=30; DURATION=5; COUNT=FPS*DURATION
PI=math.pi

def clamp(x,a=0.,b=1.): return max(a,min(b,x))
def ease(x): x=clamp(x);return x*x*(3-2*x)
def mix(a,b,t): return a+(b-a)*t
def seq(t,values):
    if t<=values[0][0]:return values[0][1]
    for (a,v),(b,w) in zip(values,values[1:]):
        if t<=b:return mix(v,w,ease((t-a)/(b-a)))
    return values[-1][1]
def vec(a,l=1):return np.array([math.cos(a)*l,math.sin(a)*l],float)
def rot(p,a):
    c,s=math.cos(a),math.sin(a);x,y=p
    return np.array([c*x-s*y,s*x+c*y])
def point(p):return tuple(map(float,p))
def ip(p):return tuple(int(round(x)) for x in p)
def poly_mask(size,points,blur=0):
    m=Image.new('L',size);ImageDraw.Draw(m).polygon(points,fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m

def strip_poly(a,b,wa,wb):
    a=np.array(a,float);b=np.array(b,float);v=b-a;n=np.array([-v[1],v[0]])/np.linalg.norm(v)
    return [point(a+n*wa),point(b+n*wb),point(b-n*wb),point(a-n*wa)]

class Part:
    def __init__(self,img,a,b,points,name,pixel=False,soft=False):
        self.pixel=pixel;self.name=name
        mask=poly_mask(img.size,points,.55 if soft and not pixel else 0)
        box=mask.getbbox(); assert box, name
        raw=np.array(img.crop(box).convert('RGBA'));raw[:,:,3]=np.array(mask.crop(box))
        self.raw=raw;self.a=np.array(a,float)-np.array(box[:2]);self.b=np.array(b,float)-np.array(box[:2])
        self.v=self.b-self.a;self.L=np.linalg.norm(self.v)
        self.u=self.v/self.L;self.n=np.array([-self.u[1],self.u[0]])
        Image.fromarray(raw).save(ASSETS/(name+'.png'))
    def draw(self,canvas,a,b,width=1.,alpha=1.,tint=None):
        a=np.array(a,float);b=np.array(b,float);v=b-a;ln=np.linalg.norm(v)
        if ln<.1:return
        u=v/ln;n=np.array([-u[1],u[0]])
        A=np.outer(u,self.u)*(ln/self.L)+np.outer(n,self.n)*width
        off=a-A@self.a
        h,w=self.raw.shape[:2]
        corners=np.array([[0,0],[w,0],[0,h],[w,h]],float)@A.T+off
        lo=np.floor(corners.min(0)-2).astype(int);hi=np.ceil(corners.max(0)+2).astype(int)
        if hi[0]<0 or hi[1]<0 or lo[0]>=canvas.width or lo[1]>=canvas.height:return
        mat=np.concatenate([A,(off-lo).reshape(2,1)],axis=1)
        rw,rh=map(int,hi-lo)
        layer=cv2.warpAffine(self.raw,mat,(rw,rh),flags=cv2.INTER_NEAREST if self.pixel else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
        if alpha<1:layer[:,:,3]=(layer[:,:,3].astype(float)*alpha).astype('uint8')
        if tint is not None:
            color,p=tint;layer[:,:,:3]=(layer[:,:,:3].astype(float)*(1-p)+np.array(color)*p).clip(0,255).astype('uint8')
        patch=Image.fromarray(layer)
        canvas.alpha_composite(patch,dest=tuple(map(int,lo)))

def make_part(img,a,b,width,name,pixel=False,pts=None):
    if pts is None:pts=strip_poly(a,b,width,width*.85)
    return Part(img,a,b,pts,name,pixel,True)


def clean_source(im,style):
    ar=np.array(im);h,w=ar.shape[:2];mask=np.zeros((h,w),np.uint8)
    if style=='a':
        hsv=cv2.cvtColor(ar,cv2.COLOR_RGB2HSV)
        m=((hsv[:,:,0]>123)&(hsv[:,:,0]<178)&(hsv[:,:,1]>30)).astype('uint8')*255
        region=np.zeros_like(m);region[190:333,311:672]=255
        mask=cv2.bitwise_and(m,region);mask=cv2.dilate(mask,np.ones((5,5),np.uint8))
        cv2.polylines(mask,[np.array([(321,200),(333,226),(380,253),(447,280),(523,301),(601,312),(642,305)],np.int32)],False,255,12)
    else:
        hsv=cv2.cvtColor(ar,cv2.COLOR_RGB2HSV)
        m=((hsv[:,:,0]>125)&(hsv[:,:,0]<169)&(hsv[:,:,1]>35)).astype('uint8')*255
        mask[310:390,300:369]=m[310:390,300:369]
        mask=cv2.dilate(mask,np.ones((3,3),np.uint8))
    return Image.fromarray(cv2.inpaint(ar,mask,4,cv2.INPAINT_TELEA))


def quilt_floor(image,w,h):
    """Overlapping native texture patches, joined along low-error seams."""
    rng=np.random.default_rng(711)
    pool=[]
    for box in [(421,299,591,432),(492,279,614,392),(205,282,278,360)]:
        ar=np.array(image.crop(box))
        hsv=cv2.cvtColor(ar,cv2.COLOR_RGB2HSV)
        m=((hsv[:,:,0]>120)&(hsv[:,:,0]<175)&(hsv[:,:,1]>25)).astype('uint8')*255
        m=cv2.dilate(m,np.ones((5,5),np.uint8))
        ar=cv2.inpaint(ar,m,3,cv2.INPAINT_TELEA)
        pool.append(ar)
    tile=60;over=16;step=tile-over
    result=np.zeros((h+tile,w+tile,3),np.uint8)
    def seam(cost):
        H,W=cost.shape;d=cost.copy();parents=np.zeros((H,W),np.int16)
        for yy in range(1,H):
            prev=np.pad(d[yy-1],(1,1),constant_values=1e15)
            choices=np.stack([prev[:-2],prev[1:-1],prev[2:]],axis=0)
            k=np.argmin(choices,axis=0);d[yy]+=np.min(choices,axis=0);parents[yy]=np.arange(W)+k-1
        xx=int(np.argmin(d[-1]));path=np.empty(H,int);path[-1]=xx
        for yy in range(H-1,0,-1):xx=int(parents[yy,xx]);path[yy-1]=xx
        return path
    for y in range(0,h,step):
        for x in range(0,w,step):
            old=result[y:y+tile,x:x+tile];candidates=[]
            for k in range(13):
                src=pool[int(rng.integers(len(pool)))];sh,sw=src.shape[:2]
                sy=int(rng.integers(sh-tile+1));sx=int(rng.integers(sw-tile+1));part=src[sy:sy+tile,sx:sx+tile]
                err=0.
                if x:err+=np.mean((old[:,:over].astype(float)-part[:,:over])**2)
                if y:err+=np.mean((old[:over].astype(float)-part[:over])**2)
                candidates.append((err,part))
            candidates.sort(key=lambda z:z[0]);part=candidates[int(rng.integers(2 if x or y else 13))][1].copy()
            take=np.ones((tile,tile),bool)
            if x:
                err=np.mean((old[:,:over].astype(float)-part[:,:over])**2,axis=2)
                cut=seam(err)
                for yy,xx in enumerate(cut):take[yy,:xx]=False
            if y:
                err=np.mean((old[:over].astype(float)-part[:over])**2,axis=2)
                cut=seam(err.T)
                for xx,yy in enumerate(cut):take[:yy,xx]=False
            result[y:y+tile,x:x+tile]=np.where(take[:,:,None],part,old)
    return result[:h,:w].astype(float)


def make_background(im,style):
    w,h=im.size
    if style=='a':
        contour=[(313,187),(384,188),(421,206),(503,205),(579,214),(618,253),(667,265),(680,347),(658,387),(368,384),(335,375),(337,276),(318,232)]
        texture=im.crop((60,218,236,354))
    else:
        contour=[(256,163),(331,123),(380,130),(402,160),(468,168),(475,207),(526,216),(552,260),(534,304),(375,322),(367,395),(321,415),(285,394),(291,343),(280,291),(265,248),(238,205)]
        texture=im.crop((421,299,554,410))
    tex=np.array(texture).astype(np.float32)
    if style=='b':
        hsv=cv2.cvtColor(tex.astype('uint8'),cv2.COLOR_RGB2HSV)
        mm=((hsv[:,:,0]>120)&(hsv[:,:,1]>40)).astype('uint8')*255
        tex=cv2.inpaint(tex.astype('uint8'),mm,3,cv2.INPAINT_TELEA).astype(float)
    th,tw=tex.shape[:2];yy,xx=np.mgrid[:h,:w]
    if style=='a':
        # One projected native floor patch avoids repeating grid seams.
        src=np.float32([[0,0],[tw-1,0],[tw-1,th-1],[0,th-1]])
        dst=np.float32([[310,178],[685,211],[692,405],[310,366]])
        M=cv2.getPerspectiveTransform(src,dst)
        arr=cv2.warpPerspective(tex.astype('uint8'),M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(float)
        light=np.exp(-((xx-491)**2/(180**2)+(yy-275)**2/(155**2)))
        arr=arr*np.array([1.20,1.08,.91])+light[:,:,None]*np.array([42.,26.,7.])
    else:
        arr=quilt_floor(im,w,h)*np.array([.96,.99,1.01])
    fill=Image.fromarray(arr.clip(0,255).astype('uint8'))
    mask=poly_mask(im.size,contour,5)
    bg=Image.composite(fill,im,mask)
    if style=='a':
        # The reference grate, its rust and lighting are retained below the old feet.
        ymask=np.clip((yy-347)/14,0,1)*np.clip((434-yy)/10,0,1)
        xmask=np.clip((xx-337)/8,0,1)*np.clip((664-xx)/8,0,1)
        mask2=Image.fromarray(np.uint8(ymask*xmask*255))
        bg=Image.composite(im,bg,mask2)
    else:
        mask2=poly_mask(im.size,[(352,441),(612,441),(612,505),(352,505)],6)
        bg=Image.composite(fill,bg,mask2)
    bg.save(ASSETS/('background_'+style+'.png'))
    return bg


def load_rig(im,style,enemy=False):
    px=style=='b';role='enemy' if enemy else 'player';prefix=style+'_'+role+'_'
    parts={}
    def P(key,a,b,wd,pts=None):parts[key]=make_part(im,a,b,wd,prefix+key,px,pts)
    if style=='a' and not enemy:
        P('torso',(478,249),(461,282),21,[(464,241),(482,241),(505,251),(504,268),(479,279),(462,289),(438,276),(448,253)])
        P('head',(479,245),(480,227),12,[(466,227),(476,222),(485,223),(493,231),(491,241),(485,249),(472,252),(463,244),(464,233)])
        P('cape',(450,280),(438,322),18,[(431,279),(463,284),(464,314),(453,333),(438,334),(422,326),(411,331),(409,308),(416,289)])
        P('upperarm',(449,237),(420,225),7)
        P('forearm',(417,225),(390,216),6)
        P('thigh',(455,304),(461,322),8)
        P('shin',(461,321),(471,337),6)
        P('boot',(471,337),(486,342),5)
        P('hand',(389,216),(381,214),4)
    elif style=='a':
        P('torso',(548,247),(550,285),20,[(536,239),(555,237),(569,248),(571,270),(561,290),(547,300),(530,287),(525,263),(528,249)])
        P('head',(549,239),(551,217),12,[(541,216),(553,211),(560,214),(566,223),(565,231),(556,242),(546,245),(536,238),(538,226)])
        P('cape',(552,276),(563,310),15,[(536,269),(568,273),(571,293),(582,315),(565,322),(548,315),(535,307)])
        P('upperarm',(535,246),(520,253),7)
        P('forearm',(520,255),(507,273),7)
        P('thigh',(561,291),(571,318),7)
        P('shin',(572,316),(581,339),5)
        P('boot',(581,338),(574,350),5)
        P('hand',(509,270),(504,277),5)
    elif not enemy:
        P('torso',(343,340),(338,365),9,[(334,331),(344,333),(351,342),(348,355),(342,369),(331,367),(326,349)])
        P('head',(343,333),(346,324),7,[(335,321),(343,320),(348,322),(353,323),(356,331),(350,338),(340,336),(333,329)])
        P('cape',(491,231),(468,243),15,[(482,223),(496,223),(503,228),(510,232),(510,238),(500,244),(488,252),(472,251),(453,246),(453,235),(467,230)])
        P('upperarm',(350,340),(350,351),3)
        P('forearm',(350,352),(350,365),3)
        P('thigh',(338,364),(331,380),5)
        P('shin',(330,377),(328,391),4)
        P('boot',(328,390),(323,395),4)
        P('hand',(350,364),(350,369),3)
    else:
        P('torso',(362,153),(365,182),15,[(351,141),(361,140),(372,149),(379,164),(377,182),(369,191),(350,189),(342,171),(345,152)])
        P('head',(356,146),(356,134),8,[(348,129),(356,128),(362,133),(366,139),(364,146),(354,151),(346,143)])
        P('cape',(338,341),(334,365),11,[(332,333),(346,337),(349,353),(344,369),(330,370),(322,361),(326,344)])
        P('upperarm',(378,153),(384,168),5)
        P('forearm',(384,168),(384,183),5)
        P('thigh',(338,364),(331,380),5)
        P('shin',(330,377),(328,391),4)
        P('boot',(328,390),(323,395),4)
        P('hand',(383,181),(381,190),4)
    return parts


def pose(t,enemy=False):
    """Shared choreography in normalized actor coordinates, independent of rendering."""
    if enemy:
        x=seq(t,[(0,554),(.5,550),(.82,550),(1.03,532),(1.28,535),(1.57,546),(1.87,543),(2.18,529),(2.28,529),(2.57,550),(3.15,550),(3.32,557),(3.65,570),(4.35,581),(5,581)])
        y=seq(t,[(0,320),(.82,320),(1.04,325),(1.45,322),(2.18,324),(2.57,321),(3.3,321),(4.35,329)])
        a=seq(t,[(0,-.25),(.48,-.25),(.86,-2.15),(.94,-2.15),(1.06,.65),(1.25,1.0),(1.6,-.25),(2.01,-1.72),(2.12,-1.72),(2.2,.1),(2.28,.1),(2.48,-1.25),(2.9,-.55),(3.2,-.4),(3.38,.7),(3.9,.62),(4.45,.12),(5,.12)])
        lean=seq(t,[(0,0),(.84,-.20),(1.04,.25),(1.3,.10),(1.65,0),(2.08,-.16),(2.2,.22),(2.28,.22),(2.5,-.33),(2.9,-.18),(3.2,-.10),(3.4,-.40),(3.65,.12),(4.1,-.5),(4.6,-1.24),(5,-1.24)])
        crouch=seq(t,[(0,0),(3.5,0),(3.92,17),(4.45,53),(5,53)])
        reach=seq(t,[(0,0),(.9,0),(1.06,7),(1.35,0),(2.1,0),(2.2,6),(2.5,-4),(3.3,-3),(4.5,-8)])
        fall=ease((t-3.64)/.9)
        stance=seq(t,[(0,1),(.85,1.1),(1.1,1.6),(1.5,1.05),(2.2,1.4),(2.6,.85),(3.5,1.1),(4.55,.8)])
        return dict(x=x,y=y,angle=a,lean=lean,crouch=crouch,reach=reach,fall=fall,stance=stance,thrust=0,parry=0,dodge=0)
    x=seq(t,[(0,429),(.48,435),(.82,435),(.99,400),(1.12,399),(1.48,416),(1.82,432),(2.18,436),(2.28,436),(2.63,431),(2.87,427),(3.12,444),(3.26,458),(3.37,458),(3.75,437),(4.08,434),(5,434)])
    y=seq(t,[(0,339),(.80,339),(1.04,369),(1.17,369),(1.65,342),(2.18,339),(2.8,339),(3.27,335),(3.65,337),(4,339)])
    a=seq(t,[(0,-.27),(.78,-.27),(.99,-1.0),(1.24,-.68),(1.7,-.3),(1.99,-.42),(2.18,-.93),(2.28,-.93),(2.49,-1.13),(2.80,-.21),(3.26,-.14),(3.37,-.14),(3.68,-.25),(4.0,-.33),(5,-.33)])
    lean=seq(t,[(0,0),(.8,0),(1.02,-.46),(1.13,-.46),(1.4,-.08),(1.75,0),(2.18,-.12),(2.28,-.12),(2.50,-.05),(2.88,-.22),(3.23,.24),(3.37,.24),(3.8,0),(5,0)])
    crouch=seq(t,[(0,0),(.81,0),(1.02,14),(1.14,14),(1.55,0),(5,0)])
    thrust=seq(t,[(0,0),(2.65,0),(2.90,-.6),(3.23,1),(3.37,1),(3.78,0),(5,0)])
    reach=thrust*14
    parry=seq(t,[(0,0),(1.94,0),(2.18,1),(2.28,1),(2.60,0),(5,0)])
    return dict(x=x,y=y,angle=a,lean=lean,crouch=crouch,reach=reach,fall=0,stance=1+thrust*.7,thrust=thrust,parry=parry,dodge=seq(t,[(0,0),(.82,0),(1.03,1),(1.13,1),(1.48,0),(5,0)]))


def ik(start,end,l1,l2,side=1):
    start=np.array(start,float);end=np.array(end,float);v=end-start;D=np.linalg.norm(v)
    if D<.01:return start+np.array([0,l1])
    u=v/D;n=np.array([-u[1],u[0]])
    d=min(D,l1+l2-.05)
    along=(l1*l1-l2*l2+d*d)/(2*d)
    off=math.sqrt(max(0,l1*l1-along*along))
    return start+u*along+n*off*side

class Scene:
    def __init__(self,style):
        self.style=style;self.pixel=style=='b'
        self.image=Image.open(ROOT/('reference_'+style+'.webp')).convert('RGB')
        self.w,self.h=self.image.size
        self.clean=clean_source(self.image,style)
        self.bg=make_background(self.image,style)
        self.rigs=[load_rig(self.clean,style,False),load_rig(self.clean,style,True)]
        self.scale=.88 if self.pixel else 1.03
        self.origin=np.array([477.,330.])
        self.dest=np.array([455.,320.]) if self.pixel else np.array([490.,343.])
        self.last_metrics={}
        self.font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',10)
        self.smallfont=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',9)
    def root(self,p):
        return self.dest+(np.array([p['x'],p['y']])-self.origin)*(1.15 if self.pixel else 1.)
    def bones(self,t,enemy=False):
        p=pose(t,enemy);sg=-1 if enemy else 1;s=self.scale*(1.03 if enemy else 1)
        root=self.root(p);fall=p['fall'];lean=p['lean'];c=p['crouch'];height=0
        # Both feet stay planted through wind-up and the impact frames.
        walk=math.sin(t*12)*1.8 if t<.60 or 1.3<t<1.82 else 0
        stance=p['stance'];hip=np.array([0.,-43+c]);sp=rot((1,-33),lean)
        shoulder=hip+sp;head=shoulder+rot((3,-17),lean*.60)
        if fall:
            hip[0]-=fall*13
            shoulder=hip+rot((0,-32),lean)
            head=shoulder+rot((1,-19),lean+.15)
        f_shoulder=shoulder+rot((9,2),lean);b_shoulder=shoulder+rot((-7,1),lean)
        wrist=shoulder+np.array([23+p['reach'],18])
        wrist+=np.array([p['parry']*1,-p['parry']*6])
        a=p['angle']
        if enemy and .45<t<1.36:
            wrist=shoulder+vec(a,16)+np.array([8,10])
        if enemy and 1.65<t<2.45:
            wrist=shoulder+vec(a,17)+np.array([9,10])
        if fall:wrist=shoulder+np.array([16,26])* (1-fall*.35)
        left=shoulder+np.array([-7,22])
        if not enemy:left+=np.array([-p['thrust']*9,-p['parry']*5])
        if fall:left=shoulder+np.array([-20,22])
        fk=ik(f_shoulder,wrist,21,22,1)
        bk=ik(b_shoulder,left,20,21,1)
        feet=[np.array([-12*stance-walk,-1.]),np.array([14*stance+walk,2.])]
        if fall:feet=[np.array([-20,1.]),np.array([22,1.])]
        hips=[hip+np.array([-6,1]),hip+np.array([5,2])]
        knees=[ik(hips[0],feet[0],24,24,-1),ik(hips[1],feet[1],24,24,1)]
        def world(v):return root+np.array([v[0]*sg,v[1]])*s
        blade_a=(PI-a) if enemy else a
        grip=world(wrist)
        length=(66 if not self.pixel else 59)*s
        tip=grip+vec(blade_a,length)
        return p,root,s,world,dict(hip=hip,shoulder=shoulder,head=head,fs=f_shoulder,bs=b_shoulder,fw=wrist,bw=left,fk=fk,bk=bk,feet=feet,hips=hips,knees=knees,angle=blade_a,grip=grip,tip=tip,length=length)
    def shadow(self,im,t,enemy=False):
        p,root,s,W,b=self.bones(t,enemy);layer=Image.new('RGBA',im.size);d=ImageDraw.Draw(layer,'RGBA');fall=p['fall']
        x,y=root;x+=fall*28*s if enemy else 0;rx=(23+fall*19)*s;ry=(7-fall*1)*s
        for r,alpha in [(1.35,17),(1.,37),(.73,47)]:
            d.ellipse((x-rx*r,y-ry*r,x+rx*r,y+ry*r),fill=(5,9,12,alpha))
        if not self.pixel:layer=layer.filter(ImageFilter.GaussianBlur(1.4))
        im.alpha_composite(layer)
    def weapon(self,im,grip,angle,L,enemy=False,opacity=1):
        d=ImageDraw.Draw(im,'RGBA');s=self.scale;u=vec(angle);n=np.array([-u[1],u[0]])
        def Q(a,b=0):return ip(grip+u*a+n*b)
        outer=(13,20,25,int(255*opacity));edge=(176,173,143,int(255*opacity));steel=(99,103,96,int(255*opacity));bright=(219,204,151,int(255*opacity))
        if self.pixel:edge=(176,202,204,int(255*opacity));steel=(68,95,115,int(255*opacity));bright=(221,235,221,int(255*opacity))
        ww=2.7*s
        d.line([Q(-10*s),Q(5*s)],fill=outer,width=max(3,round(6*s)))
        d.line([Q(-10*s),Q(4*s)],fill=(90,68,40,int(255*opacity)),width=max(2,round(3*s)))
        for pos in [-8,-4,0]:d.line([Q(pos*s,-1.6*s),Q((pos+1)*s,1.6*s)],fill=(164,132,77,int(230*opacity)),width=1)
        d.polygon([Q(5*s,-ww-1),Q(L-7*s,-ww-1),Q(L+1),Q(L-7*s,ww+1),Q(5*s,ww+1)],fill=outer)
        d.polygon([Q(6*s,-ww),Q(L-7*s,-ww),Q(L),Q(L-7*s,ww),Q(6*s,ww)],fill=steel)
        d.polygon([Q(6*s,-ww),Q(L-7*s,-ww),Q(L),Q(6*s,0)],fill=edge)
        d.line([Q(10*s,-ww),Q(L-7*s,-ww),Q(L)],fill=bright,width=1)
        d.line([Q(12*s,.4),Q(L-10*s,.4)],fill=(50,65,73,int(235*opacity)),width=1)
        d.line([Q(4*s,-8*s),Q(4*s,8*s)],fill=outer,width=4)
        d.line([Q(4*s,-7*s),Q(4*s,7*s)],fill=(181,142,77,int(255*opacity)),width=2)
        d.ellipse((Q(-11*s)[0]-2,Q(-11*s)[1]-2,Q(-11*s)[0]+2,Q(-11*s)[1]+2),fill=(164,126,64,int(255*opacity)))
    def actor(self,im,t,enemy=False,alpha=1):
        p,root,s,W,b=self.bones(t,enemy);parts=self.rigs[int(enemy)];fall=p['fall'];lean=p['lean']
        flash=enemy and 3.22<=t<=3.30
        tint=((246,214,148),.13) if flash else None
        def drawpart(key,a,b,width=1):parts[key].draw(im,W(a),W(b),s*width,alpha,tint)
        # Back arm, back leg, moving cloak, torso, front arm, hands and blade are independent.
        drawpart('upperarm',b['bs'],b['bk'],.94)
        drawpart('forearm',b['bk'],b['bw'],.9)
        for idx in [0,1]:
            drawpart('thigh',b['hips'][idx],b['knees'][idx],1.0)
            drawpart('shin',b['knees'][idx],b['feet'][idx],1.)
            toe=b['feet'][idx]+np.array([7,1])
            drawpart('boot',b['feet'][idx]-np.array([0,3]),toe,1.)
        cape_top=b['shoulder']+np.array([-6,9]);wind=math.sin(t*4.3)*3
        cape_bottom=b['hip']+np.array([-16+wind-p['thrust']*8,19-fall*5])
        drawpart('cape',cape_top,cape_bottom,.92 if self.pixel and not enemy else 1.0)
        drawpart('torso',b['shoulder'],b['hip'],1.)
        head_base=b['head']+rot((0,7 if not self.pixel else 5),lean*.5);head_top=b['head']+rot((1,-13 if not self.pixel else -9),lean*.5)
        drawpart('head',head_base,head_top,.9 if self.pixel else 1.0)
        # Off-hand glove stays readable against the torso.
        drawpart('hand',b['bw'],b['bw']+np.array([2,5]),.9)
        self.weapon(im,b['grip'],b['angle'],b['length'],enemy,alpha)
        drawpart('upperarm',b['fs'],b['fk'],1.)
        drawpart('forearm',b['fk'],b['fw'],1.)
        hand_end=b['fw']+np.array([math.cos(p['angle'])*5,math.sin(p['angle'])*5])
        drawpart('hand',b['fw'],hand_end,1.)
        return b
    def ambient(self,im,t):
        ar=np.asarray(im).astype(np.float32);yy,xx=np.mgrid[:self.h,:self.w]
        lamps=[(455,179,1),(809,493,.7)] if not self.pixel else [(333,85,.8),(150,249,.8),(655,249,.8),(383,387,.65)]
        for i,(x,y,power) in enumerate(lamps):
            flick=(math.sin(t*10+i*2)+math.sin(t*17.3+i)*.45)*.5
            falloff=np.exp(-((xx-x)**2+(yy-y)**2)/(2*55**2))*(2+flick*1.6)*power
            ar+=falloff[:,:,None]*np.array([3.8,2.1,.4])
        return Image.fromarray(np.uint8(np.clip(ar,0,255))).convert('RGBA')
    def trails(self,im,t):
        layer=Image.new('RGBA',im.size);d=ImageDraw.Draw(layer)
        for enemy,start,end in [(True,.96,1.19),(True,2.13,2.30)]:
            if not start<=t<=end:continue
            points=[];inner=[]
            for q in np.linspace(max(start,t-.09),t,9):
                b=self.bones(q,enemy)[-1];points.append(ip(b['tip']));inner.append(ip(b['grip']+(b['tip']-b['grip'])*.84))
            color=(205,178,233,42) if not self.pixel else (178,156,242,58)
            if len(set(points))>2:
                d.polygon(points+inner[::-1],fill=color)
                d.line(points,fill=(249,218,255,215),width=2 if not self.pixel else 1)
        if 3.12<=t<=3.38:
            b=self.bones(t,False)[-1]
            d.line([ip(b['grip']+vec(b['angle'],12)),ip(b['tip'])],fill=(233,220,255,160),width=2)
        im.alpha_composite(layer)
    def sparks(self,im,t,at,where,seed=10,kind='metal'):
        age=t-at
        if not 0<=age<.55:return
        rng=np.random.default_rng(seed);layer=Image.new('RGBA',im.size);d=ImageDraw.Draw(layer,'RGBA')
        colors=[(255,247,204),(255,209,118),(225,142,70)] if kind=='metal' else [(225,209,158),(144,132,113),(103,104,93)]
        for i in range(34 if kind=='metal' else 20):
            a=rng.uniform(-PI,PI);speed=rng.uniform(25,150 if kind=='metal' else 65)
            v=vec(a,speed);p=np.array(where)+v*age+np.array([0,65*age*age])
            tail=p-v*.028;col=colors[i%3]+(int(255*(1-age/.55)),)
            if self.pixel:d.rectangle((*ip(p),ip(p)[0]+(i%8==0),ip(p)[1]+(i%8==0)),fill=col)
            else:d.line([ip(tail),ip(p)],fill=col,width=1+(i%9==0))
        if age<.08 and kind=='metal':
            alpha=int(240*(1-age/.08));x,y=where
            d.line((x-11,y,x+11,y),fill=(255,250,219,alpha),width=2)
            d.line((x,y-15,x,y+15),fill=(255,250,219,alpha),width=2)
            d.line((x-7,y-8,x+7,y+8),fill=(255,244,200,alpha),width=1)
        im.alpha_composite(layer)
    def scene(self,t,labels=True):
        # Six held impact frames across two contacts, without changing total duration.
        tt=t
        if 2.20<t<2.267:tt=2.20
        if 3.25<t<3.317:tt=3.25
        im=self.ambient(self.bg,tt)
        self.shadow(im,tt,False);self.shadow(im,tt,True)
        # Short ground dust follows the dodge, never substituting for body motion.
        if .93<tt<1.5:
            r=self.root(pose(1.01,False));self.sparks(im,tt,.95,r+np.array([22,0]),20,'dust')
        for who in sorted([False,True],key=lambda q:self.root(pose(tt,q))[1]):self.actor(im,tt,who)
        self.trails(im,tt)
        # Weapon intersection is used as the parry effect origin.
        pp=self.bones(2.20,False)[-1];ee=self.bones(2.20,True)[-1]
        p=pp['grip'];r=pp['tip']-p;q=ee['grip'];s=ee['tip']-q
        cross=lambda a,b:a[0]*b[1]-a[1]*b[0]
        u=cross(q-p,s)/cross(r,s)
        impact=p+r*clamp(u)
        self.sparks(im,tt,2.20,impact,3)
        hit=self.root(pose(3.25,True))+np.array([0,-61])*self.scale
        self.sparks(im,tt,3.25,hit,5)
        if 4.13<tt<4.70:self.sparks(im,tt,4.15,self.root(pose(4.15,True)),15,'dust')
        # Reference foreground pillars remain in front of the composited action.
        if not self.pixel:
            fgmask=poly_mask(im.size,[(243,260),(332,263),(340,451),(329,552),(237,552)],0)
            im.alpha_composite(Image.composite(self.image.convert('RGBA'),Image.new('RGBA',im.size),fgmask))
        # Grounded impact movement, no continuous zoom or artificial camera drift.
        shake=0
        for hit_t,amp in [(2.20,1.5),(3.25,2.1),(4.16,1.0)]:
            age=t-hit_t
            if 0<=age<.16:shake+=amp*math.sin(age*115)*math.exp(-age*16)
        if abs(shake)>.15:
            a=np.array(im);M=np.float32([[1,0,round(shake) if self.pixel else shake],[0,1,round(shake*.4) if self.pixel else shake*.4]])
            im=Image.fromarray(cv2.warpAffine(a,M,(self.w,self.h),flags=cv2.INTER_NEAREST if self.pixel else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT))
        if labels:
            d=ImageDraw.Draw(im,'RGBA')
            style='A / PAINTERLY DUNGEON' if not self.pixel else 'B / ATMOSPHERIC PIXEL'
            d.rectangle((20,19,224,45),fill=(9,14,20,180));d.text((29,26),style,font=self.smallfont,fill=(220,211,188,255))
            phase='READ THE WIND-UP' if t<.87 else 'DODGE' if t<1.45 else 'READ THE FOLLOW-UP' if t<2.14 else 'PARRY' if t<2.65 else 'FINISHING STRIKE' if t<3.8 else 'RECOVER'
            d.rectangle((20,self.h-43,214,self.h-17),fill=(9,14,20,185));d.text((29,self.h-36),phase,font=self.font,fill=(225,215,190,255))
            # Restrained shared sequence timeline, outside the duel.
            d.line((20,self.h-12,224,self.h-12),fill=(70,73,68,255),width=2)
            d.line((20,self.h-12,20+204*t/5,self.h-12),fill=(184,151,95,255),width=2)
        return im.convert('RGB')


def soundtrack(path):
    sr=48000;out=np.zeros(sr*DURATION,dtype=np.float64);rng=np.random.default_rng(29)
    def add(at,length,kind,amp):
        n=int(length*sr);x=np.arange(n)/sr;noise=rng.normal(0,1,n)
        if kind=='metal':
            y=sum(np.sin(2*PI*f*x)*np.exp(-x/k)*w for f,k,w in [(679,.22,.4),(1319,.12,.25),(2197,.075,.20),(3173,.035,.09)])+noise*.15*np.exp(-x/.025)
        elif kind=='swing':
            y=np.convolve(noise,np.ones(17)/17,'same')*np.sin(PI*x/length)**2
        elif kind=='impact':
            y=(np.sin(2*PI*(93*x-48*x*x))*.60+noise*.27)*np.exp(-x/.055)
        elif kind=='cloth':y=np.convolve(noise,np.ones(6)/6,'same')*np.sin(PI*x/length)**2*.28
        else:y=(noise*.2+np.sin(2*PI*57*x)*.4)*np.exp(-x/.06)
        i=round(at*sr);j=min(len(out),i+n);out[i:j]+=y[:j-i]*amp
    # A low ambient layer and footsteps precede the two strongly differentiated contacts.
    ambience=np.convolve(rng.normal(0,1,len(out)),np.ones(140)/140,'same')*.035
    out+=ambience
    for at in [.15,.50,1.40,1.69,2.77,3.02,3.81]:add(at,.12,'step',.15)
    add(.88,.30,'cloth',.6);add(.95,.23,'swing',.62)
    add(1.96,.23,'swing',.50);add(2.20,.55,'metal',.63)
    add(3.07,.16,'swing',.6);add(3.25,.33,'impact',.80)
    add(3.55,.18,'cloth',.5);add(4.16,.36,'impact',.40)
    out=np.clip(out,-.95,.95)
    fade=np.minimum(np.arange(len(out))/2400,1)*np.minimum((len(out)-np.arange(len(out)))/4800,1)
    out*=fade
    with wave.open(str(path),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes((out*32767).astype('<i2').tobytes())

def render(style,quick=False):
    scene=Scene(style)
    for t in [.60,1.06,2.20,3.25,4.60]:scene.scene(t).save(OUT/f'{style}_preview_{t:.2f}.png')
    if quick:return
    wav=OUT/'duel_sound.wav'
    if not wav.exists():soundtrack(wav)
    name='Grimforge_Painterly_Reference_Animation.mp4' if style=='a' else 'Grimforge_Pixel_Reference_Animation.mp4'
    path=OUT/name
    flags='neighbor' if style=='b' else 'lanczos'
    cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{scene.w}x{scene.h}','-r',str(FPS),'-i','-','-i',str(wav),'-vf',f'scale=1280:720:flags={flags}','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t','5','-movflags','+faststart',str(path)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    try:
        for i in range(COUNT):
            proc.stdin.write(scene.scene(i/FPS).tobytes())
            if i%30==0:print(style,i,flush=True)
    finally:proc.stdin.close()
    if proc.wait()!=0:raise RuntimeError('Encoding failed')
    print(path,flush=True)

if __name__=='__main__':
    import argparse
    ap=argparse.ArgumentParser();ap.add_argument('--style',choices=['a','b','both'],default='both');ap.add_argument('--preview',action='store_true');args=ap.parse_args()
    for style in (['a','b'] if args.style=='both' else [args.style]):render(style,args.preview)
