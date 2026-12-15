// Floor 40 rotation: ordered list of title opening films and daily turn-taking rules.
export const OPENINGS = [
  { id: 'desk-codex', name: '4:59' },
  // On hold (Rami, Dec 15): out of the rotation until the new 3D models land.
  // ?intro=floor40 still plays it for review.
  { id: 'floor40', name: 'Floor 40', hold: true },
];

export const DAY_KEY = 'midlife.3d.intro';
export const LAST_KEY = 'midlife.3d.intro.last';

export function findOpening(id) {
  return OPENINGS.find(o => o.id === id) || null;
}

export function nextOpening(storage) {
  const live = OPENINGS.filter(o => !o.hold);
  let last = null;
  try { last = storage?.getItem(LAST_KEY) || null; } catch {}
  if (!last) return live[0].id; // First launch always plays desk-codex.
  const idx = live.findIndex(o => o.id === last);
  return live[(idx + 1 + live.length) % live.length].id;
}

export function resolveOpening(params, storage, diag, proof) {
  if (diag || proof || params.get('diag') === '1') return null;
  const reel = params.get('intro');
  if (reel === '0') return null;
  const forced = reel ? findOpening(reel) : null;
  if (forced) return { id: forced.id, forced: true };
  if (reel && reel !== '1') return null;
  const day = new Date().toDateString();
  let seenToday = false;
  try { seenToday = storage?.getItem(DAY_KEY) === day; } catch {}
  if (reel !== '1' && seenToday) return null;
  const id = nextOpening(storage);
  try {
    storage?.setItem(DAY_KEY, day);
    storage?.setItem(LAST_KEY, id);
  } catch {}
  return { id, forced: reel === '1' };
}
