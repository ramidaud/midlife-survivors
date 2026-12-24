const assert = require("assert");
const { mergeCareers, backupBoth, BACKUP_KEY } = require("../../../src/data/career-merge.js");
const m = (a, b) => mergeCareers(a, b, 1).save;
// spent everything on 3D ranks
assert.equal(m({ coins: 500 }, { coins: 0, importedCoins2d: 500, ranks: { x: 2 } }).coins, 0);
assert.equal(m({ coins: 500 }, { coins: 0, importedCoins2d: 500, ranks: { x: 2 } }).ranks.x, 2);
// earned, then spent
assert.equal(m({ coins: 500 }, { coins: 420, importedCoins2d: 500 }).coins, 420);
// 2D kept earning
assert.equal(m({ coins: 800 }, { coins: 620, importedCoins2d: 500 }).coins, 920);
// no copy marker
assert.equal(m({ coins: 300 }, { coins: 90 }).coins, 390);
// never below zero
assert.equal(m({ coins: 100 }, { coins: 0, importedCoins2d: 500 }).coins, 0);
// ranks take the higher; unlocks union; earliest achievement kept; evos union
const r = m({ ranks: { a: 3, b: 1 }, unlockedChars: { officeWorker: true }, unlockedDecades: [40], achievements: { unlocked: { q: 200 }, life: { splits: 5, evos: { e1: 1 } } } },
  { ranks: { a: 1, b: 4 }, unlockedChars: { photographer: true }, unlockedDecades: [50], achievements: { unlocked: { q: 100, z: 5 }, life: { splits: 2, steps: 9, evos: { e2: 1 } } } });
assert.deepEqual(r.ranks, { a: 3, b: 4 });
assert.ok(r.unlockedChars.photographer && r.unlockedDecades.join() === "40,50");
assert.equal(r.achievements.unlocked.q, 100); assert.equal(r.achievements.unlocked.z, 5);
assert.equal(r.achievements.life.splits, 5); assert.equal(r.achievements.life.steps, 9);
assert.ok(r.achievements.life.evos.e1 && r.achievements.life.evos.e2);
// garbage input does not throw or invent coins
assert.equal(m({ coins: "x" }, { coins: -5, importedCoins2d: NaN }).coins, 0);
// running twice changes nothing
const once = mergeCareers({ coins: 500 }, { coins: 620, importedCoins2d: 500 }, 1).save;
assert.equal(mergeCareers(once, { coins: 9999, importedCoins2d: 0 }, 2).changed, false);
// backup is written once and never overwritten
const store = { d: { k2: "A", k3: "B" }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
assert.equal(backupBoth(store, "k2", "k3"), true);
store.d.k2 = "changed";
assert.equal(backupBoth(store, "k2", "k3"), false);
assert.equal(JSON.parse(store.d[BACKUP_KEY]).s2d, "A");
console.log("career merge: all checks passed");
