# Rule board for the 3D game (Dec 25)

One page so menus, messages and gameplay stop drifting apart. It sits on top of `design-system-v1.md` and `ui-3d-iphone.md`. If a rule here and those disagree, ask Rami.

## Menus and messages
- **Eight parts only:** Button, Row, Card, Sheet, Banner, Toast, Chip, Memo. Tokens from `assets/ui/ms-tokens.css`, no new hex, pixel or z-index numbers.
- **One lower third.** Story, headline and character-sheet band all use: name on top (Silkscreen caps), one line under it (Atkinson, 14 px or more). Teal edge is story, russet edge is danger.
- **One of each.** One headline, one story line. On a phone during a boss, one total.
- **Meet someone new, show a card.** First enemy types, IT messages and new coworkers get the character-sheet band (`router.feature('card', {...})`). Small flavor lines use the story line.
- **Arrows name their goal.** Every off-screen arrow carries a short tag: `BOSS · HR`, `TO-DO · PRINTER`.
- **Phones keep the floor clear.** Notices live in the bottom fifth, two lines at most, above the thumb zone.
- **Sheets pause the game. Nothing else does.**

## Rewards
- **Gift cards never ask you to choose.** A slot machine pulls 1 (usually), 3 (sometimes) or 5 (very rarely) upgrades for perks you already own. The sheet says why you got it, as a joke (`OFFICE.loot.reasons`).
- **Level-up cards are the one place you choose.** Three cards, two taps, one orange button.

## Gameplay
- **One input: move.** Everything else is automatic. A prompt that needs a button press is a bug waiting to be missed.
- **Same rules in Phone and High.** Only the looks differ.
- **A new weapon, hero or enemy ships with its joke line, its sound on the beat clock and a Phone-quality model.**
- **Test before merging:** phone and desktop sizes, no console errors, `?diag=1` for anything that draws.

## Where things live
- Gift card: `gift.js`, data in `data.js` (`loot.reasons`, `loot.bonus`).
- Lower third: `events.js` (router), `extras.js` (character-sheet band), `ui.css` (end of file).
- Results actions and POST SCORE: `index.html` `#results`, `ui.js` `postForm`.
