"""Deterministic scenery placement, separate from driving rules."""
import json, random
from pathlib import Path
from shapely.geometry import Polygon, box, LineString
from shapely.ops import unary_union
from shapely import STRtree
root=Path(__file__).resolve().parents[1]
load=lambda p: json.loads((root/p).read_text())
n=load('data/fahrstadt/network.json'); c=load('data/fahrstadt/coverage.json'); g=load('public/maps/fahrstadt/geometry.json')
rng=random.Random(42)
triangles=[Polygon([(v[i],v[i+1]),(v[i+2],v[i+3]),(v[i+4],v[i+5])]) for k in ('asphalt','pavement') for v in [g[k]] for i in range(0,len(v),6)]
roads=STRtree(triangles); occupied=[]
# Index accepted sites periodically, checking only the unindexed tail linearly.
site_index=STRtree([]);indexed=0
def free(shape):
 global site_index,indexed
 if len(occupied)-indexed>=32:
  site_index=STRtree(occupied);indexed=len(occupied)
 return not len(roads.query(shape,predicate='intersects')) and not len(site_index.query(shape,predicate='intersects')) and not any(shape.intersects(o) for o in occupied[indexed:])
def reserve(x,z,w,d):
 shape=box(x-w/2-1,z-d/2-1,x+w/2+1,z+d/2+1)
 if not free(shape): return False
 occupied.append(shape);return True
buildings=[]; parking=[]; trees=[]; stops=[]
# The practice lot touches its driveway intentionally. Reserve the lot
# before choosing decorative sites so the driveway cannot displace it.
practice=load('src/maps/data/parking.json')['lot']
for place in ['M','A','E','Q']:
 if place=='M':
  x,z,w,d=(practice[k] for k in ('x','z','w','d'))
  occupied.append(box(x-w/2-1,z-d/2-1,x+w/2+1,z+d/2+1))
  parking.append(dict(place=place,x=x,z=z,w=w,d=d))
  continue
 x,z=next(j['position'] for j in n['junctions'] if j['id']==place)
 for dx,dz in [(35,35),(-35,35),(35,-35),(-35,-35),(65,35)]:
  if reserve(x+dx,z+dz,24,16):
   parking.append(dict(place=place,x=x+dx,z=z+dz,w=24,d=16));break
 else: raise ValueError('No parking site '+place)
for place in ['B','C','G']:
 x,z=next(j['position'] for j in n['junctions'] if j['id']==place)
 for dx,dz in [(35,12),(-35,12),(35,-12),(-35,-12),(50,15)]:
  if reserve(x+dx,z+dz,6,2):
   stops.append(dict(place=place,x=x+dx,z=z+dz,w=6,d=2));break
 else: raise ValueError('No shelter site '+place)
# Reserve the railway, sight triangles, the bus bay, the store and the park.
town=load('src/maps/data/townscape.json')
rail=load('src/maps/data/rail-crossing.json')
occupied.append(box(rail['x']-4,rail['z']-161,rail['x']+4,rail['z']+161))
occupied.append(box(610,147,616,163))
for key in ('market','park'):
 site=town[key]
 assert reserve(site['x'],site['z'],site['w'],site['d']),key
for j in n['junctions']:
 x,z=j['position']
 occupied.append(box(x-12,z-12,x+12,z+12))
buildings.append(dict(place='M',style='market',**town['market']))
def alignment(r):
 a,b,ctrl,d=r['spline']
 return LineString([tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*ctrl[k]+t**3*d[k] for k in range(2)) for t in (i/100 for i in range(101))])
