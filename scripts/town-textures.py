"""Generate the original tiling surfaces and shop fronts. Requires Pillow and DejaVu Sans."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import random
out=Path(__file__).resolve().parents[1]/'public'/'town'
out.mkdir(exist_ok=True)
rng=random.Random(571)
def tone(c,n):
 return tuple(max(0,min(255,v+n)) for v in c)
def text(x,y,label,size,ink):
 d.text((x,y),label,font=ImageFont.truetype('DejaVuSans-Bold.ttf',size),anchor='mm',fill=ink)
def save(name):
 im.save(out/(name+'.png'),optimize=True)
def blocks(w,h,c,spread):
 for y in range(0,im.height,h):
  for x in range(-w//2 if y//h%2 else 0,im.width,w):
   color=tone(c,rng.randint(-spread,spread))
   d.rectangle([x,y,x+w-2,y+h-2],fill=color)
   d.line([x,y+h-2,x,y,x+w-2,y],fill=tone(color,15))
   d.line([x+1,y+h-2,x+w-2,y+h-2],fill=tone(color,-15))
for name,color in [('pavers',(184,177,163)),('roof',(134,70,53)),('slate',(70,78,87))]:
 im=Image.new('RGB',(512,512),(92,89,82)); d=ImageDraw.Draw(im)
 if name=='pavers':blocks(128,64,color,10)
 else:blocks(32,32,color,8)
 save(name)
for name,c in [('asphalt',(71,76,80)),('grass',(128,155,94))]:
 im=Image.new('RGB',(512,512),c)
 pixels=im.load()
 for y in range(512):
  for x in range(512):pixels[x,y]=tone(c,rng.randint(-17,17))
 save(name)
def window(x,y,w,h,style):
 d.rectangle([x-7,y-7,x+w+7,y+h+9],fill='#57453e')
 d.rectangle([x-4,y-4,x+w+4,y+h+3],fill='#eee8d7')
 d.rectangle([x,y,x+w,y+h],fill='#233c49')
 glass=rng.choice([(66,91,104),(69,93,105),(85,105,117),(90,107,116)])
 for j in range(h):
  d.line([x+4,y+j,x+w-4,y+j],tone(glass,20-j*40//h))
 d.polygon([(x+5,y+5),(x+w-5,y+5),(x+5,y+h*.6)],tone(glass,18))
 if style!='shop':
  for a in range(5,w-6,9):
   if a<24 or a>w-25:d.rectangle([x+a,y+5,x+a+4,y+h-2],fill='#a5adb0')
  d.rectangle([x+2,y+2,x+w-2,y+rng.choice([6,12,24,46])],fill='#cec4ac')
 d.line([x+w//2,y,x+w//2,y+h],fill='#ece9dd',width=7)
 d.line([x,y+h*.3,x+w,y+h*.3],fill='#ece9dd',width=6)
 d.rectangle([x-12,y+h+4,x+w+12,y+h+13],fill='#e5ded0')
for i,c in enumerate([(153,81,59),(119,65,56),(214,203,177),(228,221,202),(207,193,166),(179,109,84)]):
 im=Image.new('RGB',(1024,768),c);d=ImageDraw.Draw(im)
 if i in (0,1,5):
  d.rectangle((0,0,1024,768),tone(c,45));blocks(32,12,c,14)
 d.rectangle((0,719,1024,768),'#777270')
 d.rectangle((0,0,1024,25),tone(c,-53))
 for y in ([70,300] if i>=4 else [65,305]):
  for x in (74,314,554,794):window(x,y,148,151,'house')
 if i>=4:
  for x in (45,375,705):window(x,568,272,168,'shop')
  d.rectangle((0,483,1024,557),'#154940' if i==4 else '#702e26')
  text(512,520,'BÄCKEREI   •   CAFÉ' if i==4 else 'BLUMENHAUS',44,'#fff5cf')
  d.rectangle((0,556,1024,566),'#d9b056')
 else:
  for x in (80,747):window(x,546,190,136,'house')
  d.rectangle((409,509,615,767),'#f3edda')
  d.rectangle((420,519,604,767),'#364948' if i%2 else '#4e332e')
  d.rectangle((439,537,585,655),'#8da0a8')
  d.rectangle((573,667,586,701),'#e6cf86')
  d.rectangle((365,487,660,508),'#54483e')
  d.rectangle((638,563,690,608),'#213945')
  text(664,585,str(i*6+8),28,'white')
 save('front'+str(i))
im=Image.new('RGB',(2048,512),'#e9dfc5');d=ImageDraw.Draw(im)
d.rectangle((0,0,2048,177),'#114638')
d.rectangle((0,165,2048,177),'#ffc050')
text(1280,83,'FRISCHEMARKT',90,'#fff9df')
for k,label in enumerate(['OBST & GEMÜSE','BACKSTUBE','EINGANG','FRISCHE','GETRÄNKE']):
 x=16+k*405
 d.rectangle((x,195,x+393,511),'#213830')
 for j in range(3):
  a=x+8+j*128
  d.rectangle((a,204,a+119,499),'#587781')
  d.polygon(((a,204),(a+119,204),(a,328)),'#73909b')
  d.rectangle((a,226,a+119,231),'#fcf3bd')
  if k!=2:
   for row in range(3):
    for col in range(7):
     u=a+4+col*16;v=473-row*34
     d.rectangle((u,v-rng.randint(10,25),u+12,v),rng.choice(['#ac5934','#e0ba52','#96a64e','#e6dab8','#aa3231']))
    d.rectangle((a,v,a+119,v+5),'#d1c6a9')
 d.rectangle((x+4,297,x+389,354),'#eeb237' if k==2 else '#165844')
 text(x+197,325,label,33,'#162f25' if k==2 else 'white')
save('market')
