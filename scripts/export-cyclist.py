"""Run blender -b -Y XavierBike_VARIANT.blend -P scripts/export-cyclist.py from project root."""
import bpy as b, os, math
from mathutils import Vector, Matrix
from math import sin, cos, pi
variant = os.path.basename(b.data.filepath).split('_')[-1].split('.')[0]
scene=b.context.scene
arm=b.data.objects['Armature']
bike=b.data.objects['tireShape1']
scale=bike.dimensions.z/.70
def paint(name, rgb):
    m=b.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.roughness=.78
    return m
dark=paint('Rubber',(.018,.022,.03))
metal=paint('Spokes',(.34,.38,.43))
frame=paint('Enamel',{'child':(.07,.5,.5),'woman':(.63,.13,.06),'dressed':(.055,.19,.41)}[variant])
hair=paint('Hair',(.05,.024,.016))
colors={'Hair':hair,'Ponytail':hair,'Shorts':paint('Denim',(.025,.046,.09)),
        'Shoes':paint('Trainers',(.7,.74,.77)),'Frame':frame,
        'Body':paint('Skin',(.65,.35,.21) if variant!='dressed' else (.41,.185,.092))}
for o in scene.objects:
    if o.type!='MESH':continue
    if o.name!='TShirt':
        o.data.materials.clear()
        o.data.materials.append(colors.get(o.name,dark))
    if o.name.startswith('tire'):
        o.data.materials.append(metal)
        for f in o.data.polygons:
            p=o.matrix_world@f.center-o.matrix_world.translation
            f.material_index=int(math.hypot(p.y,p.z)<.31*scale)
    if o.name=='Frame':
        o.data.materials.append(dark)
        for f in o.data.polygons:
            p=o.matrix_world@f.center
            if p.z>.89*scale:f.material_index=1
    if len(o.data.vertices)>1500:
        dec=o.modifiers.new('Game mesh','DECIMATE')
        dec.ratio=.1 if o.name=='Hair' else .34
        b.context.view_layer.objects.active=o
        b.ops.object.modifier_move_to_index(modifier=dec.name,index=0)
        b.ops.object.modifier_apply(modifier=dec.name)
# Solve each two-bone chain in world space, keeping the shoes parallel to the ground.
scene.frame_start=1
scene.frame_end=25
scene.render.fps=24
world=arm.matrix_world.copy()
for side,sign in [('Left',1),('Right',-1)]:
    bones=[arm.pose.bones['mixamorig:'+side+k] for k in ('UpLeg','Leg','Foot')]
    rest=[world@p.matrix for p in bones]
    hip,knee,ankle=[m.translation for m in rest]
    a,b0=knee-hip,ankle-knee
    for i in range(25):
        phase=i*pi/12
        foot=ankle+Vector((0,sign*.122*(1-cos(phase)),-sign*.122*sin(phase)))*scale
        axis=foot-hip
        length=axis.length
        axis.normalize()
        pole=Vector((.12*sign,-1,0))
        bend=(pole-axis*axis.dot(pole)).normalized()
        along=(a.length_squared-b0.length_squared+length**2)/(2*length)
        joint=hip+axis*along+bend*math.sqrt(max(0,a.length_squared-along**2))
        for bone,m,pos,rot in zip(bones,rest,[hip,joint,foot],[a.rotation_difference(joint-hip),b0.rotation_difference(foot-joint),None]):
            target=rot.to_matrix().to_4x4()@m if rot else m.copy()
            target.translation=pos
            bone.rotation_mode='QUATERNION'
            bone.matrix=world.inverted()@target
            b.context.view_layer.update()
            bone.keyframe_insert('rotation_quaternion',frame=1+i)
scene.frame_set(1)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/models/cyclists/'+variant+'.glb'),export_format='GLB',export_animation_mode='ACTIVE_ACTIONS',export_force_sampling=True,export_yup=True,export_cameras=False,export_lights=False)
