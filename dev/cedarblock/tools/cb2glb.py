import gzip,struct,json,sys,io,base64,collections
import numpy as np
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
PHONE=len(sys.argv)>3 and sys.argv[3]=='phone'
RATIO=float(sys.argv[4]) if len(sys.argv)>4 else .25
raw=gzip.decompress(open(src,'rb').read())
n=struct.unpack('<I',raw[:4])[0]
d=json.loads(raw[4:4+n]); base=4+n
S=d['scales']
def unpack(off,count,j):
    w=[3,3,2,3,1][j]
    a=np.frombuffer(raw,dtype='<i2',count=count*w,offset=base+off).reshape(w,count).astype(np.int32)
    s=np.cumsum(a,axis=1,dtype=np.int64); s=((s+32768)%65536-32768)
    if j==4: return s[0].astype(np.uint32)
    return (s.T/S[j]).astype(np.float32)
geo=[]
for a in d['g']:
    g={}
    for key,j in(('p',0),('n',1),('uv',2),('c',3),('i',4)):
        if a[j]: g[key]=unpack(a[j][0],a[j][1],j)
    if 'i' not in g: g['i']=np.arange(len(g['p']),dtype=np.uint32)
    geo.append(g)
if PHONE:
    import meshoptimizer as mo
    before=after=0
    for G in geo:
        idx=G['i']; nt=len(idx)//3; before+=nt
        if nt<=48: after+=nt; continue
        tgt=max(36,int(len(idx)*RATIO)//3*3)
        dst=np.zeros(len(idx),dtype=np.uint32)
        k=mo.simplify(dst,idx.astype(np.uint32),G['p'].astype(np.float32),target_index_count=tgt,target_error=(.2 if nt>=200 else .05))
        idx=dst[:k]; used,inv=np.unique(idx,return_inverse=True)
        for key in ('p','n','uv','c'):
            if key in G: G[key]=G[key][used]
        G['i']=inv.astype(np.uint32); after+=len(idx)//3
    print('geometry tris before/after (unique)',before,after,file=sys.stderr)
# textures -> png/jpg bytes
imgs=[]
for u in d['imgs']:
    im=Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1])))
    if PHONE and max(im.size)>256: im.thumbnail((256,256),Image.LANCZOS)
    im=im.convert('RGBA'); mode='PNG' if im.getchannel('A').getextrema()[0]<255 else 'JPEG'
    b=io.BytesIO()
    im.convert('RGBA' if mode=='PNG' else 'RGB').save(b,mode,**({} if mode=='PNG' else {'quality':88}))
    imgs.append((b.getvalue(),'image/'+mode.lower()))
