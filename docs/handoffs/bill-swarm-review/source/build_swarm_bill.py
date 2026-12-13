"""Build a lightweight unrigged Bill from v07's measured design landmarks.

blender -b --python bill-swarm/source/build_swarm_bill.py -- --output bill-swarm/model
"""
import argparse, collections, hashlib, json, math, struct, sys
from pathlib import Path
import bpy
from mathutils import Vector

ap=argparse.ArgumentParser()
ap.add_argument('--output',type=Path,required=True)
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
PALETTE={'cream':'#F2D7A1','paper_white':'#FFF0CF','sage':'#83A89A','orange':'#EF9347','russet':'#874C3B','navy':'#171C35'}
def linear(hexcode):
    rgb=[int(hexcode[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in rgb)+(1.,)
COLOURS={k:linear(v) for k,v in PALETTE.items()}
V=[];F=[];C=[];UV=[];PART=[];FEATURE=[]
def clamp(x,a=0,b=1):return max(a,min(b,x))
def width(z):
    t=clamp((z-.08)/.37);d=min(z-.08,.45-z);r=.008
    inset=r-math.sqrt(max(0,r*r-(r-d)**2)) if d<r else 0
    return .137-.011*math.sin(math.pi*t)-inset
def surface(x,z):
    t=clamp((z-.08)/.37);u=x/width(z)
    return -.007+.0035*math.sin(2*math.pi*t)+.005*u*u+.0015*u
def pp(x,z,offset=.0008):return (x,surface(x,z)-offset,z)
def add(name,verts,faces,colour='cream',part=0,weights=None):
    start=len(V);V.extend(tuple(p) for p in verts)
    C.extend([COLOURS[colour]]*len(verts));PART.extend([part]*len(verts));FEATURE.extend([name]*len(verts))
    if weights is None:weights=[0 if part==0 else 1]*len(verts)
    UV.extend((float(part),1-float(w)) for w in weights)
    F.extend(tuple(start+i for i in f) for f in faces)
def clip(points):
    out=[];line=.45+.137-.067
    for i,p in enumerate(points):
        q=points[(i+1)%len(points)];a=p[0]+p[2]-line;b=q[0]+q[2]-line
        if a<=1e-9:out.append(p)
        if (a<0)!=(b<0):out.append(tuple(Vector(p).lerp(Vector(q),a/(a-b))))
    return out

# A coarse curved paper shell with a folded-away top-right corner.
pv=[];pf=[];lookup={}
def pi(p):
    key=tuple(round(x,8) for x in p)
    if key not in lookup:lookup[key]=len(pv);pv.append(tuple(p))
    return lookup[key]
zs=[.08,.084,.09,.12,.16,.20,.24,.28,.32,.36,.40,.43,.446,.45];nx=4
for j in range(len(zs)-1):
    for i in range(nx):
        pts=clip([pp(width(zs[j])*(-1+2*i/nx),zs[j],0),pp(width(zs[j])*(-1+2*(i+1)/nx),zs[j],0),pp(width(zs[j+1])*(-1+2*(i+1)/nx),zs[j+1],0),pp(width(zs[j+1])*(-1+2*i/nx),zs[j+1],0)])
        if len(pts)>2:pf.append(tuple(pi(p) for p in pts))
front=list(pf)
edges=collections.Counter(tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in front for i in range(len(f)))
for f in front:pf.append(tuple(pi((pv[i][0],pv[i][1]+.014,pv[i][2])) for i in reversed(f)))
for f in front:
    for j,a in enumerate(f):
        b=f[(j+1)%len(f)]
        if edges[tuple(sorted((a,b)))]==1:
            aa=pi((pv[a][0],pv[a][1]+.014,pv[a][2]));bb=pi((pv[b][0],pv[b][1]+.014,pv[b][2]))
            pf.append((a,aa,bb,b))
add('paper',pv,pf)

# The same large folded corner as v07, with a shallow curved fold and thickness.
a=Vector(pp(.070,.45,0));zb=.45+.137-.067-width(.383);b=Vector(pp(width(zb),zb,0));c=Vector(pp(.071,.384,.012))
fv=[];ff=[];n=2;idx={}
for j in range(n+1):
    for i in range(n+1-j):
        u=i/n;v=j/n;p=a*(1-u-v)+b*u+c*v;p.y-=.0025*math.sin(math.pi*v)+.001
        idx[i,j]=len(fv);fv.append(tuple(p))
for j in range(n):
    for i in range(n-j):
        ff.append((idx[i,j],idx[i,j+1],idx[i+1,j]))
        if i+j<n-1:ff.append((idx[i+1,j],idx[i,j+1],idx[i+1,j+1]))
fc=len(fv);edge_count=collections.Counter(tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in ff for i in range(len(f)))
frontfold=list(ff);fv.extend((p[0],p[1]+.006,p[2]) for p in list(fv))
ff.extend(tuple(i+fc for i in reversed(f)) for f in frontfold)
for f in frontfold:
    for j,i in enumerate(f):
        k=f[(j+1)%3]
        if edge_count[tuple(sorted((i,k)))]==1:ff.append((i,k,k+fc,i+fc))
add('fold',fv,ff,'paper_white')

def flat_polygon(name,points,colour,offset=.001):
    add(name,[pp(x,z,offset) for x,z in points],[tuple(range(len(points)))],colour)
def oval(name,cx,cz,rx,rz,colour,segments=12,offset=.001):
    verts=[pp(cx,cz,offset)]+[pp(cx+rx*math.cos(2*math.pi*i/segments),cz+rz*math.sin(2*math.pi*i/segments),offset) for i in range(segments)]
    add(name,verts,[(0,i+1,(i+1)%segments+1) for i in range(segments)],colour)
def rounded_rect_points(cx,cz,w,h,r=None,steps=2):
    r=min(h/2,.008) if r is None else r
    out=[]
    for sx,sz,start in [(1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)]:
        for i in range(steps+1):
            angle=math.radians(start+i*90/steps)
            out.append((cx+sx*(w/2-r)+r*math.cos(angle),cz+sz*(h/2-r)+r*math.sin(angle)))
    return out
def invoice_capsule(name,cx,cz,w,h):
    # Follow the curved front with short strips. A single long n-gon would
    # bridge above the ends while intersecting the paper at its centre.
    r=h/2;left=cx-w/2+r;right=cx+w/2-r
    n=max(1,math.ceil((right-left)/.035));verts=[];faces=[]
    for i in range(n+1):
        x=left+(right-left)*i/n
        verts.extend([pp(x,cz-r,.001),pp(x,cz+r,.001)])
    for i in range(n):faces.append((2*i,2*i+2,2*i+3,2*i+1))
    for x,start in [(left,math.pi/2),(right,-math.pi/2)]:
        centre=len(verts);verts.append(pp(x,cz,.001))
        for i in range(5):
            a=start+i*math.pi/4;verts.append(pp(x+r*math.cos(a),cz+r*math.sin(a),.001))
        for i in range(4):faces.append((centre,centre+1+i,centre+2+i))
    add(name,verts,faces,'sage')

# Flat brows, eyes and cheeks; there are no lids, cavities or tooth objects.
for side,sign in [('Left',1),('Right',-1)]:
    cx,cz=sign*.047,.374
    points=[];angle=sign*math.radians(25)
    for x,z in rounded_rect_points(0,0,.071,.016,.004,1):
        xx=cx+x*math.cos(angle)-z*math.sin(angle)
        zz=cz+x*math.sin(angle)+z*math.cos(angle)
        inward=clamp(1-(sign*xx-.012)/.071)
        zz+=.35*(-.008*inward+.001*(1-inward))
        points.append((xx,zz))
    flat_polygon('brow_'+side,points,'navy',.0013)
    oval('eye_'+side,sign*.046,.340,.0165,.021,'navy',12,.0012)
    oval('glint_'+side,sign*.046-.0037,.3465,.0032,.0032,'paper_white',6,.0015)
    oval('cheek_'+side,sign*.090,.298,.023,.016,'orange',12,.0011)

# Closed grumpy mouth retains the arched source silhouette without a cavity/teeth.
mouth=[]
for i in range(9):
    x=-.052+.104*i/8;t=x/.052
    mouth.append((x,.267+.020*(1-t*t)-.0012*abs(t)**1.8))
for i in reversed(range(9)):
    x=-.052+.104*i/8;t=x/.052
    mouth.append((x,.267+.020*(1-t*t)-.010-.0012*abs(t)**1.8))
flat_polygon('mouth',mouth,'navy',.0012)

for i,(cx,z,w) in enumerate([(0,.213,.192),(-.033,.184,.126),(-.010,.155,.172),(-.059,.121,.077)]):
    invoice_capsule('invoice_line_'+str(i),cx,z,w,.012)
outer=rounded_rect_points(.059,.119,.081,.034,.008,1)
inner=rounded_rect_points(.059,.119,.070,.023,.0025,1)
verts=[pp(x,z,.001) for x,z in outer+inner];n=len(outer)
add('invoice_total',verts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],'sage')

def tube(name,points,radii,part,sides=8):
    pts=[Vector(p) for p in points];verts=[];faces=[];weights=[]
    for i,(p,r) in enumerate(zip(pts,radii)):
        tangent=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        u=tangent.cross(Vector((0,1,0))).normalized();v=tangent.cross(u).normalized()
        for j in range(sides):
            angle=2*math.pi*j/sides;verts.append(tuple(p+r*(u*math.cos(angle)+v*math.sin(angle))))
            weights.append(i/(len(pts)-1))
    for i in range(len(pts)-1):
        for j in range(sides):
            k=(j+1)%sides;faces.append((i*sides+j,i*sides+k,(i+1)*sides+k,(i+1)*sides+j))
    faces.append(tuple(reversed(range(sides))));faces.append(tuple(range((len(pts)-1)*sides,len(pts)*sides)))
    add(name,verts,faces,'cream',part,weights)
def ellipsoid(name,center,scale,part,segments=10,rings=4,colour='cream'):
    verts=[(center[0],center[1],center[2]+scale[2])];faces=[]
    for i in range(1,rings):
        theta=math.pi*i/rings
        for j in range(segments):
            phi=2*math.pi*j/segments
            verts.append((center[0]+scale[0]*math.sin(theta)*math.cos(phi),center[1]+scale[1]*math.sin(theta)*math.sin(phi),center[2]+scale[2]*math.cos(theta)))
    bottom=len(verts);verts.append((center[0],center[1],center[2]-scale[2]))
    for j in range(segments):faces.append((0,1+j,1+(j+1)%segments))
    for i in range(rings-2):
        for j in range(segments):
            k=(j+1)%segments;lo=1+i*segments;hi=lo+segments;faces.append((lo+j,hi+j,hi+k,lo+k))
    last=1+(rings-2)*segments
    for j in range(segments):faces.append((last+j,bottom,last+(j+1)%segments))
    add(name,verts,faces,colour,part)

anchors={}
for side,sign,legpart,armpart in [('Left',1,1,3),('Right',-1,2,4)]:
    shoulder=(sign*.119,.002,.225);elbow=(sign*.151,-.003-sign*.002,.198);wrist=(sign*.174,-.011-sign*.004,.168)
    hip=(sign*.061,0,.088);knee=(sign*.066,-.001-sign*.003,.058);ankle=(sign*.070,-.003-sign*.006,.029)
    tube('arm_'+side,[shoulder,elbow,wrist],[.0145,.0135,.0125],armpart)
    fist=(wrist[0]+sign*.004,wrist[1]-.005,wrist[2]-.008)
    ellipsoid('fist_'+side,fist,(.022,.0215,.024),armpart,10,4)
    ellipsoid('thumb_'+side,(fist[0]-sign*.016,fist[1]-.004,fist[2]+.004),(.010,.013,.014),armpart,8,3)
    tube('leg_'+side,[hip,knee,ankle],[.020,.020,.020],legpart)
    foot=(sign*.071,-.012-sign*.006,.019)
    # More samples round the foot outline. The previous ten-sided circle's
    # depth extrema were +/- .035*sin(72deg), so preserve those exact bounds.
    foot_depth=.035*math.sin(math.radians(72))
    ellipsoid('foot_'+side,foot,(.038,foot_depth,.019),legpart,12,6)
    def gltf(v):return [v[0],v[2],-v[1]]
    anchors[side]={'partLeg':legpart,'partArm':armpart,'hip':gltf(hip),'knee':gltf(knee),'ankle':gltf(ankle),'footCentre':gltf(foot),'shoulder':gltf(shoulder),'wrist':gltf(wrist)}

mesh=bpy.data.meshes.new('Bill-Swarm');mesh.from_pydata(V,[],F);mesh.update()
obj=bpy.data.objects.new('Bill-Swarm',mesh);scene.collection.objects.link(obj)
for p in mesh.polygons:p.use_smooth=True
colour=mesh.color_attributes.new(name='Palette',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C):colour.data[i].color=c
uv=mesh.uv_layers.new(name='PartAndWeight')
for p in mesh.polygons:
    for li in p.loop_indices:uv.data[li].uv=UV[mesh.loops[li].vertex_index]
mat=bpy.data.materials.new('Bill-Swarm-Vertex-Palette');mat.use_nodes=True
shader=mat.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.82
shader.inputs['Metallic'].default_value=0
colour_node=mat.node_tree.nodes.new('ShaderNodeVertexColor');colour_node.layer_name='Palette'
mat.node_tree.links.new(colour_node.outputs['Color'],shader.inputs['Base Color'])
mesh.materials.append(mat)
obj['units']='metres';obj['front']='+Z in glTF';obj['heightMetres']=.45
obj['shaderParts']='TEXCOORD_0.x: 0 paper/face;1 left leg;2 right leg;3 left arm;4 right arm. y: root0 to distal1.'
obj['source']='Approved Bill v07 design landmarks; source is unmodified.'
obj['approval']='Not approved yet'
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
scene['purpose']='Unrigged crowd asset. Approved v07 remains untouched.'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Bill-Swarm.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'Bill-Swarm.glb'),export_format='GLB',use_selection=True,export_animations=False,export_skins=False,export_morph=False,export_extras=True,export_yup=True,export_normals=True,export_texcoords=True,export_materials='EXPORT')

