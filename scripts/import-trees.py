"""Import all 27 summer tree types, preserving original textured meshes and attribution."""
import json,struct,zipfile,sys,copy
from pathlib import Path
root=Path(__file__).resolve().parents[1]; out=root/'public/town'; out.mkdir(exist_ok=True)
with zipfile.ZipFile(sys.argv[1]) as z:
 d=json.loads(z.read('scene.gltf')); raw=z.read('scene.bin'); buf=bytearray(); views=[]; access=[]; meshes=[]; nodes=[]; materials=[]; textures=[]; images=[]; samplers=[]; meta=[]
 offsets={}
 def append(data,**kw):
  while len(buf)%4:buf.append(0)
  key=bytes(data)
  if key not in offsets:
   offsets[key]=len(buf)
   buf.extend(data)
  views.append(dict(buffer=0,byteOffset=offsets[key],byteLength=len(data),**kw))
  return len(views)-1
 def remap(arr,old,fn,cache):
  if old not in cache:cache[old]=len(arr);arr.append(None);arr[cache[old]]=fn(old)
  return cache[old]
 vc={};ac={};mc={};tc={};ic={};sc={}
 def view(i):
  v=d['bufferViews'][i];o=v.get('byteOffset',0);return append(raw[o:o+v['byteLength']],**{k:v[k] for k in ('byteStride','target') if k in v})
 def accessor(i):
  a=copy.deepcopy(d['accessors'][i]); v=d['bufferViews'][a['bufferView']]; size={5121:1,5123:2,5125:4,5126:4}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; stride=v.get('byteStride',size); start=v.get('byteOffset',0)+a.pop('byteOffset',0); length=(a['count']-1)*stride+size; data=bytearray(raw[start:start+length]);
  if i in color_accessors and a['type']=='VEC4' and a['componentType']==5126:
   for row in range(a['count']):struct.pack_into('<f',data,row*stride+12,1.0)
   a['min'][3]=a['max'][3]=1.0
  a['bufferView']=append(data,**{k:v[k] for k in ('byteStride','target') if k in v});return a
 def image(i):
  a=d['images'][i];return dict(bufferView=append(z.read(a['uri'])),mimeType='image/png',name=a.get('name',a['uri']))
 def texture(i):
  a=copy.deepcopy(d['textures'][i]);a['source']=remap(images,a['source'],image,ic)
  if 'sampler' in a:a['sampler']=remap(samplers,a['sampler'],lambda j:d['samplers'][j],sc)
  return a
 def material(i):
  a=copy.deepcopy(d['materials'][i]);
  for obj in [a,a.get('pbrMetallicRoughness',{})]:
   for k,v in obj.items():
    if k.endswith('Texture') and isinstance(v,dict):v['index']=remap(textures,v['index'],texture,tc)
  return a
 color_accessors={p['attributes']['COLOR_0'] for m in d['meshes'] for p in m['primitives'] if 'COLOR_0' in p['attributes']}
 roots=[]
 for index,i in enumerate(d['nodes'][82]['children']):
  n=d['nodes'][i]; name=n['name'].split(' (')[0]; children=[]; bounds=[]; triangles=0
  for j in n['children']:
   m=copy.deepcopy(d['meshes'][d['nodes'][j]['mesh']]);
   for p in m['primitives']:
    bounds.append(d['accessors'][p['attributes']['POSITION']]);triangles+=d['accessors'][p['indices']]['count']//3
    p['attributes']={k:remap(access,v,accessor,ac) for k,v in p['attributes'].items()};p['indices']=remap(access,p['indices'],accessor,ac);p['material']=remap(materials,p['material'],material,mc)
   children.append(len(nodes));nodes.append(dict(mesh=len(meshes),name=f'tree_{index}_part_{len(children)}'));meshes.append(m)
  roots.append(len(nodes));nodes.append(dict(name=f'tree_{index}',children=children))
  radius=max(abs(a[k][axis]) for a in bounds for k in ('min','max') for axis in (0,2))*1.42
  meta.append(dict(id=index,name=name,height=round(max(a['max'][1] for a in bounds),3),radius=round(radius,3),triangles=triangles))
 while len(buf)%4:buf.append(0)
 gltf=dict(asset={'version':'2.0','generator':'Fahrstadt tree importer'},scene=0,scenes=[{'nodes':roots}],nodes=nodes,meshes=meshes,materials=materials,textures=textures,images=images,samplers=samplers,accessors=access,bufferViews=views,buffers=[{'byteLength':len(buf)}]); js=json.dumps(gltf,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
 (out/'trees.glb').write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
 (out/'trees-license.txt').write_bytes(z.read('license.txt'));(out/'trees-catalog.json').write_text(json.dumps(meta,indent=2));print(len(meta),'species',len(buf),'bytes')
