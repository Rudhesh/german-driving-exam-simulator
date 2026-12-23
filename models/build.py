"""Run from the project root with blender -b -t 2 -P models/build.py."""
import bpy, bmesh, math
from math import sin, cos, pi
from pathlib import Path

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces, colors = [], [], []

# Coordinates in simulator metres. Blender uses Z up and looks toward positive Y.
def solid(points, polygons, color):
    base = len(vertices)
    vertices.extend((x, -z, y) for x,y,z in points)
    for poly in polygons:
        faces.append(tuple(base+i for i in poly))
        colors.append(color)

def loft(rings, color):
    n = len(rings[0])
    last = (len(rings)-1)*n
    polys = [list(range(n)), list(range(last,last+n))]
    for j in range(0,last,n):
        for i in range(n):
            a,b = j+i,j+(i+1)%n
            polys.append([a,b,b+n,a+n])
    solid(sum(rings,[]),polys,color)

def box(x,y,z,w,h,d,c,tilt=0):
    loft([[(x+u*w/2,y+v*h/2*cos(tilt)-t*d/2*sin(tilt),
            z+v*h/2*sin(tilt)+t*d/2*cos(tilt))
           for v,t in [(-1,-1),(1,-1),(1,1),(-1,1)]] for u in (-1,1)],c)

def linear(s):
    def channel(i):
        x=int(s[i:i+2],16)/255
        return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return tuple(channel(i) for i in (0,2,4))+(1,)

def finish(name,offset):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    attr=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='CORNER')
    for poly,c in zip(mesh.polygons,colors):
        rgb=linear(c)
        for i in poly.loop_indices:
            attr.data[i].color=rgb
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name+' finish')
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.55
    paint=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    paint.layer_name='Paint'
    mat.node_tree.links.new(paint.outputs['Color'],shader.inputs['Base Color'])
    mesh.materials.append(mat)
    obj.location=offset
    vertices.clear(); faces.clear(); colors.clear()

dark='182534'
glass='30516a'
white='f4f4e9'
def car(name,paint,estate,x):
    # Octagonal body sections with chamfered sills and tapered bonnet.
    def section(z,w,low,top):
        return [(a,b,z) for a,b in [(-w+.07,low),(w-.07,low),(w,low+.09),
              (w,top-.08),(w-.08,top),(-w+.08,top),(-w,top-.08),(-w,low+.09)]]
    loft([section(*v) for v in [(-2,.79,-.245,.23),(-1.79,.874,-.32,.30),
          (-1.04,.89,-.32,.38),(1.6,.89,-.32,.415),(2,.815,-.27,.35)]],paint)
    back=1.64 if estate else 1.26
    high=1.01 if estate else .93
    def top(z,w,h):
        return [(-.82,.31,z),(.82,.31,z),(w,h,z),(-w,h,z)]
    loft([top(-1.14,.795,.39),top(-.42,.687,high),top(back,.687,high),
          top(1.91,.79,.407)],glass)
    box(0,high+.022,(back-.42)/2,1.42,.063,back+.49,paint)
    box(0,high+.01,back+.08,1.49,.062,.18,dark)
    for side in (-1,1):
        for z1,z2,c,w in [(-1.14,-.42,paint,.067),(.22,.22,dark,.093),(1.9,back,paint,.14)]:
            loft([[(side*(a+dx),h,z+dz) for dx,dz in [(-.035,-w/2),(.035,-w/2),(.035,w/2),(-.035,w/2)]]
                for a,h,z in [(.812,.36,z1),(.689,high,z2)]],c)
        if estate:
            box(side*.55,high+.08,.6,.055,.064,1.96,dark)
        box(side*.895,.47,-.82,.21,.115,.18,dark)
        box(side*.873,-.202,0,.058,.084,1.93,dark)
        for z in (.055,1.05):
            box(side*.893,.195,z,.025,.042,.19,dark)
        box(side*.89,.017,.24,.012,.48,.012,'495566')
        box(side*.515,.142,-1.998,.36,.113,.036,'fff6d8')
        box(side*.519,.147,1.998,.358,.112,.032,'b41d30')
        box(side*.525,-.201,1.998,.205,.048,.03,'cf2638')
    for end in (-1,1):
        box(0,-.181,end*1.992,1.55,.14,.044,dark)
        box(0,-.035,end*2.013,.514,.116,.02,white)
        box(-.23,-.035,end*2.026,.046,.115,.01,'1644a2')
    box(0,.138,-2.006,.644,.122,.025,dark)
    box(0,.144,2.008,.678,.047,.02,dark)
    box(0,.144,2.022,.094,.084,.013,'cdd7de')
    # Hatch glass details follow the rear slope on both body styles.
    for i in range(1,6):
        f=i/7
        box(0,.407+(high-.407)*f,1.92+(back-1.91)*f,1.27,.006,.008,'476479')
    box(0,.49,1.929+(back-1.91)*.083/(high-.407),.105,.065,.05,dark)
    box(-.245,.505,1.934+(back-1.91)*.098/(high-.407),.56,.027,.039,dark)
    box(-.38,.528,1.928+(back-1.91)*.121/(high-.407),.585,.021,.036,dark)
    # A fictional FS 23 plate, built from strokes to avoid font dependencies.
    segments=['aefg','acdfg','abdeg','abcdg']
    strokes={'a':(0,3,4,1),'b':(2,1.5,1,3),'c':(2,-1.5,1,3),
             'd':(0,-3,4,1),'e':(-2,-1.5,1,3),'f':(-2,1.5,1,3),'g':(0,0,4,1)}
    for centre,letters in zip([-.154,-.085,.06,.13],segments):
        for letter in letters:
            dx,dy,w,h=strokes[letter]
            box(centre+dx*.012,-.035+dy*.012,2.025,w*.012,h*.012,.005,dark)
    finish(name,(x,0,.61))

