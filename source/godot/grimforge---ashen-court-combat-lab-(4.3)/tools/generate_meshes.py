"""Original low-poly asset geometry. Python/trimesh offline fallback; Blender authoring import in blender_library.py."""
from pathlib import Path
import math, random
import numpy as np
import trimesh as tm
ROOT=Path(__file__).resolve().parents[1]/'assets'; ROOT.mkdir(exist_ok=True)
P={
 'iron':('#48545a',.58,.52),'edge':('#899c9e',.7,.37),'dark':('#1b252b',.3,.75), 'gold':('#a18148',.7,.52),
 'skin':('#a69a85',0,.9),'cloth':('#28575a',0,.86),'enemycloth':('#72362e',0,.86),'enemyiron':('#62554a',.45,.68),
 'leather':('#392c26',0,.88),'blade':('#c1d0ce',.82,.30),'stone':('#4b5150',0,.97),'stone2':('#555957',0,.98),
 'stone3':('#414b4c',0,.98),'stone4':('#666861',0,.94),'grout':('#242c2e',0,1),'moss':('#39483c',0,1),
 'flame':('#ffb561',0,.4),'black':('#15191d',0,1),'silver':('#aeb4ad',.6,.55)}
def material(key):
 h,m,r=P[key]; rgba=[int(h[i:i+2],16)/255 for i in (1,3,5)]+[1]; return tm.visual.material.PBRMaterial(name=key,baseColorFactor=rgba,metallicFactor=m,roughnessFactor=r,emissiveFactor=[1,.43,.09] if key=='flame' else [0,0,0])
class Asset:
 def __init__(self):self.parts={}
 def add(self,m,k):self.parts.setdefault(k,[]).append(m);return m
 def ring(self,rows,k,n=8,rot=math.pi/8):
  # y, x-radius, z-radius, x offset, z offset; faceted tailored profiles
  v=[];f=[]
  for y,rx,rz,x,z in rows:
   for i in range(n):
    a=2*math.pi*i/n+rot;v.append([x+rx*math.cos(a),y,z+rz*math.sin(a)])
  for j in range(len(rows)-1):
   for i in range(n):
    a=j*n+i;b=j*n+(i+1)%n;c=b+n;d=a+n;f.extend([[a,c,b],[a,d,c]])
  for i in range(1,n-1):f.extend([[0,i,i+1],[(len(rows)-1)*n,(len(rows)-1)*n+i+1,(len(rows)-1)*n+i]])
  m=tm.Trimesh(v,f,process=True);m.fix_normals();return self.add(m,k)
 def box(self,pos,size,k,bevel=.035,angle=0):
  h=np.array(size)/2; b=min(bevel,min(h)*.65);pts=[]
  for axis in range(3):
   for signs in np.ndindex(2,2,2):
    s=np.array(signs)*2-1; p=(h-b)*s;p[axis]=h[axis]*s[axis];pts.append(p)
  m=tm.convex.convex_hull(pts);m.apply_transform(tm.transformations.rotation_matrix(angle,[0,1,0]));m.apply_translation(pos);return self.add(m,k)
 def sphere(self,pos,scale,k,sub=1):
  m=tm.creation.icosphere(subdivisions=sub);m.apply_scale(scale);m.apply_translation(pos);return self.add(m,k)
 def poly(self,v,f,k):
  m=tm.Trimesh(v,f,process=True);m.fix_normals();return self.add(m,k)
 def save(self,name):
  scene=tm.Scene()
  for k,parts in self.parts.items():
   m=tm.util.concatenate(parts);m.visual=tm.visual.TextureVisuals(material=material(k));scene.add_geometry(m,geom_name=k,node_name=k)
  (ROOT/(name+'.glb')).write_bytes(scene.export(file_type='glb'))
