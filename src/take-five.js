(function () {
  const field = document.querySelector('#field');
  const heading = document.querySelector('#beat');
  const note = document.querySelector('#note');
  const asset = '../../assets/';
  const yardArt = asset + 'stage/home/v4/yard/';
  const saveKey = 'ms-take-five-afternoon-v1';

  // Each beat includes time to walk there, then time for the small moment to play out.
  const afternoon = [
    {
      id: 'birds', art: 'bird-bath', x: 0.25, y: 0.32, approach: 0.45, seconds: 29,
      title: 'Filling the birdbath', note: 'The sparrows have put in a request for a heated one.'
    },
    {
      id: 'garden', art: 'raised-garden-bed', x: 0.75, y: 0.32, approach: 0.45, seconds: 37,
      title: 'Pulling one weed', note: 'The other weeds have asked for a moment to regroup.'
    },
    {
      id: 'cooler', art: 'cooler', x: 0.25, y: 0.82, approach: 0.89, seconds: 31,
      title: 'Checking the cooler', note: 'There’s a seltzer in here from a party nobody remembers.'
    },
    {
      id: 'chair', art: 'adirondack-chair', x: 0.75, y: 0.82, approach: 0.89, seconds: 71,
      title: 'Taking a seat', note: 'The rest of the yard can wait. The chair has nowhere to be.'
    }
  ];
  const duration = afternoon.reduce((sum, beat) => sum + beat.seconds * 1000, 0);
  const travelTime = 6500;

  if (!window.Phaser) {
    heading.textContent = 'The backyard couldn’t open';
    note.textContent = 'Check your connection and reload the page.';
    return;
  }

  function restore() {
    try {
      const value = Number(localStorage.getItem(saveKey));
      if (Number.isFinite(value) && value >= 0 && value < duration) return value;
    } catch {
      // The afternoon can still run if the browser blocks storage.
    }
    return 0;
  }

  class TakeFive extends Phaser.Scene {
    preload() {
      this.load.setPath(yardArt);
      for (const beat of afternoon) this.load.image(beat.id, beat.art + '-v4.png');
      this.load.image('hedge', 'boxwood-hedge-v4.png');
      this.load.image('shrub', 'autumn-shrub-a-v4.png');
      this.load.image('leaves', 'decal-leaf-drift-v4.png');
      this.load.image('flowers', 'white-flowers-b-v4.png');
      this.load.setPath(asset);
      this.load.image('lawn', 'stage/home/v4/ground/lawn-a-v4.png');
      this.load.spritesheet('ben', 'characters/cold-war-cowboy-walk-56x60-v5.png', {
        frameWidth: 56, frameHeight: 60
      });
    }

    create() {
      const required = ['lawn', 'hedge', 'shrub', 'leaves', 'flowers', 'ben', ...afternoon.map(beat => beat.id)];
      if (!required.every(key => this.textures.exists(key))) {
        heading.textContent = 'The backyard art didn’t load';
        note.textContent = 'Reload the page to try again.';
        return;
      }

      this.lawn = this.add.tileSprite(0, 0, 1, 1, 'lawn').setOrigin(0);
      this.hedge = this.add.tileSprite(0, 0, 1, 56, 'hedge').setOrigin(0).setDepth(1);
      this.shrubs = [
        this.add.image(0, 0, 'shrub').setOrigin(0.5, 1).setDepth(2),
        this.add.image(0, 0, 'shrub').setOrigin(0.5, 1).setDepth(2).setFlipX(true)
      ];
      this.leaves = this.add.image(0, 0, 'leaves').setDepth(2);
      this.flowers = this.add.image(0, 0, 'flowers').setDepth(2);
      this.hero = this.add.sprite(0, 0, 'ben', 32).setOrigin(27 / 56, 56 / 60);
      for (const beat of afternoon) {
        beat.prop = this.add.image(0, 0, beat.id).setOrigin(0.5, 1);
      }

      this.elapsed = restore();
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.scale.on('resize', () => this.placeYard());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.save();
      });
      window.addEventListener('pagehide', () => this.save());
      window.addEventListener('pageshow', () => {
        this.elapsed = restore();
        this.showBeat();
      });
      this.ready = true;
      this.placeYard();
    }

    save() {
      try {
        localStorage.setItem(saveKey, String(this.elapsed));
      } catch {
        // A browser without storage can play for the duration of the tab.
      }
    }

    placeYard() {
      const { width, height } = this.scale.gameSize;
      this.lawn.setSize(width, height);
      this.hedge.setSize(width, 56);
      this.shrubs[0].setPosition(16, 82);
      this.shrubs[1].setPosition(width - 16, 88);
      this.leaves.setPosition(Math.round(width - 52), Math.round(height * 0.57));
      this.flowers.setPosition(38, Math.round(height * 0.56));
      for (const beat of afternoon) {
        const propY = Math.round(height * beat.y);
        beat.prop.setPosition(Math.round(width * beat.x), propY).setDepth(propY);
      }
      this.showBeat();
    }

    showBeat() {
      const { width, height } = this.scale.gameSize;
      let age = this.elapsed;
      const index = afternoon.findIndex(beat => {
        const end = beat.seconds * 1000;
        if (age < end) return true;
        age -= end;
        return false;
      });
      const next = afternoon[index];
      const previous = afternoon[(index + afternoon.length - 1) % afternoon.length];
      const walking = age < travelTime && !this.reducedMotion.matches;
      const progress = walking ? age / travelTime : 1;
      let x = Math.round(width * Phaser.Math.Linear(previous.x, next.x, progress));
      let y = Math.round(height * Phaser.Math.Linear(previous.approach, next.approach, progress));

      const sitting = !walking && next.id === 'chair';
      if (sitting) {
        // Seat the existing idle pose against the chair without covering the Cowboy.
        x = next.prop.x - 3;
        y = next.prop.y - 18;
        this.hero.setCrop(0, 0, 56, 42);
      } else {
        this.hero.setCrop();
      }
      if (walking) {
        const direction = next.y < previous.y ? 1 : next.y > previous.y ? 0 : next.x < previous.x ? 2 : 3;
        this.hero.setFrame(direction * 8 + Math.floor(age / 150) % 8);
      } else {
        const frame = this.reducedMotion.matches ? 0 : Math.floor(age / 850) % 4;
        this.hero.setFrame(32 + frame);
      }

      this.hero.setPosition(x, y).setDepth(sitting ? next.prop.depth + 1 : y);
      if (next === this.current) return;
      this.current = next;
      heading.textContent = next.title;
      note.textContent = next.note;
      this.save();
    }

    update(_time, delta) {
      if (!this.ready || document.hidden) return;
      this.elapsed = (this.elapsed + Math.min(delta, 100)) % duration;
      this.showBeat();
    }
  }

  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: field,
    pixelArt: true,
    roundPixels: true,
    loader: { imageLoadType: 'HTMLImageElement' },
    scale: { mode: Phaser.Scale.RESIZE, width: field.clientWidth, height: field.clientHeight },
    scene: TakeFive
  });
})();
