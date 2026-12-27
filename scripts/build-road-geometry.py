"""Generate metre-scale asphalt and pavement polygons from the approved network.
Requires shapely. Output is triangulated for Three.js and independent of rendering.
"""
import json, math
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles
from road_markings import generate_markings
ROOT=Path(__file__).resolve().parents[1]

def generate(network):
    nodes={n['id']:n for n in network['junctions']}
    surfaces=[]; walks=[]; rings=[]; aprons=[]; refuge=[]; splitters=[]; zones=[]; stripes=[]; flares=0
    radii={'mini-roundabout':7,'roundabout':15}
    for r in network['roads']:
        a,b=(nodes[r[k]] for k in ('from','to'))
        p=r['spline']; width=r['laneWidth']*r['lanesPerDirection']*(1 if r['oneWay'] else 2)
        width += 2*r.get("bikeLaneWidth",0)
        samples=[]
        for i in range(101):
            t=i/100; s=1-t
            samples.append(tuple(s**3*p[0][j]+3*s*s*t*p[1][j]+3*s*t*t*p[2][j]+t**3*p[3][j] for j in range(2)))
        if r['id'] in ('Jexit-West','Ost-Jmerge'):
            # Portal roads join the through carriageway, while the training
            # graph references the outermost lane at each interchange.
            m=json.loads((ROOT/'src/maps/data/motorway.json').read_text())
            u,v=m['u']
            samples=[(x+v*m['main']*t**3,z-u*m['main']*t**3) for i,(x,z) in enumerate(samples) for t in [(i if r['id']=='Ost-Jmerge' else 100-i)/100]]
        line=LineString(samples); length=line.length
        for n in (a,b):
            ap=next(x for x in n['approaches'] if x['road']==r['id'])
            if r['oneWay'] and n is a: continue
            for key,side in [('leftTurnPocketLength',-1),('rightTurnFlareLength',1)]:
                extent=min(ap[key],length*.45)
                if not extent: continue
                flares+=1
                pts=[]
                for f in (0,.25,.5,.75,1):
                    d=extent*f; pos=d if n is a else length-d
                    c=line.interpolate(pos); u=line.interpolate(max(0,pos-.1)); v=line.interpolate(min(length,pos+.1)); dx=v.x-u.x; dz=v.y-u.y; norm=math.hypot(dx,dz); direction=-1 if n is a else 1
                    # Incoming right is +Z for eastbound in the X/Z world.
                    nx=-dz/norm*direction*side; nz=dx/norm*direction*side
                    pts.append(((c.x+nx*width/2,c.y+nz*width/2),(c.x+nx*(width/2+r['laneWidth']*min(1,(1-f)*3)),c.y+nz*(width/2+r['laneWidth']*min(1,(1-f)*3)))))
                flare=Polygon([x[0] for x in pts]+[x[1] for x in reversed(pts)])
                surfaces.append(flare)
                if r['kind'] in ('local','arterial'): walks.append(flare.buffer(1.8))
        for n in (a,b):
            ap=next(x for x in n['approaches'] if x['road']==r['id'])
            def xy(d,offset):
                pos=d if n is a else length-d
                c=line.interpolate(pos); u=line.interpolate(max(0,pos-.1)); v=line.interpolate(min(length,pos+.1)); dx=v.x-u.x; dz=v.y-u.y; norm=math.hypot(dx,dz); direction=1 if n is a else -1
                return (c.x-dz/norm*direction*offset,c.y+dx/norm*direction*offset)
            island=ap['medianIsland']
            if island['enabled']:
                start=17 if n['kind']=='roundabout' else 12
                w=island['width']/2
                # Widen both sides to preserve the original lane widths.
                surfaces.append(Polygon([xy(start-5,-width/2),xy(start,-width/2-w),xy(start+8,-width/2-w),xy(start+15,-width/2),xy(start+15,width/2),xy(start+8,width/2+w),xy(start,width/2+w),xy(start-5,width/2)]))
                if island['type']=='splitter':
                    splitters.append(Polygon([xy(start,-w),xy(start,w),xy(start+8,0)]))
                else:
                    refuge.append(Polygon([xy(start,-w),xy(start,w),xy(start+6,w),xy(start+6,-w)]).buffer(.2).buffer(-.2))
            extent=ap['leftTurnPocketLength']
            if extent:
                # Painted exclusion taper on the incoming outer edge of the existing flare.
                d=extent*.70; end=extent*.97; side=1
                zone=Polygon([xy(d,side*width/2),xy(d,side*(width/2+r['laneWidth']*.75)),xy(end,side*width/2)])
                zones.append(zone)
                for k in range(math.ceil(d),math.floor(end)+1):
                    stripes.append(LineString([xy(k,width/2-.2),xy(k+1.5,width/2+r['laneWidth'])]).buffer(.14,cap_style='flat').intersection(zone))
        if r['id']=='Jmerge-Jexit':
            m=json.loads((ROOT/'src/maps/data/motorway.json').read_text())
            def edge(d):
                t=max(0,min(1,(min(d,length-d)-m['aux'])/m['taper']))
                return -4+3.5*t*t*(3-2*t)
            def pt(d,w):return (samples[0][0]+d*m['u'][0]+w*m['u'][1],samples[0][1]+d*m['u'][1]-w*m['u'][0])
            surfaces.append(Polygon([pt(d,edge(d)) for d in [length*k/400 for k in range(401)]]+[pt(length,9.5),pt(0,9.5)]))
            continue
        if r['id'] in ['Jmerge-P','P-Jexit']: width=11
        asphalt=line.buffer(width/2,cap_style='flat',join_style='round'); surfaces.append(asphalt)
        if r['kind'] in ('local','arterial'):
            walks.append(line.buffer(width/2+1.8,cap_style='flat',join_style='round'))
    for n in nodes.values():
        center=Point(n['position']); kind=n['kind']
        if kind in radii:
            radius=radii[kind]; surfaces.append(center.buffer(radius)); (aprons if kind=="mini-roundabout" else rings).append(center.buffer(radius-5))
        else:
            # Round the union at the node; no square intersection slabs.
            incident=[r for r in network['roads'] if n['id'] in (r['from'],r['to'])]
            half=max(r['laneWidth']*r['lanesPerDirection']*(.5 if r['oneWay'] else 1)+r.get('bikeLaneWidth',0) for r in incident)
            surfaces.append(center.buffer(half))
    lot=json.loads((ROOT/'src/maps/data/parking.json').read_text())
    surfaces.append(box(*lot['entrance']))
    if 'R0' in nodes:
        district=json.loads((ROOT/'src/maps/data/residential.json').read_text())
        bay=box(*district['bay'])
        walks.append(bay.buffer(1.8))
        surfaces.append(bay)
        for x,z,d,_a,_b in district['sidePlots']:
            surfaces.append(box(min(x,x+9*d),z+5.5,max(x,x+9*d),z+9.5))
        for x,z,d,_a,_b in district['plots']:
            surfaces.append(box(x+5.5,min(z,z+9*d),x+9.5,max(z,z+9*d)))
    asphalt=unary_union(surfaces).buffer(1.2).buffer(-1.2)
    islands=unary_union(rings); apron=unary_union(aprons); refuge_shape=unary_union(refuge); splitter_shape=unary_union(splitters); all_islands=unary_union([islands,apron,refuge_shape,splitter_shape]); asphalt=asphalt.difference(all_islands)
    pavement=unary_union(walks).difference(asphalt).difference(all_islands)
    def mesh(shape):
        out=[]
        for t in constrained_delaunay_triangles(shape).geoms:
            if t.is_empty: continue
            coords=list(t.exterior.coords)[:3]
            # X/Z clockwise yields upward normal.
            if t.exterior.is_ccw: coords.reverse()
            out.extend(round(v,4) for p in coords for v in p)
        return out
    # Include vertical kerb faces so the raised walks have solid edges.
    edges=[]
    for ring in pavement.boundary.geoms:
        pts=list(ring.simplify(.025).coords)
        for a,b in zip(pts,pts[1:]):
            edges.extend(round(v,4) for v in (*a,*b))
    markings, marking_counts=generate_markings(network,asphalt)
    return {**{k:mesh(v) for k,v in markings.items()},'markingCounts':marking_counts,'asphalt':mesh(asphalt),'pavement':mesh(pavement),'kerbs':edges,'roundaboutCenters':mesh(islands),'aprons':mesh(apron),'refugeIslands':mesh(refuge_shape),'splitterIslands':mesh(splitter_shape),'exclusionStripes':mesh(unary_union(stripes).intersection(asphalt)),'counts':{'refugeIslands':len(refuge),'splitterIslands':len(splitters),'aprons':len(aprons),'exclusionZones':len(zones),'roads':len(network['roads']),'nodes':len(nodes),'turnFlares':flares,'roundabouts':len(rings)+len(aprons)}},(asphalt,pavement,all_islands)

if __name__=='__main__':
    network=json.loads((ROOT/'data/fahrstadt/network.json').read_text()); data,shapes=generate(network)
    out=ROOT/'public/maps/fahrstadt/geometry.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(data,separators=(',',':'))+'\n');print(data['counts']);print('Triangles:',sum(len(data[k])//6 for k in ('asphalt','pavement','roundaboutCenters')))
