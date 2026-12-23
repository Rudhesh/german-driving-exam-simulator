import json,sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
from matplotlib.patches import Rectangle,Circle
import numpy as np
root=Path(__file__).resolve().parents[1]/'public/maps/fahrstadt'
g=json.loads((root/'geometry.json').read_text());e=json.loads((root/'environment.json').read_text())
fig,axs=plt.subplots(1,2,figsize=(15,7),gridspec_kw={'width_ratios':[1.4,1]})
for ax,lim,title in zip(axs,[((-150,2850),(-200,1900)),((-120,450),(-130,330))],['Entire training network','Town centre detail']):
 ax.set_facecolor('#a6bd88');ax.set_aspect('equal');ax.set_xlim(*lim[0]);ax.set_ylim(*lim[1]);ax.invert_yaxis();ax.set_title(title)
 for k,col in [('pavement','#c8c0af'),('asphalt','#41464b'),('roundaboutCenters','#82965e'),('zebraCrossings','#fff'),('dashedLines','#fff')]:ax.add_collection(PolyCollection(np.array(g[k]).reshape(-1,3,2),facecolors=col,edgecolors='none'))
 for b in e['buildings']:ax.add_patch(Rectangle((b['x']-b['w']/2,b['z']-b['d']/2),b['w'],b['d'],facecolor='#75473d',edgecolor='#4e352c',linewidth=.3))
 for t in e['trees']:ax.add_patch(Circle((t['x'],t['z']),2,facecolor='#477a40',edgecolor='none'))
 for p in e['parking']:ax.add_patch(Rectangle((p['x']-p['w']/2,p['z']-p['d']/2),p['w'],p['d'],facecolor='#55585b',edgecolor='white'))
 for s in e['stops']:ax.add_patch(Rectangle((s['x']-s['w']/2,s['z']-s['d']/2),s['w'],s['d'],facecolor='#52636b'))
fig.suptitle('FAHRSTADT / Environment placement',fontsize=20);fig.text(.1,.04,'Offline top-down render of generated placement data • 170 buildings • 191 trees • 4 parking lots • 3 shelters');fig.savefig(sys.argv[1],dpi=150,bbox_inches='tight')
