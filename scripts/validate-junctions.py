"""Fail closed on missing generated junction assets. Coordinates are X/Z metres."""
import json, math, sys
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
ROOT=Path(__file__).resolve().parents[1]

def validate(network, geometry, infrastructure):
    errors=[]; checks=0; meshes={}
    roads={r['id']:r for r in network['roads']}
    def check(ok, label):
        nonlocal checks
        checks+=1
        if not ok: errors.append(label)
    def mesh(key):
        if key not in meshes:
            v=geometry.get(key,[])
            if len(v)%6 or any(not isinstance(x,(int,float)) or not math.isfinite(x) for x in v):
                errors.append('Malformed mesh: '+key); v=[]
            meshes[key]=unary_union([Polygon([(v[i],v[i+1]),(v[i+2],v[i+3]),(v[i+4],v[i+5])]) for i in range(0,len(v),6)])
        return meshes[key]
    for j in network['junctions']:
        ring=j['kind'] in ('roundabout','mini-roundabout'); cut=17 if j['kind']=='roundabout' else 9
        if ring:
            check(mesh('aprons' if j['kind']=='mini-roundabout' else 'roundaboutCenters').covers(Point(j['position'])),j['id']+': missing roundabout centre')
        for a in j['approaches']:
            r=roads[a['road']]; start=r['from']==j['id']; label=j['id']+'/'+r['id']; p=r['spline'][::1 if start else -1]
            line=LineString([tuple((1-t)**3*p[0][k]+3*(1-t)**2*t*p[1][k]+3*(1-t)*t*t*p[2][k]+t**3*p[3][k] for k in range(2)) for t in (i/400 for i in range(401))])
            def xy(d,o=0):
                c=line.interpolate(d); b=line.interpolate(d+.1); dx=b.x-c.x; dz=b.y-c.y; h=math.hypot(dx,dz); return Point(c.x+dz/h*o,c.y-dx/h*o)
            def present(key,d,o=0,radius=.65): return mesh(key).intersection(xy(d,o).buffer(radius)).area>.015
            signs=[s for s in infrastructure.get('signs',[]) if s['junction']==j['id'] and s['road']==r['id']]
            def sign(code): return any(s['code']==code for s in signs)
            island=a['medianIsland']; w=r['laneWidth']; half=w*r['lanesPerDirection']*(.5 if r['oneWay'] else 1); inner=-half if r['oneWay'] else 0
            if island['enabled']:
                key='splitterIslands' if island['type']=='splitter' else 'refugeIslands'; d=17 if j['kind']=='roundabout' else 12
                check(present(key,d+3),label+': missing island mesh')
                check(sign('222'),label+': missing Zeichen 222')
            if r['oneWay'] and start: continue
            if a['leftTurnPocketLength']: check(present('turnArrows',cut+9,-half-w/2),label+': missing left pocket arrow')
            if a['rightTurnFlareLength']: check(present('turnArrows',cut+9,half+w/2),label+': missing right flare arrow')
            if a['hasTrafficSignals'] or a['priorityRule']=='Stop':
                check(present('stopLines',cut+3,inner+w/2),label+': missing Haltlinie')
                if a['hasTrafficSignals']:
                    check(any(h['junction']==j['id'] and h['road']==r['id'] for h in infrastructure.get('heads',[])),label+': missing signal head')
                    check(r['id'] in infrastructure.get('plans',{}).get(j['id'],{}).get('groups',[]),label+': missing signal group')
                else: check(sign('206'),label+': missing Zeichen 206')
            elif ring or a['priorityRule']=='Vorfahrt gewähren':
                check(present('yieldLines',cut+1,inner+(island['width']/2 if island['enabled'] else 0)+.25),label+': missing Wartelinie')
                check(sign('205'),label+': missing Zeichen 205')
                if ring: check(sign('215'),label+': missing Zeichen 215')
            elif a['priorityRule']=='Vorfahrtstraße' and len(j['approaches'])>=3 and j['kind']=='ordinary': check(sign('306'),label+': missing Zeichen 306 / unresolved priority')
            if a['hasCrosswalk']:
                d=cut+5 if island['enabled'] else cut+1
                check(present('zebraCrossings',d if a['hasTrafficSignals'] else d+1.5,half*.7,1.2),label+': missing crossing markings')
            if a['bikeLaneType']!='none': check(present('bikeMarkings',cut+9,half+.5,2),label+': missing bicycle markings')
    return {'checks':checks,'failures':errors,'passed':checks-(len(errors))}

def load():
    return [json.loads((ROOT/p).read_text()) for p in ('data/fahrstadt/network.json','public/maps/fahrstadt/geometry.json','public/maps/fahrstadt/infrastructure.json')]
if __name__=='__main__':
    report=validate(*load()); print(json.dumps(report,indent=2)); sys.exit(bool(report['failures']))
