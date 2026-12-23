"""Pack the supplied Quaternius OBJ directory into shared vertex-colour meshes."""
from pathlib import Path
import sys,struct,json,math
root=Path(sys.argv[1])
blob=bytearray()
doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[])
def attribute(values):
    i=len(doc['accessors'])
    size=12*len(values)
    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=size))
    doc['accessors'].append(dict(bufferView=i,componentType=5126,count=len(values),type='VEC3',
                                min=list(map(min,zip(*values))),max=list(map(max,zip(*values)))))
    for v in values:blob.extend(struct.pack('<3f',*v))
    return i
def mesh(name,verts):
    pos,norm,col=zip(*verts)
    attrs=dict(POSITION=attribute(pos),NORMAL=attribute(norm),COLOR_0=attribute(col))
    doc['scenes'][0]['nodes'].append(len(doc['nodes']))
    doc['nodes'].append(dict(name=name,mesh=len(doc['meshes'])))
    doc['meshes'].append(dict(primitives=[dict(attributes=attrs)]))
for obj in sorted(root.glob('*.obj')):
    palette={}
    for line in obj.with_suffix('.mtl').read_text().splitlines():
        if line.startswith('newmtl '):key=line.split()[1]
        if line.startswith('Kd '):palette[key]=tuple(map(float,line.split()[1:]))
    palette.update(Headlights=(.96,.94,.79),TailLights=(.86,.015,.009),Windows=(.045,.105,.148))
    points=[];normals=[];faces=[]
    for line in obj.read_text().splitlines():
        s=line.split()
        if not s:continue
        if s[0]=='o':part=s[1]
        if s[0]=='v':points.append(tuple(map(float,s[1:])))
        if s[0]=='vn':normals.append(tuple(map(float,s[1:])))
        if s[0]=='usemtl':colour=palette[s[1]]
        if s[0]=='f':
            for j in range(3,len(s)):
                for ref in (s[1],s[j-1],s[j]):
                    v,_,n=ref.split('/')
                    faces.append((part,points[int(v)-1],normals[int(n)-1],colour))
    xs,ys,zs=zip(*points)
    sx=1.79/(max(xs)-min(xs));sz=4/(max(zs)-min(zs));sy=1.12*sz
    def vertex(v,n,c):
        x,y,z=v
        normal=(-n[0]/sx,n[1]/sy,-n[2]/sz)
        return ((-x*sx,(y-min(ys))*sy-.61,((max(zs)+min(zs))/2-z)*sz),tuple(t/math.hypot(*normal) for t in normal),c)
    mesh(obj.stem,[vertex(v,n,c) for _,v,n,c in faces])
    if obj.stem=='NormalCar1':
        mesh('DrivingBody',[vertex(v,n,c) for part,v,n,c in faces if 'Wheel' not in part])
        rim=[vertex(v,n,c) for part,v,n,c in faces if 'FrontLeftWheel' in part]
        axes=list(zip(*(v for v,n,c in rim)))
        def centre(v):
            return tuple((v[i]-(min(a)+max(a))/2)*size/(max(a)-min(a)) for i,(a,size) in enumerate(zip(axes,[.21,.64,.64])))
        mesh('DrivingWheel',[(centre(v),n,c) for v,n,c in rim])
doc['buffers']=[dict(byteLength=len(blob))]
data=json.dumps(doc,separators=(',',':')).encode()
data+=b' '*(-len(data)%4)
out=struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(blob),len(data),b'JSON')+data+struct.pack('<I4s',len(blob),b'BIN\0')+blob
Path('public/models/fleet.glb').write_bytes(out)
