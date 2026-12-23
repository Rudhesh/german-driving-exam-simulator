import json,sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
from matplotlib.patches import Rectangle
import numpy as np
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
g=json.loads((root/'geometry.json').read_text());d=json.loads((root/'pedestrians.json').read_text())
fig,axs=plt.subplots(1,2,figsize=(12,6))
for ax,r in zip(axs,[d['routes'][0],d['routes'][2]]):
 ax.set_facecolor('#a6bd88');ax.set_aspect('equal')
 for k,col in [('pavement','#c8c0af'),('asphalt','#41464b'),('zebraCrossings','#ffffff')]:ax.add_collection(PolyCollection(np.array(g[k]).reshape(-1,3,2),facecolors=col,edgecolors='none'))
 for route in d['routes']:
  x,z=zip(*route['points']);ax.plot(x,z,color='#00e9ff',lw=2);ax.scatter(x[0],z[0],c='#ef5350',zorder=5)
 b=d['bus'];ax.add_patch(Rectangle((b['x']-b['w']/2,b['z']-b['d']/2),b['w'],b['d'],color='#e4c34d'))
 x,z=r['points'][-1];ax.set_xlim(x-25,x+25);ax.set_ylim(z+25,z-25)
axs[0].set_title('Marktforum / waiting pedestrian');axs[1].set_title('Schulviertel / bus approach')
fig.suptitle('FAHRSTADT / Pedestrian prototype');fig.text(.1,.04,'Cyan: walking paths • red: starts • yellow: bus • offline geometry preview');fig.savefig(sys.argv[1],dpi=150,bbox_inches='tight')
