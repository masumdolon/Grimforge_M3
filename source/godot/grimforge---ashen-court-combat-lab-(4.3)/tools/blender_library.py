"""Run in Blender 4.x: blender --background --python tools/blender_library.py.
Imports original geometry into editable named collections, writes a .blend library,
and exports each asset individually to the Godot project. Does not modify browser files.
"""
import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]; assets=root/'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
collections=[]
for path in sorted(assets.glob('*.glb')):
    old=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects=set(bpy.data.objects)-old
    col=bpy.data.collections.new(path.stem);scene.collection.children.link(col)
    for obj in objects:
        for src in list(obj.users_collection):src.objects.unlink(obj)
        col.objects.link(obj)
    collections.append((col,path,objects))
(root/'blender').mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender'/'Grimforge_Asset_Library.blend'))
# Export to a staging location first: keep original GLBs safe if export fails.
stage=root/'blender'/'exported';stage.mkdir(exist_ok=True)
for col,path,objects in collections:
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(stage/path.name),export_format='GLB',use_selection=True)
print('Editable library and staged exports complete. Review before replacing assets.')
