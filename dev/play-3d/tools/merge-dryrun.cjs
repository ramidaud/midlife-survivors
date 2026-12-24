// Dry run only: shows what a shared-wallet merge would do. Touches no save.
// Rule (Rami, Dec 24): merged coins = 2D coins + what 3D changed since its copy.
// The change is SIGNED: coins3d - copied. Earnings add, 3D shop spending subtracts, so
// ranks bought in 3D are paid for and the copied coins are never counted twice.
// Ranks merge as the higher of the two per item (never refunded). If both games bought
// the same rank after the copy, one purchase is wasted (small loss, no refund).
// A merged total below 0 is set to 0 (debt forgiven).
function merge(s2d, s3d) {
  const copied = s3d.importedCoins2d ?? null;
  if (copied === null) return { coins: s2d.coins + s3d.coins, note: '3D never copied 2D: all its coins are its own' };
  const delta = s3d.coins - copied;
  return { coins: Math.max(0, s2d.coins + delta), delta, note: delta < 0 ? '3D spending exceeded earnings; its ranks are paid for out of the 2D coins' : 'net 3D gain added' };
}
const cases = {
  'copied 500, spent all 500 on 3D ranks': [{ coins: 500 }, { coins: 0, importedCoins2d: 500, runsPlayed: 2 }],
  'never played 3D': [{ coins: 500 }, { coins: 500, importedCoins2d: 500, runsPlayed: 0 }],
  'earned 120 in 3D, spent nothing': [{ coins: 500 }, { coins: 620, importedCoins2d: 500, runsPlayed: 4 }],
  'earned 120, spent 200 in 3D (the hard case)': [{ coins: 500 }, { coins: 420, importedCoins2d: 500, runsPlayed: 4 }],
  '2D kept earning after copy (500 -> 800)': [{ coins: 800 }, { coins: 620, importedCoins2d: 500, runsPlayed: 4 }],
  '3D started fresh, no copy': [{ coins: 300 }, { coins: 90 }],
};
for (const [k, [a, b]] of Object.entries(cases)) console.log(k.padEnd(46), JSON.stringify(merge(a, b)));
