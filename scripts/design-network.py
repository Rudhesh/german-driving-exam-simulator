"""Authored fictional road graph; no OSM coordinates or rendered geometry."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
coverage = json.loads((ROOT/'data/fahrstadt/coverage.json').read_text())
positions = dict(A=(0,0), M=(0,180), B=(240,180), B2=(400,180), C=(620,180), C2=(780,180), D=(980,180), E=(1180,180), F=(1380,180), G=(1580,180), H=(1780,180), I=(2200,420), J=(2500,850), Jmerge=(2700,1100), Jexit=(1400,1450), K=(700,1450), L=(0,950), N=(1080,-100), O=(2200,0), P=(2000,1750), Q=(1680,-100), Bnorth=(240,-20), Bsouth=(240,380), B2north=(400,-20), B2south=(400,380), Cnorth=(620,-20), C2south=(780,380), Deast=(980,-20), Dsouth=(980,380), E1=(1120,420), E2=(1240,420), Fside=(1380,-20), Hside=(1780,-20))
loop='A M B B2 C C2 D E F G H I J Jmerge Jexit K L A'.split()
branches=[['D','N','E'],['H','O','I'],['Jmerge','P','Jexit'],['G','Q','H'],['B','Bnorth'],['B','Bsouth'],['B2','B2north'],['B2','B2south'],['C','Cnorth'],['C2','C2south'],['D','Deast'],['D','Dsouth'],['E','E1','E2','F'],['F','Fside'],['H','Hside']]
roads=[]; junctions={}
for key,p in positions.items():
    place=key if key in coverage['places'] else next(k for k in ['B','C','D','E','F','H','J'] if key.startswith(k))
    junctions[key]=dict(id=key,place=place,position=p,kind={'F':'mini-roundabout','H':'roundabout','Jmerge':'merge','Jexit':'exit'}.get(key,'ordinary'),approaches=[])
for path in [loop,*branches]:
    for a,b in zip(path,path[1:]):
        kind='motorway' if (a,b) in [('Jmerge','Jexit'),('Jmerge','P'),('P','Jexit')] else 'ramp' if (a,b) in [('J','Jmerge'),('Jexit','K')] else 'country' if a in ['H','I','O'] and b in ['I','J','O'] else 'arterial' if a in ['M','B','B2','D','E','F','G','K','L'] and b in loop else 'local'
        lanes=2 if kind=='motorway' else 1
        one=(a,b) in [('E','E1'),('E2','F')] or kind in ['motorway','ramp']
        x,z=positions[a]; u,v=positions[b]
        road=dict(id=a+'-'+b,from_=a,to=b,spline=[(x,z),((2*x+u)/3,(2*z+v)/3),((x+2*u)/3,(z+2*v)/3),(u,v)],lanesPerDirection=lanes,laneWidth=3.5 if kind=='motorway' else 3 if kind!='local' else 2.75,kind=kind,oneWay=one)
        if (a,b)==('L','A'): road['spline']=[(x,z),(-180,650),(-180,100),(u,v)]
        road['from']=road.pop('from_');roads.append(road)
        for k,other in [(a,b),(b,a)]:
            signal=k in ['B','B2']; island=k=='H'; priority='Mini-Kreisverkehr' if k=='F' else 'Kreisverkehr' if island else 'Stop' if k=='D' and other=='Dsouth' else 'Vorfahrt gewähren' if k=='D' and other=='Deast' else 'Rechts vor links' if k in ['C','C2'] else 'Vorfahrtstraße'
            junctions[k]['approaches'].append(dict(road=road['id'],lanesPerDirection=lanes,leftTurnPocketLength=35 if k=='B' and other in ['M','B2'] else 0,rightTurnFlareLength=25 if k=='B2' and other in ['B','C'] else 0,medianIsland=dict(enabled=island,width=2 if island else 0,type='splitter' if island else 'none'),hasTrafficSignals=signal,priorityRule=priority,bikeLaneType='Radfahrstreifen' if k=='L' else 'none',hasCrosswalk=k in ['A','B','B2','C','H']))
network=dict(junctions=list(junctions.values()),roads=roads,mainLoop=loop,branches=branches)
(ROOT/'data/fahrstadt/network.json').write_text(json.dumps(network,indent=2)+'\n')
