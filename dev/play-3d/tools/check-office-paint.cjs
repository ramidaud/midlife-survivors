// Offline contract for all eight painted districts. Run with Node.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
global.window = global;
for (const file of ['data', 'office-layout', 'campus']) require('../' + file);
const rooms = planCampus(OFFICE_LAYOUT, OFFICE.pixels).chunks;
const cars = ['', '_russet', '_sage', '_slate_light', '_oak'];
const reused = {visitor_chair:'chair', cabinet:'files', coat_rack:'prop_coat_rack'};
const required = new Set(['walk_cables', 'chair', 'tower', 'tower_pc', 'shelf', 'files']);
for (const room of rooms) {
  for (const p of room.props) {
    if (p.key === 'car_compact_campus') required.add(p.key + cars[p.variant % cars.length]);
    else if (p.key === 'vending_machine' && p.variant % 2) required.add('vending_machine_russet');
    else required.add(reused[p.key] || p.key);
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
  curb_island: [1,.97,1], wheel_boot: [.32,.28,.16], cart_corral: [1.04,.96,1.155,-.0025],
  parking_light: [.615,2.77,.24,0,.1875], parking_whiteboard: [1.38,2.01,.44],
  cable_waterfall: [1.18,2.25,.43,.025], server_crash_cart: [.86,1.4,.6,0,0,.08],
  offline_lamp: [.34,1.88,.32], ocean_pot: [.64,.5,.64], projector_screen: [2.4,2.5,.14,0,0,1.06],
  hard_stop: [.54,1.76,.1], goal_dollies: [1.18,1.52,.64,0,0,.08], baseball_base: [.44,.03,.44],
  putting_mat: [1.8,.04,.68], award_trophy: [.18,.38,.18], wellness_yoga_mat: [.68,.02,1.72],
  wellness_sad_lamp: [.34,1.88,.32], wellness_nap_pod: [1.68,1.1,.82], wellness_puzzle_table: [1.62,.81,.86],
  kitchen_counter: [2.20, 1.37, .66], sofa: [1.46, .92, .66], table_round: [1.06, .8, 1.06],
  gate_hidden_cabinet: [1.06, 1.88, .59, .025], fruit_tree: [1.22, 2.54, 1.18],
  trash_recycle: [.64, .59, .30], lost_found: [.74, .50, .44],
  roadmap_whiteboard: [1.38, 2.01, .44], cake_slice: [.28, .22, .24],
  paper_drift: [.42, .02, .32], giant_logo: [1.80, .02, .65],
};
const aliases = {plant:'prop_plant', water_cooler:'cooler', fridge_note:'fridge', vending_machine_russet:'vending_machine'};
for (const suffix of cars.slice(1)) aliases['car_compact_campus' + suffix] = 'car_compact_campus';
const decorBounds = {};
const decorNames = 'balloon beanbag clubs cones fan heater lost monitors mop moving notes pizza plant_dead recycle trash whiteboard'.split(' ');
function checkSize(jpeg, size) {
  const sof = jpeg.indexOf(Buffer.from([255,192]));
  assert(sof > 0);
  for (const i of [5,7]) assert.equal(jpeg.readUInt16BE(sof+i), size);
}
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
  for (const [k,[w,h,d,z=0,x=0,y=0]] of Object.entries(boxes)) reference[k] = [x-w/2,y,z-d/2,x+w/2,h,z+d/2];
  const expected = new Set(required);
  if (phone) expected.add('desk459');
  for (const kit of [1,2]) checkKit(kit, tier, reference, expected);
  assert.equal(expected.size, 0, [...expected].join());
  const sheet = fs.readFileSync(path.join(__dirname, '../textures/office-surfaces-' + tier + '.jpg'));
  checkSize(sheet, phone ? 1024 : 2048);
  const total = sheet.length + checkKit(3, tier, decorBounds, new Set(decorNames));
  assert(total <= (phone ? 2500000 : 12000000));
  console.log(tier, 'round 3 download bytes', total);
}

function checkKit(kit, tier, reference, expected) {
  const phone = tier === 'phone';
  const {doc, bytes, offset} = read('office-kit-' + kit + '-' + tier);
  // Dynamic models reference a specific atlas, even when their static
  // copies still render fine after moving between the two office kits.
  const borrowed=kit===1?['chair','kitchen_counter','top_paperwork','top_lunch','files',
    'cake_slice','lost_found','paper_drift','roadmap_whiteboard','walk_cables','top_tidy','tower_pc']:
    kit===2?['server_rack','award_trophy']:[];
  for(const name of borrowed)assert(doc.nodes.some(n=>n.name===name),tier+' kit '+kit+' needs '+name);
  assert.equal(doc.materials.length, 1);
  assert.equal(doc.images.length, 1);
  assert.equal(doc.images[0].mimeType, 'image/jpeg');
  const view = doc.bufferViews[doc.images[0].bufferView];
  const jpeg = bytes.subarray(offset + view.byteOffset, offset + view.byteOffset + view.byteLength);
  checkSize(jpeg, (phone ? 2048 : 4096) / (kit === 3 ? 2 : 1));
  assert.equal(doc.nodes.length, kit === 3 ? decorNames.length : kit === 2 ? 32 : phone ? 36 : 35);
  let worst = 0;
  for (const node of doc.nodes) {
    const k = node.name;
    assert(expected.delete(k), k);
    assert.deepEqual(Object.keys(node).filter(key => key !== 'extras').sort(), ['mesh','name']);
    const mesh = doc.meshes[node.mesh];
    assert.equal(mesh.primitives.length, 1);
    const [p] = mesh.primitives;
    assert.equal(p.material, 0);
    const pos = doc.accessors[p.attributes.POSITION];
    assert.equal(doc.accessors[p.attributes.TEXCOORD_0].count, pos.count);
    assert(doc.accessors[p.indices].count / 3 < (phone ? 2000 : 28402), k);
    if (k === 'desk459') {
      assert.equal(node.extras.panelStart + 4, pos.count);
      assert.equal(Object.keys(node.extras.panelUV).length, 6);
    }
    if (k === 'chair') {
      const fit = (x,i) => x * [1.082,.843,1.067][i%3] + [0,-.0075,.0064][i%3];
      const visitor = pos.min.concat(pos.max).map(fit);
      const target = [-.29,0,-.27,.29,.88,.27];
      assert(visitor.every((x,i) => Math.abs(x-target[i])*1.12 <= .02));
    }
    if (k.startsWith('top_') || k === 'tower_pc') continue;
    if (kit === 3 && phone) reference[k] = pos.min.concat(pos.max);
    const target = reference[aliases[k] || k];
    const placements = rooms.flatMap(c => c.props.filter(p => p.key === k));
    const scale = ['sx','sy','sz'].map(axis => Math.max(1, ...placements.map(p => p[axis] ?? p.scale ?? 1)));
    const diff = pos.min.concat(pos.max).map((x,i) => (x-target[i])*scale[i%3]);
    const error = Math.max(...diff.map(Math.abs), ...diff.slice(3).map((x,i) => Math.abs(x-diff[i])));
    assert(error <= .02, k + ' error ' + error);
    worst = Math.max(worst,error);
  }
  const extra = bytes.length - (phone && kit === 1 ? read('desk-459-light').bytes.length : 0);
  if (kit !== 3) assert(extra <= (kit === 2 ? (phone ? 2000000 : 10000000) : (phone ? 1500000 : 8000000)));
  console.log('kit', kit, tier, doc.nodes.length, 'types, max error', worst.toFixed(4), 'm, extra bytes', extra);
  return extra;
}
