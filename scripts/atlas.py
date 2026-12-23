"""Generate one navigable town, a vector overview and streamed ground textures."""
import json
import math
from pathlib import Path
from collections import defaultdict

def build(data, loop, circuit, side, streets, connection, edges, counts, target):
    folder = Path('public/maps/vechta')
    tiles = folder/'tiles'
    tiles.mkdir(parents=True,exist_ok=True)
    for old in tiles.glob('*.svg'):
        old.unlink()
    xy = [pt[1:] for pt in data['points']]
    controls = []
    for name,path in streets:
        signs = []
        for code,i,j,k in [('220',0,1,0),('267',-1,-1,-2)]:
            signs.append(dict(code=code,point=path[i],vector=[
                round(xy[path[j]][a]-xy[path[k]][a],2) for a in range(2)]))
        controls.append(dict(name=name,nodes=path,signs=signs))
    town = dict(loop=circuit,side=side,streets=controls,
        metres=round(sum(math.dist(xy[i],xy[j]) for i,j in zip(circuit,circuit[1:]))))
    data['practice']=dict(loop=loop,counts=counts,targets=target,town=town,
                          connection=connection,edges=sorted(edges))
    ground = defaultdict(list)
    overview = []
    size = 512
    def draw(ids,style,atlas=None):
        pts=[xy[i] for i in ids]
        x,y=zip(*pts)
        d='M'+' '.join(f'{a},{b}' for a,b in pts)
        path=f'<path d="{d}" '
        overview.append(path+(atlas or style)+'/>' )
        for u in range(math.floor((min(x)-10)/size),math.floor((max(x)+10)/size)+1):
            for v in range(math.floor((min(y)-10)/size),math.floor((max(y)+10)/size)+1):
                ground[u,v].append(path+style+'/>')
    for w in data['land']:
        t=w['tags']
        if w['nodes'][0]!=w['nodes'][-1]:continue
        if t.get('natural')=='water':draw(w['nodes'],'fill="#93c9de"')
        elif t.get('landuse') in ('forest','grass','meadow') or t.get('leisure')=='park':
            draw(w['nodes'],'fill="#a9c89b"')
    for w in data['buildings']:draw(w['nodes'],'fill="#abb3b4"')
    for w in data['parking']:draw(w['nodes'],'fill="#85acc8"')
    for w in data['roads']:
        t=w['tags']
        h=t['highway']
        if h in ('construction','proposed'):continue
        path=h in ('path','footway','cycleway','steps','track','pedestrian','bridleway')
        width=2 if path else 4 if h=='service' or t.get('oneway')=='yes' else 6
        if t.get('lanes','').isdigit():width=max(width,3*int(t['lanes']))
        try:width=float(t.get('width',width))
        except ValueError:pass
        color='#c9bba6' if path else '#515b62'
        draw(w['nodes'],f'stroke="{color}" stroke-width="{width}"')
    for w in data['railways']:
        draw(w['nodes'],'stroke="#754d36" stroke-width="2" stroke-dasharray="4 1"')
    data['practice']['tiles']=[f'{u}_{v}' for u,v in sorted(ground)]
    (folder/'map.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    def svg(box,wh,bg,items):
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" {wh} fill="none" stroke-linejoin="round" stroke-linecap="round"><rect x="-6000" y="-6000" width="12000" height="12000" fill="{bg}"/>'+''.join(items)+'</svg>'
    for (u,v),items in ground.items():
        (tiles/f'{u}_{v}.svg').write_text(svg(f'{u*size} {v*size} 512 512','width="1536" height="1536"','#a6bd88',items))
    (folder/'overview.svg').write_text(svg('-3150 -3500 5250 8400','width="2625" height="4200"','#f5f3eb',overview))
