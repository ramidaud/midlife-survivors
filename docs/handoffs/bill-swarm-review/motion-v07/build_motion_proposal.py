"""Append proposed Walk/Stomp clips without rewriting approved Bill v07 data."""
from __future__ import annotations
import argparse, copy, hashlib, json, math, struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / 'reference/kit/Artie-Bill-Production-Kit/Bill/Bill-Expression-Rig.glb'
OUT = HERE / 'Bill-v07-motion-proposal.glb'
EXPECTED_SOURCE_SHA = 'c33f75223456b75d256054fa6e8a286a5b6d623338ca2d7cca44d12694c6905f'
CFG = {
    'WalkProposal': dict(duration=.96, duty=.62, stride=.050, lift=.014,
                         rootBase=-.011, bob=.005, roll=math.radians(3.5), arm=.24),
    'StompProposal': dict(duration=1.20, duty=.72, stride=.040, lift=.030,
                          rootBase=-.0185, bob=.008, roll=math.radians(5), arm=.34),
}

def unpack_glb(path):
    data = Path(path).read_bytes()
    n, kind = struct.unpack_from('<II', data, 12)
    assert kind == 0x4e4f534a
    doc = json.loads(data[20:20+n])
    p = 20+n
    bn, kind = struct.unpack_from('<II', data, p)
    assert kind == 0x004e4942
    return doc, data[p+8:p+8+bn], data

