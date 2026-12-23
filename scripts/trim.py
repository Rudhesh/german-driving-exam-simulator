"""Build the practice subset using only the archived coordinate table."""
from functools import lru_cache
import heapq
import json
import math
from collections import defaultdict
from pathlib import Path

cfg = json.loads(Path('scripts/practice.json').read_text())
target = cfg['targets']
data = json.loads(Path('data/full/vechta.json').read_text())
xy = [pt[1:] for pt in data['points']]
index = {pt[0]: i for i, pt in enumerate(data['points'])}
graph = defaultdict(dict)
for w in data['roads']:
    t = w['tags']
    if t['highway'] not in 'primary secondary tertiary residential unclassified living_street primary_link secondary_link tertiary_link'.split():
        continue
    if any(t.get(k) in ('no', 'private', 'customers', 'destination') for k in ('access','motor_vehicle','motorcar','vehicle')):
        continue
    for a,b in zip(w['nodes'], w['nodes'][1:]):
        if t.get('oneway') != '-1':
            graph[a][b] = w
        if t.get('oneway') not in ('yes','1','true') and t.get('junction') != 'roundabout':
            graph[b][a] = w

def distance(a,b):
    return math.dist(xy[a],xy[b])

def shortest(start,end):
    queue = [(0,start,[])]
    visited = set()
    while queue:
        length, i, route = heapq.heappop(queue)
        if i in visited:
            continue
        if i == end:
            return route+[i]
        visited.add(i)
        for j in graph[i]:
            heapq.heappush(queue,(length+distance(i,j), j, route+[i]))
    raise ValueError(f'No connection {start} to {end}')

edges = set()
def segment(a,b):
    return (min(a,b), max(a,b))

def connect(ids):
    route = [index[ids[0]]]
    for end in ids[1:]:
        route.extend(shortest(route[-1], index[end])[1:])
    edges.update(segment(a,b) for a,b in zip(route,route[1:]))
    return route

loop = connect(cfg['loop'])
assert loop[0] == loop[-1] and len(set(loop)) == len(loop)-1
length = sum(distance(a,b) for a,b in zip(loop,loop[1:]))
def validate_turns(loop):
    for a,b,c in zip(loop,loop[1:]+loop[1:2],loop[2:]+loop[1:3]):
        for rel in data['restrictions']:
            members = {x['role']:x['ref'] for x in rel['members']}
            if members.get('via') == data['points'][b][0] and members.get('from') == graph[a][b]['id']:
                only = rel['tags']['restriction'].startswith('only_')
                assert (members['to'] == graph[b][c]['id']) == only, rel

validate_turns(loop)
wide = cfg['includeApproaches']
for branch in cfg['approaches'] if wide else []:
    assert any(index[branch[0]] in edge for edge in edges)
    connect(branch)

def vertices():
    return {i for edge in edges for i in edge}

def add_way(w):
    edges.update(segment(a,b) for a,b in zip(w['nodes'],w['nodes'][1:]))

# Complete partial roundabouts and retain parking aisles connected to the store.
while wide:
    before = len(edges)
    nodes = vertices()
    for w in data['roads']:
        t = w['tags']
        if t.get('junction') == 'roundabout' or (t.get('service') == 'parking_aisle' and
                any(distance(i,index[cfg['storeEntrance']]) < 90 for i in w['nodes'])):
            if nodes.intersection(w['nodes']):
                add_way(w)
    if len(edges) == before:
        break
core = vertices()
@lru_cache(None)
def near(i):
    return min(distance(i,j) for j in core)


boundary = set(loop)
@lru_cache(None)
def inside(i):
    if i in boundary:
        return True
    x,y = xy[i]
    hits = 0
    for u,v in zip(loop,loop[1:]):
        a,b = xy[u]
        c,d = xy[v]
        if (b>y) != (d>y) and x < (c-a)*(y-b)/(d-b)+a:
            hits += 1
    return hits % 2 == 1

# Only keep interior streets connected to the driving circuit.
adj = defaultdict(set)
for a in graph:
    for b in graph[a]:
        adj[a].add(b)
        adj[b].add(a)
seen = set(core)
queue = list(core)
def street_names(speed):
    return {w['tags']['name'] for w in data['roads']
            if w['tags'].get('maxspeed') == speed and 'name' in w['tags']
            and any(segment(a,b) in edges for a,b in zip(w['nodes'],w['nodes'][1:]))}

selected = {speed: street_names(speed) for speed in ('30','50')}
while queue:
    a = queue.pop()
    for b in adj[a]:
        tags = (graph[a].get(b) or graph[b][a])['tags']
        speed, name = tags.get('maxspeed'), tags.get('name')
        if inside(b):
            if name and speed in selected and name not in selected[speed]:
                if len(selected[speed]) >= target[speed]:
                    continue
                selected[speed].add(name)
            edges.add(segment(a,b))
            if b not in seen:
                seen.add(b)
                queue.append(b)

# Preserve mapped controls even on footpaths. Never infer a control from a quota.
if wide:
    for w in data['roads']:
        if w['tags'].get('name') == 'Falkenrotter Straße' and any(i in core for i in w['nodes']):
            for a,b in zip(w['nodes'],w['nodes'][1:]):
                if (a in core or b in core) and max(near(a),near(b)) <= cfg['junctionRadius']:
                    edges.add(segment(a,b))