lamps=[]
for r in n['roads']:
 if r['kind'] not in ('local','arterial'):continue
 line=alignment(r)
 for dist in range(23,int(line.length)-16,town['frontageSpacing']):
  at=line.interpolate(dist);ahead=line.interpolate(dist+1)
  dx,dz=ahead.x-at.x,ahead.y-at.y
  for side in (-1,1):
   if r['id']=='K-L' and 125<dist<line.length-160:continue
   if rng.random()<.14:continue
   urban=r['id'] in ('A-M','M-B','B-B2','B2-C','D-E','E-F')
   offset=side*(rng.uniform(12.5,15) if urban else rng.uniform(14,19))
   x,z=round(at.x-dz*offset,1),round(at.y+dx*offset,1)
   w,d=rng.randint(9,14),rng.randint(9,13)
   if reserve(x,z,w,d):
    buildings.append(dict(place=r['from'],x=x,z=z,w=w,d=d,h=rng.choice([9,10,12] if urban else [6,7,8]),style=rng.choice(['brick','plaster','shop'] if urban else ['brick','plaster'])))
 for i,dist in enumerate(range(27,int(line.length)-20,35)):
  at=line.interpolate(dist);ahead=line.interpolate(dist+1)
  offset=(1 if i%2 else -1)*(r['laneWidth']*r['lanesPerDirection']+r.get('bikeLaneWidth',0)+3.2)
  x=round(at.x-(ahead.y-at.y)*offset,2);z=round(at.y+(ahead.x-at.x)*offset,2)
  if reserve(x,z,.25,.25):lamps.append(dict(x=x,z=z))
for place,p in c['places'].items():
 anchors=[j['position'] for j in n['junctions'] if j['place']==place]
 for i in range(p['buildings']):
  for attempt in range(3000):
   ax,az=rng.choice(anchors); x=ax+rng.randint(-100,100);z=az+rng.randint(-100,100)
   w=rng.randint(7,13);d=rng.randint(8,14)
   if reserve(x,z,w,d):
    buildings.append(dict(place=place,x=x,z=z,w=w,d=d,h=rng.choice([5,6,7,9]),style='shop' if place in ('A','M','B') and i%3==0 else 'brick' if i%2 else 'plaster'));break
  else: raise ValueError('Building placement exhausted '+place)
for j in n['junctions']:
 if j['place'] in ('J','P'):continue
 for _ in range(8):
  x,z=[a+rng.randint(-110,110) for a in j['position']]
  if reserve(x,z,5,5):trees.append(dict(x=x,z=z))
# Distance markers and setback tree groups give peripheral motion cues.
posts=[]
for r in n['roads']:
 if r['kind'] not in ('country','motorway','ramp'):continue
 a,b,ctrl,d=r['spline']
 line=LineString([tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*ctrl[k]+t**3*d[k] for k in range(2)) for t in (i/100 for i in range(101))])
 half=r['laneWidth']*r['lanesPerDirection']*(.5 if r['oneWay'] else 1)
 for z0 in range(50,int(line.length)-40,50):
  center=line.interpolate(z0); tangent=line.interpolate(z0+1)
  for side in (-1,1):
   def at(o):
    return round(center.x-side*o*(tangent.y-center.y),2),round(center.y+side*o*(tangent.x-center.x),2)
   x,z=at(half+1.4)
   if reserve(x,z,.1,.1): posts.append(dict(x=x,z=z))
   for _ in range(rng.randrange(4)):
    x,z=at(half+rng.randrange(12,48))
    if reserve(x,z,5,5):trees.append(dict(x=x,z=z))
# Staggered woodland clusters outside the town, with verges kept clear.
for r in n['roads']:
 line=alignment(r)
 rural=r['kind'] in ('country','motorway','ramp') or r['id']=='K-L'
 for dist in range(18,int(line.length)-18,town['woodlandSpacing'] if rural else 24):
  at=line.interpolate(dist);ahead=line.interpolate(dist+1)
  for side in (-1,1):
   for _ in range(4 if rural else 1):
    offset=side*(rng.uniform(13,59) if rural else rng.uniform(8,11))
    x=round(at.x-(ahead.y-at.y)*offset+rng.uniform(-6,6),1)
    z=round(at.y+(ahead.x-at.x)*offset+rng.uniform(-6,6),1)
    if reserve(x,z,4,4): trees.append(dict(x=x,z=z))
result=dict(lamps=lamps,posts=posts,buildings=buildings,parking=parking,stops=stops,trees=trees)
assert len(buildings)>sum(p['buildings'] for p in c['places'].values())
(root/'public/maps/fahrstadt/environment.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
print({k:len(v) for k,v in result.items()})
