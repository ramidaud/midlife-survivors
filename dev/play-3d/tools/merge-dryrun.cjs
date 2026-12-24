// Dry run only: shows what a shared-wallet merge would do. Touches no save.
// Rule (Rami, Dec 24): merged coins = 2D coins + coins 3D earned after its copy.
// 3D keeps no lifetime-earned counter yet, so for existing saves we use a LOWER BOUND:
//   earned3d >= max(0, coins3d - importedCoins2d). It never over-counts; it
//   under-counts only if the player spent coins in 3D since the copy.
// New saves can be made exact by adding an earned3d counter wherever coins are added.
function merge(s2d, s3d) {
  const copied = s3d.importedCoins2d ?? null;
  if (copied === null) return { coins: s2d.coins + s3d.coins, confidence: 'exact', note: '3D never copied 2D, so all its coins are its own' };
  if (!s3d.runsPlayed) return { coins: s2d.coins, confidence: 'exact', note: 'no 3D shifts played, nothing earned' };
  if (s3d.coins >= copied) return { coins: s2d.coins + s3d.coins - copied, confidence: 'lower bound', note: 'exact unless coins were spent in 3D, then it undercounts by that spending' };
  return { coins: s2d.coins, confidence: 'unknown', note: 'wallet is below the copied amount, so spending hid the earnings; counted 0' };
}
const cases = {
  'never played 3D': [{ coins: 500 }, { coins: 500, importedCoins2d: 500, runsPlayed: 0 }],
  'earned 120 in 3D, spent nothing': [{ coins: 500 }, { coins: 620, importedCoins2d: 500, runsPlayed: 4 }],
  'earned 120, spent 200 in 3D (the hard case)': [{ coins: 500 }, { coins: 420, importedCoins2d: 500, runsPlayed: 4 }],
  '2D kept earning after copy (500 -> 800)': [{ coins: 800 }, { coins: 620, importedCoins2d: 500, runsPlayed: 4 }],
  '3D started fresh, no copy': [{ coins: 300 }, { coins: 90 }],
};
for (const [k, [a, b]] of Object.entries(cases)) console.log(k.padEnd(46), JSON.stringify(merge(a, b)));
