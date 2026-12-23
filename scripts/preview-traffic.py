import json,sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
import numpy as np
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
g=json.loads((root/'geometry.json').read_text()); routes=json.loads((root/'traffic.json').read_text())
fig,axs=plt.subplots(1,2,figsize=(14,7))
for ax,lim in zip(axs,[((-150,2850),(-200,1900)),((180,450),(140,220))]):
 ax.set_facecolor('#a6bd88');ax.set_aspect('equal');ax.set_xlim(*lim[0]);ax.set_ylim(*lim[1]);ax.invert_yaxis()
 for k,col in [('pavement','#c8c0af'),('asphalt','#41464b'),('roundaboutCenters','#82965e')]:ax.add_collection(PolyCollection(np.array(g[k]).reshape(-1,3,2),facecolors=col,edgecolors='none'))
 for r,col in zip(routes,['#45d5ff','#ffbf47','#e48aff']):
  for s in r['sections']:
   for k in ['lane','connector']:
    x,z=zip(*s[k]);ax.plot(x,z,color=col,lw=.8,alpha=.8)
 for i in range(12):
  r=routes[i%len(routes)];s=r['sections'][int(i*len(r['sections'])/12)];x,z=s['lane'][min(20,len(s['lane'])-1)];ax.scatter(x,z,c='#ff5353',s=20,zorder=5)
axs[0].set_title('Three circulating routes');axs[1].set_title('Town centre lane detail');fig.suptitle('FAHRSTADT / AI traffic paths',fontsize=20);fig.text(.1,.04,'Offline route preview • red dots indicate approximate initial car locations • not a browser screenshot');fig.savefig(sys.argv[1],dpi=150,bbox_inches='tight')