def figure(prefix,cloth,iron):
 a=Asset();a.ring([(-.13,.21,.145,0,0),(.06,.24,.17,0,0),(.34,.30,.18,0,0),(.51,.34,.19,0,0),(.62,.22,.13,0,0)],cloth,10)
 a.ring([(.04,.23,.17,0,.015),(.18,.25,.18,0,.015),(.44,.32,.21,0,.025),(.54,.24,.18,0,.02)],iron,8)
 for i in range(3):a.box((0,.08+i*.105,.181+i*.011),(.36+i*.028,.074,.065), 'dark' if i==0 else iron,.025)
 a.ring([(-.07,.245,.18,0,0),(.015,.25,.185,0,0)],'leather',10);a.box((0,-.025,.193),(.13,.11,.045),'gold',.022)
 a.ring([(.50,.19,.13,0,0),(.62,.15,.13,0,0),(.65,.14,.13,0,0)],'edge',8)
 # separate cloak-like hanging panels, shaped to torso, open lower hem
 for s in [-1,1]:
  a.poly([[s*.10,.43,-.16],[s*.28,.43,-.12],[s*.29,-.44,-.22],[s*.03,-.51,-.27],[s*.09,.43,-.19],[s*.28,.43,-.15],[s*.29,-.44,-.25],[s*.03,-.51,-.30]],[[0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]],cloth)
  a.box((s*.15,.35,.205),(.065,.33,.055),'leather',.017, s*.12)
  a.sphere((s*.16,.47,.218),(.036,.036,.025),'gold',0)
 a.save(prefix+'_torso')
 a=Asset();a.ring([(-.06,.135,.12,0,0),(.05,.18,.16,0,0),(.24,.19,.165,0,-.015),(.34,.13,.14,0,-.035),(.40,.035,.035,0,-.035)],cloth,9)
 a.ring([(.005,.12,.095,0,.07),(.09,.13,.12,0,.075),(.22,.14,.13,0,.075),(.275,.105,.09,0,.05)],'dark',8)
 a.ring([(.01,.09,.09,0,.11),(.07,.105,.11,0,.115),(.155,.13,.10,0,.105)],iron,8)
 a.box((0,.174,.186),(.23,.055,.036),'edge',.01);a.box((0,.11,.223),(.04,.11,.032),'gold',.008)
 for s in [-1,1]:a.box((s*.063,.171,.211),(.064,.020,.014),'black',.003)
 a.save(prefix+'_head')
 a=Asset();a.ring([(-.34,.091,.10,0,0),(-.24,.11,.105,0,0),(-.04,.14,.14,0,0),(.035,.14,.14,0,0)],cloth,8);a.ring([(-.145,.155,.155,0,0),(-.04,.18,.17,0,0),(.07,.14,.14,0,0),(.105,.075,.085,0,0)],iron,7);a.ring([(-.15,.156,.156,0,0),(-.12,.162,.162,0,0)],'edge',7);a.save(prefix+'_upperarm')
 a=Asset();a.ring([(-.31,.075,.075,0,0),(-.22,.09,.088,0,0),(-.03,.12,.105,0,0),(.02,.105,.10,0,0)],iron,8);a.ring([(-.29,.08,.08,0,0),(-.25,.09,.09,0,0)],'gold',8);a.sphere((0,-.35,.015),(.083,.105,.085),'leather',1);a.box((0,-.35,.058),(.13,.12,.055),iron,.025);a.save(prefix+'_forearm')
 a=Asset();a.ring([(-.40,.102,.11,0,0),(-.23,.135,.125,0,0),(-.02,.145,.14,0,0),(.035,.12,.11,0,0)],cloth,8);a.ring([(-.32,.11,.13,0,.015),(-.10,.14,.15,0,.012),(-.06,.13,.13,0,0)],iron,8);a.save(prefix+'_thigh')
 a=Asset();a.ring([(-.39,.08,.09,0,0),(-.22,.105,.105,0,0),(-.04,.11,.10,0,0),(.045,.13,.11,0,0)],'leather',8);a.ring([(-.34,.089,.10,0,.025),(-.18,.11,.12,0,.03),(.005,.12,.13,0,.035)],iron,7);a.sphere((0,.005,.08),(.13,.10,.095), 'edge',0);a.save(prefix+'_shin')
 a=Asset();a.ring([(-.06,.105,.18,0,.06),(-.005,.115,.20,0,.075),(.09,.10,.16,0,.04),(.15,.085,.10,0,0)],'leather',8);a.box((0,.025,.17),(.20,.10,.17),iron,.03);a.save(prefix+'_boot')
