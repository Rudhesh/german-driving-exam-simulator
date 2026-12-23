import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
n=json.loads((root/'data/fahrstadt/network.json').read_text()); c=json.loads((root/'data/fahrstadt/coverage.json').read_text())
j={x['id']:x for x in n['junctions']}; r={x['id']:x for x in n['roads']}
assert len(j)==len(n['junctions']) and len(r)==len(n['roads'])
assert {x['place'] for x in j.values()}==set(c['places'])
assert n['mainLoop'][0]==n['mainLoop'][-1]
for path in [n['mainLoop'],*n['branches']]:
    for a,b in zip(path,path[1:]):
        assert any(x['from']==a and x['to']==b for x in r.values()), (a,b)
for x in r.values():
    assert x['spline'][0]==j[x['from']]['position'] and x['spline'][-1]==j[x['to']]['position']
    assert x['lanesPerDirection'] in (1,2)
for x in j.values():
    assert {a['road'] for a in x['approaches']}=={k for k,v in r.items() if x['id'] in (v['from'],v['to'])}
    for a in x['approaches']:
        assert a['lanesPerDirection'] in (1,2) and a['leftTurnPocketLength']>=0 and a['rightTurnFlareLength']>=0
        assert a['medianIsland']['enabled']==(a['medianIsland']['width']>0)
print(f'{len(j)} nodes, {len(r)} road links, {sum(len(x["approaches"]) for x in j.values())} approaches; all 17 coverage places represented')
