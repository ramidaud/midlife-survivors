(function () {
  const field = document.querySelector('#field');
  const heading = document.querySelector('#beat');
  const note = document.querySelector('#note');
  const params = new URLSearchParams(location.search);
  const requestedPreview = params.get('preview');
  const preview = ['seltzer', 'nap'].includes(requestedPreview) ? requestedPreview : null;
  const saveKey = 'ms-take-five-afternoon-v3';
  const art = '../../assets/take-five/';
  const width = 288;
  const height = 224;
  const minute = 60_000;

  const cooler = { x: 93, y: 149 };
  const chair = { x: 216, y: 176 };
  const reach = { x: 64, y: 151 };
  const beside = { x: 64, y: 178 };
  const start = { x: 216, y: 181 };
  const doorway = { x: 310, y: 185 };

  const story = {
    yard: ['Out on the patio', 'The Coldwar Cowboy has a little time on his hands.'],
    search: ['Checking the cooler', 'First obstacle. An ice pack from the old lunch box.'],
    find: ['Found a seltzer', 'From a party nobody remembers. Still cold.'],
    chair: ['Taking a seat', 'The rest of the yard can wait.'],
    sip: ['First sip', 'Flat? A little. Did that stop him?'],
    rest: ['Staying put', 'The chair has nowhere to be.'],
    break: ['Straight to the chair', 'He’s moved absolutely nothing to the top of the list.'],
    nap: ['Just resting his eyes', 'He’ll get to that as soon as he remembers what it was.'],
    inside: ['Back inside', 'He’ll leave the chair right where it is.']
  };

  // Motion runs at scene time. Each entry is also a whole, readable still for reduced motion.
  const seltzerBeats = [
    { ms: 1000, at: start, pose: 0, line: 'yard' },
    { ms: 3200, from: start, at: reach, walk: [1, 2], pose: 0, line: 'yard' },
    { ms: 1000, action: 0, line: 'search' },
    { ms: 1550, action: 1, line: 'search' },
    { ms: 1250, action: 2, line: 'search' },
    { ms: 1600, action: 3, line: 'find' },
    { ms: 1550, at: reach, pose: 6, lid: 1, line: 'find' },
    { ms: 950, at: reach, pose: 7, line: 'find' },
    { ms: 950, from: reach, at: beside, walk: [8, 9], pose: 10, line: 'find' },
    { ms: 3000, from: beside, at: start, walk: [8, 9], pose: 10, line: 'find' },
    { ms: 500, at: start, pose: 10, line: 'chair' },
    { ms: 550, at: chair, pose: 11, can: 'arm', line: 'chair' },
    { ms: 3450, at: chair, pose: 12, line: 'chair' },
    { ms: 1900, at: chair, pose: 13, line: 'sip' }
  ];
  const napBeats = [
    { ms: 2200, at: start, pose: 0, line: 'break' },
    { ms: 800, at: chair, pose: 11, line: 'break' },
    { ms: 12000, at: chair, pose: 15, line: 'nap' },
    { ms: 700, at: chair, pose: 11, line: 'nap' },
    { ms: 18000, at: chair, pose: 15, line: 'nap' },
    { ms: 850, at: start, pose: 0, line: 'yard' }
  ];
  const afternoonBeats = [
    { ms: 2250, from: doorway, at: start, walk: [1, 2], pose: 0, line: 'yard' },
    { ms: 3500, at: start, pose: 0, line: 'yard' },
    { ms: 800, at: chair, pose: 11, line: 'break' },
    { until: 2 * minute, at: chair, pose: 15, line: 'nap' },
    { ms: 700, at: chair, pose: 11, line: 'nap' },
    { until: 4 * minute, at: chair, pose: 15, line: 'nap' },
    ...seltzerBeats,
    { until: 7 * minute, at: chair, pose: 12, line: 'rest' },
    { ms: 1650, at: chair, pose: 13, line: 'sip' },
    { until: 10 * minute, at: chair, pose: 14, line: 'rest' },
    { until: 12 * minute, at: chair, pose: 15, can: 'floor', line: 'nap' },
    { ms: 700, at: chair, pose: 11, can: 'floor', line: 'nap' },
    { until: 14 * minute + 45_000, at: chair, pose: 15, can: 'floor', line: 'nap' },
    { ms: 850, at: start, pose: 0, line: 'inside' },
    { ms: 2250, from: start, at: doorway, walk: [1, 2], flip: true, pose: 0, line: 'inside' },
    { until: 15 * minute, at: doorway, pose: 0, line: 'inside' }
  ];
  const sequence = { seltzer: seltzerBeats, nap: napBeats }[preview] ?? afternoonBeats;
  let duration = 0;
  const beats = sequence.map(beat => {
    const start = duration;
    duration = beat.until ?? start + beat.ms;
    return { ...beat, start, end: duration };
  });

  if (!window.Phaser) {
    heading.textContent = 'The patio couldn’t open';
    note.textContent = 'Check your connection and reload the page.';
    return;
  }

  function restore() {
    if (preview) return 0;
    try {
      const value = Number(localStorage.getItem(saveKey));
      if (Number.isFinite(value) && value >= 0 && value < duration) return value;
    } catch {
      // The scene still runs in browsers that block storage.
    }
    return 0;
  }

  class TakeFive extends Phaser.Scene {
    preload() {
      this.load.setPath(art);
      this.load.image('patio', 'patio.png');
      this.load.spritesheet('cowboy', 'cowboy.png', { frameWidth: 96, frameHeight: 96 });
      this.load.spritesheet('props', 'props.png', { frameWidth: 72, frameHeight: 80 });
      this.load.spritesheet('action', 'cooler-action.png', { frameWidth: 112, frameHeight: 96 });
    }

    create() {
      if (!['patio', 'cowboy', 'props', 'action'].every(key => this.textures.exists(key))) {
        heading.textContent = 'The patio art didn’t load';
        note.textContent = 'Reload the page to try again.';
        return;
      }

      this.add.image(0, 0, 'patio').setOrigin(0);
      this.add.image(224, 105, 'props', 4).setOrigin(0.5, 76 / 80).setDepth(1);
      this.cooler = this.add.sprite(cooler.x, cooler.y, 'props', 0).setOrigin(0.5, 76 / 80).setDepth(2);
      this.add.image(chair.x, chair.y, 'props', 3).setOrigin(0.5, 76 / 80).setDepth(2);
      this.can = this.add.image(0, 0, 'props', 5).setOrigin(0.5, 76 / 80).setDepth(4);
      this.actor = this.add.sprite(0, 0, 'cowboy', 0).setOrigin(0.5, 88 / 96).setDepth(3);
      this.action = this.add.sprite(cooler.x, cooler.y, 'action', 0).setOrigin(80 / 112, 88 / 96).setDepth(3);

      const resize = () => {
        const scale = field.clientWidth >= width * 2 && window.innerHeight >= height * 2 ? 2 : 1;
        this.game.canvas.style.width = width * scale + 'px';
        this.game.canvas.style.height = height * scale + 'px';
      };
      const observer = new ResizeObserver(resize);
      observer.observe(field);
      resize();
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => observer.disconnect());

      this.elapsed = restore();
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.save();
      });
      window.addEventListener('pagehide', () => this.save());
      window.addEventListener('pageshow', event => {
        if (event.persisted) {
          this.elapsed = restore();
          this.draw();
        }
      });
      if (params.has('nocaptions')) document.querySelector('.caption').hidden = true;
      this.ready = true;
      this.draw();
    }

    save() {
      if (preview) return;
      try {
        localStorage.setItem(saveKey, String(this.elapsed));
      } catch {
        // The scene can continue without saving in this browser.
      }
    }

    draw() {
      const beat = beats.find(next => this.elapsed < next.end);
      const age = this.elapsed - beat.start;
      const composite = beat.action !== undefined;
      this.cooler.setVisible(!composite).setFrame(beat.lid || 0);
      this.action.setVisible(composite);
      this.actor.setVisible(!composite);
      this.can.setVisible(Boolean(beat.can));
      if (beat.can === 'arm') this.can.setPosition(chair.x + 22, chair.y - 28);
      if (beat.can === 'floor') this.can.setPosition(chair.x + 34, chair.y + 3);

      if (composite) {
        this.action.setFrame(beat.action);
      } else {
        const walking = beat.from && !this.reducedMotion.matches;
        const t = walking ? age / (beat.end - beat.start) : 1;
        const from = beat.from || beat.at;
        this.actor.setFrame(walking ? beat.walk[Math.floor(age / 210) % 2] : beat.pose).setFlipX(walking && Boolean(beat.flip));
        this.actor.setPosition(
          Math.round(Phaser.Math.Linear(from.x, beat.at.x, t)),
          Math.round(Phaser.Math.Linear(from.y, beat.at.y, t))
        );
      }

      if (this.current === beat.line) return;
      this.current = beat.line;
      [heading.textContent, note.textContent] = story[beat.line];
      this.save();
    }

    update(_time, delta) {
      if (!this.ready || document.hidden) return;
      this.elapsed = (this.elapsed + Math.min(delta, 100)) % duration;
      this.draw();
    }
  }

  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: field,
    width,
    height,
    pixelArt: true,
    roundPixels: true,
    loader: { imageLoadType: 'HTMLImageElement' },
    scene: TakeFive
  });
})();
