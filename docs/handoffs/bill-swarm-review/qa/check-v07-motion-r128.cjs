const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');const THREE=require('../runtime/vendor/three-r128.cjs');global.THREE=THREE;
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../runtime/vendor/GLTFLoader-r128.js'),'utf8'));
if(!process.argv[2]||process.argv[2]==='--help'){
 console.log('Usage: node qa/check-v07-motion-r128.cjs <original-v07.glb> [motion-clips.json] [report.json]');
 console.log('Supply your unchanged original v07 GLB. The original reference kit is not included in this package.');
 process.exit(process.argv[2]==='--help'?0:2);
}
const source=path.resolve(process.argv[2]);
const proposal=path.resolve(process.argv[3]||path.join(__dirname,'../motion-v07/bill-v07-motion-clips-v1.json'));
const output=path.resolve(process.argv[4]||path.join(__dirname,'v07-motion-r128-report.json'));
const raw=fs.readFileSync(source),envelope=JSON.parse(fs.readFileSync(proposal));
new THREE.GLTFLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'',g=>{const clips=envelope.clips.map(x=>THREE.AnimationClip.parse(x)),mixer=new THREE.AnimationMixer(g.scene),report={threeRevision:THREE.REVISION,source,sourceSHA256:crypto.createHash('sha256').update(raw).digest('hex'),proposal,clips:[],sourceFileModified:false,status:'not approved yet'};
for(const clip of clips){const missing=clip.tracks.filter(t=>!g.scene.getObjectByName(THREE.PropertyBinding.parseTrackName(t.name).nodeName)).map(t=>t.name);const action=mixer.clipAction(clip).play();const sampleTimes=[clip.duration*.25,clip.duration*.75];const samples=sampleTimes.map(t=>{mixer.setTime(t);g.scene.updateMatrixWorld(true);let allFinite=true;g.scene.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))allFinite=false});return{time:t,allMatricesFinite:allFinite}});report.clips.push({name:clip.name,duration:clip.duration,tracks:clip.tracks.length,missingNodes:missing,trackTypes:[...new Set(clip.tracks.map(t=>t.ValueTypeName))],samples});action.stop();}
report.passed=report.clips.length===2&&report.clips.every(c=>c.missingNodes.length===0&&c.samples.every(s=>s.allMatricesFinite));fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;},e=>{console.error(e);process.exitCode=1});