def accessor(doc, binary, i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
    kinds = {5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
    width = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    dtype = np.dtype(kinds[a['componentType']]); offset = v.get('byteOffset',0)+a.get('byteOffset',0)
    rowbytes = width*dtype.itemsize; stride = v.get('byteStride',rowbytes)
    if stride == rowbytes:
        out = np.frombuffer(binary, dtype=dtype, count=a['count']*width, offset=offset).reshape(-1,width).copy()
    else:
        out = np.ndarray((a['count'],width), dtype=dtype, buffer=binary, offset=offset,
                         strides=(stride,dtype.itemsize)).copy()
    if a.get('normalized') and a['componentType'] != 5126:
        out = out.astype(float) / np.iinfo(dtype).max
    return out

def rotation(axis, value):
    return Rotation.from_rotvec(np.asarray(axis)*value).as_matrix()

def smooth(value):
    value = np.clip(value,0,1)
    return value*value*(3-2*value)

def swing_between(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b)
    cross=np.cross(a,b); sine=np.linalg.norm(cross); cosine=np.clip(np.dot(a,b),-1,1)
    if sine < 1e-10:
        return np.eye(3)
    return rotation(cross/sine,math.atan2(sine,cosine))

class BillMotion:
    def __init__(self, doc, binary):
        self.doc,self.binary=doc,binary
        self.nodes=doc['nodes']; self.names={x['name']:i for i,x in enumerate(self.nodes)}
        self.parents={c:i for i,x in enumerate(self.nodes) for c in x.get('children',[])}
        self.local={}
        for i,n in enumerate(self.nodes):
            m=np.eye(4)
            m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]))
            m[:3,3]=n.get('translation',[0,0,0]); self.local[i]=m
        self.rest=self.world(self.local)
        self.joints=doc['skins'][0]['joints']
        self.ibms=accessor(doc,binary,doc['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
        self.foot_points={}
        for side in ['Left','Right']:
            mesh=doc['meshes'][self.nodes[self.names['Bill_Foot_'+side]]['mesh']]
            points=np.concatenate([accessor(doc,binary,p['attributes']['POSITION']) for p in mesh['primitives']])
            ph=np.c_[points,np.ones(len(points))]
            fw=self.rest[self.names['Foot_'+side]]
            self.foot_points[side]=(np.linalg.inv(fw)@ph.T).T[:,:3]

    def world(self, local):
        out={}
        def resolve(i):
            if i not in out:
                out[i]=resolve(self.parents[i])@local[i] if i in self.parents else local[i].copy()
            return out[i]
        for i in range(len(self.nodes)):resolve(i)
        return out

    def pose(self, name, time):
        c=CFG[name]; phase=(time/c['duration'])%1; a=2*math.pi*phase
        local={i:m.copy() for i,m in self.local.items()}
        ni=self.names; root=ni['Root']
        roll=-c['roll']*math.sin(a)
        rootrot=rotation((0,0,1),roll)
        local[root][:3,:3]=rootrot
        local[root][:3,3]=[.003*math.sin(a),c['rootBase']+c['bob']*math.sin(a)**2,0]
        def change_local_rot(n,r):
            i=ni[n]
            scale=np.linalg.norm(self.local[i][:3,:3],axis=0)
            base=Rotation.from_matrix(self.local[i][:3,:3]).as_matrix()
            local[i][:3,:3]=r@base@np.diag(scale)
        impact=math.sin(2*a)*(.012 if name=='WalkProposal' else .026)
        change_local_rot('PaperLower',rotation((1,0,0),.035+impact))
        change_local_rot('PaperMid',rotation((1,0,0),-.025-.6*impact))
        change_local_rot('PaperUpper',rotation((1,0,0),-.015+(.020 if name=='WalkProposal' else .035)*math.sin(2*a-.35)))
        i=ni['CornerFold']; base=Rotation.from_matrix(self.local[i][:3,:3]).as_matrix()
        local[i][:3,:3]=base@rotation((0,1,0),(.04 if name=='WalkProposal' else .07)*math.sin(2*a-.8))
        for side, offset in [('Left',0),('Right',.5)]:
            step=(phase+offset)%1; swing=c['arm']*math.cos(2*math.pi*step)
            change_local_rot('Arm_'+side,rotation((1,0,0),swing))
            i=ni['Forearm_'+side]; base=Rotation.from_matrix(self.local[i][:3,:3]).as_matrix()
            local[i][:3,:3]=base@rotation((1,0,0),-.055-.045*max(0,-math.cos(2*math.pi*step)))
        world=self.world(local)
        feet={}; reach=[]
        for side, offset in [('Left',0),('Right',.5)]:
            step=(phase+offset)%1; d=c['duty']
            if step < d:
                progress=step/d; z=c['stride']*(.5-progress); lift=0.; pitch=0.; stage='stance'
            else:
                s=(step-d)/(1-d)
                # Hermite endpoints match the backward stance velocity.
                v=-c['stride']*(1-d)/d
                z=(2*s**3-3*s*s+1)*(-c['stride']/2)+(s**3-2*s*s+s)*v+(-2*s**3+3*s*s)*(c['stride']/2)+(s**3-s*s)*v
                if name=='StompProposal':
                    profile=smooth(s/.28) if s < .28 else 1. if s < .60 else 1-smooth((s-.60)/.40)
                else:profile=math.sin(math.pi*s)**1.4
                lift=c['lift']*profile
                pitch=-(.13 if name=='WalkProposal' else .19)*math.sin(math.pi*s)
                stage='swing'
            hip_i,knee_i,foot_i=[ni[n+'_'+side] for n in ['Leg','Shin','Foot']]
            h0,k0,f0=[self.rest[i][:3,3] for i in [hip_i,knee_i,foot_i]]
            h=world[hip_i][:3,3]
            rf=rotation((1,0,0),pitch)@Rotation.from_matrix(self.rest[foot_i][:3,:3]).as_matrix()
            # The foot geometry determines its ground clearance, including pitch.
            foot_bottom=np.min((rf@self.foot_points[side].T).T[:,1])
            foot_target=np.array([f0[0],.0001+lift-foot_bottom,f0[2]+z])
            l1=np.linalg.norm(k0-h0); l2=np.linalg.norm(f0-k0)
            delta=foot_target-h; distance=np.linalg.norm(delta)
            if distance >= l1+l2-.00005:
                # Report unreachable targets; make() refuses to export those poses.
                # The configured shared crouch keeps both original limb lengths.
                reach.append((side,float(distance-(l1+l2-.00005))))
            direction=delta/distance
            upper_dot=(l1*l1+distance*distance-l2*l2)/(2*distance)
            height=math.sqrt(max(0,l1*l1-upper_dot*upper_dot))
            pole=np.array([0,0,1.]); pole-=direction*np.dot(pole,direction); pole/=np.linalg.norm(pole)
            knee=h+direction*upper_dot+pole*height
            rg1=swing_between(k0-h0,knee-h)@Rotation.from_matrix(self.rest[hip_i][:3,:3]).as_matrix()
            rg2=swing_between(f0-k0,foot_target-knee)@Rotation.from_matrix(self.rest[knee_i][:3,:3]).as_matrix()
            parentrot=Rotation.from_matrix(world[self.parents[hip_i]][:3,:3]).as_matrix()
            local[hip_i][:3,:3]=parentrot.T@rg1@np.diag(np.linalg.norm(self.local[hip_i][:3,:3],axis=0))
            local[knee_i][:3,:3]=rg1.T@rg2@np.diag(np.linalg.norm(self.local[knee_i][:3,:3],axis=0))
            local[foot_i][:3,:3]=rg2.T@rf@np.diag(np.linalg.norm(self.local[foot_i][:3,:3],axis=0))
            feet[side]={'phase':step,'stage':stage,'desiredBottom':float(lift+.0001),'target':foot_target.tolist(),'pitch':pitch}
        return local, feet, reach

def add_float(doc, binary, array, kind, bounds=False):
    a=np.asarray(array,dtype='<f4'); padding=(-len(binary))%4
    binary.extend(b'\0'*padding); start=len(binary); binary.extend(a.tobytes())
    view=len(doc['bufferViews']);doc['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':a.nbytes})
    accessor_id=len(doc['accessors']);record={'bufferView':view,'componentType':5126,'count':len(a),'type':kind}
    if bounds:record.update(min=np.min(a,axis=0).reshape(-1).tolist(),max=np.max(a,axis=0).reshape(-1).tolist())
    doc['accessors'].append(record);return accessor_id

def make():
    OUT.parent.mkdir(parents=True,exist_ok=True)
    doc,oldbin,sourcebytes=unpack_glb(SOURCE)
    sourcehash=hashlib.sha256(sourcebytes).hexdigest(); assert sourcehash==EXPECTED_SOURCE_SHA
    original_doc=copy.deepcopy(doc); binary=bytearray(oldbin); motion=BillMotion(doc,oldbin)
    spec={'source':str(SOURCE),'sourceSHA256':sourcehash,'status':'Separate motion proposal; not approved yet',
          'approvedV07Modified':False,'coordinateSystem':'+Y up, facing +Z, metres',
          'note':'New clips are in-place. Match world travel speed to stance speed for world foot planting.',
          'clips':{},'createdClips':[]}
    for name,c in CFG.items():
        duration=c['duration']; count=round(duration*120)+1; times=np.linspace(0,duration,count)
        records=[]; rotations={i:[]for i in motion.joints}; locations=[]; max_reach=0; reaches=[]
        for t in times:
            local,feet,reach=motion.pose(name,float(t));records.append({'time':float(t),'feet':feet})
            if reach:reaches.extend(reach);max_reach=max(max_reach,max(x[1]for x in reach))
            for i in motion.joints:
                q=Rotation.from_matrix(local[i][:3,:3]).as_quat()
                if rotations[i] and np.dot(q,rotations[i][-1])<0:q=-q
                rotations[i].append(q)
            locations.append(local[motion.names['Root']][:3,3])
        assert max_reach<.00005,(name,'Unreachable ankle targets',max_reach,reaches[:5])
        ai=add_float(doc,binary,times[:,None],'SCALAR',True)
        clip={'name':name,'samplers':[],'channels':[],'extras':{'loop':True,'proposal':True,'sourceVersion':'v07','duration':duration,'inPlace':True}}
        for i in motion.joints:
            output=add_float(doc,binary,rotations[i],'VEC4')
            sampler=len(clip['samplers']);clip['samplers'].append({'input':ai,'output':output,'interpolation':'LINEAR'})
            clip['channels'].append({'sampler':sampler,'target':{'node':i,'path':'rotation'}})
        output=add_float(doc,binary,locations,'VEC3');sampler=len(clip['samplers'])
        clip['samplers'].append({'input':ai,'output':output,'interpolation':'LINEAR'})
        clip['channels'].append({'sampler':sampler,'target':{'node':motion.names['Root'],'path':'translation'}})
        doc['animations'].append(clip)
        spec['createdClips'].append(name)
        spec['clips'][name]={**c,'keyframes':count,'samplingHzTarget':120,'suggestedTravelSpeedMetresPerSecond':c['stride']/(c['duty']*duration),'contactTimesSeconds':[0,duration/2], 'maxReachExcessMetres':max_reach}
    doc['buffers'][0]['byteLength']=len(binary)
    encoded=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode();encoded+=b' '*((-len(encoded))%4)
    binary+=b'\0'*((-len(binary))%4)
    total=12+8+len(encoded)+8+len(binary)
    OUT.write_bytes(struct.pack('<III',0x46546c67,2,total)+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(binary),0x004e4942)+binary)
    spec['output']=str(OUT);spec['outputSHA256']=hashlib.sha256(OUT.read_bytes()).hexdigest()
    spec['fileBytes']=OUT.stat().st_size
    spec['preservation']={'originalBinaryPrefixExact':bytes(binary[:len(oldbin)])==oldbin,
      'nodesExact':doc['nodes']==original_doc['nodes'],'meshesExact':doc['meshes']==original_doc['meshes'],
      'skinsExact':doc['skins']==original_doc['skins'],'materialsExact':doc['materials']==original_doc['materials'],
      'existingAnimationsExact':doc['animations'][:len(original_doc['animations'])]==original_doc['animations'],
      'sourceFileHashUnchanged':hashlib.sha256(SOURCE.read_bytes()).hexdigest()==sourcehash}
    clip_json={'schemaVersion':1,'status':'Motion proposal, not approved yet',
               'sourceAsset':'Bill-Expression-Rig.glb','sourceSHA256':sourcehash,
               'bindingRoot':'The loaded approved v07 scene, isolated per character',
               'inPlace':True,'clips':[]}
    for clip in doc['animations']:
        if clip['name'] not in CFG:continue
        tr=[]
        for channel in clip['channels']:
            sampler=clip['samplers'][channel['sampler']];target=channel['target']
            times=accessor(doc,binary,sampler['input']).ravel()
            values=accessor(doc,binary,sampler['output']).ravel()
            property_name='quaternion' if target['path']=='rotation' else 'position'
            tr.append({'name':doc['nodes'][target['node']]['name']+'.'+property_name,
                       'type':'quaternion' if property_name=='quaternion' else 'vector',
                       'times':[round(float(x),8)for x in times],
                       'values':[round(float(x),8)for x in values]})
        clip_json['clips'].append({'name':clip['name'],'duration':CFG[clip['name']]['duration'],'tracks':tr})
    clip_path=OUT.parent/'bill-v07-motion-clips-v1.json';clip_path.write_text(json.dumps(clip_json,separators=(',',':'))+'\n')
    spec['motionOnlyJSON']={'path':str(clip_path),'bytes':clip_path.stat().st_size,'sha256':hashlib.sha256(clip_path.read_bytes()).hexdigest()}
    (OUT.parent/'motion-proposal.json').write_text(json.dumps(spec,indent=2)+'\n')
    print(json.dumps(spec,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=SOURCE)
    parser.add_argument('--output-dir',type=Path,default=HERE)
    args=parser.parse_args()
    SOURCE=args.source.resolve();OUT=args.output_dir.resolve()/'Bill-v07-motion-proposal.glb'
    make()
