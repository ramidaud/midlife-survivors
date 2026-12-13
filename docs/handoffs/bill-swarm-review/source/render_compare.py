"""Render reference and swarm evidence from exported GLBs at shared cameras.

Run inside Blender. Each image is rendered at exactly 2x its nominal pixel
height; no per-model fitting or post-render silhouette resizing is used.
"""
import argparse, hashlib, json, math, sys
from pathlib import Path
import bpy
from mathutils import Vector

p=argparse.ArgumentParser()
p.add_argument('--reference',type=Path,required=True)
p.add_argument('--swarm',type=Path,required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--samples',type=int,default=48)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
a.output.mkdir(parents=True,exist_ok=True)
manifest={'renderer':'Blender '+bpy.app.version_string+' / Cycles CPU',
 'samples':a.samples,'denoising':False,'renderScale':2,'viewTransform':'Standard',
 'look':'None','exposure':0,'gamma':1,'background':'transparent',
 'referenceFace':{'browDownLeft':.35,'browDownRight':.35,'mouthFrownLeft':.2,'mouthFrownRight':.2},
 'sources':{},'views':{},'images':[]}
common={}
for kind,path in [('v07',a.reference),('swarm',a.swarm)]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene
 bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
 # The glTF importer creates hidden mesh shapes for bone controls. They are
 # not asset geometry and must not affect the common camera bounds.
 meshes=[o for o in scene.objects if o.type=='MESH' and not o.hide_render
         and (kind=='swarm' or any(m.type=='ARMATURE' for m in o.modifiers))]
 for o in scene.objects:
  if o.animation_data:
   o.animation_data.action=None
   for tr in o.animation_data.nla_tracks: tr.mute=True
  if o.type=='ARMATURE': o.data.pose_position='REST'
 for o in meshes:
  if o.data.shape_keys:
   if o.data.shape_keys.animation_data:
    o.data.shape_keys.animation_data.action=None
    for tr in o.data.shape_keys.animation_data.nla_tracks: tr.mute=True
   for key in o.data.shape_keys.key_blocks[1:]:
    key.value=manifest['referenceFace'].get(key.name,0) if kind=='v07' else 0
 bpy.context.view_layer.update()
 pts=[]
 dg=bpy.context.evaluated_depsgraph_get()
 for o in meshes:
  ev=o.evaluated_get(dg); me=ev.to_mesh()
  pts.extend([o.matrix_world@v.co for v in me.vertices]);ev.to_mesh_clear()
 manifest['sources'][kind]={'path':str(path.resolve()),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
  'boundsBlender':[[min(q[i] for q in pts) for i in range(3)],[max(q[i] for q in pts) for i in range(3)]]}
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=a.samples
 scene.cycles.use_denoising=False;scene.cycles.max_bounces=3
 scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=1
 scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
 scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
 scene.view_settings.exposure=0;scene.view_settings.gamma=1
 world=bpy.data.worlds.new('Neutral white comparison studio');world.use_nodes=True
 world.node_tree.nodes['Background'].inputs['Color'].default_value=(1,1,1,1)
 world.node_tree.nodes['Background'].inputs['Strength'].default_value=.65;scene.world=world
 target=Vector((0,0,.225))
 for name,loc,power,size in [('Key',(-.8,-1.2,1.3),10,1.4),('Fill',(.9,-.4,.7),5,1.2),('Rim',(.4,.8,.9),5,1)]:
  light=bpy.data.lights.new(name,'AREA');light.energy=power;light.size=size;light.color=(1,1,1)
  obj=bpy.data.objects.new(name,light);scene.collection.objects.link(obj);obj.location=loc
  obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
 camdata=bpy.data.cameras.new('Matched orthographic camera');camdata.type='ORTHO'
 cam=bpy.data.objects.new('Matched orthographic camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
 for view,direction in [('front',(0,-3,0)),('quarter',(1.65,-3,.45))]:
  if kind=='v07':
   rot=(-Vector(direction)).to_track_quat('-Z','Y')
   up=rot@Vector((0,1,0))
   projected=[v.dot(up) for v in pts];lo=min(projected);hi=max(projected)
   center=target+up*((lo+hi)/2-target.dot(up))
   common[view]={'center':list(center),'direction':direction,'rotation':list(rot),'span':hi-lo}
   manifest['views'][view]=common[view]
  c=common[view];cam.location=Vector(c['center'])+Vector(c['direction'])
  cam.rotation_mode='QUATERNION';cam.rotation_quaternion=c['rotation']
  for nominal in [36,64,256]:
   canvas=(nominal+24)*2
   scene.render.resolution_x=canvas;scene.render.resolution_y=canvas;scene.render.resolution_percentage=100
   camdata.ortho_scale=c['span']*canvas/(nominal*2)
   file=a.output/f'{kind}-{view}-{nominal}px-2x.png'
   scene.render.filepath=str(file);bpy.ops.render.render(write_still=True)
   manifest['images'].append({'file':str(file),'asset':kind,'view':view,'nominalHeightPx':nominal,
    'renderHeightPx':nominal*2,'canvas':[canvas,canvas],'orthoScale':camdata.ortho_scale,
    'cameraMatrixBlender':[list(row) for row in cam.matrix_world]})
(a.output/'comparison-render-record.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('COMPARISON_RENDER_COMPLETE',str(a.output))
