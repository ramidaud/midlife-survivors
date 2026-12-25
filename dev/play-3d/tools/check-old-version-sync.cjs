// Old cached game (main before the shared career) and new game on the same fake storage and a fake cloud.
// Usage: node check-old-version-sync.cjs <old meta.js> <old account.js>
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const root = require("path").join(__dirname, "../../..");
const [oldMeta, oldAccount] = process.argv.slice(2);
if (!oldMeta) { console.log("pass old meta.js and account.js paths"); process.exit(0); }
const cloud = { row: null, n: 0 };
function dummy() { const f = function () {}; return new Proxy(f, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : dummy()), set: () => true, apply: () => dummy() }); }
function device(name, metaFile, careerFile) {
  const store = new Map(), html = [], listeners = {};
  const ls = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), get length() { return store.size; }, key: i => [...store.keys()][i] };
  const win = { localStorage: ls, console, Date, JSON, Math, Object, Number, Array, Set, Error, Promise, parseInt, isFinite, String, RegExp, encodeURIComponent, setTimeout: () => 0, clearTimeout() {}, URLSearchParams };
  win.window = win; win.globalThis = win;
  win.location = { search: "", hash: "", origin: "https://x", pathname: "/" }; win.navigator = { userAgent: "Mac" };
  win.addEventListener = (e, f) => { (listeners[e] = listeners[e] || []).push(f); };
  win.document = new Proxy({ addEventListener: (e, f) => { (listeners["doc:" + e] = listeners["doc:" + e] || []).push(f); }, visibilityState: "visible",
    getElementById: () => new Proxy({}, { set: (t, k, v) => { if (k === "innerHTML") html.push(String(v)); return true; }, get: () => dummy() }),
    createElement: () => new Proxy({}, { set: (t, k, v) => { if (k === "innerHTML") html.push(String(v)); return true; }, get: () => dummy() }),
    querySelector: () => null, body: dummy(), head: dummy() }, { get: (t, k) => (k in t ? t[k] : dummy()) });
  win.fetch = async (url, opt) => {
    opt = opt || {};
    if ((opt.method || "GET") === "POST") { const b = JSON.parse(opt.body); cloud.n++; cloud.row = { meta: b.meta, run: b.run, updated_at: new Date(1e12 + cloud.n * 1000).toISOString() }; return { ok: true, json: async () => [{ updated_at: cloud.row.updated_at }] }; }
    return { ok: true, json: async () => (cloud.row ? [cloud.row] : []) };
  };
  const ctx = vm.createContext(win);
  vm.runInContext("var META_SHOP=[{id:'a',maxRank:9,baseCost:1},{id:'b',maxRank:9,baseCost:1}];var ACHIEVEMENTS=[];var DEFAULT_CONTROLS={};var DEFAULT_ACCESSIBILITY={};", ctx);
  const run = (f, name) => vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: name || f });
  run(root + "/src/data/leaderboard.js"); run(root + "/src/data/account.js");
  if (careerFile) run(root + "/src/data/career-merge.js");
  run(metaFile);
  const acct = fs.readFileSync(oldAccount, "utf8").replace("session = null", "session = { user: { id: 'u', email: 'a@b' }, access_token: 't' }");
  vm.runInContext(acct, ctx, { filename: "account.js" });
  const d = { ctx, ls, html, listeners, name, run: c => vm.runInContext(c, ctx) };
  d.save2 = () => JSON.parse(ls.getItem("midlife_survivors_save_v1"));
  d.setSync = o => ls.setItem("ms-cloud-sync", JSON.stringify(Object.assign({ uid: "u", at: null, dirty: false }, JSON.parse(ls.getItem("ms-cloud-sync") || "{}"), o)));
  return d;
}
const NEWMETA = root + "/src/data/meta.js";
(async () => {
  // Everyone starts in sync with the cloud at 432,422
  cloud.row = { meta: { save: { coins: 432422, ranks: { a: 2 }, runsPlayed: 63 }, prefs: {} }, run: null, updated_at: new Date(1e12).toISOString() };
  const seed = () => JSON.stringify(cloud.row.meta.save);
  const A = device("new", NEWMETA, true), B = device("old", oldMeta, false);
  for (const d of [A, B]) { d.ls.setItem("midlife_survivors_save_v1", seed()); d.setSync({ at: cloud.row.updated_at, dirty: false }); }
  // A (new) merged its older 3D save: shared file 464,660, marked dirty, then the account code pushes it
  A.ls.setItem("midlife_survivors_save_v1", JSON.stringify({ coins: 464660, ranks: { a: 2 }, runsPlayed: 83, mergedAt: 1 })); A.setSync({ dirty: true });
  await A.run("Account.pull(false)");
  assert.equal(cloud.row.meta.save.coins, 464660, "new device pushed the merged file");
  // 1. Old device that is idle: picks the merged file up
  await B.run("Account.pull(false)");
  console.log("1. old device idle, then pulls ->", B.save2().coins, "coins, mergedAt kept:", !!B.save2().mergedAt);
  // 2. Old device that played since (dirty) and then opens the title: asked which file?
  const B2 = device("old", oldMeta, false); B2.ls.setItem("midlife_survivors_save_v1", JSON.stringify({ coins: 432900, ranks: { a: 2 }, runsPlayed: 64 })); B2.setSync({ at: new Date(1e12).toISOString(), dirty: true });
  await B2.run("Account.pull(false)");
  console.log("2. old device with unsaved play, then pulls -> question text seen:", B2.html.some(h => /THIS DEVICE/.test(h)), "| cloud still", cloud.row.meta.save.coins, "| this device still", B2.save2().coins, "(neither side was replaced, so the question is waiting)");
  // 3. Old device that was open all along saves on leaving, without pulling first
  const B3 = device("old", oldMeta, false); B3.ls.setItem("midlife_survivors_save_v1", JSON.stringify({ coins: 432900, ranks: { a: 2 }, runsPlayed: 64 })); B3.setSync({ at: new Date(1e12).toISOString(), dirty: true });
  for (const f of B3.listeners["doc:visibilitychange"] || []) { B3.ctx.document.visibilityState = "hidden"; f(); }
  await new Promise(r => setTimeout(r, 50));
  console.log("3. old device saves on leaving (no pull) -> cloud now", cloud.row.meta.save.coins, "coins; merged file overwritten:", cloud.row.meta.save.coins !== 464660);
  // New code on the same path for comparison (the unguarded push is the same in the new build)
  console.log("A's own file still has", A.save2().coins, "coins (the merged total survives locally and in the backup)");
})();
