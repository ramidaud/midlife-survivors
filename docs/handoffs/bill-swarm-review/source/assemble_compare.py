"""Assemble exact exported-model renders into a 1x pixel-size review sheet."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
p=argparse.ArgumentParser();p.add_argument('renders',type=Path);p.add_argument('output',type=Path)
a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
scale=2; W,H=1024,800
sheet=Image.new('RGB',(W*scale,H*scale),'white');draw=ImageDraw.Draw(sheet)
navy='#171C35';sage='#83A89A'
fontbase=Path('/usr/share/fonts/truetype/dejavu')
def font(size,bold=False):return ImageFont.truetype(str(fontbase/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')),size*scale)
def text(x,y,value,size=14,bold=False,anchor=None):draw.text((x*scale,y*scale),value,fill=navy,font=font(size,bold),anchor=anchor)
text(32,20,'Bill v07 and Swarm Bill',28,True)
text(32,57,'Exported GLBs | matched cameras and lighting | v07 reference pixel heights',13)
groups=[(32,160,36),(216,208,64),(448,544,256)]
measurements=[]
for x,w,pixels in groups:
 text(x+w/2,87,f'{pixels} px tall',18,True,'mt')
 for i,kind in enumerate(['v07','swarm']):
  cx=x+w*(.25+.5*i)
  text(cx,115,'v07' if kind=='v07' else 'Swarm',14,False,'mt')
  for view,baseline in [('front',412),('quarter',744)]:
   path=a.renders/f'{kind}-{view}-{pixels}px-2x.png'
   im=Image.open(path).convert('RGBA')
   xy=(round(cx*scale-im.width/2),round((baseline-pixels-12)*scale))
   sheet.paste(im,xy,im)
   half=im.resize((im.width//2,im.height//2),Image.Resampling.LANCZOS)
   bound=half.getchannel('A').point(lambda v:255 if v>=128 else 0).getbbox()
   measurements.append({'asset':kind,'view':view,'labelHeightPx':pixels,'alpha50Bounds':bound,
    'measuredHeightPx':bound[3]-bound[1] if bound else 0,'source':str(path)})
for label,top,base in [('FRONT',140,412),('THREE-QUARTER',472,744)]:
 text(32,top,label,11,True)
 draw.line((32*scale,(base+6)*scale,992*scale,(base+6)*scale),fill=sage,width=scale)
text(32,772,'v07 uses its annoyed expression. Swarm uses a flat closed mouth and no teeth.',12)
canonical=sheet.resize((W,H),Image.Resampling.LANCZOS)
file=a.output/'Bill-Swarm-Compare.png';canonical.save(file)
record={'canvas':[W,H],'masterCanvas':[W*scale,H*scale],'masterScale':2,'deliveryScale':1,
 'background':'opaque white','frameCount':1,'sheetSHA256':hashlib.sha256(file.read_bytes()).hexdigest(),
 'measurements':measurements,'rendererRecord':json.loads((a.renders/'comparison-render-record.json').read_text())}
(a.output/'comparison-proof.json').write_text(json.dumps(record,indent=2)+'\n')
print(json.dumps({'image':str(file),'measurements':measurements},indent=2))
