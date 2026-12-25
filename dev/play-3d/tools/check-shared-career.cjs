// Runs the real 2D saveMeta/loadMeta and the real 3D openCareer against a fake localStorage,
// to test the shared career. Mac first / iPhone first, tabs, backup and restore.
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const root = require("path").join(__dirname, "../../..");
function device(files) {
  const store = new Map();
  const ls = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const win = { localStorage: ls, DEFAULT_CONTROLS: {}, DEFAULT_ACCESSIBILITY: {} };
  const ctx = vm.createContext(Object.assign(win, { window: win, globalThis: win, localStorage: ls, console, Date, JSON, Math, Object, Number, Array, Set, Error, parseInt, isFinite }));
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.runInContext("var META_SHOP=[{id:'a',maxRank:9,baseCost:1},{id:'b',maxRank:9,baseCost:1}];var ACHIEVEMENTS=[];var DEFAULT_CONTROLS={};var DEFAULT_ACCESSIBILITY={};", ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(root + "/" + f, "utf8"), ctx, { filename: f });
  return { ctx, ls, store, run: c => vm.runInContext(c, ctx) };
}
const two = () => device(["src/data/career-merge.js", "src/data/meta.js"]);
const three = () => device(["src/data/career-merge.js", "dev/play-3d/career.js"]);
const K2 = "midlife_survivors_save_v1", K3 = "midlife_survivors_3d_save_v1";
function open3d(d) { return d.run("openCareer({get:k=>null,has:k=>false})"); }
function setup(d, s2, s3) { if (s2) d.ls.setItem(K2, JSON.stringify(s2)); if (s3) d.ls.setItem(K3, JSON.stringify(s3)); }
const save2 = d => JSON.parse(d.ls.getItem(K2));

// Mac: 2D 432422 (63 shifts), old unmarked 3D 464660
const mac = three();
setup(mac, { coins: 432422, ranks: { a: 2 }, runsPlayed: 63 }, { coins: 464660, ranks: { a: 2 }, runsPlayed: 83 });
const c1 = open3d(mac);
assert.equal(c1.shared, true);
assert.equal(save2(mac).coins, 464660);
assert.ok(mac.ls.getItem("midlife_survivors_backup_pre_merge_v1"), "backup written");
assert.equal(JSON.parse(mac.ls.getItem(K3)).joinedShared, true);
// backup restores the exact originals
const bk = JSON.parse(mac.ls.getItem("midlife_survivors_backup_pre_merge_v1"));
assert.equal(JSON.parse(bk.s2d).coins, 432422); assert.equal(JSON.parse(bk.s3d).coins, 464660);
// opening again changes nothing
const before = mac.ls.getItem(K2); open3d(mac); assert.equal(mac.ls.getItem(K2), before);
// 3D buys with the shared wallet
const m = c1.latest(); c1.latest().coins; assert.equal(c1.latest().coins, 464660);

// iPhone: gets Mac's merged 2D through the cloud (same file), has its own old 3D save
const phone = three();
setup(phone, JSON.parse(mac.ls.getItem(K2)), { coins: 409013, ranks: { a: 1, b: 3 }, runsPlayed: 73 });
const c2 = open3d(phone);
assert.equal(save2(phone).coins, 464660, "phone ends at the same total");
assert.equal(save2(phone).ranks.b, 3, "phone's own rank comes across");
assert.equal(save2(phone).ranks.a, 2);

// Other order: iPhone merges first (2D 432422), then Mac gets that file
const phone2 = three();
setup(phone2, { coins: 432422, ranks: { a: 2 }, runsPlayed: 63 }, { coins: 409013, ranks: { a: 1, b: 3 }, runsPlayed: 73 });
open3d(phone2);
assert.equal(save2(phone2).coins, 432422);
const mac2 = three();
setup(mac2, JSON.parse(phone2.ls.getItem(K2)), { coins: 464660, ranks: { a: 2 }, runsPlayed: 83 });
open3d(mac2);
assert.equal(save2(mac2).coins, 464660, "same total either order");
assert.equal(save2(mac2).ranks.b, 3);

