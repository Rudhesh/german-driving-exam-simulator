"""Place varied vegetation with conservative crown clearance, deterministic layout."""
import json,random,math
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon,Point,box,LineString
from shapely import STRtree
root=Path(__file__).resolve().parents[1]; load=lambda p:json.loads((root/p).read_text()); rng=random.Random(274)
e=load('public/maps/fahrstadt/environment.json'); g=load('public/maps/fahrstadt/geometry.json'); n=load('data/fahrstadt/network.json'); cat=load('public/town/trees-catalog.json'); park=load('src/maps/data/townscape.json')['park']; rail=load('src/maps/data/rail-crossing.json')
obstacles=[Polygon([(v[i],v[i+1]),(v[i+2],v[i+3]),(v[i+4],v[i+5])]) for k in ('asphalt','pavement','refugeIslands','splitterIslands','roundaboutCenters','aprons') for v in [g[k]] for i in range(0,len(v),6)]
for k in ('buildings','parking','stops'):
 for b in e[k]:obstacles.append(box(b['x']-b['w']/2,b['z']-b['d']/2,b['x']+b['w']/2,b['z']+b['d']/2))
obstacles += [Point(*j['position']).buffer(13) for j in n['junctions']]
obstacles += [box(rail['x']-5,rail['z']-165,rail['x']+5,rail['z']+165),box(607,145,618,165)]
for k in ('lamps','posts'):
 obstacles += [Point(b['x'],b['z']).buffer(.6) for b in e[k]]
# Preserve paths, pond and benches in park.
px,pz=park['x'],park['z']; obstacles += [Point(px,pz).buffer(15),box(px-2,pz+10,px+2,pz+26)]
idx=STRtree(obstacles); out=[]; grid={}; counts=Counter()
lines=[]
for r in n['roads']:
 a,b,c,d=r['spline']; line=LineString([tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k] for k in range(2)) for t in (i/100 for i in range(101))]);lines.append(line)
ri=STRtree(lines)
def plant(x,z,zone,forced=None):
 pool={'street':[1,2,3,4,5,6,8,13,18,19], 'garden':[4,7,12,13,18,19,20,22,23,24,25,26], 'woodland':[0,0,3,3,4,4,5,5,9,9,10,10,11,11,15,16,17,20,21,22,23,24,25,26], 'park':[2,3,4,5,7,13,14,18,19,20,22,23]}[zone]
 kind=forced if forced is not None else rng.choice(pool); m=cat[kind]; scale=rng.uniform(.65,1.05) if zone=='woodland' else rng.uniform(.48,.8)
 if kind>=20:scale=rng.uniform(.65,1.15)
 if kind in (15,16,17):scale*=.8
 p=Point(x,z); clearance=p.distance(obstacles[int(idx.nearest(p))]); scale=min(scale,(clearance-.45)/m['radius'])
 if scale<(.30 if kind<20 else .45):return False
 radius=m['radius']*scale; key=(math.floor(x/12),math.floor(z/12))
 for dx in (-1,0,1):
  for dz in (-1,0,1):
   for q in grid.get((key[0]+dx,key[1]+dz),[]):
    if math.hypot(x-q['x'],z-q['z'])<max(2,(radius+q['radius'])*.72):return False
 item=dict(x=round(x,3),z=round(z,3),kind=kind,scale=round(scale,4),yaw=round(rng.uniform(0,math.tau),4),zone=zone,radius=round(radius,3));out.append(item);grid.setdefault(key,[]).append(item);counts[kind]+=1;return True
for t in e['trees']:
 x,z=t['x'],t['z']; i=int(ri.nearest(Point(x,z)));r=n['roads'][i];distance=Point(x,z).distance(lines[i]);zone='woodland' if r['kind'] in ('country','motorway','ramp') or distance>32 else 'street' if distance<17 else 'garden'
 if not plant(x,z,zone):
  for _ in range(8):
   if plant(x+rng.uniform(-5,5),z+rng.uniform(-5,5),zone):break
for side in (-1,1):
 for i in range(6):plant(px+side*(20+i%2*7),pz-16+i*6,'park')
# Additional groves away from the carriageway, and park planting.
for r,line in zip(n['roads'],lines):
 if r['kind'] not in ('country','motorway','ramp') and r['id']!='K-L':continue
 for dist in range(35,int(line.length)-35,24):
  a=line.interpolate(dist);b=line.interpolate(dist+1);dx,dz=b.x-a.x,b.y-a.y
  for side in (-1,1):
   for _ in range(3):
    offset=side*rng.uniform(28,78);plant(a.x-dz*offset+rng.uniform(-9,9),a.y+dx*offset+rng.uniform(-9,9),'woodland')
for b in e['buildings']:
 if b.get('style')=='market':continue
 for _ in range(2):
  side=rng.choice((-1,1));plant(b['x']+side*(b['w']/2+rng.uniform(3,7)),b['z']+rng.uniform(-b['d']/2,b['d']/2),'garden')
for _ in range(80):plant(px+rng.uniform(-31,31),pz+rng.uniform(-19,19),'park')
for k in range(27):
 if counts[k]:continue
 for t in e['trees']:
  if plant(t['x']+rng.uniform(-12,12),t['z']+rng.uniform(-12,12),'woodland',k):break
assert len(counts)==27,counts
assert all(Point(t['x'],t['z']).distance(obstacles[int(idx.nearest(Point(t['x'],t['z'])))])>=t['radius']+.44 for t in out)
(root/'public/maps/fahrstadt/vegetation.json').write_text(json.dumps(out,separators=(',',':'))+'\n');print(len(out),Counter(t['zone'] for t in out),counts)
