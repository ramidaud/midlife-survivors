// Offline contract for the first three painted districts. Run with Node.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
global.window = global;
for (const file of ['data', 'office-layout', 'campus']) require('../' + file);
const rooms = planCampus(OFFICE_LAYOUT, OFFICE.pixels).chunks
  .filter(c => ['lobby', 'bullpen', 'breakroom'].includes(c.id));
const required = new Set(['walk_cables', 'chair', 'tower', 'tower_pc', 'shelf', 'files']);
for (const room of rooms) {
  for (const p of room.props) {
    required.add(p.key === 'vending_machine' && p.variant % 2 ? p.key + '_russet' : p.key);
  }
  for (const d of room.desks) required.add('top_' + d.style.split('_')[0]);
}
function read(name) {
  const bytes = fs.readFileSync(path.join(__dirname, '../models', name + '.glb'));
  const end = 20 + bytes.readUInt32LE(12);
  return { bytes, doc: JSON.parse(bytes.subarray(20, end)), offset: end + 8 };
}
// Procedural bounds from office.js, in glTF metres, before campus scales.
const boxes = {
  kitchen_counter: [2.20, 1.37, .66], sofa: [1.46, .92, .66], table_round: [1.06, .8, 1.06],
  gate_hidden_cabinet: [1.06, 1.88, .59, .025], fruit_tree: [1.22, 2.54, 1.18],
  trash_recycle: [.64, .59, .30], lost_found: [.74, .50, .44],
  roadmap_whiteboard: [1.38, 2.01, .44], cake_slice: [.28, .22, .24],
  paper_drift: [.42, .02, .32], giant_logo: [1.80, .02, .65],
};
const aliases = {plant:'prop_plant', water_cooler:'cooler', fridge_note:'fridge', vending_machine_russet:'vending_machine'};
for (const tier of ['phone', 'high']) {
  const phone = tier === 'phone';
  const reference = {};
  for (const src of ['campus-' + tier, 'real-campus-' + tier, 'office-props', 'desk-459-light']) {
    const {doc} = read(src);
    for (const node of doc.nodes) {
      const key = node.name.replace(/(_mat)?_(navy|slate_light|slate|sage|teal|oak|paper|cream|russet|crt|water)$/, '');
      const box = reference[key] ??= [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (const p of doc.meshes[node.mesh].primitives) {
        const a = doc.accessors[p.attributes.POSITION];
        for (let i=0; i<3; i++) {
          box[i] = Math.min(box[i], a.min[i]);
          box[i+3] = Math.max(box[i+3], a.max[i]);
        }
      }
    }
  }
  for (const [k,[w,h,d,z=0]] of Object.entries(boxes)) reference[k] = [-w/2,0,z-d/2,w/2,h,z+d/2];
  const {doc, bytes, offset} = read('office-kit-1-' + tier);
  assert.equal(doc.materials.length, 1);
  assert.equal(doc.images.length, 1);
  assert.equal(doc.images[0].mimeType, 'image/jpeg');
  const view = doc.bufferViews[doc.images[0].bufferView];
  const jpeg = bytes.subarray(offset + view.byteOffset, offset + view.byteOffset + view.byteLength);
  const sof = jpeg.indexOf(Buffer.from([255,192]));
  assert(sof > 0);
  for (const i of [5,7]) assert.equal(jpeg.readUInt16BE(sof+i), phone ? 2048 : 4096);
  const expected = new Set(required);
  if (phone) expected.add('desk459');
  let worst = 0;
  for (const node of doc.nodes) {
    const k = node.name;
    assert(expected.delete(k), k);
    assert.deepEqual(Object.keys(node).sort(), ['mesh','name']);
    const mesh = doc.meshes[node.mesh];
    assert.equal(mesh.primitives.length, 1);
    const [p] = mesh.primitives;
    assert.equal(p.material, 0);
    const pos = doc.accessors[p.attributes.POSITION];
    assert.equal(doc.accessors[p.attributes.TEXCOORD_0].count, pos.count);
    assert(doc.accessors[p.indices].count / 3 <= (phone ? 1999 : 28402), k);
    if (k.startsWith('top_') || k === 'tower_pc') continue;
    const target = reference[aliases[k] || k];
    const scale = Math.max(1, ...rooms.flatMap(c => c.props.filter(p => p.key === k).map(p => p.scale)));
    const diff = pos.min.concat(pos.max).map((x,i) => x-target[i]);
    const error = Math.max(...diff.map(Math.abs), ...diff.slice(3).map((x,i) => Math.abs(x-diff[i]))) * scale;
    assert(error <= .02, k + ' error ' + error);
    worst = Math.max(worst,error);
  }
  assert.equal(expected.size, 0, [...expected].join());
  const extra = bytes.length - (phone ? read('desk-459-light').bytes.length : 0);
  assert(extra <= (phone ? 1500000 : 8000000));
  console.log(tier, doc.nodes.length, 'types, max error', worst.toFixed(4), 'm, extra bytes', extra);
}