figure('warden','cloth','iron');figure('hollow','enemycloth','enemyiron')
a=Asset();a.ring([(-.15,.042,.042,0,0),(.12,.037,.037,0,0)],'leather',8);a.sphere((0,-.16,0),(.067,.055,.06),'gold',1);a.box((0,.15,0),(.32,.062,.075),'gold',.025);a.ring([(.18,.081,.021,0,0),(.25,.075,.028,0,0),(.95,.055,.019,0,0),(1.19,.001,.001,0,0)],'blade',4,0);a.ring([(.22,.018,.031,0,0),(.94,.012,.022,0,0),(1.08,.001,.001,0,0)],'edge',4,0);a.save('sword')
# Original architectural kit: several bevelled stone variants, columns, arch voussoirs and lamps.
rng=random.Random(33)
for i in range(6):
 a=Asset();a.box((0,-.085,0),(1.92,.19,1.92),['stone','stone2','stone3','stone4'][i%4],.055)
 for j in range(4):
  x,z=rng.uniform(-.78,.78),rng.uniform(-.78,.78);a.box((x,.016,z),(rng.uniform(.09,.26),.018,rng.uniform(.06,.18)),'moss' if j==0 else 'stone3',.007,rng.uniform(-3,3))
 if i%2==0:
  x=rng.uniform(-.5,.5);a.box((x,.012,0),(.021,.012,.73),'grout',.004,.7)
 a.save('tile_%d'%i)
a=Asset();a.box((0,.13,0),(1.12,.26,1.12),'stone3',.06);a.box((0,.34,0),(.91,.19,.91),'stone4',.04)
for j in range(6):a.box((0,.61+j*.42,0),(.70,.40,.70),'stone' if j%2 else 'stone2',.045,math.pi/4)
a.box((0,3.0,0),(.98,.18,.98),'stone4',.04);a.box((0,3.18,0),(1.11,.20,1.11),'stone3',.05);a.save('pillar')
a=Asset()
for i in range(9):
 t=math.pi*i/8; m=a.box((0,0,0),(.61,.66,.72),'stone' if i%2 else 'stone4',.05);m.apply_transform(tm.transformations.rotation_matrix(t-math.pi/2,[0,0,1]));m.apply_translation([1.55*math.cos(t),1.55*math.sin(t),0])
a.save('arch')
a=Asset();a.box((0,.20,0),(.34,.09,.34),'dark',.02);a.box((0,.71,0),(.34,.09,.34),'gold',.02);a.ring([(.76,.24,.24,0,0),(.86,.13,.13,0,0),(.90,.03,.03,0,0)],'dark',4,math.pi/4)
for x in [-.13,.13]:
 for z in [-.13,.13]:a.box((x,.46,z),(.035,.48,.035),'gold',.006)
a.ring([(.27,.07,.07,0,0),(.40,.12,.105,0,0),(.57,.065,.055,.02,0),(.65,.008,.008,-.025,0)],'flame',6);a.save('lantern')
a=Asset()
for j in range(3):
 for i in range(3):a.box((i*.65-.65,.2+j*.37,0),(.62,.35,.62),'stone2' if (i+j)%2 else 'stone3',.045)
a.save('wall')
a=Asset()
for i in range(9):a.box((rng.uniform(-.65,.65),rng.uniform(.07,.18),rng.uniform(-.55,.55)),(rng.uniform(.18,.44),rng.uniform(.13,.34),rng.uniform(.19,.5)),['stone','stone3','moss'][i%3],.04,rng.uniform(0,6))
a.save('rubble')
print('Generated',len(list(ROOT.glob('*.glb'))),'GLB files')
