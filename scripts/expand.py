"""Idempotently extend the approved base graph. Run from repository root."""
import json, math, random, runpy
from pathlib import Path
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union
root=Path('public/maps/fahrstadt')
def read(p): return json.loads(p.read_bytes())
def save(p,v): p.write_text((json.dumps(v,indent=2,ensure_ascii=False) if p.name=='network.json' else json.dumps(v,separators=(',',':'),ensure_ascii=False))+'\n',encoding='utf8')
source=Path('data/fahrstadt/network.json')
n=read(source)
nodes={j['id']:j for j in n['junctions']}
def node(name,x,z):
    if name not in nodes:
        nodes[name]=dict(id=name,place='Rosenhöhe',kind='ordinary',approaches=[])
        n['junctions'].append(nodes[name])
    nodes[name]['position']=[x,z]
def road(a,b,handles=None,width=2.8):
    key=a+'-'+b
    u,v=[nodes[i]['position'] for i in [a,b]]
    spline=[u,*(handles or [[round(x+(y-x)*t/3,4) for x,y in zip(u,v)] for t in (1,2)]),v]
    if not any(r['id']==key for r in n['roads']):
        n['roads'].append({'id':key,'from':a,'to':b,'spline':spline,'lanesPerDirection':1,'laneWidth':width,'kind':'local','oneWay':False})
        n['branches'].append([a,b])
        for i in [a,b]:
            nodes[i]['approaches'].append(dict(road=key,lanesPerDirection=1,leftTurnPocketLength=0,rightTurnFlareLength=0,medianIsland=dict(enabled=False,width=0,type='none'),hasTrafficSignals=False,priorityRule='Rechts vor links',bikeLaneType='none',hasCrosswalk=False))
    return key
rows=[540,635,740,850]
for i,z in enumerate(rows):
    for col,x in zip('WRV',[652-i*6,780,903+i*7]):node(col+str(i),x,z)
for i in range(4):
    for a,b in [('W','R'),('R','V')]:road(a+str(i),b+str(i))
    if i:
        for c in 'WRV':road(c+str(i-1),c+str(i),width=2.6 if c=='W' else 2.8)
gates=[road('C2south','R0'),road('L','W2',[[170,950],[450,740]]),road('K','R3',[[745,1200],[780,1100]])]
district=dict(rows=rows,axis=780,bay=[764,789,780,797],gates=gates,limits=[30,50,50],bounds=[584,475,955,921])
save(source,n)
save(root/'network.json',n)
save(Path('src/maps/data/residential.json'),district)

rng=random.Random(274)
plots=[]
for i,z in enumerate(rows):
    for side in (-1,1):
        for x in [688,717,746,813,842,871]:
            if (i,side,x) in [(1,1,842),(1,1,871)]: continue
            plots.append([x,z,side,(len(plots)+i)%7,rng.randrange(12)])
district['plots']=plots
info=read(root/'infrastructure.json')
signs=[s for s in info['signs'] if not s['code'].startswith('274.') and s['code'] not in ['330.1','330.2','448']]
for k,(x,z,angle) in enumerate([(780,475,math.pi),(584,745.25,-1.37),(779,921,0)]):
    # right shoulder, facing the approaching driver
    for t in (0,1):
        yaw=angle+t*math.pi
        signs.append(dict(road=gates[k],junction=['R0','W2','R3'][k],position=[round(x+3.45*math.cos(yaw),3),round(z-3.45*math.sin(yaw),3)],yaw=yaw,code='274.'+str(t+1)))
info['signs']=signs
save(root/'infrastructure.json',info)
save(Path('src/maps/data/residential.json'),district)
