import json, math
from pathlib import Path
from shapely.geometry import LineString
root=Path(__file__).resolve().parents[1]
n=json.loads((root/'data/fahrstadt/network.json').read_text()); roads={r['id']:r for r in n['roads']}; signs=[]; heads=[]; gates=[]; stopGates=[]; plans={}; warnings=[]
limits=json.loads((root/'src/maps/data/practice-speed-limits.json').read_text())
for j in n['junctions']:
    active=[]
    for a in j['approaches']:
        r=roads[a['road']]; start=r['from']==j['id']; p=r['spline'][::1 if start else -1]
        line=LineString([tuple((1-t)**3*p[0][k]+3*(1-t)**2*t*p[1][k]+3*(1-t)*t*t*p[2][k]+t**3*p[3][k] for k in range(2)) for t in (i/400 for i in range(401))]); cut=17 if j['kind']=='roundabout' else 9
        def pos(d,o):
            c=line.interpolate(d); b=line.interpolate(d+.1); v=(b.x-c.x,b.y-c.y); h=math.hypot(*v); x,z=v[0]/h,v[1]/h
            return {'position':[round(c.x+z*o,3),round(c.y-x*o,3)],'yaw':math.atan2(x,z)}
        base={'junction':j['id'],'road':r['id']}; half=r['laneWidth']*r['lanesPerDirection']*(.5 if r['oneWay'] else 1); edge=half+r.get('bikeLaneWidth',0)+(r['laneWidth'] if a['rightTurnFlareLength'] else 0)+.7
        def sign(code,d,o): signs.append({**base,**pos(d,o),'code':code})
        # Departing drivers see the practice limit on their right.
        if start or not r['oneWay']:
            speed=pos(35,-edge)
            signs.append({**base,**speed,'yaw':speed['yaw']+math.pi,'code':'274','limit':limits[r['id']]})
        if r['oneWay'] and r['kind']=='local':
            placement=pos(16,edge if start else -edge)
            # Local +X of the arrow follows traffic. Forbidden-end face looks toward the junction.
            signs.append({**base,**placement,'yaw':placement['yaw']+(-math.pi/2 if start else math.pi),'code':'220' if start else '267'})
        if r['oneWay'] and start: continue
        if a['medianIsland']['enabled']: sign('222',24 if j['kind']=='roundabout' else 17,0)
        if a['hasTrafficSignals']:
            active.append(r['id']); heads.append({**base,**pos(cut+3,edge),'group':r['id']})
            # Match the approach stop-line polygon, using its upstream edge.
            d=cut+3.25; lo=-half-r['laneWidth'] if a['leftTurnPocketLength'] else (-half if r['oneWay'] else 0); hi=half+r['laneWidth'] if a['rightTurnFlareLength'] else half
            gates.append({**base,'group':r['id'],'a':pos(d,lo)['position'],'b':pos(d,hi)['position'],'outward':pos(d,0)['yaw']})
        elif j['kind'] in ('roundabout','mini-roundabout'):
            sign('205',cut+1,edge); sign('215',cut+1,edge)
        elif a['priorityRule'] in ('Stop','Vorfahrt gewähren'):
            sign('206' if a['priorityRule']=='Stop' else '205',cut+3,edge)
            if a['priorityRule']=='Stop':
                d=cut+3.25; lo=-half-r['laneWidth'] if a['leftTurnPocketLength'] else (-half if r['oneWay'] else 0); hi=half+r['laneWidth'] if a['rightTurnFlareLength'] else half
                stopGates.append({**base,'group':r['id'],'a':pos(d,lo)['position'],'b':pos(d,hi)['position'],'outward':pos(d,0)['yaw']})
        elif a['priorityRule']=='Vorfahrtstraße' and len(j['approaches'])>=3 and j['kind']=='ordinary': sign('306',cut+3,edge)
    if active:
        # Two opposing pairs at the orthogonal B and B2 training intersections.
        pairs=[[],[]]
        for road in active:
            a,b=roads[road]['spline'][::1 if roads[road]['from']==j['id'] else -1][:2]
            dx,dz=b[0]-a[0],b[1]-a[1]
            assert min(abs(dx),abs(dz))<.01 and max(abs(dx),abs(dz))>0
            pairs[int(abs(dz)>abs(dx))].append(road)
        assert all(len(group)==2 for group in pairs)
        plans[j['id']]={'groups':active,'phases':pairs,'green':4,'amber':2,'allRed':1,'redAmber':1}
    if len(j['approaches'])>=3 and all(a['priorityRule']=='Vorfahrtstraße' for a in j['approaches']): warnings.append(j['id']+': all approaches tagged priority; review before driving integration')
# Avoid publishing contradictory priority signs on ambiguous nodes.
signs=[s for s in signs if not(s['code']=='306' and any(w.startswith(s['junction']+':') for w in warnings))]
out={'signs':signs,'heads':heads,'plans':plans,'gates':gates,'stopGates':stopGates,'warnings':warnings}; (root/'public/maps/fahrstadt/infrastructure.json').write_text(json.dumps(out,indent=2)+'\n'); print({k:sum(s['code']==k for s in signs) for k in sorted({s['code'] for s in signs})},'heads',len(heads),'plans',len(plans)); print(*warnings,sep='\n')
