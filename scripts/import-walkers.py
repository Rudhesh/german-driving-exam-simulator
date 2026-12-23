import struct,zlib,zipfile,numpy as np
import sys
Z=zipfile.ZipFile(sys.argv[1])
def parse(b):
 def node(p):
  end,n,sz,l=struct.unpack_from('<IIIB',b,p);p+=13
  if not end:return None,p
  name=b[p:p+l].decode();p+=l; props=[]
  for _ in range(n):
   t=chr(b[p]);p+=1
   if t in 'YCLIFD':
    f={'Y':'h','C':'?','L':'q','I':'i','F':'f','D':'d'}[t];props.append(struct.unpack_from('<'+f,b,p)[0]);p+=struct.calcsize(f)
   elif t in 'SR':
    k=struct.unpack_from('<I',b,p)[0];p+=4;v=b[p:p+k];p+=k;props.append(v.decode(errors='replace') if t=='S' else v)
   else:
    k,e,s=struct.unpack_from('<III',b,p);p+=12;v=b[p:p+s];p+=s;props.append(np.frombuffer(zlib.decompress(v) if e else v,dtype={'d':'<f8','f':'<f4','i':'<i4','l':'<i8','b':'u1','c':'u1'}[t]))
  ch=[]
  while p<end-13:
   x,p=node(p)
   if x:ch.append(x)
  return (name,props,ch),end
 p=27;out=[]
 while p<len(b)-13:
  x,p=node(p)
  if not x:break
  out.append(x)
 return out

def convert(name):
 import json,copy
 from pathlib import Path
 raw=Path('public/town/walker.glb').read_bytes(); n=struct.unpack_from('<I',raw,12)[0]; j=json.loads(raw[20:20+n]); buf=bytearray(raw[28+n:]);
 o=next(x for x in parse(Z.read('FBX/Male_'+name+'.fbx')) if x[0]=='Objects')[2]
 def child(x,k):return next(y for y in x[2] if y[0]==k)
 def val(x,k):return child(x,k)[1][0]
 g=next(x for x in o if x[0]=='Geometry'); v=val(g,'Vertices').reshape(-1,3)[:,[0,2,1]];v[:,2]*=-1
 normals=val(child(g,'LayerElementNormal'),'Normals').reshape(-1,3)[:,[0,2,1]];normals[:,2]*=-1
 idx=val(g,'PolygonVertexIndex'); mi=val(child(g,'LayerElementMaterial'),'Materials'); mats=[x for x in o if x[0]=='Material']; joints={j['nodes'][k]['name']:i for i,k in enumerate(j['skins'][0]['joints'])}; weights=[[] for _ in v]
 for x in o:
  if x[0]=='Deformer' and x[1][2]=='Cluster':
   bone=x[1][1].split('\0')[0]
   if bone not in joints or not any(y[0]=='Indexes' for y in x[2]):continue
   for i,w in zip(val(x,'Indexes'),val(x,'Weights')):
    if w>0:weights[i].append((joints[bone],w))
 ji=[];we=[]
 for w in weights:
  w=sorted(w,key=lambda a:-a[1])[:4] or [(joints['Body'],1)];total=sum(a[1] for a in w);w+= [(0,0)]*(4-len(w));ji.append([a[0] for a in w]);we.append([a[1]/total for a in w])
 def acc(a,typ,component):
  a=np.asarray(a,dtype={5126:'<f4',5123:'<u2'}[component]);off=len(buf);buf.extend(a.tobytes());view=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes});i=len(j['accessors']);j['accessors'].append({'bufferView':view,'componentType':component,'count':len(a),'type':typ});
  if typ=='VEC3' and component==5126:j['accessors'][-1].update(min=a.min(0).tolist(),max=a.max(0).tolist())
  return i
 groups={};face=[];f=0
 for k,i in enumerate(idx):
  face.append((int(i if i>=0 else -i-1),k))
  if i<0:
   for t in range(1,len(face)-1):groups.setdefault(int(mi[f]),[]).extend([face[0],face[t],face[t+1]])
   face=[];f+=1
 j['materials']=[]
 for m in mats:
  p=next((x[1] for x in child(m,'Properties70')[2] if x[1][0]=='DiffuseColor'),None);rgb=list(p[-3:]) if p else [.3,.3,.3];j['materials'].append({'name':m[1][1].split('\0')[0],'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':rgb+[1],'metallicFactor':0,'roughnessFactor':.75}})
 prim=[]
 for mat,faces in groups.items():
  vi,ni=zip(*faces);prim.append({'material':mat,'attributes':{'POSITION':acc(v[list(vi)],'VEC3',5126),'NORMAL':acc(normals[list(ni)],'VEC3',5126),'JOINTS_0':acc(np.array(ji)[list(vi)],'VEC4',5123),'WEIGHTS_0':acc(np.array(we)[list(vi)],'VEC4',5126)}})
 j['meshes'][0]['primitives']=prim;j['buffers'][0]['byteLength']=len(buf);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);out=struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf;Path('public/town/walker-'+name.lower()+'.glb').write_bytes(out);print(name,len(v),len(prim),len(out))
for name in ['Casual','LongSleeve','Shirt','Suit']:convert(name)
