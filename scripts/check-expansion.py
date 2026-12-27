"""Audit generated plot and roadside clearances against the triangulated meshes."""
from pathlib import Path
import json
from shapely import polygons, STRtree, box, Point
import numpy as np
root=Path('public/maps/fahrstadt')
def read(p):return json.loads(p.read_bytes())
g=read(root/'geometry.json')
d=read(Path('src/maps/data/residential.json'))
tree=STRtree(polygons(np.array(g['asphalt']+g['pavement']).reshape(-1,3,2)))
def hits(shape):return len(tree.query(shape,predicate='intersects'))>0
for side,key in enumerate(['plots','sidePlots']):
 for x,z,f,style,seed in d[key]:
  def rect(a,b,c,e):
   return box(x+f*b,z+a,x+f*e,z+c) if side else box(x+a,z+f*b,x+c,z+f*e)
  for bounds in [(-12,5,5,26.5),(5,9.1,12,26.5),(10,5,12,9.1)]:
   assert not hits(rect(*bounds)),(key,x,z,f,bounds)
env=read(root/'environment.json')
import sys
if '--repair' in sys.argv:
 for building in env['buildings']:
  if (building['x'],building['z']) in [(32.6,951.3),(67,946)]:building['z']=924
 env['posts']=[p for p in env['posts'] if not hits(Point(p['x'],p['z']).buffer(.15))]
 (root/'environment.json').write_text(json.dumps(env,separators=(',',':'))+'\n')
for k in ['buildings','lamps','posts','stops']:
 bad=[]
 for p in env[k]:
  x,z=p['x'],p['z']
  w,h=p.get('w',.15)/2,p.get('d',.15)/2
  if hits(box(x-w,z-h,x+w,z+h)):bad.append((x,z))
 assert not bad,(k,bad[:6])
print('properties',len(d['plots'])+len(d['sidePlots']))

# Check the actual triangles, including separation and both tapered ends.
motor=read(Path('src/maps/data/motorway.json'))
u,v=motor['u']
def paved(d,t):
 x,z=motor['origin']
 return hits(Point(x+d*u+t*v,z+d*v-t*u))
for d in range(10,int(motor['length'])-10,5):
 for t in (3.5,7,15.75,19.25):
  assert paved(d,t),(d,t)
 assert not paved(d,11.25),d
 end=min(d,motor['length']-d)
 if end< motor['aux']:assert paved(d,0)
 if end> motor['aux']+motor['taper']:assert not paved(d,-1.5)
print('Both carriageways and auxiliary lanes checked every five metres')
