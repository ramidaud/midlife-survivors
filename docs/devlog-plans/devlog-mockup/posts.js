// Midlife Survivors Devlog — table of contents (mockup schema).
// draft: true hides a post until Rami approves it (preview with ?drafts=1).
// Optional fields: cover, teaser, changes[], nextUp, playUrl, hotspots (unused here).
window.DEVLOG_POSTS = [
  {
    slug: "03-office-with-some-history",
    date: "2026-11-01",
    title: "The office has seen a few restructurings.",
    version: "V. 1.24.1",
    draft: true,
    cover: "img/03-office-with-some-history.jpg",
    teaser: "Accounts Payable gets desks with personality, a jammed printer, and a plant that needs PTO.",
    changes: [
      "Three desk personalities in the Campus art test",
      "Carpet + wood floor patterns, warmer lighting",
      "Printer jam, filing cabinet, breakroom plant props"
    ],
    nextUp: "Decide how much detail survives before the other departments get the same look.",
    playUrl: "https://ramidaud.github.io/midlife-survivors/"
  },
  {
    slug: "02-three-different-strides",
    date: "2026-10-31",
    title: "The office has people in it now. And they walk.",
    version: "V. 1.23.4",
    draft: true,
    cover: "img/02-three-different-strides.jpg",
    teaser: "Walking sheets for the 9-to-5er, Soccer Dad, and Grad Student — four directions, feet that stop when you do.",
    changes: [
      "Four-direction walking sheets for all three playable characters",
      "Explore As switcher + direction gallery in the art test",
      "Step timing tied to distance traveled"
    ],
    nextUp: "Judge the costumes and rhythm, then idle and combat poses.",
    playUrl: "https://ramidaud.github.io/midlife-survivors/"
  },
  {
    slug: "01-never-made-a-game",
    date: "2026-10-30",
    title: "I've never made a game. Here's a green dollar sign chasing a square.",
    version: "V. 0.1 to 1.8",
    draft: true,
    cover: "img/01-never-made-a-game.jpg",
    teaser: "A photographer, Vampire Survivors, and the moment midlife became a bullet hell.",
    changes: [
      "First playable square + touch/keyboard move",
      "First Bill (green $) chase",
      "Top 10 midlife annoyances → enemy roster"
    ],
    nextUp: "Coffee Splash that fires on its own, and the first real Game Over.",
    playUrl: "https://ramidaud.github.io/midlife-survivors/"
  }
];

// Hotspots for the key-art hero (percent of image width/height). Verified against office-key-art-v1.png.
window.DEVLOG_HOTSPOTS = [
  {
    id: "bill-left",
    label: "Bill",
    x: 29, y: 40, w: 9, h: 14,
    joke: "Paper-cut to death by a water bill.",
    tip: "Bills chase you. Pay them off fast or they split into Late Fees.",
    post: "01-never-made-a-game"
  },
  {
    id: "spam-likely",
    label: "Spam Likely",
    x: 71, y: 22, w: 10, h: 16,
    joke: "Answered a call about your car's extended warranty.",
    tip: "Spam Likely rings before it charges. Step aside.",
    post: "01-never-made-a-game"
  },
  {
    id: "late-night-donut",
    label: "Late-Night Donut",
    x: 86, y: 45, w: 10, h: 14,
    joke: "Ate four glazed donuts at 11:30 PM and entered a food coma.",
    tip: "Donuts slow you down if they touch you. Tempting, but no.",
    post: "03-office-with-some-history"
  },
  {
    id: "bill-right",
    label: "Bill (Final Notice)",
    x: 64, y: 63, w: 9, h: 14,
    joke: "Buried under 'FINAL NOTICE' envelopes.",
    tip: "Leave one unpaid and it becomes two athletic Late Fees.",
    post: "01-never-made-a-game"
  },
  {
    id: "you",
    label: "You (Age 40)",
    x: 50, y: 50, w: 8, h: 16,
    joke: "Coffee in hand. Tie in the wind. No meetings declined yet.",
    tip: "One input: move. Everything else attacks automatically.",
    post: "02-three-different-strides"
  }
];
