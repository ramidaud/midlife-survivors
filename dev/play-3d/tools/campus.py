"""Run with Blender --background --factory-startup --python tools/campus.py from play-3d."""
import bpy,bmesh,os
from mathutils import Matrix
from math import sin,cos,pi
palette=dict(navy='171c35',slate='303750',slate_light='526078',sage='83a89a',teal='3e7775',oak='a88b70',paper='fff0cf',cream='f2d7a1',russet='874c3b',crt='6fa87a')
for key,h in palette.items():
 m=bpy.data.materials.new('mat_'+key)
 m.diffuse_color=[(int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
N,S,L,G,T,W,P,C,R,V=palette
def part(c,x,y,z,w,h,d,angle=0,roundness=0,n=0,taper=1,tilt=0):
 bm=parts.setdefault(c,bmesh.new())
 a=Matrix.Translation((x,-z,y))@Matrix.Rotation(angle,4,'Z')@Matrix.Rotation(tilt,4,'X')
 if n:
  verts=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=.5*taper,radius2=.5,depth=1)['verts']
 else:verts=bmesh.ops.create_cube(bm,size=1)['verts']
 bmesh.ops.transform(bm,matrix=Matrix.Diagonal((w,d,h,1)),verts=verts)
 if hi and roundness:
  edges=list({e for v in verts for e in v.link_edges})
  bmesh.ops.bevel(bm,geom=verts+edges,offset=min(w,h,d)*roundness,segments=2,affect='EDGES')
  verts=[v for v in bm.verts if not v.tag]
 bmesh.ops.transform(bm,matrix=a,verts=verts)
 for v in verts:v.tag=True
B=part
def tube(c,x,y,z,r,h,taper=1,tilt=0):B(c,x,y,z,2*r,h,2*r,n=16 if hi else 8,taper=taper,tilt=tilt)
def foot(w,d):
 B(S,0,.055,0,w,.11,d,0,.12)
 for j in [-1,1]:
  for k in [-1,1]:B(N,j*w*.41,.026,k*d*.41,.078,.052,.078)
def note(x,y,z,c=P):
 B(c,x,y,z,.139,.166,.009,.04)
 B(R,x,y+.065,z+.01,.045,.025,.012)
 if hi:
  for j in range(3):B(L,x-.012,y+.021-.033*j,z+.006,.079-.011*j,.006,.003)
def mug(x,y,z):
 tube(T,x,y+.057,z,.057,.114);tube(W,x,y+.115,z,.047,.004)
 B(T,x+.082,y+.06,z,.019,.069,.025)
 for k in [-1,1]:B(T,x+.062,y+.06+k*.031,z,.047,.013,.021)
def fridge():
 foot(.78,.72);B(G,0,1,0,.86,1.894,.76,0,.065)
 for y,h in [(.705,1.245),(1.65,.565)]:
  B(P,0,y,.4,.842,h,.104,0,.19);B(S,-.317,y,.485,.04,h*.55,.053,0,.35)
  if hi:
   for j in [-1,1]:B(L,-.317,y+j*h*.224,.461,.044,.045,.06)
 for i,(x,y,c) in enumerate([(0,1.64,C),(.24,1.78,G),(.13,1.06,P),(-.105,1.14,C)]):note(x,y,.46,c)
 for x,y in [(.27,.83),(-.14,1.83),(.15,1.45)]:tube(T,x,y,.478,.04,.029,tilt=pi/2)
 if hi:
  for i in range(8):B(S,.1+.03*i,1.842,.455,.013,.043,.004)
def cooler():
 foot(.55,.49);B(C,0,.57,0,.56,1.03,.5,0,.065)
 B(T,0,.64,.253,.43,.405,.022);B(S,0,.456,.287,.439,.04,.134)
 for j in [-1,1]:
  B(L,j*.11,.80,.29,.085,.095,.108,0,.15);B(T if j<0 else R,j*.11,.845,.345,.074,.04,.048)
  tube(N,.11*j,.743,.31,.023,.054)
 B(P,0,1.056,0,.59,.097,.539,0,.2)
 tube(S,0,1.127,0,.186,.07);tube(G,0,1.222,0,.218,.14,.45);tube(T,0,1.48,0,.218,.389)
 for y in [1.31,1.58,1.66]:tube(G,0,y,0,.232,.035)
 tube(G,0,1.681,0,.197,.035)
 if hi:
  for j in range(8):B(S,-.164+.047*j,.238,.251,.013,.118,.01)
  for y in [1.39,1.47]:tube(G,-.06,y,.218,.018,.009,tilt=pi/2)
  B(P,.109,1.425,.182,.027,.167,.022)
def pizza():
 for i in range(3):
  B(W,0,.039+.082*i,0,.55,.077,.51,.044*i,.1)
  B(C,0,.067+.082*i,0,.568,.024,.526,.044*i,.14)
  B(R,0,.034+.082*i,.267,.28,.036,.012)
 tube(R,0,.253,0,.225,.017);tube(C,0,.265,0,.196,.013)
 for i in range(8):tube(R,.14*sin(i*.785),.28,.14*cos(i*.785),.03,.013)
 if hi:
  for i in range(9):B(T,.085*sin(i*.7),.277,.085*cos(i*.7),.022,.015,.036,i)
  for i in range(4):B(W,0,.274,0,.389,.006,.005,i*pi/4)
def plant(fern):
 r=.29 if fern else .35
 tube(T,0,.30,0,r,.6,.76);tube(C,0,.56,0,r+.026,.099);tube(W,0,.612,0,r*.91,.02)
 for i in range(14 if hi else 8):
  a=i*2.4; length=(.58 if fern else .96)+.17*cos(i*4);w=.108 if fern else .19
  for j in range(5 if hi else 3):
   count=5 if hi else 3;t=(j+.5)/count
   radius=t*(.46 if fern else .53)
   y=.60+length*(t-(.83 if fern else .42)*t*t)+.15*t*(i%3)
   slope=math.atan2(length*(1-2*(.83 if fern else .42)*t)+.15*(i%3),.46 if fern else .53)
   B([G,V,T][i%3],radius*sin(a),y,radius*cos(a),w*(1.25-t*.83),.038,math.hypot(.49,length*(1-(1.66 if fern else .84)*t)+.15*(i%3))/count+.028,a,0,0,1,slope)
 if hi:
  for i in range(20):B(G,.252*sin(i*pi/10),.29,.252*cos(i*pi/10),.025,.36,.017,i*pi/10)
def mat(w,d,yoga):
 B(T,0,.004,0,w,.008,d);B(C,0,.009,0,w-.064,.002,d-.064);B(G if yoga else S,0,.011,0,w-.11,.002,d-.11)
 for j in [-1,1]:
  for i in range(5 if yoga else 13):
   x=(i/(4 if yoga else 12)-.5)*(w-.29)
   B(T if yoga else G,x,.013,j*(d/2-.14),.053,.002,.053,.785)
 if yoga:
  for j in [-1,1]:B(T,0,.013,j*.42,.4,.002,.024)
 else:
  for j in [-1,1]:
   B(C,j*.124,.013,.013,.125,.002,.28,j*.18)
   B(C,j*.124,.013,.208,.125,.002,.064,j*.18)
def files():
 for i in range(3):
  y=.13+i*.27;B(W,0,y,0,.56,.25,.46,0,.06);B(C,0,y+.104,0,.59,.057,.49,0,.12)
  B(P,0,y,.232,.22,.107,.013);B(N,0,y+.009,.244,.102,.033,.014)
  if hi:
   for j in [-1,1]:B(R,.202*j,y,.237,.025,.234,.012)
def shelf():
 for j in [-1,1]:B(T,.715*j,1.08,0,.062,2.16,.57,0,.1)
 B(S,0,1.08,-.254,1.43,2.14,.04)
 for i in range(6):
  y=.069+.41*i;B(W,0,y,0,1.5,.073,.57,0,.1)
  if i==5:break
  for k in range(8):
   x=-.575+k*.164;h=.245+.024*((k+3*i)%4);c=[G,L,R,C,T][(k+3*i)%5]
   B(c,x,y+.039+h/2,.018,.146,h,.363,0,.045);B(P,x,y+.104,.203,.09,.034,.013)
   if hi:
    B(S,x,y+.174,.206,.038,.031,.012);B(C,x,y+h+.029,.01,.106,.012,.313)
def table():
 B(W,0,.766,0,1.02,.092,1.7,0,.27);B(R,0,.708,0,.985,.035,1.654)
 for j in [-1,1]:
  B(T,0,.367,.59*j,.71,.675,.135,0,.13);B(S,0,.041,.59*j,.834,.082,.199)
  for k in [-1,1]:
   B(P,j*.297,.816,k*.446,.24,.008,.323,.05*j)
   if hi:
    for r in range(6):B(L,j*.297,.821,k*.446+.028*r-.098,.166,.002,.006)
   B(R,j*.134,.827,k*.446,.021,.018,.204)
 mug(.27,.812,0);B(S,0,.83,0,.166,.036,.26,0,.25)
 for j in [-1,0,1]:B(G,.04*j,.855,0,.018,.013,.02)
def chair():
 tube(L,0,.242,0,.044,.42)
 for i in range(5):
  a=i*pi*.4;B(S,.111*sin(a),.087,.111*cos(a),.045,.056,.249,a)
  tube(N,.207*sin(a),.045,.207*cos(a),.04,.072)
 B(R,0,.474,0,.495,.119,.45,0,.28);B(S,0,.705,-.21,.066,.469,.052)
 B(R,0,.879,-.202,.48,.347,.113,0,.29)
 for j in [-1,1]:
  B(S,j*.239,.56,0,.034,.234,.041);B(S,j*.239,.675,0,.058,.048,.29,0,.22)
 if hi:
  for j in [-1,1]:B(W,j*.178,.869,-.142,.012,.214,.008)
def screen():
 B(S,0,1.32,0,1.52,.97,.1,0,.15);B(P,0,1.32,.054,1.414,.856,.012)
 for j in [-1,1]:
  B(L,.58*j,.445,0,.043,.89,.07);B(N,.58*j,.053,0,.089,.106,.49)
 B(T,0,1.62,.067,1.348,.139,.01)
 for j in range(5):B([L,T,R][j%3],-.44+j*.22,1.04+.052*j,.071,.15,.17+.104*j,.014)
 if hi:
  for j in range(6):B(C,-.56+.12*j,1.62,.079,.09,.05,.014)
  for j in [-1,1]:B(W,.59*j,.833,.091,.144,.024,.065)
def printer():
 foot(.79,.70);B(G,0,.595,0,.87,1.1,.718,0,.062)
 for i in range(3):
  y=.215+.204*i;B(C,0,y,.366,.76,.181,.044,0,.09);B(S,0,y+.023,.39,.286,.045,.015)
 B(S,0,.885,.358,.735,.204,.037);B(P,0,.835,.449,.541,.023,.21)
 B(L,0,1.136,0,.938,.12,.81,0,.1);B(P,0,1.233,-.066,.875,.104,.62,0,.18)
 B(T,-.19,1.304,-.038,.4,.055,.51);B(S,.213,1.217,.338,.426,.05,.205)
 B(V,.118,1.251,.349,.154,.019,.102)
 for i in range(3):
  for j in range(3):B(R if i==2 else C,.263+i*.052,1.255,.29+j*.052,.039,.023,.039)
 if hi:
  for i in range(11):B(S,-.438,.44+i*.031,.05,.012,.009,.341)
  for i in range(6):B(P,-.19,1.337+i*.006,-.04,.32,.005,.43,.018*i)
def tower():
 for i in range(3):
  x=(i-1)*.307
  for j in range([6,10,8][i]):
   y=j*.105;B(C if j%2 else P,x,y+.05,0,.298,.10,.41,.02*(-1)**j,.032)
   B([R,T,L][j%3],x,y+.093,0,.306,.012,.416)
   B(C,x+.05,y+.08,.216,.113,.049,.017)
   if hi:
    for k in range(3):B(W,x,y+.024*k+.017,.209,.26,.003,.004)
for hi in [False,True]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 for k,h in palette.items():
  m=bpy.data.materials.new('mat_'+k);m.diffuse_color=[(int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
 for name,fn in dict(fridge=fridge,cooler=cooler,pizza=pizza,fern=lambda:plant(True),palm=lambda:plant(False),yoga=lambda:mat(.73,1.86,True),welcome=lambda:mat(2.72,1.62,False),files=files,shelf=shelf,table=table,chair=chair,screen=screen,printer=printer,tower=tower).items():
  parts={};fn()
  for c,bm in parts.items():
   mesh=bpy.data.meshes.new(name+c);bm.to_mesh(mesh);bm.free();mesh.update()
   o=bpy.data.objects.new(name+'_'+c,mesh);bpy.context.collection.objects.link(o);mesh.materials.append(bpy.data.materials['mat_'+c])
 target=os.path.abspath('models/campus-'+('high' if hi else 'phone')+'.glb')
 bpy.ops.export_scene.gltf(filepath=target,export_format='GLB',export_yup=True)
