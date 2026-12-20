// Loads the game's code files in order, all tagged with the same BUILD number.
// index.html fetches this file fresh on every visit, so the browser can't mix an old page with new code
// (that mismatch broke controls until a second reload). Bump BUILD after every change; it replaces the old ?v= tags.
window.BUILD = 450;
// GitHub Pages lets browsers and its CDN keep index.html for up to 10 minutes, but this file always arrives fresh.
// If the page is older than this file, reload once with ?b=BUILD: a brand-new address, so nothing cached can answer it.
(function () {
  if (!window.PAGE_BUILD || window.PAGE_BUILD >= window.BUILD) return;
  var q = new URLSearchParams(location.search);
  if (q.get("b") === String(window.BUILD)) return; // already tried once; don't loop
  q.set("b", window.BUILD);
  location.replace(location.pathname + "?" + q.toString() + location.hash);
  window.STALE_PAGE_RELOADING = true;
})();
window.GAME_FILES = [
  "src/data/version.js",
  "src/comfort.js",
  "src/data/lore.js",
  "src/data/player.js",
  "src/data/modes.js",
  "src/data/stages.js",
  "src/data/enemies.js",
  "src/data/bosses.js",
  "src/data/breakables.js",
  "src/data/weapons.js",
  "src/data/deaths.js",
  "src/data/tips.js",
  "src/data/credits.js",
  "src/data/swarms.js",
  "src/data/leaderboard.js",
  "src/data/name-filter.js",
  "src/data/account.js",
  "src/data/pickups.js",
  "src/data/healing.js",
  "src/data/interns.js",
  "src/data/items.js",
  "src/data/achievements.js",
  "src/data/heat.js",
  "src/data/nearMiss.js",
  "src/data/modifiers.js",
  "src/data/spotlight.js",
  "src/data/upgrades.js",
  "src/data/loadout.js",
  "src/data/meta.js",
  "src/data/hero-styles.js",
  "src/data/sounds.js",
  "src/data/music.js",
  "src/data/sfx-files.js",
  "src/data/first-minute.js",
  "src/data/hustle.js",
  "src/sfx.js",
  "src/voice-lines.js",
  "src/beat.js",
  "src/music.js",
  "src/first-minute.js",
  "src/hustle.js",
  "src/buyout.js",
  "src/sprites.js",
  "src/pickup-art.js",
  "src/enemy-art.js",
  "assets/characters/character-data.js",
  "assets/desks/desk-native-data.js",
  "assets/office-environment/environment-data.js",
  "src/character-animation.js",
  "src/data/office-layout.js",
  "src/data/stage-props.js",
  "src/office-environment.js",
  "src/data/start-area.js",
  "assets/stage/start-area/art-data.js",
  "src/wall-dresser.js",
  "src/lounge-room.js",
  "src/start-area.js",
  "src/world-art.js",
  "src/navigation.js",
  "src/near-miss.js",
  "src/breakaway.js",
  "src/modifiers.js",
  "src/spotlight.js",
  "src/catch-moment.js",
  "src/art-sheets.js",
  "src/juice.js",
  "src/remains.js",
  "src/breakables.js",
  "src/boss-art.js",
  "src/boss-down.js",
  "src/promotions.js",
  "src/minimap.js",
  "src/data/pacing.js",
  "src/data/errands.js",
  "src/errands.js",
  "src/data/overtime.js",
  "src/workload.js",
  "src/perf-bonus.js",
  "src/screenshot.js",
  "src/data/house-v2.js",
  "src/data/house-v4.js",   // Nov 13: ground floor v4 (real walls + the approved repaint); patches HOUSE_V2
  "src/data/maple-hollow.js",
  "src/data/maple-yards.js",
  "src/maple-hollow.js",
  "src/key-hunt.js",
  "src/garage.js",
  "src/home-hazards.js",
  "src/overtime-beats.js",
  "src/status-row.js",
  "src/world-text.js",
  "src/interns.js",
  "src/pointers.js",   // Nov 14: edge arrows for bosses and newly opened areas
  "src/area-push.js",  // Nov 14: push waves toward a newly opened area
  "src/lounge.js",
  "src/gold-watch.js",
  "src/boss-attacks.js",
  "src/holiday-party.js",
  "src/reorg.js",
  "src/math-homework.js",
  "src/all-hands.js",
  "src/telemetry.js",
  "src/weapons_extra.js",
  "src/weapons_more.js",
  "src/view3d.js",
  "src/leaderboard.js",
  "src/data/ui-icons.js",
  "src/data/title-art.js",
  "src/data/title-copy.js",
  "src/data/lighting.js",
  "src/lighting.js",
  "src/yellow-note.js",
  "src/butterscotch.js",
  "src/supply-closet.js",
  "assets/ui/ms-poll.js",
  "src/account.js",
  "src/moved-note.js",
  "src/live-scene.js",
  "src/ui.js",
  "src/bonus-chest.js",
  "src/dev-console.js",
  "src/main.js"
];
(function () {
  if (window.STALE_PAGE_RELOADING) return; // the fresh page is on its way
  window.GAME_FILES.forEach(function (f) {
    var s = document.createElement("script");
    s.src = f + "?v=" + window.BUILD;
    s.async = false; // keep the order: data first, main.js last
    document.body.appendChild(s);
  });
})();
