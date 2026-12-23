import json,sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
import numpy as np
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
g=json.loads((root/'geometry.json').read_text()); routes=json.loads((root/'cyclists.json').read_text())
fig,axs=plt.subplots(1,2,figsize=(13,7))
for ax in axs:
 ax.set_facecolor('#a6bd88');ax.set_aspect('equal');ax.invert_yaxis()
 for k,col in [('pavement','#c8c0af'),('asphalt','#41464b'),('bikeRed','#ad5d50'),('bikeMarkings','#ffffff')]:
  ax.add_collection(PolyCollection(np.array(g[k]).reshape(-1,3,2),facecolors=col,edgecolors='none'))
 for r in routes:
  x,z=zip(*r['points']);ax.plot(x,z,color='#00e9ff' if r['kind']=='bike-lane' else '#ffcf42',lw=1.5);ax.scatter(x[0],z[0],s=22,c='#ff5353',zorder=5)
axs[0].set_xlim(-250,2850);axs[0].set_ylim(1900,-200);axs[0].set_title('Eight bounded practice paths')
r=routes[0];x,z=r['points'][len(r['points'])//2];axs[1].set_xlim(x-25,x+25);axs[1].set_ylim(z+25,z-25);axs[1].set_title('Dedicated bicycle lane detail')
fig.suptitle('FAHRSTADT / Cyclist prototype',fontsize=20);fig.text(.1,.04,'Cyan: dedicated lanes • yellow: mixed traffic • red: initial positions • offline geometry preview');fig.savefig(sys.argv[1],dpi=150,bbox_inches='tight')
