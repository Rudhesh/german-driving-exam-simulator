"""Spline-aligned marking polygons. Distances are in metres, not pixels."""
from signal_crossings import crossings
import math
from collections import defaultdict
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union

def generate_markings(network, asphalt):
    groups=defaultdict(list); nodes={j['id']:j for j in network['junctions']}
    def add(key,shape):
        if not shape.is_empty: groups[key].append(shape.buffer(0))
    for r in network['roads']:
        if r['id'] in ('Jexit-West','Ost-Jmerge'):
            import json
            from pathlib import Path
            m=json.loads((Path(__file__).resolve().parents[1]/'src/maps/data/motorway.json').read_text())
            u,v=m['u']; p=list(r['spline'])
            i=0 if r['id']=='Jexit-West' else 3
            x,z=p[i];p[i]=[x+v*m['main'],z-u*m['main']]
            r={**r,'spline':p}
        if r['id'] in ['Jmerge-Jexit','Jmerge-P','P-Jexit']:
            import json
            from pathlib import Path
            m=json.loads((Path(__file__).resolve().parents[1]/'src/maps/data/motorway.json').read_text())
            if r['id']!='Jmerge-Jexit': continue
            L=m['length']; a=m['aux']; taper=m['taper']
            def pos(d,o):
                x,z=m['origin'];u,v=m['u']
                return x+u*d+v*o,z+v*d-u*o
            def stripe(d,e,o,w=.08,key='solidLines'):
                add(key,LineString([pos(d,o),pos(e,o)]).buffer(w,cap_style='flat'))
            for o in [8.75,14,21]:stripe(0,L,o)
            stripe(a+taper,L-a-taper,1.75)
            for i in range(0,int(L)-6,12):
                for o in [5.25,17.5]:stripe(i,i+6,o,.08,'dashedLines')
            for i in range(0,a+int(taper),6):
                for d in [i,L-i-3]:stripe(d,d+3,1.75,.15,'dashedLines')
            for sign in [1,-1]:
                path=[]
                for i in range(a+int(taper)+1):
                    t=max(0,(i-a)/taper)
                    path.append(pos(i if sign==1 else L-i,-1.75+3.5*t*t*(3-2*t)))
                add('solidLines',LineString(path).buffer(.08))
            continue
        p=r['spline']; line=LineString([tuple((1-t)**3*p[0][j]+3*(1-t)**2*t*p[1][j]+3*(1-t)*t*t*p[2][j]+t**3*p[3][j] for j in range(2)) for t in (i/400 for i in range(401))]); L=line.length; w=r['laneWidth']; lanes=r['lanesPerDirection']; half=w*lanes*(.5 if r['oneWay'] else 1)
        def xy(d,o):
            d=max(0,min(L,d)); c=line.interpolate(d); a=line.interpolate(max(0,d-.1)); b=line.interpolate(min(L,d+.1)); dx=b.x-a.x; dz=b.y-a.y; h=math.hypot(dx,dz); return (c.x-dz/h*o,c.y+dx/h*o)
        def stroke(key,a,b,o,width=.12):
            if b>a: add(key,LineString([xy(a+(b-a)*i/max(1,math.ceil(b-a)),o) for i in range(max(1,math.ceil(b-a))+1)]).buffer(width/2,cap_style='flat'))
        ends=[]
        for start,node in [(True,nodes[r['from']]),(False,nodes[r['to']])]:
            ap=next(a for a in node['approaches'] if a['road']==r['id']); ring=node['kind'] in ('roundabout','mini-roundabout'); cut=17 if node['kind']=='roundabout' else 9 if ring else 9; ends.append(cut)
            if start and r['oneWay']: continue
            direction=-1 if start else 1
            def local(d,o): return xy(d if start else L-d,o*direction)
            def poly(key,pts): add(key,Polygon([local(d,o) for d,o in pts]))
            def bar(key,d,a,b,width): poly(key,[(d-width/2,a),(d-width/2,b),(d+width/2,b),(d+width/2,a)])
            inner=0 if not r['oneWay'] else -half
            island=ap['medianIsland']; shift=island['width']/2 if island['enabled'] else 0
            if ap['hasTrafficSignals'] or ap['priorityRule']=='Stop': bar('stopLines',cut+3,-half-w if ap['leftTurnPocketLength'] else inner,half+w if ap['rightTurnFlareLength'] else half,.5)
            elif ring or ap['priorityRule']=='Vorfahrt gewähren':
                o=inner+shift
                while o+.5<=half+shift: bar('yieldLines',cut+1,o,o+.5,.5); o+=1
            if ap['hasCrosswalk'] and not ap['hasTrafficSignals']:
                d= cut+1 if not island['enabled'] else cut+5
                o=-half-shift
                while o+.45<=half+shift:
                    bar('zebraCrossings',d+1.5,o,o+.45,3); o+=.9
            if ap['hasTrafficSignals'] or ap['leftTurnPocketLength'] or ap['rightTurnFlareLength']:
                # Existing flare generator puts left pocket on incoming left outer edge.
                offsets=[(inner+(i+.5)*w,'straight') for i in range(lanes)]
                if ap['leftTurnPocketLength']: offsets.append((-half-w/2,'left'))
                if ap['rightTurnFlareLength']: offsets.append((half+w/2,'right'))
                for o,turn in offsets:
                    d=cut+9; s=.15
                    if turn=='straight': pts=[(d+2,o-s),(d+2,o+s),(d-.8,o+s),(d-.8,o+.45),(d-2,o),(d-.8,o-.45),(d-.8,o-s)]
                    else:
                        sign=-1 if turn=='left' else 1
                        pts=[(d+2,o-s),(d+2,o+s),(d,o+s),(d-.7,o+sign*.65),(d-.4,o+sign*.65),(d-1,o+sign*1.1),(d-1.6,o+sign*.65),(d-1.2,o+sign*.65),(d-.5,o-s)]
                    poly('turnArrows',pts)
            if ap['bikeLaneType']!='none':
                # Existing road width lacks a dedicated cycle lane: do not paint over motor lanes.
                pass
        a,b=ends[0]+5,L-ends[1]-5
        if r['kind'] in ('country','motorway','ramp'):
            for side in (-1,1): stroke('solidLines',a,b,side*(half-.18),.15)
        bike=r.get('bikeLaneWidth',0)
        if bike:
            # Separate motor and cycle space; solid boundary, interrupted near junctions.
            for side in (-1,1):
                stroke('bikeMarkings',ends[0]+2,L-ends[1]-2,side*half,.25)
                for d in range(math.ceil(a+10),math.floor(b-10),40):
                    o=side*(half+bike/2)
                    # Two wheel rings and frame, aligned with travel direction.
                    for delta in (-.48,.48):
                        c=Point(xy(d+delta,o)); add('bikeMarkings',c.buffer(.28).difference(c.buffer(.20)))
                    add('bikeMarkings',LineString([xy(d-.48,o),xy(d,o+.24),xy(d+.48,o),xy(d-.48,o)]).buffer(.055))
                for lo,hi in ((ends[0]+2,ends[0]+8),(L-ends[1]-8,L-ends[1]-2)):
                    stroke('bikeRed',lo,hi,side*(half+bike/2),bike-.3)
        offsets=([0] if not r['oneWay'] else [])+([i*w for i in range(1,lanes)]+[-i*w for i in range(1,lanes)] if not r['oneWay'] else [-half+i*w for i in range(1,lanes)])
        for o in offsets:
            if r['kind']=='local' and lanes==1: continue
            stroke('solidLines',a,min(a+8,b),o); stroke('solidLines',max(a,b-8),b,o)
            for d in range(math.ceil(a+8),math.floor(b-8),9): stroke('dashedLines',d,min(d+3,b-8),o)
    # Simulator visibility aid at signalised approaches.
    for _,_,span in crossings(network,asphalt):
        count=round(span.length/.9)
        for i in range(count):
            mid=(i+.5)*span.length/count
            stripe=LineString([span.interpolate(mid+t) for t in (-.23,.23)])
            add('zebraCrossings',stripe.buffer(1.5,cap_style='flat'))
    keys=('solidLines','dashedLines','stopLines','yieldLines','turnArrows','zebraCrossings','crossingGuides','bikeMarkings','bikeRed')
    shapes={k:unary_union(groups[k]).intersection(asphalt) for k in keys}
    return shapes,{k:len(groups[k]) for k in keys}
