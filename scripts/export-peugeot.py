"""From the project root run blender -b -Y 'CAR-PEUGEOT 206.blend' -P scripts/export-peugeot.py"""
import bpy as b, os
from mathutils import Matrix
scene=b.context.scene
parts={'Peugeot206':[],'Alloy':[]}
palette={
'BADANEH':(.48,.024,.016),'glass':(.025,.055,.086),'chrom':(.65,.69,.74),
'CHERAGH JELO':(.72,.012,.008),'Material.006':(.54,.004,.012),'BACKLIGHT.001':(.67,.78,.88),'Material.003':(.65,.76,.82),
'Material.004':(.53,.57,.62),'Material.009':(.5,.015,.008),'Material.010':(.21,.22,.24),
'LASTIK':(.014,.016,.02)}
mats={}
for m in list(b.data.materials):
    color=palette.get(m.name,(.018,.021,.027))
    new=b.data.materials.new('206_'+m.name)
    new.diffuse_color=(*color,1)
    new.roughness=.24 if m.name in ('BADANEH','glass','chrom') else .61
    new.metallic=.23 if m.name in ('BADANEH','Material.004','chrom') else 0
    mats[m.name]=new
for o in list(scene.objects):
    if o.type!='MESH' or o.name.startswith('PELAK'):continue
    wheel=o.name.startswith(('RING','DISK','tire'))
    if wheel and o.name not in ('RING.001','DISK.001','tire'):continue
    for m in o.modifiers:
        if m.type=='SUBSURF':m.levels=1
        if m.type=='NODES':m.show_viewport=False
    if o.name=='ARM':
        d=o.modifiers.new('Badge','DECIMATE');d.ratio=.08
    obj=o.evaluated_get(b.context.evaluated_depsgraph_get())
    mesh=b.data.meshes.new_from_object(obj)
    # Face game -Z after the glTF Z-up conversion. Centre the alloy about its axle.
    if wheel: mat=Matrix.Diagonal((-.535,-.535,.535,1))@Matrix.Translation((.84,2.85,-2.025))
    else: mat=Matrix.Translation((0,0,-.30))@Matrix.Diagonal((-.535,-.53,.54,1))@Matrix.Translation((2.165,5.41,-2.025))
    mesh.transform(mat@obj.matrix_world)
    for i,m in enumerate(mesh.materials):
        if m:mesh.materials[i]=mats[m.name]
    part=b.data.objects.new('part',mesh)
    scene.collection.objects.link(part)
    parts['Alloy' if wheel else 'Peugeot206'].append(part)
for name,objects in parts.items():
    b.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    b.context.view_layer.objects.active=objects[0]
    b.ops.object.join()
    objects[0].name=name
    b.ops.object.material_slot_remove_unused()
b.ops.object.select_all(action='DESELECT')
for objects in parts.values():objects[0].select_set(True)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/models/peugeot206.glb'),use_selection=True,export_texcoords=False,export_animations=False,export_format='GLB')