tex=d['tex']; mats=d['m']
print('rot nonzero',sum(1 for t in tex if t[7]), file=sys.stderr)
# groups: (part, mat, tex-bake) merge
groups=collections.OrderedDict()
shared=collections.defaultdict(list)  # part -> [(m,prim data,[worldmats])]
for j,g,m,mat,inst,cols in d['objects']:
    G=geo[g]; M=np.array(mat,dtype=np.float64).reshape(4,4).T
    insts=[np.eye(4)] if inst is None else [np.array(inst[k*16:k*16+16]).reshape(4,4).T for k in range(len(inst)//16)]
    if PHONE and inst is not None and len(insts)>20:
        tot=len(geo[g]['i'])//3*len(insts); st=3 if tot>8000 else (2 if tot>2500 else 1)
        if st>1:
            insts=insts[::st]
            if cols is not None: cols=[c for k in range(0,len(cols)//3,st) for c in cols[k*3:k*3+3]]
    t=mats[m][1]; T=tex[t] if t is not None and t>=0 and t<len(tex) else None
    if (not PHONE) and inst is not None and cols is None and len(insts)>1:
        uv=G.get('uv')
        if uv is not None and T is not None: uv=uv*np.array([T[1],T[2]])+np.array([T[5],T[6]])
        if uv is not None: uv=np.c_[uv[:,0],1-uv[:,1]]
        shared[j].append((m,(G['p'].astype(np.float32),G.get('n'),uv,G.get('c'),G['i']),[M@I for I in insts]))
        continue
    for k,I in enumerate(insts):
        W=M@I
        p=(np.c_[G['p'],np.ones(len(G['p']))]@W.T)[:,:3]
        nm=None
        if 'n' in G:
            nm=G['n']@np.linalg.inv(W[:3,:3]); nm/= (np.linalg.norm(nm,axis=1,keepdims=True)+1e-9)
        uv=G.get('uv')
        if uv is not None and T is not None:
            uv=uv*np.array([T[1],T[2]])+np.array([T[5],T[6]])
        if uv is not None: uv=np.c_[uv[:,0],1-uv[:,1]]
        col=G.get('c')
        if cols is not None: 
            ic=np.array(cols[k*3:k*3+3]); col=(col if col is not None else 1)*ic if col is not None else np.tile(ic,(len(G['p']),1))
        idx=G['i']
        if np.linalg.det(W[:3,:3])<0: idx=idx.reshape(-1,3)[:,::-1].reshape(-1)
        gr=groups.setdefault((j,m),[])
        gr.append((p.astype(np.float32),nm,uv,col,idx))
# build glTF per part
def build(parts,path,shr=[]):
    bin=bytearray(); bv=[];ac=[];meshes=[];nodes=[];gm=[];gt=[];gs=[];gi=[]
    def add(arr,target=None):
        while len(bin)%4: bin.append(0)
        bv.append({'buffer':0,'byteOffset':len(bin),'byteLength':arr.nbytes,**({'target':target} if target else {})}); bin.extend(arr.tobytes()); return len(bv)-1
    used_mats={}
    def getmat(m):
        if m in used_mats: return used_mats[m]
        c,t,transp,op,side,at,dw,vc,basic,em=mats[m]
        pm={'baseColorFactor':[((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,op if transp else 1],'metallicFactor':0,'roughnessFactor':1}
        # sRGB->linear for factor
        pm['baseColorFactor'][:3]=[(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in pm['baseColorFactor'][:3]]
        if t is not None and t>=0 and t<len(tex):
            T=tex[t]; im=T[0]
            if im not in gi_map: 
                gi.append({'bufferView':add_img(im),'mimeType':imgs[im][1]}); gi_map[im]=len(gi)-1
            wr=lambda w:{1000:10497,1001:33071,1002:33648}.get(w,10497)
            gs.append({'wrapS':wr(T[3]),'wrapT':wr(T[4])}); gt.append({'source':gi_map[im],'sampler':len(gs)-1})
            pm['baseColorTexture']={'index':len(gt)-1}
        mt={'name':f'mat_{m}','pbrMetallicRoughness':pm,'doubleSided':side==2}
        if transp and op<1 or transp: mt['alphaMode']='BLEND'
        if at>0: mt['alphaMode']='MASK'; mt['alphaCutoff']=at
        if basic: mt['extensions']={'KHR_materials_unlit':{}}
        gm.append(mt); used_mats[m]=len(gm)-1; return used_mats[m]
    gi_map={}
    def add_img(im):
        b=np.frombuffer(imgs[im][0],dtype=np.uint8); return add(b)
    prims=[]
    def acc2(arr,typ,comp,target,minmax=False):
        bvi=add(arr,target); o={'bufferView':bvi,'componentType':comp,'count':len(arr),'type':typ}
        if minmax: o['min']=arr.min(0).tolist();o['max']=arr.max(0).tolist()
        ac.append(o); return len(ac)-1
    for (m,lst) in parts:
        P=np.concatenate([x[0] for x in lst]); 
        N=np.concatenate([x[1] if x[1] is not None else np.tile([0,1,0],(len(x[0]),1)) for x in lst]).astype(np.float32)
        hasuv=any(x[2] is not None for x in lst); hascol=any(x[3] is not None for x in lst)
        off=0;I=[]
        for x in lst: I.append(x[4]+off); off+=len(x[0])
        I=np.concatenate(I).astype(np.uint32)
        a={}
        def acc(arr,typ,comp,target,minmax=False):
            bvi=add(arr,target); o={'bufferView':bvi,'componentType':comp,'count':len(arr),'type':typ}
            if minmax: o['min']=arr.min(0).tolist();o['max']=arr.max(0).tolist()
            ac.append(o); return len(ac)-1
        attr={'POSITION':acc(P,'VEC3',5126,34962,True),'NORMAL':acc(N,'VEC3',5126,34962)}
        if hasuv: attr['TEXCOORD_0']=acc(np.concatenate([x[2] if x[2] is not None else np.zeros((len(x[0]),2)) for x in lst]).astype(np.float32),'VEC2',5126,34962)
        if hascol: attr['COLOR_0']=acc(np.concatenate([x[3] if x[3] is not None else np.ones((len(x[0]),3)) for x in lst]).astype(np.float32),'VEC3',5126,34962)
        ii=acc(I,'SCALAR',5125,34963)
        prims.append({'attributes':attr,'indices':ii,'material':getmat(m)})
    meshes.append({'primitives':prims}); nodes.append({'mesh':0,'name':'house'})
    for (m,(P,Nn,UV,C,Ix),Ws) in shr:
        P=P.astype(np.float32); Nn=(Nn if Nn is not None else np.tile([0,1,0],(len(P),1))).astype(np.float32)
        attr={'POSITION':acc2(P,'VEC3',5126,34962,True),'NORMAL':acc2(Nn,'VEC3',5126,34962)}
        if UV is not None: attr['TEXCOORD_0']=acc2(UV.astype(np.float32),'VEC2',5126,34962)
        if C is not None: attr['COLOR_0']=acc2(C.astype(np.float32),'VEC3',5126,34962)
        Ii=acc2(Ix.astype(np.uint32),'SCALAR',5125,34963)
        meshes.append({'primitives':[{'attributes':attr,'indices':Ii,'material':getmat(m)}]})
        for W in Ws: nodes.append({'mesh':len(meshes)-1,'matrix':W.T.reshape(16).tolist()})
    g={'asset':{'version':'2.0','generator':'cedarblock-to-glb'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':gm,'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(bin)}],
       'extensionsUsed':['KHR_materials_unlit']}
    if gt: g['textures']=gt;g['samplers']=gs;g['images']=gi
    js=json.dumps(g).encode(); js+=b' '*(-len(js)%4)
    while len(bin)%4: bin.append(0)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(bin)+8-8+0)+b'')
    blob=struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin),0x004E4942)+bytes(bin)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,12+len(blob))+blob)
    return len(prims)
byp=collections.defaultdict(list)
for (j,m),lst in groups.items(): byp[j].append((m,lst))
for j,parts in sorted(byp.items()):
    k=build(parts,f'{out}_part{j}.glb',shared.get(j,[])); 
    import os; print(j,k,'prims',os.path.getsize(f'{out}_part{j}.glb')//1024,'KB',file=sys.stderr)
