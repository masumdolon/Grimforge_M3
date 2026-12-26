"""Original procedural illustration: weathered steel, chiaroscuro, ruined abbey.
No external assets. SVGs are editable; exported sprites are 2x logical size.
"""
from pathlib import Path
import random, math, io
import cairosvg
from PIL import Image, ImageFilter
import numpy as np
R=Path(__file__).resolve().parents[1]
rng=random.Random(126); nr=np.random.default_rng(126)
def path(d,f='none',s='none',w=.8,op=1):return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" opacity="{op}"/>'
def rect(x,y,w,h,f,extra=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {extra}/>'
def ell(x,y,rx,ry,f,op=1):return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{f}" opacity="{op}"/>'
def grad(id,stops,x1='0%',y1='0%',x2='100%',y2='85%'):
 return f'<linearGradient id="{id}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">'+''.join(f'<stop offset="{i}" stop-color="{c}"/>' for i,c in stops)+'</linearGradient>'
def radial(id,col,alpha=.6):return f'<radialGradient id="{id}"><stop stop-color="{col}" stop-opacity="{alpha}"/><stop offset=".4" stop-color="{col}" stop-opacity="{alpha*.45}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient>'
def save(name,w,h,b,d='',scale=2):
 s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{d}</defs>{b}</svg>'
 (R/'art_source'/f'{name}.svg').write_text(s)
 im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=w*scale,output_height=h*scale))).convert('RGBA')
 # Layered fine grain and broader mottled pigment; alpha and silhouettes are preserved.
 a=np.array(im); H,W=a.shape[:2]
 coarse=Image.fromarray(nr.integers(0,256,(max(2,H//11),max(2,W//11)),dtype=np.uint8)).resize((W,H),Image.Resampling.BICUBIC)
 fine=nr.normal(0,2.8 if name=='cathedral' else 3.5,(H,W)); cloud=(np.asarray(coarse).astype(float)-127.5)*(.035 if name=='cathedral' else .065)
 a[:,:,:3]=np.clip(a[:,:,:3].astype(float)+(fine+cloud)[:,:,None],0,255).astype(np.uint8)
 Image.fromarray(a).save(R/'assets'/f'{name}.png',optimize=True)
# Two different silhouettes: a weathered travelling knight and a ruined abbey sentinel.
for name,hl,mid,dark,cloth,clothlight,trim in [('warden','#b9b3a0','#626b68','#202827','#303d39','#626d58','#a08c62'),('hollow','#a09478','#5c5349','#292524','#43302c','#795447','#8b7352')]:
 defs=grad('steel',[('0',dark),('.18',mid),('.33',hl),('.40',mid),('.72','#343c38'),('1','#151c1b')])+grad('plate',[('0',hl),('.18',mid),('.48','#434945'),('.78',dark),('1','#171c1c')])+grad('cloth',[('0',clothlight),('.28',cloth),('.65','#242b28'),('1','#141a19')])+grad('leather',[('0','#6e5a42'),('.45','#403328'),('1','#201b19')])+grad('edge',[('0','#d0bd91'),('.35',trim),('1','#4e4434')])
 def steel(d):return path(d,'url(#steel)',dark,.48)
 def plate(d):return path(d,'url(#plate)',dark,.5)
 def line(d,opacity=.8):return path(d,'none',hl,.55,opacity)
 def darkline(d):return path(d,'none','#171b1a',.8,.8)
 # torso: anatomically narrower, sloping shoulders, layered mail and cuirass.
 b=path('M 24 7 Q31 4 37 8 L 43 12 Q49 13 51 23 L 45 40 41 52 43 61 39 70 24 69 20 60 20 50 15 33 12 22 Q15 13 24 7Z','url(#cloth)',dark,.5)
 b+=path('M20 13 Q32 7 43 15 L46 33 39 47 24 45 18 31Z','#343a35')
 for y in range(13,49,3):
  for x in range(20+(y%2)*2,44,4): b+=path(f'M{x} {y} q2 -1.5 3 0 q-1 2 -3 1','none',hl,.35,.33)
 b+=steel('M22 12 Q29 10 32 14 Q37 11 43 14 L46 24 Q44 35 39 42 Q29 44 22 39 L17 26Z')
 b+=plate('M32 15 Q34 22 34 30 L31 39 Q39 40 42 33 L45 25 42 15Z')
 b+=line('M22 13 Q19 21 21 28 Q23 34 27 36',.9)+line('M32 15 Q33 23 32 32 L29 38',.7)+darkline('M22 39 Q31 42 40 39')
 for y in [41,46,51]:
  b+=plate(f'M21 {y} Q32 {y+5} 42 {y-1} L40 {y+5} Q31 {y+10} 23 {y+6}Z')+line(f'M23 {y+1} Q31 {y+4} 40 {y}')
 b+=path('M19 53 Q32 58 43 52 L44 58 Q31 64 20 59Z','url(#leather)',dark,.5)
 b+=path('M31 54 L37 53 38 59 31 60Z','url(#edge)',dark,.5)+rect(33,55,2.6,3,'#302a24')
 b+=path('M21 59 L16 71 28 73 32 62 36 72 47 69 42 58Z','url(#cloth)',dark,.5)+line('M23 62 L21 70 M39 61 L43 68',.35)
 for x,y in [(22,16),(43,17),(24,42),(40,43),(26,49),(39,49)]: b+=ell(x,y,.75,.65,trim,.75)
 b+=path('M25 23 l5 -3 -2 6 4 4 -4 -1 -3 5 1 -5 -4 -3Z',trim,'none',.2,.42)
 save(name+'_torso',64,76,b,defs)
 # Smaller helmet/hood; eye slit dark rather than illuminated cartoon eyes.
 if name=='warden':
  b=path('M25 33 L26 45 37 45 40 35Z','url(#cloth)',dark,.4)
  b+=steel('M21 32 Q18 23 22 16 Q26 9 33 10 Q40 10 45 16 L48 24 44 34 38 40 28 38Z')
  b+=plate('M31 12 Q40 10 45 18 L46 23 50 26 46 31 42 34 41 39 30 37 27 30Z')
  b+=path('M33 22 L44 21 48 24 44 26 32 26Z','#121717',dark,.45)+line('M32 21 L44 20 47 23',.75)
  b+=line('M23 27 Q21 17 29 13 Q34 11 37 13',.8)+darkline('M28 31 L28 37 39 39')+line('M34 33 L43 31',.45)
  for x in [34,37,40]: b+=path(f'M{x} 30 l.6 3','none','#161b1a',.8)
  b+=ell(29,25,1.2,1.2,trim)+ell(29,25,.5,.5,hl)
 else:
  b=path('M25 36 L24 44 39 45 42 35Z','url(#cloth)',dark,.5)
  b+=path('M19 29 Q18 20 25 13 L32 7 Q41 10 45 17 L49 24 44 29 47 35 40 42 24 40 21 36Z','url(#cloth)',dark,.6)
  b+=path('M29 17 Q36 14 43 20 L46 24 43 29 45 33 38 38 30 34 27 26Z','#262824')
  b+=plate('M30 20 L39 18 44 23 43 28 46 30 40 31 42 35 35 37 31 33 30 27Z')
  b+=path('M34 24 L43 23 42 26 34 27Z','#121515')+line('M32 20 L39 19 43 22',.8)+darkline('M34 31 L40 32 M36 34 L40 34')
  b+=path('M23 34 Q18 25 25 17 L32 9 Q27 18 28 28 L31 39 24 41Z','url(#cloth)',dark,.4)+line('M21 29 Q20 20 30 12',.4)
 save(name+'_head',64,49,b,defs)
 for part,l,w in [('upperarm',30,13),('forearm',29,11),('thigh',36,15),('shin',36,11)]:
  # Anatomical taper, softer outline and distinct overlapping plate pieces.
  a=20-w/2; z=20+w/2
  b=path(f'M{a} 7 Q20 2 {z} 7 L{z-1} {l-5} Q25 {l+5} 20 {l+7} Q15 {l+4} {a+1} {l-3}Z','url(#cloth)',dark,.5)
  if part=='upperarm':
   b+=steel('M11 6 Q16 1 21 2 Q29 4 32 11 L28 19 Q21 22 12 17Z')+plate('M13 12 Q21 16 31 10 L29 17 Q20 22 12 17Z')+line('M12 7 Q19 2 26 6 L29 9')+line('M14 14 Q22 18 28 15',.6)
   b+=plate('M14 19 Q20 21 26 19 L24 29 17 33 14 28Z')
  elif part=='forearm':
   b+=steel('M14 8 Q20 5 26 8 L24 25 22 34 16 33 14 23Z')+line('M16 9 L18 6 17 25 18 30')+plate('M15 26 L24 24 24 31 17 34Z')
   b+=path('M16 29 Q22 27 25 31 L26 39 23 41 17 39 14 34Z','url(#leather)',dark,.4)+line('M17 31 L23 30 M18 34 L24 33 M18 37 L24 36',.4)
  elif part=='thigh':
   b+=steel('M13 8 Q20 3 27 8 L26 23 23 34 17 37 13 28Z')+plate('M20 9 L26 8 25 23 22 32 19 35Z')+line('M15 9 Q18 6 20 8 L18 26 19 31')
   b+=plate('M15 30 Q20 27 26 30 L27 36 21 43 15 38Z')+line('M16 31 L21 29 25 31',.6)
  else:
   b+=plate('M14 7 Q20 5 25 9 L26 18 22 40 17 40 14 25Z')+steel('M18 10 L21 7 24 11 21 36 18 39 16 26Z')+line('M19 11 L19 25 18 36',.8)+darkline('M15 31 L23 30')
  for k in range(6):
   x=rng.uniform(16,24); y=rng.uniform(10,l); b+=path(f'M{x:.1f} {y:.1f} l{rng.uniform(-2,2):.2f} {rng.uniform(.6,2.3):.2f}','none',hl,.3,.27)
  save(name+'_'+part,40,l+17,b,defs)
 b=path('M11 4 L24 4 25 16 Q29 18 37 20 Q42 21 42 25 L40 28 9 28 6 24 10 18Z','url(#leather)',dark,.5)+plate('M12 5 L23 5 24 17 33 20 37 23 32 25 12 24 10 19Z')+line('M13 7 L20 7 22 18 29 21',.65)+path('M7 25 L41 25 40 28 9 28Z','#191a18')
 save(name+'_boot',50,32,b,defs)
 # Cloth: torn uneven silhouette, long curved painterly folds, not rigid polygon cape.
 b=path('M34 5 Q25 5 17 11 Q14 25 11 40 Q10 69 2 91 L1 109 13 103 20 112 27 104 35 114 41 105 51 110 Q47 79 48 52 Q48 25 51 15 Q43 8 34 5Z','url(#cloth)',dark,.55)
 for d,col,op in [('M22 11 Q21 39 16 65 Q12 91 7 104 Q15 96 20 88 Q25 60 28 16Z',clothlight,.38),('M34 9 Q31 45 33 71 L29 105 35 110 Q40 69 39 31Z','#111715',.65),('M43 15 Q39 46 41 70 L45 105 50 107 Q44 75 48 28Z',clothlight,.27),('M14 34 Q12 63 10 80 L16 70 19 40Z','#101614',.4)]: b+=path(d,col,'none',.4,op)
 b+=path('M18 13 Q13 41 12 66 M29 14 Q26 42 25 72 Q22 91 21 98 M42 21 Q40 50 44 92','none',clothlight,.55,.7)
 b+=path('M17 14 Q12 42 11 65 L7 89 M47 19 Q43 60 49 99','none',trim,.45,.25)
 save(name+'_cloak',64,116,b,defs)
# Realistic slender independent weapon. Grip anchor (17,16).
d=grad('blade',[('0','#d2cab2'),('.35','#a3aaa2'),('.55','#4e5d5a'),('1','#222d2c')],y2='100%')+grad('bronze',[('0','#bda679'),('.5','#64533a'),('1','#282721')])
b=path('M4 14 L25 14 25 18 4 18Z','#3a2d23')
for x in range(6,24,3):b+=path(f'M{x} 14 l2 4','none','#81725a',.45,.8)
b+=path('M2 12 Q7 11 9 16 Q7 21 2 20 L0 16Z','url(#bronze)','#242720',.5)+path('M25 7 Q28 8 29 12 L33 14 33 18 29 20 Q28 24 25 25 L24 19 24 13Z','url(#bronze)','#292920',.5)
b+=path('M30 12 Q65 11 98 12 L117 16 98 20 30 20Z','url(#blade)','#303b36',.6)+path('M31 12 L98 12 117 16 31 16Z','#c4c7b7','none',.4,.8)+path('M33 17 L112 16 97 19 33 19Z','#4c5b56')+path('M31 15 L99 15 108 16','none','#67746e',.6,.8)
save('sword',120,32,b,d)
# Side-on abbey panorama, a single continuous ground surface at texture y=500.
W,H=3200,860; floor=500
D=grad('sky',[('0','#111919'),('.38','#46534e'),('.69','#778179'),('1','#222c29')],x2='20%',y2='100%')+grad('far',[('0','#33403b'),('.5','#182321'),('1','#101918')])+grad('stone',[('0','#6b6b59'),('.23','#41483e'),('.60','#252e29'),('1','#131c1a')])+grad('edge',[('0','#8e8870'),('.37','#4e564a'),('1','#202723')])+grad('earth',[('0','#424638'),('.14','#282c25'),('.65','#121917'),('1','#0e1413')],x2='5%',y2='100%')+radial('mist','#b8bc9d',.25)+radial('light','#e0ae65',.58)+radial('cold','#c4d0b5',.27)
b=rect(0,0,W,H,'url(#sky)')
# Mist and distant jagged skyline through the open windows.
for x,y,rx,ry in [(580,180,650,350),(1530,110,580,360),(2530,200,680,420)]:b+=ell(x,y,rx,ry,'url(#cold)')
for layer,base,fill in [(0,335,'#4f5b53'),(1,389,'#34423d'),(2,444,'#242f2b')]:
 pts=[(-60,base)];x=-60
 while x<W+70:
  pts.append((x,base-rng.randint(18,95)-int(22*math.sin(x/170))))
  x+=rng.randint(28,95)
 pts += [(W+70,base+105),(-60,base+105)]
 b+=path('M '+' L '.join(f'{x} {y}' for x,y in pts)+'Z',fill,'none',.4,.66)
for x in [140,520,750,1390,1660,2110,2710,3050]:
 y=rng.randint(255,355); w=rng.randint(25,48);b+=path(f'M{x} 435 V{y} h{w*.25} v-19 l{w*.25} -28 {w*.25} 28 v19 h{w*.25} V435Z','#26332e','none',.4,.75)
# Thin fog bands and gnarled distant branches.
for i in range(25):b+=ell(rng.randrange(W),rng.randrange(260,475),rng.randint(120,400),rng.randint(12,40),'url(#mist)',rng.uniform(.3,.8))
for x in [300,1030,1960,2880]:
 y=465; b+=path(f'M{x} {y} Q{x-18} 340 {x-9} 275 Q{x+2} 355 {x+6} {y}Z','#28342f')
 for k in range(5):
  y=300+k*24;sign=(-1)**k; b+=path(f'M{x-8} {y+30} Q{x+sign*25} {y+5} {x+sign*58} {y-25} Q{x+sign*37} {y+9} {x-5} {y+35}Z','#28342f')
# Gothic ribs, irregular masonry, ruined arch silhouettes. Make each bay distinct.
columns=[-60,340,745,1150,1600,2055,2470,2870,3270]
for i in range(len(columns)-1):
 x=columns[i]; nx=columns[i+1]; mid=(x+nx)/2; top=32+rng.randint(-38,25); spring=196+rng.randint(-20,20)
 left=x+54; right=nx-35
 # open arch surrounding stone fill (evenodd leaves open center)
 d=f'M{x-10} 0 H{nx+10} V{floor} H{x-10}Z M{left} {floor} V{spring} Q{left} {spring-66} {mid} {top} Q{right} {spring-66} {right} {spring} V{floor}Z'
 b+=f'<path d="{d}" fill="url(#far)" fill-rule="evenodd"/>'
 for off,st,w in [(0,'#101817',22),(5,'#4d564a',9),(13,'#343f36',6),(19,'#202b26',4)]:
  b+=path(f'M{left-off} 472 V{spring} Q{left-off} {spring-66-off} {mid} {top-off} Q{right+off} {spring-66-off} {right+off} {spring} V472','none',st,w,.94)
 # Delicate tracery in selected bays, other arches broken open.
 if i in (1,3,5,7):
  for xx in [mid-72,mid,mid+72]:
   b+=path(f'M{xx} 432 V{spring+18} Q{xx} {spring-5} {mid} {top+34}','none','#34433a',7)
   b+=path(f'M{xx-2} 426 V{spring+22} Q{xx-2} {spring} {mid} {top+36}','none','#657063',1.3,.6)
  b+=ell(mid,top+100,35,35,'none')+f'<circle cx="{mid}" cy="{top+100}" r="30" fill="none" stroke="#34443a" stroke-width="8"/>'
  for a in range(6):
   theta=a*math.tau/6;b+=path(f'M{mid} {top+100} L{mid+math.cos(theta)*26} {top+100+math.sin(theta)*26}','none','#34443a',3.5)
 # masonry panels and narrow rail across lower openings.
 b+=path(f'M{left+12} 469 V419 H{right-10} V469Z','#27332d','#1a2420',1)
 for xx in range(int(left+24),int(right-15),39):b+=path(f'M{xx} 461 V437 Q{xx+8} 425 {xx+15} 437 V461Z','#1b2823','#465244',1)
 b+=rect(left+9,414,right-left-17,5,'#626959')+rect(left+7,419,right-left-14,5,'#1c2822')
 if i in (0,4,6):
  bx=mid-48;b+=path(f'M{bx} 63 h70 l-2 145 -14 -10 -13 20 -14 -16 -19 11 -8 -28Z','#44372c','#1c241f',1)+path(f'M{bx+7} 69 h56 v120 l-13 -9 -16 16 -15 -15 -12 7Z','none','#857252',1,.55)
  b+=path(f'M{mid-13} 100 l9 19 12 -18 -4 27 14 10 -22 -2 -12 16 4 -24 -10 -11Z','#9a8254','none',1,.55)
 # Stone columns with joints, weathering, bases and capitals.
 cx=x+14
 b+=rect(cx-30,0,63,472,'url(#stone)')+rect(cx-20,0,8,471,'#727461','opacity=".55"')+rect(cx+17,0,10,471,'#131d19','opacity=".7"')
 for y in range(19,455,34):
  yy=y+rng.randint(-4,4); b+=path(f'M{cx-29} {yy} l20 -2 17 2 23 -1','none','#1b2420',2,.85)+path(f'M{cx-24} {yy+2} l20 -1','none','#87836a',.7,.48)
  if rng.random()<.5:b+=path(f'M{cx+rng.randint(-15,15)} {yy} l-4 8 5 6 -2 10','none','#1b2721',.8,.8)
 for yy,ww,hh in [(44,85,13),(58,75,10),(440,80,10),(450,91,14),(465,105,12)]:
  b+=rect(cx-ww/2,yy,ww,hh,'url(#edge)')+path(f'M{cx-ww/2} {yy} h{ww}','none','#8d8972',1.2,.55)+path(f'M{cx-ww/2} {yy+hh} h{ww}','none','#161e1a',2)
 # Torch niches: asymmetric warm pools, bracket and tiny flame.
 if i in (1,2,4,6):
  lx=x+69; ly=300+rng.randint(-27,27); b+=ell(lx,ly,205,190,'url(#light)',.7)+ell(lx,ly,74,86,'url(#light)',.65)
  b+=path(f'M{lx-16} {ly+38} Q{lx-19} {ly+18} {lx} {ly+16} V{ly+6}','none','#171c18',5)+path(f'M{lx-10} {ly+9} h20 l-5 13 h-10Z','#3f3728','#a38a5b',1)
  b+=path(f'M{lx-7} {ly+8} Q{lx-12} {ly-1} {lx-2} {ly-12} Q{lx+3} {ly-21} {lx+2} {ly-30} Q{lx+15} {ly-9} {lx+7} {ly+7}Z','#cc8443','none',1,.9)+path(f'M{lx-3} {ly+8} Q{lx-6} {ly-3} {lx+2} {ly-16} Q{lx+7} {ly-2} {lx+4} {ly+8}Z','#f1d59c')
# Flat physical floor: stone slab top and deep side elevation; no perspective/depth lanes.
b+=rect(0,477,W,23,'#3f463b')+rect(0,497,W,3,'#777762')+rect(0,500,W,H-floor,'url(#earth)')
for row in range(7):
 y=500+row*39; x=-rng.randint(25,140)
 while x<W:
  w=rng.randint(67,164); h=38
  fill=rng.choice(['#32382e','#30352c','#383a30','#2b322b','#292e27']) if row<2 else rng.choice(['#202720','#252c25','#1d241f','#232923'])
  b+=path(f'M{x+1} {y+2} l{w-4} 1 2 {h-5} -{w-3} 1Z',fill,'#151e19',1,.95)+path(f'M{x+3} {y+4} l{w-9} 0','none','#69705d',.85,.35 if row<3 else .13)
  if rng.random()<.5:b+=path(f'M{x+w*.5} {y+3} l-5 9 8 5 -4 9','none','#171f1a',.8,.7)
  x+=w
b+=path(f'M0 501 H{W}','none','#a09977',1.2,.65)+rect(0,503,W,6,'#181e18')
# Small rocks, grass tufts, occasional skull-like debris at the back edge (non-obstructing).
for i in range(115):
 x=rng.randrange(W); y=rng.randint(481,496); a=rng.randint(3,13); b+=path(f'M{x-a} {y} l{a*.5} -{a*.45} {a*.75} -{a*.12} {a*.72} {a*.57}Z','#30372c','#202820',.5)+path(f'M{x-a*.5} {y-a*.45} l{a*.75} -{a*.12}','none','#7b7d66',.55,.55)
for x in [90,480,885,1330,1740,2310,2790,3100]:
 for j in range(12):
  dx=rng.uniform(-16,16); h=rng.randint(4,23); b+=path(f'M{x+dx} 493 Q{x+dx-2} {493-h*.6} {x+dx+rng.randint(-9,9)} {493-h}','none',rng.choice(['#525d43','#666c4d','#394636']),rng.uniform(.6,1.3),.65)
# Hand-inked wear and speckling. Larger mottling is added during raster export.
for i in range(2600):
 x=rng.randrange(W); y=rng.randrange(H); col=rng.choice(['#8d8d70','#141e1a','#727d6d']); b+=path(f'M{x} {y} l{rng.randint(1,9)} {rng.randint(-1,2)}','none',col,rng.choice([.4,.55,.8]),rng.uniform(.045,.18))
# Lower foreground fades into darkness, framing the playable platform.
D+=grad('fade',[('0','#151b17'),('1','#101513')],x2='0%',y2='100%')
b+=rect(0,685,W,175,'url(#fade)','opacity=".8"')
save('cathedral',W,H,b,D,scale=1)
