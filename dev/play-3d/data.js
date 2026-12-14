// Gameplay values in original pixels and milliseconds. Source paths are relative to src/data/.
window.OFFICE = {
  pixels: 80, // whole-game-3d.md, pixels per metre
  player: {speed:230, hp:12, mercy:550, size:32}, // player.js PLAYER speed, maxHp, hurtCooldownMs, size
  bill: {speed:84, hp:3, damage:1, size:24}, // enemies.js ENEMIES.bill
  coffee: {every:650, speed:440, range:480, damage:1, size:12}, // weapons.js WEAPONS.coffeeSplash
  gem: {xp:1, size:10, color:0x5fb3f0, radius:110, speed:380}, // pickups.js PICKUPS.wisdomGem
  level: {first:8, growth:1.35, step:4}, // pickups.js LEVELING firstLevelXp, growth, stepXp
  boost: {interval:.82, minimum:160, damage:1, walk:1.14}, // upgrades.js extraShot, darkRoast, comfyShoes
  spawn: {every:1400, goal:150, seconds:180, max:300}, // step 1 brief, live count including replacements
  body: {hero:1.75, bill:1.75*36/64, heroRadius:.30, billRadius:.22, spacing:.45}, // office-sample visual heights and footprints in metres
  start: {x:-1.4, z:1.2, face:-.45}, // office-sample open aisle, angled toward camera
  // Payoff timeline from Rami's Dec 14 review, seconds after lethal contact.
  mix: {cry:.25, flash:.1, swell:.04, pop:.08, stamp:.12, gem:.20, ink:1.4,
        jump:.28, pull:.45, reset:1.85, streak:.85},
  // Slice-only rendering, steering and test settings (no 2D equivalents).
  phonePixelRatio: 2, // office-sample resize cap, High uses native resolution
  view: {close:7.2, wide:11.0, elevation:40, follow:.13, stick:44, deadZone:.25},
  navigation: {cell:.25, push:.8, turn:Math.PI*2, blend:.045},
  timing: {settle:2500, hitch:25, maxStep:.05}, // office-sample warm-up and brief
};