car('Learner','ffc21c',False,0)
car('BlueEstate','1878e6',True,3)
car('OrangeEstate','fa741f',True,6)

def rim(radius,x):
    return [(x,radius*cos(i*pi/12),radius*sin(i*pi/12)) for i in range(24)]
loft([rim(.293,-.11),rim(.32,-.085),rim(.32,.085),rim(.293,.11)],'161b23')
for s in (-1,1):
    loft([rim(.209,s*.108),rim(.209,s*.116)],'a3b2bb')
    loft([rim(.181,s*.116),rim(.181,s*.118)],'334252')
    for k in range(6):
        a=k*pi/3
        box(s*.121,.096*cos(a),.096*sin(a),.014,.18,.039,'dfebf1',a)
    loft([rim(.056,s*.124),rim(.056,s*.132)],'9aaab7')
finish('Wheel',(-2,0,.32))

def house(name,wall,roof,floors,x):
    h=3*floors+.25
    box(0,h/2,0,8,h,7,wall)
    box(0,.18,0,8.1,.36,7.1,'897f75')
    loft([[(u,h-.02,-3.5),(u,h-.02,3.5),(u,h+2.42,0)] for u in (-4,4)],wall)
    box(2.36,h+1.68,.72,.68,2.6,.72,'935445')
    box(2.36,h+3,.72,.8,.15,.86,dark)
    for s in (-1,1):
        box(0,h+1.14,s*1.9,8.68,.214,4.7,roof,s*.61)
        box(0,h-.19,s*3.86,8.68,.13,.15,dark)
        box(0,1.11,s*3.54,1.32,2.22,.13,'20515c')
        box(0,1.6,s*3.63,.88,.72,.06,glass)
        box(.45,1.05,s*3.64,.08,.23,.06,'f9c263')
        box(0,2.42,s*3.85,1.95,.15,.91,dark)
        box(0,.085,s*3.82,1.8,.17,.71,'b9b1a3')
        box(s*4.02,h+.82,0,.11,.84,.84,white)
        box(s*4.1,h+.82,0,.08,.65,.65,glass)
        for level in range(floors):
            y=1.66+level*3
            for d in (-1,1):
                for w,t,c in [(1.65,.095,white),(1.39,.162,glass),(.08,.209,white)]:
                    a=1.32 if w<1.6 else 1.58
                    box(d*2.48,y,s*(3.46+t),w,a,.09,c)
                    box(s*(3.96+t),y,d*1.91,.09,a,w,c)
                box(d*2.48,y-.79,s*3.64,1.82,.1,.25,white)
                box(s*4.14,y-.79,d*1.91,.25,.1,1.82,white)
    finish(name,(x,10,0))

house('Cottage','f8e6c6','aa4b34',1,-5)
house('Townhouse','cd7953','394d62',2,5)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'models/Fahrstadt.blend'),compress=True)
for obj in bpy.context.scene.objects:
    obj.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/town.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_materials='NONE')