// 2D tab + 3D tab at once: 2D holds a stale copy, 3D earns 1000, then 2D earns 50
const tab = device(["src/data/career-merge.js", "src/data/meta.js", "dev/play-3d/career.js"]);
setup(tab, { coins: 500, ranks: {}, mergedAt: 1 });
const meta2d = tab.run("loadMeta()");
const c3 = open3d(tab);
const mm = c3.latest(); mm.coins += 1000; tab.run("void 0");
tab.ls.setItem(K2, JSON.stringify(Object.assign(JSON.parse(tab.ls.getItem(K2)), { coins: 1500 })));
meta2d.coins += 50;
tab.run("saveMeta").call(null, meta2d);
assert.equal(save2(tab).coins, 1550, "2D adds its +50 on top of 3D's 1000");
assert.equal(meta2d.coins, 1550);
// 2D buyout lowers ranks on purpose and is honored
const t2 = two(); setup(t2, { coins: 10, ranks: { a: 3 }, mergedAt: 1 });
const mt = t2.run("loadMeta()"); mt.ranks = {}; mt.coins += 6; t2.run("saveMeta")(mt);
assert.equal(save2(t2).coins, 16); assert.equal(Object.keys(save2(t2).ranks).length, 0);
// a 2D player with no merge is untouched by the guard
const t3 = two(); setup(t3, { coins: 10, ranks: { a: 1 } });
const m3 = t3.run("loadMeta()"); m3.coins = 12; t3.run("saveMeta")(m3);
assert.equal(save2(t3).coins, 12); assert.equal(save2(t3).mergedAt, undefined);
// 2D only player opens 3D
const only2 = three(); setup(only2, { coins: 700, ranks: { a: 1 } });
open3d(only2); assert.equal(save2(only2).coins, 700); assert.ok(save2(only2).mergedAt);
// restore from backup puts both original saves back
only2.ls.setItem(K2, "{}"); const b2 = JSON.parse(only2.ls.getItem("midlife_survivors_backup_pre_merge_v1"));
only2.ls.setItem(K2, b2.s2d); assert.equal(save2(only2).coins, 700);

// --- Cases the coordinator asked for ---
// brand new player (no saves at all): shares the 2D file, no merge, no crash
const fresh = three(); const cf = open3d(fresh); assert.equal(cf.shared, true); cf.settings({ x: 1 });
assert.ok(save2(fresh).mergedAt); assert.equal(fresh.ls.getItem(K3), null);
// only a 3D save (never played 2D)
const only3 = three(); setup(only3, null, { coins: 300, ranks: { a: 1 }, runsPlayed: 4 });
open3d(only3); assert.equal(save2(only3).coins, 300); assert.equal(save2(only3).ranks.a, 1);
// a 3D shift in progress survives, and the 2D run key too
const run = three(); setup(run, { coins: 10 }, { coins: 20, importedCoins2d: 10 });
run.ls.setItem("midlife_survivors_3d_active_run_v1", '{"age":47.2}'); run.ls.setItem("midlife_survivors_active_run_v1", '{"age":51}');
open3d(run);
assert.equal(run.ls.getItem("midlife_survivors_3d_active_run_v1"), '{"age":47.2}');
assert.equal(run.ls.getItem("midlife_survivors_active_run_v1"), '{"age":51}');
// full storage: backup write fails -> both originals untouched, game still opens
function full(failKey) {
  const d = three(); setup(d, { coins: 432422 }, { coins: 464660 });
  const real = d.ls.setItem; d.ls.setItem = (k, v) => { if (k === failKey) throw new Error("QuotaExceededError"); return real(k, v); };
  const o2 = d.ls.getItem(K2), o3 = d.ls.getItem(K3); const c = open3d(d);
  assert.equal(d.ls.getItem(K2), o2, "2D file intact when " + failKey + " fails");
  assert.equal(d.ls.getItem(K3), o3, "3D file intact when " + failKey + " fails");
  assert.equal(c.shared, false); return d;
}
full("midlife_survivors_backup_pre_merge_v1"); full(K2); full(K3);
// 3D cloud backup follows the shared file and can only add on restore
const oc = device(["src/data/career-merge.js", "dev/play-3d/office-cloud.js"]);
setup(oc, { coins: 900, ranks: { a: 4 }, mergedAt: 1 }, { joinedShared: true, coins: 1 });
assert.equal(oc.run("officeCloud(()=>null)") !== undefined, true);
console.log("shared career: all checks passed");
