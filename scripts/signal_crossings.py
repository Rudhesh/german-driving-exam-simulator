"""One shared kerb-to-kerb segment for paint, animation and scoring."""
from shapely.geometry import LineString, Point
from math import hypot

def crossings(network, asphalt):
    roads = {r['id']: r for r in network['roads']}
    for node in network['junctions']:
        for approach in node['approaches']:
            if not approach['hasTrafficSignals']:
                continue
            road = roads[approach['road']]
            x,z = node['position']
            u,v = road['spline'][1 if road['from']==node['id'] else -2]
            length = hypot(u-x,v-z)
            dx,dz = (u-x)/length,(v-z)/length
            centre = Point(x+10*dx,z+10*dz)
            section = LineString([(centre.x-t*dz,centre.y+t*dx) for t in (-16,16)])
            span = section.intersection(asphalt)
            assert span.geom_type=='LineString' and span.distance(centre)<.01,road['id']
            yield node['id'],road['id'],span
