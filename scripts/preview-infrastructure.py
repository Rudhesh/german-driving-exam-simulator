import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
import numpy as np,json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
n=json.loads((root/'data/fahrstadt/network.json').read_text());d=json.loads((root/'public/maps/fahrstadt/geometry.json').read_text())
infra=json.loads((root/'public/maps/fahrstadt/infrastructure.json').read_text())
fig,axs=plt.subplots(2,2,figsize=(16,10),gridspec_kw={'height_ratios':[1.35,1]});fig.patch.set_facecolor('#f4f3ef')
for ax,lim,title in zip(axs.flat,[((-220,2850),(-200,1900)),((195,275),(155,205)),((1140,1220),(140,220)),((-45,45),(910,990))],['Entire network • 38 road links','B • signal approach markings','E • priority road and yield branch','L • widened bicycle lanes']):
 ax.set_facecolor('#a6bd88');ax.set_aspect('equal');ax.set_xlim(*lim[0]);ax.set_ylim(*lim[1]);ax.invert_yaxis();ax.set_title(title,loc='left',fontweight='bold',fontsize=12)
 for key,color in [('pavement','#d1c9b9'),('asphalt','#41464b'),('roundaboutCenters','#82965e'),('aprons','#a49b8b'),('refugeIslands','#d2c9b8'),('splitterIslands','#d2c9b8'),('exclusionStripes','#ffffff'),*[(k,'#a84439' if k=='bikeRed' else '#ffffff') for k in ['bikeRed',*[x for x in d['markingCounts'] if x!='bikeRed']] if d[k]]]:
  ax.add_collection(PolyCollection(np.array(d[key]).reshape(-1,3,2),facecolors=color,edgecolors='none',antialiased=False))
 for sign in infra['signs']:
  x,y=sign['position']; ax.scatter(x,y,s=24,c={'205':'#e03040','206':'#b90010','215':'#1655a4','222':'#1655a4','306':'#ffce30'}[sign['code']],edgecolors='white',linewidths=.5,zorder=5)
  if ax is not axs[0,0]: ax.annotate(sign['code'],(x,y),xytext=(4,4 if sign['code']!='215' else -10),textcoords='offset points',fontsize=7,clip_on=True)
 for h in infra['heads']:
  ax.scatter(*h['position'],s=35,c='#d92330',marker='s',edgecolors='black',zorder=6)
 if ax is axs[0,0]:
  for j in n['junctions']:
   if j['id']==j['place']:ax.annotate(j['id'],j['position'],xytext=(4,6),textcoords='offset points',fontsize=8,color='#192c20')
 ax.set_xlabel('metres');ax.set_ylabel('metres')
fig.suptitle('FAHRSTADT / Junction infrastructure',fontsize=20,fontweight='bold',x=.05,ha='left');fig.text(.05,.025,'Actual generated mesh triangles • offline top-down render • sign locations and signal heads shown as symbols',fontsize=11);fig.tight_layout(rect=(0,.05,1,.95));fig.savefig(sys.argv[1] if len(sys.argv)>1 else 'road-preview.png',dpi=150)
