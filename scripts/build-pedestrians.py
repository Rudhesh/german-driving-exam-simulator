import json
from pathlib import Path
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
g=json.loads((root/'geometry.json').read_text())
def surface(k):
 a=g[k];return unary_union([Polygon([(a[i],a[i+1]),(a[i+2],a[i+3]),(a[i+4],a[i+5])]) for i in range(0,len(a),6)])
walk=surface('pavement'); asphalt=surface('asphalt'); zebra=surface('zebraCrossings')
# Straight approaches at Marktforum and Schulviertel; coordinates in metres.
routes=[dict(id='market-wait',kind='waiting',points=[[-3.4,11.5],[3.4,11.5]],trigger=22),dict(id='school-crossing',kind='crossing',points=[[631.5,176.6],[631.5,183.4]],trigger=30),dict(id='school-bus',kind='hidden',points=[[616.6,151],[616.6,168.5],[623.4,168.5]],trigger=28,waitDistance=17.5)]
from signal_crossings import crossings
network=json.loads((root/'network.json').read_text())
plans=json.loads((root/'infrastructure.json').read_text())['plans']
for node,road,span in crossings(network,asphalt):
    plan=plans[node]
    phase=next(i for i,groups in enumerate(plan['phases']) if road in groups)
    assert len(plan['phases'])==2
    slot=sum(plan[k] for k in ('redAmber','green','amber','allRed'))
    points=[]
    for end,sign in [(span.coords[0],-1),(span.coords[-1],1)]:
        pt=[round(end[i]+sign*.42*(span.coords[-1][i]-span.coords[0][i])/span.length,3) for i in range(2)]
        from shapely.geometry import Point
        assert walk.buffer(.03).covers(Point(pt)), (node,road,pt)
        points.append(pt)
    timing=dict(period=2*slot,redStart=(phase+1)*slot-plan['allRed'],redDuration=slot+plan['allRed'])
    assert LineString(points).length/1.4+1.5<timing['redDuration']
    routes.append(dict(id=f'signal-{node}-{road}',kind='signal',points=points,trigger=0,timing=timing))
for r in routes:
 p=LineString(r['points']); assert walk.buffer(.2).union(asphalt.buffer(.2)).covers(p),r['id']; assert p.intersects(zebra),r['id']
# Bus on a separate off-road bay, upstream of the crossing; no obstruction of zebra.
bus=dict(x=613.5,z=155,w=2.5,d=12)
b=box(bus['x']-1.25,bus['z']-6,bus['x']+1.25,bus['z']+6)
assert b.distance(zebra)>=5 and not b.intersects(asphalt)
(root/'pedestrians.json').write_text(json.dumps(dict(routes=routes,bus=bus),indent=2)+'\n')
print(len(routes),'crossing routes; 1 parked bus')
