"""Close public street endpoints without changing existing road alignments."""
import json,copy
from pathlib import Path
from shapely.geometry import LineString, Point
ROOT=Path(__file__).resolve().parents[1]
p=ROOT/'data/fahrstadt/network.json'; n=json.loads(p.read_text()); nodes={j['id']:j for j in n['junctions']}
links=[('Bnorth','B2north'),('B2north','Cnorth'),('Cnorth','Deast'),('Bsouth','B2south'),('B2south','C2south'),('C2south','Dsouth'),('Fside','Hside')]
def line(r):
 p=r['spline'];return LineString([tuple(sum(w*p[k][d] for k,w in enumerate(((1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3))) for d in range(2)) for t in (i/400 for i in range(401))])
limits_path=ROOT/'src/maps/data/practice-speed-limits.json';limits=json.loads(limits_path.read_text())
for a,b in links:
 id=a+'-'+b
 if any(r['id']==id for r in n['roads']):continue
 x,z=nodes[a]['position'];u,v=nodes[b]['position']; spline=[[x,z],[x+(u-x)/3,z+(v-z)/3],[x+2*(u-x)/3,z+2*(v-z)/3],[u,v]]
 if a=='Fside':spline=[[x,z],[x,-320],[u,-320],[u,v]]
 r=dict(id=id,**{'from':a,'to':b},spline=spline,lanesPerDirection=1,laneWidth=2.75,kind='local',oneWay=False)
 for old in n['roads']:
  hit=line(r).intersection(line(old)); allowed=[Point(nodes[k]['position']).buffer(.05) for k in (a,b) if k in (old['from'],old['to'])]
  for area in allowed:hit=hit.difference(area)
  assert hit.is_empty,(id,old['id'],hit.wkt)
 n['roads'].append(r);limits[id]=30
 for k in (a,b):
  ap=copy.deepcopy(nodes[k]['approaches'][0]);ap.update(road=id,priorityRule='Rechts vor links');nodes[k]['approaches'].append(ap)
  for approach in nodes[k]['approaches']:approach['priorityRule']='Rechts vor links'
p.write_text(json.dumps(n,indent=2)+'\n');(ROOT/'public/maps/fahrstadt/network.json').write_text(p.read_text());limits_path.write_text(json.dumps(limits,indent=2)+'\n')
