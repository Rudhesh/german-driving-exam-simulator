"""Generate conservative right-hand traffic paths; omit unsafe connectors."""
import json, math
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
n=json.loads((root/'network.json').read_text()); g=json.loads((root/'geometry.json').read_text())
roads={r['id']:r for r in n['roads']}; nodes={j['id']:j for j in n['junctions']}
# Include mountable apron only for geometry checking? No: cars must stay on asphalt.
a=g['asphalt']; asphalt=unary_union([Polygon([(a[i],a[i+1]),(a[i+2],a[i+3]),(a[i+4],a[i+5])]) for i in range(0,len(a),6)])
def lane(r,reverse):
 p=r['spline'][::-1] if reverse else r['spline']; line=LineString([tuple(sum(k*p[i][j] for i,k in enumerate([(1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3])) for j in range(2)) for t in (i/400 for i in range(401))]); L=line.length
 def sample(d):
  c=line.interpolate(d); u=line.interpolate(max(0,d-.1)); v=line.interpolate(min(L,d+.1)); dx=v.x-u.x; dz=v.y-u.y; h=math.hypot(dx,dz)
  off=(r['lanesPerDirection']-.5)*r['laneWidth'] if not r['oneWay'] else (r['lanesPerDirection']-1)*r['laneWidth']/2
  if r['id']=='Jmerge-Jexit':
   f=min(1,max(0,(min(d,L-d)-105)/95))
   off=-3.5*f*f*(3-2*f)
  for node,dist in [(nodes[r['to' if reverse else 'from']],d),(nodes[r['from' if reverse else 'to']],L-d)]:
   ap=next(x for x in node['approaches'] if x['road']==r['id']); isl=ap['medianIsland']; start=17 if node['kind']=='roundabout' else 12
   if isl['enabled']: off+=isl['width']/2*max(0,min(1,(dist-start+5)/5,(start+15-dist)/7))
  return (c.x-dz/h*off,c.y+dx/h*off)
 start=18 if nodes[r['to' if reverse else 'from']]['kind']=='roundabout' else 10
 end=18 if nodes[r['from' if reverse else 'to']]['kind']=='roundabout' else 10
 return [sample(start+(L-start-end)*i/max(1,math.ceil(L-start-end))) for i in range(max(1,math.ceil(L-start-end))+1)]
def connector(a,b,node):
 p=a[-1]; q=b[0]; c=node['position']; kind=node['kind']
 if kind in ('roundabout','mini-roundabout'):
  rad=12.5 if kind=='roundabout' else 4.5
  t=math.atan2(p[1]-c[1],p[0]-c[0]); u=math.atan2(q[1]-c[1],q[0]-c[0]); delta=(t-u)%(2*math.pi)
  return [p]+[(c[0]+rad*math.cos(t-delta*i/40),c[1]+rad*math.sin(t-delta*i/40)) for i in range(41)]+[q]
 return [tuple((1-t)**2*p[j]+2*(1-t)*t*c[j]+t*t*q[j] for j in range(2)) for t in (i/30 for i in range(31))]
loop=n['mainLoop']; routes=[]
for idx,seq in enumerate([loop, [x for x in loop[:7]]+['N']+loop[7:], loop[:10]+['Q']+loop[10:],
 ['D','N','E','D'], ['E','E1','E2','F','E'], ['G','Q','H','G'], ['H','O','I','H'],
 ['D','E','N','D'],['G','H','Q','G'],['H','I','O','H'],
 ['L','W2','W3','R3','K','L'],
 ['L','A','M','B','B2','C','C2','C2south','R0','R1','R2','W2','L'],
 ['K','R3','V3','V2','V1','V0','R0','C2south','C2','D','E','F','G','H','I','J','Jmerge','Jexit','K']]):
 legs=[]
 for u,v in zip(seq,seq[1:]):
  r=next((r for r in roads.values() if (r['from'],r['to'])==(u,v) or not r['oneWay'] and (r['to'],r['from'])==(u,v)),None)
  if not r: raise ValueError((u,v))
  legs.append((r,lane(r,r['from']!=u),v))
 else:
  sections=[]; bad=[]
  for i,(r,pts,v) in enumerate(legs):
   path=connector(pts,legs[(i+1)%len(legs)][1],nodes[v]); ap=next(x for x in nodes[v]['approaches'] if x['road']==r['id']);
   for label,coords in [('lane',pts),('connector',path)]:
    if not asphalt.buffer(.05).covers(LineString(coords)): bad.append((r['id'],label))
   sections.append({'road':r['id'],'junction':v,'stop':ap['priorityRule']=='Stop','priority':ap['priorityRule'],'limit':{'local':8.33,'arterial':13.89,'country':22.22,'motorway':27.78,'ramp':13.89}[r['kind']],'lane':pts,'connector':path})
  print('route',idx,'off-asphalt',bad)
  if bad: raise ValueError(f'Unsafe traffic route {idx}: {bad}')
  routes.append({'id':str(idx),'sections':sections,'warnings':bad})
(root/'traffic.json').write_text(json.dumps(routes[:3],separators=(',',':'))+'\n')
(root/'district-traffic.json').write_text(json.dumps(routes[3:],separators=(',',':'))+'\n')
# A westbound school run. Stop short of the B2 signal, recycle outside the visible area.
west=[]
for key in ['C2-D','C-C2','B2-C']:
 r=roads[key]
 assert not r['oneWay']
 pts=lane(r,True)
 if west:
  previous=west[-1]
  previous['connector']=connector(previous['lane'],pts,nodes[previous['junction']])
 west.append(dict(road=key,junction=r['from'],priority='Rechts vor links',stop=False,limit=8.33,lane=pts,connector=[]))
west[-1]['lane']=west[-1]['lane'][:-20]
west[-1]['connector']=west[-1]['lane'][-2:]
for section in west:
 for name in ['lane','connector']:
  if not asphalt.buffer(.05).covers(LineString(section[name])): raise ValueError(section['road'])
(root/'school-traffic.json').write_text(json.dumps(dict(id='school',sections=west,warnings=[]),separators=(',',':'))+'\n')
# Right-before-left lessons. A side street joins the shared C-C2 corridor
# from each side. Each driver turns right into the near lane.
lessons=[]
for jid,side,exit_section,direction in [('C2','C2-C2south',routes[0]['sections'][5],1),('C','C-Cnorth',west[2],-1)]:
 node=nodes[jid]
 assert all(a['priorityRule']=='Rechts vor links' and not a['hasTrafficSignals'] for a in node['approaches'])
 x,z=node['position']
 assert roads[side]['from']==jid and not roads[side]['oneWay']
 entry=lane(roads[side],True)[-13:]
 # Round the inside corner, keeping the turn on the asphalt.
 end=exit_section['lane'][0]
 a=(entry[-1][0],z+direction*5)
 b=(x+direction*5,z+direction*1.375)
 ctrl=(a[0],b[1])
 arc=[tuple((1-t)**2*a[k]+2*(1-t)*t*ctrl[k]+t*t*b[k] for k in range(2)) for t in (i/20 for i in range(21))]
 path=entry+arc+exit_section['lane']
 if not asphalt.buffer(.05).covers(LineString(path)):raise ValueError('Side street leaves asphalt '+jid)
 lessons.append(dict(junction=jid,road=side,exit=exit_section['road'],direction=direction,x=x,z=z,points=path))
(root/'priority-traffic.json').write_text(json.dumps(lessons,separators=(',',':'))+'\n')

# Cross-town through traffic and westbound return. Recycle only outside view.
shuttles=[]
for seq in [['Bnorth','B','Bsouth'],['Bsouth','B','Bnorth'],
            ['B2north','B2','B2south'],['B2south','B2','B2north'],
            ['D','C2','C','B2','B','M','A','L']]:
 sections=[]
 for u,v in zip(seq,seq[1:]):
  road=next(r for r in roads.values() if {r['from'],r['to']}=={u,v})
  assert not road['oneWay']
  pts=lane(road,u!=road['from'])
  if sections:
   previous=sections[-1]
   previous['connector']=connector(previous['lane'],pts,nodes[u])
  ap=next(a for a in nodes[v]['approaches'] if a['road']==road['id'])
  sections.append(dict(road=road['id'],junction=v,priority=ap['priorityRule'],stop=ap['priorityRule']=='Stop',limit=8.33,lane=pts,connector=pts[-2:]))
 for s in sections:
  for key in ['lane','connector']:
   assert asphalt.buffer(.05).covers(LineString(s[key])), (s['road'],key)
 shuttles.append(dict(id=seq[0]+'-'+seq[-1],sections=sections,warnings=[]))
(root/'cross-town.json').write_text(json.dumps(shuttles,separators=(',',':'))+'\n')