# Catch any disconnected arm before replacing the public map.
town = cfg['townCircuit']
circuit = connect(town['route'])
assert circuit[0] == circuit[-1] and len(set(circuit)) == len(circuit)-1
validate_turns(circuit)
connection = connect(town['connection'])
side = connect(town['sideRoad'])
assert side[-1] in circuit and connection[-1] in circuit
by_id = {w['id']: w for w in data['roads']}
streets = []
for ids in town['streets']:
    path = []
    for way_id in ids:
        w = by_id[way_id]
        direction = w['tags'].get('oneway')
        assert direction in ('yes','true','1','-1')
        part = w['nodes'][::-1] if direction == '-1' else w['nodes']
        assert not path or path[-1] == part[0]
        path.extend(part[1:] if path else part)
    start = circuit.index(path[0])
    assert circuit[start:start+len(path)] == path
    streets.append((w['tags']['name'], path))
assert len(set(name for name,_ in streets)) >= 2
assert any(path[-1] == side[-1] for _,path in streets)
linked = defaultdict(set)
for a,b in edges:
    linked[a].add(b)
    linked[b].add(a)
reachable = set()
stack = [loop[0]]
while stack:
    i = stack.pop()
    if i not in reachable:
        reachable.add(i)
        stack.extend(linked[i]-reachable)
assert reachable == vertices()
out = {k: [] if isinstance(v,list) else v for k,v in data.items()}
def clip(w,keep):
    run = []
    for a,b in zip(w['nodes'],w['nodes'][1:]):
        if keep(a,b):
            if not run:
                run.append(a)
            run.append(b)
        elif run:
            yield dict(w,nodes=run)
            run = []
    if run:
        yield dict(w,nodes=run)

for w in data['roads']:
    out['roads'].extend(clip(w,lambda a,b: segment(a,b) in edges))
nodes = vertices()
segments = []
for route in (loop,circuit):
    for i,j in zip(route,route[1:]):
        x,y = xy[i]
        dx,dy = xy[j][0]-x,xy[j][1]-y
        length2 = dx*dx+dy*dy
        if length2:
            segments.append((x,y,dx,dy,length2))

@lru_cache(None)
def offset(i):
    """Shortest distance to either loop, including segment interiors."""
    a,b = xy[i]
    best = math.inf
    for x,y,dx,dy,length2 in segments:
        t = min(1,max(0,((a-x)*dx+(b-y)*dy)/length2))
        best = min(best,math.hypot(a-x-t*dx,b-y-t*dy))
    return best

radius = cfg['featureRadiusMetres']
for key in ('signals','signs'):
    candidates = [m for m in data[key] if offset(m['point']) <= radius]
    candidates.sort(key=lambda m: offset(m['point']))
    out[key] = candidates[:target[key]]
out['crossings'] = [m for m in data['crossings'] if m['point'] in nodes and
                    (m['tags'].get('crossing') != 'traffic_signals' or m in out['signals'])]
rail = [a['point'] for a in out['crossings'] if a['tags'].get('railway') == 'level_crossing']
for w in data['railways']:
    out['railways'].extend(clip(w,lambda a,b: (wide or (inside(a) and inside(b))) and any(max(distance(i,a),distance(i,b)) <= cfg['railRadius'] for i in rail)))

# Retain intact footprints. Even the farthest vertex must be in range.
for key in ('parking','buildings'):
    candidates = [w for w in data[key] if all(offset(i) <= radius for i in w['nodes'])]
    candidates.sort(key=lambda w: min(offset(i) for i in w['nodes']))
    out[key] = candidates[:target[key]]
markers = {a['point'] for k in ('signals','signs','crossings') for a in out[k]}
used = sorted(markers | {i for k in ('roads','railways','buildings','parking') for w in out[k] for i in w['nodes']})
remap = {i:j for j,i in enumerate(used)}
out['points'] = [data['points'][i] for i in used]
refs = {'node':{data['points'][i][0] for i in nodes},'way':{w['id'] for w in out['roads']}}
out['restrictions'] = [r for r in data['restrictions'] if all(a['ref'] in refs.get(a['type'],set()) for a in r['members'])]
for k in ('roads','railways','buildings','parking'):
    out[k] = [dict(w,nodes=[remap[i] for i in w['nodes']]) for w in out[k]]
for k in ('signals','signs','crossings'):
    out[k] = [dict(a,point=remap[a['point']]) for a in out[k]]
counts = {k:len(out[k]) for k in ('signals','signs','buildings','parking')}
counts.update(metres=round(length),railCrossings=len(rail),zebras=sum('zebra' in a['tags'].values() for a in out['crossings']))
for speed in ['30','50']:
    names = {w['tags']['name'] for w in out['roads'] if w['tags'].get('maxspeed')==speed and 'name' in w['tags']}
    counts[speed] = len(names)
    print(speed,sorted(names))
rings = [set(w['nodes']) for w in out['roads'] if w['tags'].get('junction')=='roundabout']
groups = []
for ring in rings:
    merged = set(ring)
    for group in groups[:]:
        if group & ring:
            merged.update(group)
            groups.remove(group)
    groups.append(merged)
counts['roundabouts'] = len(groups)
print(counts)
for key, goal in target.items():
    if isinstance(goal,list):
        assert goal[0] <= counts[key] <= goal[1]
    elif counts[key] != goal:
        print(f'{key}: {counts[key]} vs target {goal}')
assert counts['railCrossings'] == target['railCrossings']

from atlas import build

def local(ids):
    return [remap[i] for i in ids]

counts['oneWaySigns'] = len(streets)*2
counts['totalSigns'] = counts['signs'] + counts['oneWaySigns']
print('Public practice map:', json.dumps(counts, ensure_ascii=False))
build(out, local(loop), local(circuit), local(side),
      [(name,local(path)) for name,path in streets], local(connection),
      [(remap[a],remap[b]) for a,b in edges], counts, target)