data=(OUT/'Bill-Swarm.glb').read_bytes();json_len=struct.unpack_from('<I',data,12)[0];gltf=json.loads(data[20:20+json_len])
prim=gltf['meshes'][0]['primitives'][0]
stats={'triangles':gltf['accessors'][prim['indices']]['count']//3,'exportedVertices':gltf['accessors'][prim['attributes']['POSITION']]['count'],'editableVertices':len(V),'meshCount':len(gltf['meshes']),'primitiveCount':sum(len(m['primitives']) for m in gltf['meshes']),'materialCount':len(gltf.get('materials',[])),'fileBytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'skinCount':len(gltf.get('skins',[])),'animationCount':len(gltf.get('animations',[])),'morphTargetCount':sum(len(p.get('targets',[])) for m in gltf['meshes'] for p in m['primitives']),'palette':PALETTE,'coordinateSystem':'glTF +Y up, facing +Z, metres, ground-centred origin','sourceDesign':'Bill v07 unchanged; procedural coarse shell and low-sided limbs, flat coloured facial/invoice geometry','sourceSHA256':'c33f75223456b75d256054fa6e8a286a5b6d623338ca2d7cca44d12694c6905f','anchors':anchors,'limitsPass':True,'approval':'Not approved yet'}
assert stats['triangles']<=1500 and len(data)<150000
assert stats['meshCount']==stats['primitiveCount']==stats['materialCount']==1
assert stats['skinCount']==stats['animationCount']==stats['morphTargetCount']==0
(OUT/'build-stats.json').write_text(json.dumps(stats,indent=2)+'\n')
(OUT/'vertex-feature-map.json').write_text(json.dumps({'features':FEATURE,'parts':PART,'blenderVertices':V},separators=(',',':'))+'\n')
(OUT/'shader-anchors.json').write_text(json.dumps({'units':'metres','axes':'+Yup,+Zforward','anatomicalLeft':'+X','encoding':'TEXCOORD_0.x partID; TEXCOORD_0.y root0 to distal1','anchors':anchors},indent=2)+'\n')
print(json.dumps(stats,indent=2))
