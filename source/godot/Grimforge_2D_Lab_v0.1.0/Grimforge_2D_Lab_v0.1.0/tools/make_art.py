from pathlib import Path
import random, math
import cairosvg
R=Path(__file__).resolve().parents[1]; random.seed(41)
def save(name,w,h,body,defs=''):
 s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{body}</svg>'
 (R/'art_source'/f'{name}.svg').write_text(s)
 cairosvg.svg2png(bytestring=s.encode(),write_to=str(R/'assets'/f'{name}.png'))
def path(d,fill,stroke='#171b1d',sw=1.5): return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
def grad(id,a,b,c=None): return f'<linearGradient id="{id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{a}"/><stop offset=".55" stop-color="{b}"/><stop offset="1" stop-color="{c or b}"/></linearGradient>'
def rect(x,y,w,h,fill,extra=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" {extra}/>'
# Original ink-and-brass visual study: parts are separate and can be repainted.
for name,metal,mid,shadow,cloth,trim in [('warden','#d5d1bd','#747f79','#303b3b','#456965','#c5a06c'),('hollow','#a7a18e','#655c58','#302d30','#713f3e','#b48a61')]:
 defs=grad('steel',metal,mid,shadow)+grad('dark',mid,shadow,'#151a1d')+grad('cloth',cloth,shadow,'#1c2428')+grad('gold','#e3c794',trim,'#6c5641')
 # 64x73 torso anchored at hips (32,65), shoulder line y=17
 b=path('M 18 10 Q 32 2 46 10 L 56 21 51 43 43 61 21 64 12 45 8 23Z','url(#cloth)')
 b+=path('M 16 14 30 10 37 15 47 11 51 23 46 43 37 48 25 44 15 33Z','url(#steel)')
 b+=path('M 17 16 29 14 34 20 28 37 16 32Z',metal,'none')+path('M 37 17 46 15 48 25 43 39 35 43 32 38Z','url(#dark)')
 b+=path('M 17 36 31 44 46 40 45 47 33 52 19 46Z','url(#steel)')+path('M 21 47 33 53 44 49 42 56 23 58Z','url(#dark)')
 b+=path('M 20 54 44 54 45 61 19 63Z','#372d29')+rect(29,54,10,9,'url(#gold)','rx="1" stroke="#362b27"')+rect(32,57,4,3,'#24252a')
 b+=path('M 19 62 13 72 25 69 33 72 46 68 43 61Z','url(#cloth)')
 for x,y in [(18,24),(44,22),(22,43),(41,44)]:b+=f'<circle cx="{x}" cy="{y}" r="1.3" fill="{trim}"/>'
 save(name+'_torso',64,76,b,defs)
 # Helmet in profile, prominent visor, articulated neck
 b=path('M 15 32 13 20 18 7 31 3 45 8 52 21 53 31 45 41 25 42Z','url(#steel)')+path('M 17 19 23 9 31 6 36 9 30 21 21 26Z',metal,'none')
 b+=path('M 29 12 44 11 51 22 58 25 50 30 53 34 44 39 30 36 33 28Z','url(#dark)')+path('M 32 20 49 19 53 25 36 26Z','#12191d')+path('M 38 21 49 21 50 23 38 24Z','#e9ca8e' if name=='warden' else '#f18c65','none')
 b+=path('M 28 28 33 36 45 39 48 45 23 45 17 34Z','url(#steel)')+path('M 31 29 48 30 45 33 33 33Z','#24282a')+path('M 23 9 31 5 35 9 30 13 25 12Z','url(#gold)','none')
 if name=='hollow':b+=path('M 19 12 13 2 23 7 30 3 27 12Z','url(#dark)')
 save(name+'_head',64,49,b,defs)
 # limb sprites pivot centered x=20 y=7. Upper limbs length 30; lower limbs 29.
 for part,length,width in [('upperarm',30,18),('forearm',29,13),('thigh',36,16),('shin',36,13)]:
  w=width; l=length
  b=path(f'M {20-w/2} 6 Q 20 0 {20+w/2} 6 L {20+w/2-2} {l-2} 25 {l+8} 15 {l+8} {20-w/2+2} {l-2}Z','url(#cloth)')
  b+=path(f'M {20-w/2-3} 7 20 3 {20+w/2+2} 9 {20+w/2-1} {l-3} 20 {l+1} {20-w/2} {l-5}Z','url(#steel)')
  b+=path(f'M {20-w/2+1} 10 19 6 18 {l-4} {20-w/2+1} {l-8}Z',metal,'none')
  b+=path(f'M {20-w/2} {l-10} 20 {l-6} {20+w/2-1} {l-10} {20+w/2-1} {l-6} 20 {l-2} {20-w/2} {l-6}Z','url(#dark)')
  b+=f'<circle cx="20" cy="{l-1}" r="2" fill="{trim}"/>'
  if part=='upperarm':b+=path('M 8 5 19 1 33 9 32 18 22 23 8 17Z','url(#steel)')+path('M 8 5 19 1 26 6 14 9 8 13Z',metal,'none')
  if part=='forearm':b+=path(f'M 13 {l-1} 25 {l-1} 27 {l+10} 22 {l+14} 15 {l+11}Z','url(#dark)')
  save(name+'_'+part,40,l+17,b,defs)
 b=path('M 9 3 25 2 28 15 43 18 47 25 44 28 7 28 4 23Z','url(#dark)')+path('M 10 5 24 5 27 16 42 19 44 23 15 22 8 17Z','url(#steel)')+path('M 5 25 45 25 44 28 7 28Z','#14191b')
 save(name+'_boot',50,32,b,defs)
 b=path('M 39 4 Q 22 -1 10 18 L 5 70 0 112 20 100 27 114 43 98 59 109 52 60 54 14Z','url(#cloth)')+path('M 15 14 27 8 18 87 7 102Z',cloth,'none')+path('M 35 11 43 14 42 98 33 105Z',shadow,'none')+path('M 13 16 21 12 17 39 11 51Z',trim,'none',0)
 save(name+'_cloak',64,116,b,defs)
# sword horizontal +X, grip center (17,16)
d=grad('s','#f5e9c8','#a3b5b5','#41565b')+grad('g','#e9c690','#977047','#473a30')
b=path('M 4 13 23 13 23 19 4 19Z','#352e2c')+path('M 1 11 7 11 10 16 7 21 1 21 0 16Z','url(#g)')+path('M 24 4 30 7 29 13 38 14 38 18 29 19 30 25 24 28 22 19 22 13Z','url(#g)')+path('M 30 11 97 10 116 16 97 22 30 21Z','url(#s)')+path('M 33 13 98 12 110 16 33 16Z','#ecdfc6','none')+path('M 33 17 109 17 97 20 33 19Z','#566d73','none')
save('sword',120,32,b,d)
# layered painted-vector cathedral panorama, no reference-image extraction
W,H=3200,860
D=grad('sky','#10191f','#293d43','#131f25')+grad('wall','#1e2a31','#344549','#141e24')+grad('stone','#52605f','#344449','#1d292e')+grad('floor','#4e5550','#303e40','#182429')+'''<radialGradient id="mist"><stop stop-color="#8ba2a1" stop-opacity=".24"/><stop offset="1" stop-color="#8ba2a1" stop-opacity="0"/></radialGradient><radialGradient id="glow"><stop stop-color="#edb66e" stop-opacity=".45"/><stop offset=".35" stop-color="#c9864d" stop-opacity=".13"/><stop offset="1" stop-color="#b67c42" stop-opacity="0"/></radialGradient>'''
b=rect(0,0,W,H,'url(#sky)')
for x in range(-100,W+300,420):
 b+=f'<ellipse cx="{x+210}" cy="195" rx="230" ry="310" fill="url(#mist)"/>'
 b+=path(f'M {x+20} 438 V 65 Q {x+20} 0 {x+210} -95 Q {x+400} 0 {x+400} 65 V 438Z','#1c2a30','#121d23',4)
 b+=path(f'M {x+70} 429 V 158 Q {x+70} 76 {x+210} 18 Q {x+350} 76 {x+350} 158 V 429Z','#111c22','#405052',7)
 b+=path(f'M {x+83} 420 V 161 Q {x+83} 90 {x+210} 35 Q {x+337} 90 {x+337} 161 V 420Z','#263b41','#16262b',5)
 for k in range(3):
  xx=x+130+k*80
  b+=path(f'M {xx-24} 374 V 175 Q {xx-24} 150 {xx} 127 Q {xx+24} 150 {xx+24} 175 V 374Z','#667b7a','#18272d',4)
  b+=rect(xx-2,168,4,206,'#26383b')+rect(xx-24,245,48,4,'#26383b')
 b+=path(f'M {x+77} 421 V 408 H {x+344} V 421Z','#485658','#202c31')
 # columns, sculpted plinths
 b+=rect(x+5,0,48,437,'url(#stone)')+rect(x+10,0,8,435,'#526260')+rect(x+40,0,8,435,'#18282c')
 for y in range(20,400,52): b+=path(f'M {x+5} {y} H {x+53}','none','#1a292d',2)
 b+=rect(x-4,377,68,17,'#596362')+rect(x-13,394,86,24,'url(#stone)')+rect(x-20,417,99,17,'#172328')
 # banners, torn dark teal
 if (x//420)%2==0:
  b+=path(f'M {x+58} 55 H {x+104} V 245 L {x+90} 228 {x+77} 252 {x+58} 232Z','#354d4b','#15262c',2)+path(f'M {x+64} 64 H {x+98} V 221 L {x+81} 204 {x+64} 228Z','none','#697c73',1)
 # lanterns on every bay
 lx=x+55; ly=288
 b+=f'<ellipse cx="{lx}" cy="{ly}" rx="150" ry="172" fill="url(#glow)"/>'
 b+=path(f'M {lx-18} {ly-28} h 28 l -3 10 h -22Z','#21262a','#ad8c65',2)+rect(lx-13,ly-16,20,35,'#d7a160','stroke="#24272a" stroke-width="3"')+rect(lx-5,ly-15,5,34,'#4b4236')+path(f'M {lx-17} {ly+20} h 27 l -4 6 h -18Z','#1d2528','#9d805e')
# perspective floor, floor y=432 corresponds to world 390; depth lanes extend below
b+=rect(0,435,W,425,'url(#floor)')
for row,y in enumerate([435,459,490,529,575,634,714,820]):
 b+=path(f'M 0 {y} H {W}','none','#142327',3)
 for x in range(-120,W+120,random.choice([112,140,160])):
  xx=x+(row%2)*55
  b+=path(f'M {xx} {y} l -{10+row*3} {20+row*7}','none','#1b2c30',2)
  if random.random()<.4:b+=path(f'M {xx+9} {y+5} l 35 1 -8 2 -29 1Z','#62716b','none')
for i in range(2400):
 x=random.randrange(W); y=random.randrange(50,H); a=random.choice(['#9aa69a','#101d22','#62756f']); b+=f'<path d="M{x} {y} l{random.randint(1,13)} {random.randint(-2,2)}" stroke="{a}" stroke-opacity=".13" stroke-width="1"/>'
# edge details and roots
for x in range(100,W,360):
 b+=path(f'M {x} 436 q 18 -6 28 -24 l 7 15 24 9 -36 -1Z','#202c2f','#19262a',1)
 b+=path(f'M {x+5} 436 l 10 -6 13 4 -5 3Z','#56605b','none')
save('cathedral',W,H,b,D)
