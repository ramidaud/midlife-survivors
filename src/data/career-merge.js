// Shared career merge (Dec 24, Rami's OK). Plan: docs/plans/shared-career.md.
// Pure code: nothing here is loaded by the game yet, so no player's save changes.
// 3D saves that recorded the copied amount: merged coins = 2D coins + (3D coins - copied). Spending in 3D
// is a minus, so 3D ranks are paid for and copied coins are never counted twice.
// 3D saves with no marker (made before Dec 22, Rami's OK Dec 25): the copy size is unknown, so keep the
// LARGER of the two totals. Never double counts, may undercount 3D earnings. Ranks: higher of each.
// Running it again is harmless: the returned 3D save has its copy marker moved up to the merged total.
(function (root) {
  const BACKUP_KEY = "midlife_survivors_backup_pre_merge_v1";
  const num = n => (Number.isFinite(+n) && +n >= 0 ? Math.floor(+n) : 0);
  const obj = o => (o && typeof o === "object" && !Array.isArray(o) ? o : {});

  function mergeCareers(s2d, s3d, now) {
    const a = obj(s2d), b = obj(s3d);
    const out = JSON.parse(JSON.stringify(a));
    const copied = b.importedCoins2d == null ? null : num(b.importedCoins2d);
    out.coins = copied === null ? Math.max(num(a.coins), num(b.coins)) : Math.max(0, num(a.coins) + num(b.coins) - copied);
    out.ranks = Object.assign({}, obj(a.ranks));
    for (const [id, r] of Object.entries(obj(b.ranks))) out.ranks[id] = Math.max(num(out.ranks[id]), num(r));
    for (const k of ["bestAge", "bestScore", "runsPlayed"]) out[k] = Math.max(num(a[k]), num(b[k]));
    out.unlockedChars = Object.assign({ officeWorker: true }, obj(a.unlockedChars), obj(b.unlockedChars));
    out.unlockedDecades = [...new Set([...(a.unlockedDecades || [40]), ...(b.unlockedDecades || [])])].sort((x, y) => x - y);
    out.fullLifeUnlocked = !!(a.fullLifeUnlocked || b.fullLifeUnlocked);
    const A = obj(a.achievements), B = obj(b.achievements);
    const unlocked = Object.assign({}, obj(A.unlocked));
    for (const [id, at] of Object.entries(obj(B.unlocked))) {
      if (!(id in unlocked) || (+at < +unlocked[id])) unlocked[id] = at;
    }
    const la = obj(A.life), lb = obj(B.life);
    const life = Object.assign({}, la);
    for (const k of new Set([...Object.keys(la), ...Object.keys(lb)])) {
      if (k === "evos") continue;
      life[k] = Math.max(num(la[k]), num(lb[k]));
    }
    life.evos = Object.assign({}, obj(la.evos), obj(lb.evos));
    out.achievements = Object.assign({}, A, { unlocked, life });
    out.played = Object.assign({}, obj(a.played));
    for (const [k, v] of Object.entries(obj(b.played))) out.played[k] = Math.max(num(out.played[k]), num(v));
    out.walked3d = !!(a.walked3d || b.walked3d);
    out.mergedAt = now || Date.now();
    // The 3D side's coins are now part of the shared wallet. Moving its marker up means a second merge adds nothing.
    const next3d = Object.assign({}, b, { coins: out.coins, importedCoins2d: out.coins });
    return { save: out, s3d: next3d, changed: true };
  }

  // Copy both raw saves once. Never overwrites an existing backup.
  function backupBoth(storage, key2d, key3d) {
    if (storage.getItem(BACKUP_KEY)) return false;
    storage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), s2d: storage.getItem(key2d), s3d: storage.getItem(key3d) }));
    return true;
  }
  const api = { mergeCareers, backupBoth, BACKUP_KEY };
  if (typeof module !== "undefined") module.exports = api; else root.CareerMerge = api;
})(typeof window !== "undefined" ? window : globalThis);
