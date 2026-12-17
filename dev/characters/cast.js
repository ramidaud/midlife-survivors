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
// Dec 16: the Meshy heroes share one clip set: [Phone clip, High clip].
const MESHY_MOTIONS = [
  { id: 'walk', label: 'Walk', clips: ['Walking', 'Walking'], sheet: 'walk' },
  { id: 'jog', label: 'Run', clips: ['Running', 'Running'], sheet: 'walk', sheetSpeed: 1.4 },
  { id: 'idle', label: 'Idle', clips: ['Idle', 'Idle'], sheet: 'idle' },
  { id: 'hurt', label: 'Hurt', clips: ['Hurt', 'Hurt'], sheet: 'idle', flash: true },
  { id: 'level', label: 'Level-up', clips: ['Level-up', 'Level-up'], sheet: 'idle' },
  { id: 'faces', label: 'Expressions', clips: ['Expressions', 'Expressions'], sheet: 'idle' }
];
window.CAST = [
  {
    id: 'artie', name: 'Artie', short: 'Artie', role: 'The 9-to-5er (hero)', kind: 'artie',
    status: '3D gameplay rig with Walk, Jog, Sprint, three idles, Hurt, three level-ups, four show-offs and six tasks. Jog is in the run (4 s without a hit). Sprint waits for the energy drink.',
    models: [
      { label: 'Gameplay rig', note: 'Phone and High both use this one', url: '../stress-3d/models/artie-game.glb?moves=20', carry: true },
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
      { id: 'toast', label: 'Level-up-Toast', clips: ['Level-up-Toast', 'Idle'], sheet: 'idle' },
      { id: 'show-flex', label: 'Show-Flex', clips: ['Show-Flex', 'Idle'], sheet: 'idle' },
      { id: 'show-aim', label: 'Show-Aim', clips: ['Show-Aim', 'Idle'], sheet: 'idle' },
      { id: 'show-blow', label: 'Show-Blow', clips: ['Show-Blow', 'Idle'], sheet: 'idle' },
      { id: 'show-shuffle', label: 'Show-Shuffle', clips: ['Show-Shuffle', 'Idle'], sheet: 'idle' },
      { id: 'task-pound', label: 'Task-Pound', clips: ['Task-Pound', 'Idle'], sheet: 'idle' },
      { id: 'task-printer', label: 'Task-Printer', clips: ['Task-Printer', 'Idle'], sheet: 'idle' },
      { id: 'task-water', label: 'Task-Water', clips: ['Task-Water', 'Idle'], sheet: 'idle' },
      { id: 'task-snack', label: 'Task-Snack', clips: ['Task-Snack', 'Idle'], sheet: 'idle' },
      { id: 'task-whiteboard', label: 'Task-Whiteboard', clips: ['Task-Whiteboard', 'Idle'], sheet: 'idle' },
      { id: 'task-cooler', label: 'Task-Cooler', clips: ['Task-Cooler', 'Idle'], sheet: 'idle' }
    ],
    // Face shapes by name. Each preset lists weights for both rigs: the
    // gameplay rig has Squeeze, Wince, Squint, Grin, Surprised, Open; the
    // close-up has the ARKit-style brow, eye, mouth and jaw shapes.
    // A shape a rig doesn't have is skipped.
    blink: { eyeBlinkLeft: 1, eyeBlinkRight: 1, Squeeze: .85 },
    expressions: [
      { id: 'neutral', label: 'Neutral', line: 'A quiet moment between meetings.', w: {} },
      { id: 'tired', label: 'Tired', line: 'Third coffee, still loading.',
        w: { Squint: .55, eyeBlinkLeft: .45, eyeBlinkRight: .45, browInnerUp: .35, mouthFrownLeft: .25, mouthFrownRight: .25 } },
      { id: 'amused', label: 'Amused', line: 'Somebody replied-all again.',
        w: { Grin: .8, Squint: .25, mouthSmileLeft: .75, mouthSmileRight: .75, eyeSquintLeft: .35, eyeSquintRight: .35, browOuterUpLeft: .2, browOuterUpRight: .2 } },
      { id: 'skeptical', label: 'Skeptical', line: '"Quick sync" on the calendar.',
        w: { Squint: .6, browDownLeft: .75, browOuterUpRight: .7, eyeSquintLeft: .45, mouthSmileRight: .3, mouthFrownLeft: .2 } },
      { id: 'annoyed', label: 'Annoyed', line: 'Printer says paper jam. There is no paper.',
        w: { Squeeze: .45, Wince: .35, browDownLeft: .8, browDownRight: .8, eyeSquintLeft: .4, eyeSquintRight: .4, mouthFrownLeft: .6, mouthFrownRight: .6 } },
      { id: 'alarmed', label: 'Alarmed', line: 'Spam Likely is calling. Again.',
        w: { Surprised: 1, eyeWideLeft: 1, eyeWideRight: 1, browInnerUp: .8, browOuterUpLeft: .6, browOuterUpRight: .6, jawOpen: .45 } },
      { id: 'hurt', label: 'Hurt', line: 'The back twinge got him.',
        w: { Wince: 1, browDownLeft: .55, browDownRight: .55, eyeSquintLeft: .85, eyeSquintRight: .85, mouthFrownLeft: .5, mouthFrownRight: .5, jawOpen: .2 } },
      { id: 'relieved', label: 'Relieved', line: 'It was a five-minute meeting.',
        w: { Grin: .5, Open: .3, eyeBlinkLeft: .3, eyeBlinkRight: .3, browInnerUp: .45, mouthSmileLeft: .5, mouthSmileRight: .5, jawOpen: .12 } }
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
    id: 'coach', name: 'Dale (Coach)', short: 'Coach', role: 'The Soccer Dad (hero)', kind: 'artie', meshy: true,
    status: 'Meshy model (Codex V5, approved Dec 15). In the 3D run from the title lineup. Jog and Sprint reuse Running, the show-off is Celebrate.',
    models: [
      { label: 'Phone', url: '../play-3d/models/heroes/phone/coach.glb' },
      { label: 'High', url: '../play-3d/models/heroes/high/coach.glb' }
    ],
    motions: MESHY_MOTIONS,
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [{ label: '2D', url: '../../assets/characters/soccer-dad-walk-56x60-v5.png', note: 'In the 2D game now' }]
    },
    links: [{ label: 'Play as Coach', href: '../play-3d/?title=0&hero=coach' }]
  },
  {
    id: 'grad', name: 'Marisol (Grad Student)', short: 'Grad', role: 'The Grad Student at 45 (hero)', kind: 'artie', meshy: true,
    status: 'Meshy model (Codex V5, approved Dec 15). In the 3D run from the title lineup. Jog and Sprint reuse Running, the show-off is Celebrate.',
    models: [
      { label: 'Phone', url: '../play-3d/models/heroes/phone/grad-student.glb' },
      { label: 'High', url: '../play-3d/models/heroes/high/grad-student.glb' }
    ],
    motions: MESHY_MOTIONS,
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [{ label: '2D', url: '../../assets/characters/grad-student-walk-56x60-v5.png', note: 'In the 2D game now' }]
    },
    links: [{ label: 'Play as Grad', href: '../play-3d/?title=0&hero=grad-student' }]
  },
  {
    id: 'ben', name: 'Ben', short: 'Ben', role: 'The Coldwar Cowboy (hero)', kind: 'artie', meshy: true,
    status: 'Meshy model (Codex V5, approved Dec 15). In the 3D run from the title lineup. Jog and Sprint reuse Running, the show-off is Celebrate.',
    models: [
      { label: 'Phone', url: '../play-3d/models/heroes/phone/ben.glb' },
      { label: 'High', url: '../play-3d/models/heroes/high/ben.glb' }
    ],
    motions: MESHY_MOTIONS,
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [{ label: '2D', url: '../../assets/characters/cold-war-cowboy-walk-56x60-v6.png', note: 'In the 2D game now' }]
    },
    links: [{ label: 'Play as Ben', href: '../play-3d/?title=0&hero=ben' }]
  },
  {
    id: 'tj', name: 'TJ', short: 'TJ', role: 'The Intern (side character)', kind: 'artie', meshy: true,
    status: 'Meshy model with a face made for him (approved Dec 17). In the cart chase with Derek. Phone file only. Blink, wink, squint, smile and jaw open work; he has no look-around.',
    models: [
      { label: 'Phone', url: '../play-3d/models/interns/phone/tj.glb' }
    ],
    motions: MESHY_MOTIONS,
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [{ label: '2D', url: '../../assets/characters/intern-tj-v2.png', note: 'Pixel sprite, drawn before the 3D model' }]
    },
    links: [{ label: 'See the cart chase', href: '../play-3d/?title=0&lab=1&cart=1' }]
  },
  {
    id: 'derek', name: 'Derek', short: 'Derek', role: 'The Intern (side character)', kind: 'artie', meshy: true,
    status: 'Meshy model with open eyes and a face made for his beard (approved Dec 17). In the cart chase with TJ. Phone file only. Blink, wink, squint, smile and jaw open work; he has no look-around.',
    models: [
      { label: 'Phone', url: '../play-3d/models/interns/phone/derek.glb' }
    ],
    motions: MESHY_MOTIONS,
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [{ label: '2D', url: '../../assets/characters/intern-derek-v2.png', note: 'Pixel sprite, drawn before the 3D model' }]
    },
    links: [{ label: 'See the cart chase', href: '../play-3d/?title=0&lab=1&cart=1' }]
  },
  {
    id: 'artie-meshy', name: 'Artie (Meshy)', short: 'Artie M', role: 'The 9-to-5er, Meshy version', kind: 'artie', meshy: true,
    status: 'Meshy Artie (Codex V5, approved Dec 15). Try it in the run with ?hero=artie. The classic rig stays the default until Rami picks.',
    models: [
      { label: 'Phone', url: '../play-3d/models/heroes/phone/artie.glb' },
      { label: 'High', url: '../play-3d/models/heroes/high/artie.glb' }
    ],
    motions: MESHY_MOTIONS,
    sheet: {
      size: [56, 60], frames: 8, ms: 100, rows: { walk: 3, idle: 4 },
      versions: [{ label: '2D', url: '../../assets/characters/office-worker-walk-56x60-v5.png', note: 'In the 2D game now' }]
    },
    links: [{ label: 'Play as Artie M', href: '../play-3d/?title=0&hero=artie' }]
  },
  {
    id: 'bill', name: 'Swarm Bill', short: 'Bill', role: 'The first crowd', kind: 'bill', game: 'bill',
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
    id: 'late-fee', name: 'Late Fee', short: 'Fee', role: 'Small, fast, age 44', kind: 'bill', game: 'lateFee',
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
    id: 'spam', name: 'Spam Likely', short: 'Spam', role: 'Creeps, rings, then dashes', kind: 'spam', game: 'spamCall',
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
    id: 'donut', name: 'Late-Night Donut', short: 'Donut', role: 'Rolls in, lunges, slows you', kind: 'donut', game: 'snackAttack',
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
    id: 'calendar', name: 'Calendar Invite', short: 'Invite', role: 'Charges in a straight line, age 45', kind: 'bill', game: 'calendarInvite',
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
// The Meshy heroes use the same ARKit face names as Artie's close-up rig.
for (const e of CAST) if (e.meshy) { e.expressions = CAST[0].expressions; e.blink = { eyeBlinkLeft: 1, eyeBlinkRight: 1 }; }
