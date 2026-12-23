"""Clear only scenery obstructing the new connector streets."""
import json
from pathlib import Path
from shapely.geometry import LineString,box,Point
from shapely.ops import unary_union
root=Path(__file__).resolve().parents[1]; n=json.loads((root/'data/fahrstadt/network.json').read_text()); p=root/'public/maps/fahrstadt/environment.json'; e=json.loads(p.read_text())
ids={'Bnorth-B2north','B2north-Cnorth','Cnorth-Deast','Bsouth-B2south','B2south-C2south','C2south-Dsouth','Fside-Hside'}
lines=[]
for r in n['roads']:
 if r['id'] not in ids:continue
 a,b,c,d=r['spline'];lines.append(LineString([tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k] for k in range(2)) for t in (i/400 for i in range(401))]))
area=unary_union(lines).buffer(5.5)
for key in e:
 def shape(o):
  x,z=o['x'],o['z'];return box(x-o['w']/2,z-o['d']/2,x+o['w']/2,z+o['d']/2) if 'w' in o else Point(x,z).buffer(2 if key=='trees' else .5)
 bad=[o for o in e[key] if area.intersects(shape(o))];assert not bad or key not in ('parking','stops'),(key,bad);assert not any(o.get('style')=='market' for o in bad)
 e[key]=[o for o in e[key] if o not in bad];print(key,'removed',len(bad))
p.write_text(json.dumps(e,separators=(',',':'))+'\n')
