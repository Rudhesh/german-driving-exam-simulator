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
district['sidePlots']=[[780,z,d,idx%7,idx+1] for idx,(z,d) in enumerate([(586,-1),(589,1),(687,-1),(687,1),(797,1)])]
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

# Local coordinates: s is chainage, t positive towards the median.
node('Jmerge',2500,1160)
length=math.hypot(1100,290)
ux,uz=-1100/length,290/length
def at(s,t):return [round(2500+s*ux+t*uz,5),round(1160+s*uz-t*ux,5)]
node('P',*at(length/2,17.5))
roads={r['id']:r for r in n['roads']}
def reshape(key,a,b,handles,width):
    r=roads[key]
    r.update({'from':a,'to':b,'spline':[nodes[a]['position'],*handles,nodes[b]['position']],'laneWidth':width})
reshape('J-Jmerge','J','Jmerge',[[2620,1022],at(-210,0)],3.5)
reshape('Jmerge-Jexit','Jmerge','Jexit',[at(length/3,0),at(2*length/3,0)],3.5)
reshape('Jexit-K','Jexit','K',[at(length+210,0),[860,1450]],3.5)
# Separate return carriageway. End curves outside the training corridor.
for name,s in [('Ost',0),('West',length)]:node(name,*at(s,17.5))
for j in nodes.values():
    j['approaches']=[a for a in j['approaches'] if a['road'] not in ['Jmerge-P','P-Jexit']]
for key,a,b,lo,hi in [('Jmerge-P','P','Ost',length/2,0),('P-Jexit','West','P',length,length/2)]:
    reshape(key,a,b,[at((2*lo+hi)/3,17.5),at((lo+2*hi)/3,17.5)],3.5)
    for name in [a,b]:
        nodes[name]['approaches'].append({**nodes['Jmerge']['approaches'][1],'road':key})
n['branches']=[b for b in n['branches'] if 'P' not in b and 'West' not in b and 'Ost' not in b]
n['branches'].append(['Jexit','West','P','Ost','Jmerge'])
for a,b,s,d in [('Jexit','West',length,1),('Ost','Jmerge',0,-1)]:
    key=road(a,b,[at(s+d*310,-5 if d>0 else 95),at(s+d*310,95 if d>0 else -5)],3.5)
    r=next(r for r in n['roads'] if r['id']==key)
    r['spline']=[nodes[a]['position'],at(s+d*310,6 if d>0 else 95),at(s+d*310,95 if d>0 else 6),nodes[b]['position']]
    r.update(kind='motorway',oneWay=True,lanesPerDirection=2)
    for name in [a,b]:
        for approach in nodes[name]['approaches']:
            if approach['road']==key:approach['lanesPerDirection']=2
save(source,n)
save(root/'network.json',n)
motor=dict(origin=at(0,0),u=[ux,uz],length=length,aux=250,taper=45,main=5.25,opposite=17.5)
save(Path('src/maps/data/motorway.json'),motor)
info['signs']=[s for s in signs if roads.get(s['road'],{}).get('kind') not in ['ramp','motorway']]
for key,d,code,label in [('J-Jmerge',24,'330.1','A 28'),('J-Jmerge',55,'274',60),('Jmerge-Jexit',40,'274',120),('Jmerge-Jexit',length-400,'448','Fahrstadt ↗'),('Jexit-K',70,'330.2','Fahrstadt'),('Jexit-K',105,'274',60)]:
    p=roads[key]['spline']
    path=LineString([[sum(v[j]*w for v,w in zip(p,[(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3])) for j in (0,1)] for t in (i/200 for i in range(201))])
    c=path.interpolate(d);b=path.interpolate(d+1)
    yaw=math.atan2(c.x-b.x,c.y-b.y)
    offset=3.1 if key!='Jmerge-Jexit' else 3.8
    info['signs'].append(dict(road=key,junction=roads[key]['from'],code=code,position=[c.x+offset*math.cos(yaw),c.y-offset*math.sin(yaw)],yaw=yaw,**({'limit':label} if code=='274' else {})))
save(root/'infrastructure.json',info)
