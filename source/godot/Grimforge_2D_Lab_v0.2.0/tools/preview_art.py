from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import math
R=Path(__file__).resolve().parents[1]; A=R/'assets'
# Static illustration of idle pose using same parts, positions and inverse-kinematic lengths as actor.gd.
W,H=1280,720
bg=Image.open(A/'cathedral.png').convert('RGBA'); im=Image.new('RGBA',(W,H),'#17242a'); im.alpha_composite(bg,(-1150, 40))
def draw_actor(prefix,origin,mirror):
 c=Image.new('RGBA',(360,300)); ox,oy=180,240
 def paste(part,p,pivot,angle=0,dark=False):
  t=Image.open(A/(part+'.png' if part=='sword' else prefix+'_'+part+'.png')).convert('RGBA'); t=t.resize((t.width//2,t.height//2),Image.Resampling.LANCZOS)
  if dark:
   alpha=t.getchannel('A');t=ImageEnhance.Brightness(t).enhance(.63);t.putalpha(alpha)
  base=Image.new('RGBA',(360,360));base.alpha_composite(t,(int(180-pivot[0]),int(180-pivot[1])))
  base=base.rotate(-math.degrees(angle),resample=Image.Resampling.BICUBIC,center=(180,180))
  c.alpha_composite(base,(int(ox+p[0]-180),int(oy+p[1]-180)))
 def joint(a,b,l1,l2,bend):
  dx,dy=b[0]-a[0],b[1]-a[1];d=math.hypot(dx,dy); ux,uy=dx/d,dy/d;d=min(d,l1+l2-.1); along=(l1*l1-l2*l2+d*d)/(2*d); h=math.sqrt(max(0,l1*l1-along*along))*bend; return a[0]+ux*along-uy*h,a[1]+uy*along+ux*h
 def limb(part,a,b,dark):paste(part,a,(20,7),math.atan2(b[1]-a[1],b[0]-a[0])-math.pi/2,dark)
 def leg(a,b,dark):
  j=joint(a,b,36,36,-1);limb('thigh',a,j,dark);limb('shin',j,b,dark);paste('boot',b,(17,16),0,dark)
 def arm(a,b,dark):
  j=joint(a,b,30,29,1);limb('upperarm',a,j,dark);limb('forearm',j,b,dark)
 ImageDraw.Draw(c).ellipse((144,231,216,247),fill=(7,11,13,130))
 paste('cloak',(-14,-126),(38,10),0,True);leg((-9,-78),(-18,-12),True);arm((-10,-121),(9,-87),True);leg((8,-78),(17,-12),False);paste('torso',(0,-78),(32,65));paste('head',(0,-145),(31,37));arm((10,-122),(29,-90),False);paste('sword',(29,-90),(17,16),-.72)
 if mirror:c=c.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 im.alpha_composite(c,(origin[0]-180,origin[1]-240))
draw_actor('warden',(435,540),False);draw_actor('hollow',(660,540),True)
# Subtle vignette and preview labels, not a claim of actual runtime UI.
D=ImageDraw.Draw(im)
try:
 f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; title=ImageFont.truetype(f,25); small=ImageFont.truetype(f,15)
except OSError:title=small=None
D.rectangle((0,0,W,75),fill='#152126');D.text((30,13),'GRIMFORGE  /  THE HOLLOW GATE',font=title,fill='#e5c89b');D.text((32,48),'v0.2.0  /  Weathered abbey study   |   Static asset composite',font=small,fill='#a2b7b5')
D.rectangle((0,H-46,W,H),fill='#152126');D.text((30,H-30),'Weathered steel   /   Torn cloth   /   Single ground line',font=small,fill='#c5d3cb')
im.convert('RGB').save(R/'ART_PREVIEW.jpg',quality=94)
