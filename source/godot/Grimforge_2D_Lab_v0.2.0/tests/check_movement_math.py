"""Independent numerical checks of formulas mirrored from lab.gd (not GDScript execution)."""
from math import sqrt, cos, pi
from pathlib import Path
import re
s=(Path(__file__).resolve().parents[1]/'scripts/lab.gd').read_text()
def const(name):return float(re.search(r'const '+name+r': float = ([0-9.]+)',s).group(1))
floor=const('GROUND_Y');g=const('GRAVITY');duration=const('DODGE_DURATION')
assert 'player.position.y += player.vertical_velocity*dt+0.5*GRAVITY*dt*dt' in s
assert 'player.vertical_velocity += GRAVITY*dt' in s
assert 'player.vertical_velocity = -sqrt(2.0*GRAVITY*float(tuning.jump_height))' in s
assert 'return 0.5-0.5*cos(PI*clampf(t/duration,0.0,1.0))' in s
assert 'player.position.x += float(a.dir_x)*float(a.distance)*fraction' in s
n=0
for hz in (30,60,120,144):
 dt=1/hz
 for height in (80,130,180):
  y=floor;v=-sqrt(2*g*height);apex=y;land=False
  for step in range(hz*3):
   y+=v*dt+0.5*g*dt*dt;v+=g*dt;apex=min(apex,y)
   if y>=floor:
    y=floor;v=0;land=True;break
  assert land and y==floor and v==0 and abs(floor-apex-height)<0.25
  n+=1
 for distance in (60,170,320):
  for direction in (-1,1):
   x=t=0.;p=lambda t:.5-.5*cos(pi*max(0,min(1,t/duration)))
   while t<duration:
    nt=min(t+dt,duration);x+=direction*distance*(p(nt)-p(t));t=nt
   assert abs(x-direction*distance)<1e-9
   n+=1
print(f'PASS: {n} independent numerical scenarios (jump height/landing and exact dodge displacement). Not an engine test.')
