"""Generate bounded cyclist practice paths, checking the full swept footprint."""
import json, math
from pathlib import Path
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
n=json.loads((root/'network.json').read_text()); g=json.loads((root/'geometry.json').read_text())
a=g['asphalt']; asphalt=unary_union([Polygon([(a[i],a[i+1]),(a[i+2],a[i+3]),(a[i+4],a[i+5])]) for i in range(0,len(a),6)])
routes=[]
for rid in ['K-L','L-A','C-C2','C2-D']:
 r=next(r for r in n['roads'] if r['id']==rid); p=r['spline']; line=LineString([tuple(sum(k*p[i][j] for i,k in enumerate([(1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3])) for j in range(2)) for t in (i/500 for i in range(501))]); L=line.length
 for reverse in [False,True]:
  path=line if not reverse else LineString(list(line.coords)[::-1]); off=r['laneWidth']*r['lanesPerDirection']+r['bikeLaneWidth']/2 if r.get('bikeLaneWidth') else r['laneWidth']-.8
  pts=[]
  for i in range(math.ceil(L-70)+1):
   d=35+(L-70)*i/math.ceil(L-70); c=path.interpolate(d); u=path.interpolate(d-.1); v=path.interpolate(d+.1); dx=v.x-u.x; dz=v.y-u.y; h=math.hypot(dx,dz); pts.append([c.x-dz/h*off,c.y+dx/h*off])
  if not asphalt.buffer(.02).covers(LineString(pts).buffer(.4)): raise ValueError(f'Off asphalt {rid} {reverse}')
  routes.append(dict(id=f'{rid}-{int(reverse)}',road=rid,kind='bike-lane' if r.get('bikeLaneWidth') else 'mixed',points=pts,speed=4.5))
(root/'cyclists.json').write_text(json.dumps(routes,separators=(',',':'))+'\n');print(f'{len(routes)} cyclist paths validated')
