// The cast list. Add a character here and the gallery picks it up.
// Paths are relative to this page. 3D models are read straight from the
// dev pages that own them, so this page always shows the newest files.
//
// kind: which motion code drives the 3D model
//   'artie' skinned rig with named clips
//   'bill'  crowd walk (Bill, Late Fee and the tinted stand-ins)
//   'spam'  Spam Likely's phone motion
//   'donut' Late-Night Donut's roll
// sheet: the 2D sprite sheets, newest first. frames x rows of size px.
// Exact magenta (#FF00FF) is cleared, like the 2D game does.
window.CAST = [
  {
    id: 'artie', name: 'Artie', role: 'The 9-to-5er (hero)', kind: 'artie',
    status: '3D gameplay rig with Walk, Jog, Sprint, three idles, Hurt and three level-ups. Jog is in the run (4 s without a hit). Sprint waits for the energy drink.',
    models: [
      { label: 'Gameplay rig', note: 'Phone and High both use this one', url: '../stress-3d/models/artie-game.glb?moves=10', carry: true },
      { label: 'Close-up rig', note: 'Title screen and close shots', url: '../play-3d/models/artie-closeup.glb' }
    ],
    // Close-up v07 only has Idle, Walking and Running.
    motions: [
      { id: 'walk', label: 'Walk', clips: ['Walking', 'Walking'], sheet: 'walk' },
      { id: 'jog', label: 'Jog', clips: ['Jog', 'Running'], sheet: 'walk', sheetSpeed: 1.4 },
      { id: 'sprint', label: 'Sprint', clips: ['Sprint', 'Running'], sheet: 'walk', sheetSpeed: 1.9, surprised: true },
      { id: 'idle', label: 'Idle', clips: ['Idle', 'Idle'], sheet: 'idle' },
      { id: 'hurt', label: 'Hurt', clips: ['Hurt', null], sheet: 'idle', flash: true },
      { id: 'level', label: 'Level-up', clips: ['Level-up', null], sheet: 'idle' },
      { id: 'watch', label: 'Idle-Watch', clips: ['Idle-Watch', 'Idle'], sheet: 'idle' },
      { id: 'sip', label: 'Idle-Sip', clips: ['Idle-Sip', 'Idle'], sheet: 'idle' },
      { id: 'pump', label: 'Level-up-Pump', clips: ['Level-up-Pump', 'Idle'], sheet: 'idle' },
      { id: 'toast', label: 'Level-up-Toast', clips: ['Level-up-Toast', 'Idle'], sheet: 'idle' }
    ],
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [
        { label: 'v5', url: '../../assets/characters/office-worker-walk-56x60-v5.png', note: 'In the 2D game now' },
        { label: 'Retro 3D skin', url: '../../assets/characters/office-worker-retro3d-walk-56x60-v1.png', note: 'Lounge cosmetic' },
        { label: 'v4', url: '../../assets/characters/office-worker-walk-56x60-v4.png' },
        { label: 'v3', url: '../../assets/characters/office-worker-walk-56x60-v3.png' },
        { label: 'v2', url: '../../assets/characters/office-worker-walk-56x60-v2.png' }
      ]
    },
    links: [
      { label: 'Motion review', href: '../stress-3d/artie.html' },
      { label: 'See it in the run', href: '../play-3d/?title=0' }
    ]
  },
  {
    id: 'bill', name: 'Swarm Bill', role: 'The first crowd', kind: 'bill', game: 'bill',
    status: 'Finished 3D crowd model. Phone and High share one walk.',
    models: [
      { label: 'Phone', url: '../play-3d/models/bill-swarm.glb' },
      { label: 'High', url: '../play-3d/models/bill-swarm-high.glb' }
    ],
    motions: [
      { id: 'walk', label: 'Walk' },
      { id: 'hit', label: 'Hit', flash: true },
      { id: 'defeat', label: 'Defeat', defeat: true }
    ],
    sheet: {
      size: [48, 48], frames: 8, ms: 90,
      versions: [
        { label: 'v4', url: '../../assets/enemies/enemy-bill-v4.png', note: 'In the 2D game now' },
        { label: 'v3', url: '../../assets/enemies/enemy-bill-v3.png' },
        { label: 'v2', url: '../../assets/enemies/enemy-bill-v2.png' },
        { label: 'v1', url: '../../assets/enemies/enemy-bill-v1.png', frames: 4, ms: 180 }
      ]
    },
    links: [
      { label: 'Defeat styles', href: '../defeats/' },
      { label: 'See it in the run', href: '../play-3d/?title=0' }
    ]
  },
  {
    id: 'late-fee', name: 'Late Fee', role: 'Small, fast, age 44', kind: 'bill', game: 'lateFee',
    status: 'Stand-in: a small russet Bill that rolls when defeated. No model of its own yet.',
    models: [
      { label: 'Phone', url: '../play-3d/models/bill-swarm.glb' },
      { label: 'High', url: '../play-3d/models/bill-swarm-high.glb' }
    ],
    motions: [
      { id: 'walk', label: 'Walk' },
      { id: 'hit', label: 'Hit', flash: true },
      { id: 'defeat', label: 'Defeat', defeat: true }
    ],
    sheet: {
      size: [32, 32], frames: 8, ms: 50,
      versions: [
        { label: 'v2', url: '../../assets/enemies/enemy-late-fee-v2.png', note: 'In the 2D game now' },
        { label: 'v1', url: '../../assets/enemies/enemy-late-fee-v1.png', frames: 4, ms: 100 }
      ]
    },
    links: [{ label: 'See it in the run', href: '../play-3d/?title=0&age=44' }]
  },
  {
    id: 'spam', name: 'Spam Likely', role: 'Creeps, rings, then dashes', kind: 'spam', game: 'spamCall',
    status: 'Finished 3D crowd model (Codex, Dec 14). Look approved by Rami.',
    models: [
      { label: 'Phone', url: '../play-3d/models/spam-likely.glb' },
      { label: 'High', url: '../play-3d/models/spam-likely-high.glb' }
    ],
    motions: [
      { id: 'creep', label: 'Creep' },
      { id: 'dash', label: 'Dash', dash: true },
      { id: 'cycle', label: 'Ring + dash', cycle: true },
      { id: 'hit', label: 'Hit', flash: true },
      { id: 'defeat', label: 'Defeat', defeat: true }
    ],
    sheet: {
      size: [48, 48], frames: 8, ms: 80,
      versions: [
        { label: 'v2', url: '../../assets/enemies/enemy-spam-likely-v2.png', note: 'In the 2D game now' },
        { label: 'v1', url: '../../assets/enemies/enemy-spam-likely-v1.png', frames: 4, ms: 160 }
      ]
    },
    links: [{ label: 'See it in the run', href: '../play-3d/?meter=1&bills=60&spam=1' }]
  },
  {
    id: 'donut', name: 'Late-Night Donut', role: 'Rolls in, lunges, slows you', kind: 'donut', game: 'snackAttack',
    status: 'Finished 3D crowd model (Codex, Dec 14).',
    models: [
      { label: 'Phone', url: '../play-3d/models/late-night-donut.glb' },
      { label: 'High', url: '../play-3d/models/late-night-donut-high.glb' }
    ],
    motions: [
      { id: 'roll', label: 'Roll' },
      { id: 'lunge', label: 'Lunge', lunge: true },
      { id: 'hit', label: 'Hit', flash: true },
      { id: 'defeat', label: 'Defeat', defeat: true }
    ],
    sheet: {
      size: [48, 48], frames: 8, ms: 75,
      versions: [
        { label: 'v2', url: '../../assets/enemies/enemy-late-night-donut-v2.png', note: 'In the 2D game now' },
        { label: 'v1', url: '../../assets/enemies/enemy-late-night-donut-v1.png', frames: 4, ms: 150 }
      ]
    },
    links: [{ label: 'See it in the run', href: '../play-3d/?meter=1&bills=60&donut=1' }]
  },
  {
    id: 'calendar', name: 'Calendar Invite', role: 'Charges in a straight line, age 45', kind: 'bill', game: 'calendarInvite',
    status: 'Next up for a real 3D model. For now the run uses a blue Bill as a stand-in.',
    models: [
      { label: 'Phone', url: '../play-3d/models/bill-swarm.glb' },
      { label: 'High', url: '../play-3d/models/bill-swarm-high.glb' }
    ],
    motions: [
      { id: 'walk', label: 'Walk' },
      { id: 'defeat', label: 'Defeat', defeat: true }
    ],
    sheet: {
      size: [48, 48], frames: 8, ms: 60,
      versions: [
        { label: 'v2', url: '../../assets/enemies/enemy-calendar-invite-v2.png', note: 'In the 2D game now' },
        { label: 'v1', url: '../../assets/enemies/enemy-calendar-invite-v1.png', frames: 4, ms: 120 }
      ]
    },
    links: [{ label: 'See it in the run', href: '../play-3d/?title=0&age=45' }]
  }
];
