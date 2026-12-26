from pathlib import Path
import re, struct, json, math
root=Path(__file__).resolve().parents[1]
files=sorted((root/'assets').glob('*.glb'))
assert len(files)==26, len(files)
for p in files:
 b=p.read_bytes(); magic,version,length=struct.unpack_from('<4sII',b);assert magic==b'glTF' and version==2 and length==len(b),p.name
 size,kind=struct.unpack_from('<II',b,12);assert kind==0x4e4f534a
 data=json.loads(b[20:20+size]);assert data['meshes'] and data['materials'] and data['nodes'],p.name
 for acc in data['accessors']:
  assert acc['count']>0 and all(math.isfinite(v) for v in acc.get('min',[])+acc.get('max',[])),p.name
 print('GLB container and metadata valid:',p.name)
for p in [root/'project.godot',root/'main.tscn',*(root/'scripts').glob('*.gd')]:
 for res in re.findall(r'res://([^"\n]+)',p.read_text()):
  if res.endswith('/'):continue
  assert (root/res).exists(),(p.name,res)
 print('Literal project references exist:',p.name)
for prefix in ('warden','hollow'):
 for part in ('torso','head','upperarm','forearm','thigh','shin','boot'):
  assert (root/'assets'/f'{prefix}_{part}.glb').is_file()
for n in ['sword','pillar','arch','lantern','wall','rubble']+[f'tile_{i}' for i in range(6)]:assert (root/'assets'/f'{n}.glb').is_file()
print('All dynamic asset names present.')
print('PASS: package checks only; GDScript parsing, Godot execution and Blender export not checked.')
