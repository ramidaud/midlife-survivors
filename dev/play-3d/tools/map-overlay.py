"""Adds a 5 m grid, grid refs, district and door labels to the map-capture.cjs top-down shot.
Usage: python3 tools/map-overlay.py <capture dir> <out dir>   (run from dev/play-3d)"""
import json,sys,os,re
from PIL import Image,ImageDraw,ImageFont
src,out=sys.argv[1],sys.argv[2]
meta=json.load(open(os.path.join(src,'meta.json')))
ppm=meta['ppm'];b=meta['bounds']
txt=open('office-layout.js').read()
L=json.loads(txt[txt.index('{'):txt.rindex('}')+1])
font=lambda s:ImageFont.truetype('Silkscreen-Regular.ttf',s)
top=Image.open(os.path.join(src,'top.png')).convert('RGBA')
W,H=top.size
X=lambda x:(x-b['x0'])*ppm; Z=lambda z:(z-b['z0'])*ppm
PAD=90
can=Image.new('RGBA',(W+2*PAD,H+2*PAD+70),(23,28,53,255))
can.paste(top,(PAD,PAD))
ov=Image.new('RGBA',can.size,(0,0,0,0));d=ImageDraw.Draw(ov)
cream=(242,215,161);paper=(255,240,207)
# 5 m grid, faint, with every 25 m a little stronger
import math
gx0=math.ceil(b['x0']/5)*5; gz0=math.ceil(b['z0']/5)*5
cols=[];x=gx0
while x<=b['x1']:
  a=38 if x%25 else 80
  d.line([(PAD+X(x),PAD),(PAD+X(x),PAD+H)],fill=cream+(a,),width=2 if x%25 else 3);cols.append(x);x+=5
rows=[];z=gz0
while z<=b['z1']:
  a=38 if z%25 else 80
  d.line([(PAD,PAD+Z(z)),(PAD+W,PAD+Z(z))],fill=cream+(a,),width=2 if z%25 else 3);rows.append(z);z+=5
# grid refs: letters across (each 5 m column), numbers down
f=font(30)
for i in range(len(cols)-1):
  cx=PAD+X((cols[i]+cols[i+1])/2); t=chr(65+i) if i<26 else 'A'+chr(65+i-26)
  for y in (PAD/2,PAD+H+PAD/2): d.text((cx,y),t,font=f,fill=paper+(230,),anchor='mm')
for j in range(len(rows)-1):
  cy=PAD+Z((rows[j]+rows[j+1])/2)
  for x in (PAD/2,PAD+W+PAD/2): d.text((x,cy),str(j+1),font=f,fill=paper+(230,),anchor='mm')
def tag(x,y,text,size,fg=paper,bg=(23,28,53,190),pad=10):
  f=font(size); l,t,r,bt=d.textbbox((x,y),text,font=f,anchor='mm')
  d.rounded_rectangle([l-pad,t-pad,r+pad,bt+pad],radius=8,fill=bg)
  d.text((x,y),text,font=f,fill=fg+(255,),anchor='mm')
# districts at polygon centroid (area-weighted)
def centroid(p):
  A=cx=cy=0
  for (x1,y1),(x2,y2) in zip(p,p[1:]+p[:1]):
    c=x1*y2-x2*y1;A+=c;cx+=(x1+x2)*c;cy+=(y1+y2)*c
  return cx/(3*A),cy/(3*A)
nudge={'bullpen':(0,-3.5),'conference':(0,-4.5),'breakroom':(0,3),'wellness':(0,-1),'lobby':(6,3.5)}
for dep in L['departments']:
  px,pz=centroid(dep['polygon']); px/=80;pz/=80
  nx,nz=nudge.get(dep['id'],(0,0))
  tag(PAD+X(px+nx),PAD+Z(pz+nz),dep['name'],40)
# doors
for g in L['gates']:
  gx=(g['x']+g['width']/2)/80; gz=(g['y']+g['height']/2)/80
  tag(PAD+X(gx),PAD+Z(gz)-70,'DOOR  AGE %d'%g['age'],24,fg=(255,255,255),bg=(135,76,59,225),pad=8)
# supply closet + start
cx,cz=-8.85,2.80
tag(PAD+X(cx)+150,PAD+Z(cz),'SUPPLY CLOSET',24,fg=(23,28,53),bg=(131,168,154,235),pad=8)
d.line([(PAD+X(cx)+12,PAD+Z(cz)),(PAD+X(cx)+42,PAD+Z(cz))],fill=(131,168,154,255),width=4)
sx,sz=L['spawn'][0]/80,L['spawn'][1]/80
r=16;d.ellipse([PAD+X(sx)-r,PAD+Z(sz)-r,PAD+X(sx)+r,PAD+Z(sz)+r],outline=(255,255,255,255),width=5)
tag(PAD+X(sx),PAD+Z(sz)+44,'START',22,pad=6)
# footer: scale bar + north
fy=PAD+H+PAD+30
d.line([(PAD,fy),(PAD+10*ppm,fy)],fill=paper+(255,),width=6)
for k in (0,5,10): d.line([(PAD+k*ppm,fy-12),(PAD+k*ppm,fy+12)],fill=paper+(255,),width=4)
d.text((PAD+10*ppm+20,fy),'10 M   (GRID SQUARES ARE 5 M)',font=font(26),fill=paper+(255,),anchor='lm')
d.text((PAD+W,fy),'NORTH IS UP  ·  ALL DOORS OPEN  ·  HIGH QUALITY',font=font(26),fill=paper+(255,),anchor='rm')
img=Image.alpha_composite(can,ov).convert('RGB')
img.save(os.path.join(out,'office-map-labeled.png'),optimize=True)
print(img.size)
