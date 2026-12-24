# Shared career between 2D and 3D (Dec 24, Rami's OK)

Decided by Rami: one shared coin wallet and one career. Merged coins = 2D coins + the net change 3D made since its copy (earnings minus 3D shop spending). Ranks merge as the higher of each; nothing is refunded.

## Plan (build in this order, each a draft PR, nothing merges without Rami's look)
1. **Merge function + backup (pure code, tested).** `mergeCareers(s2d, s3d)` per the rule above. Before any real merge, both raw saves are copied to `midlife_survivors_backup_pre_merge_v1` (one-time, never overwritten). Dry run: `dev/play-3d/tools/merge-dryrun.cjs`.
2. **One file.** After the merge, 3D reads and writes the 2D key `midlife_survivors_save_v1` for the shared career fields (coins, ranks, unlocks, achievements, best age, runs). 3D-only extras (settings3d, walked3d, 3D shift data) stay in the 3D key. 2D already keeps unknown fields on load, so extras survive.
3. **Two tabs.** Every wallet change is read-fresh then write (`coins += delta`, never write a stale total), and each game listens for the `storage` event to refresh. A purchase re-checks the balance right before it commits.
4. **Cloud.** The 2D cloud row carries the shared career. A cloud copy never overwrites a higher local `careerRev`; each save bumps `careerRev`, and an older cloud file triggers the existing "which file" question instead of a silent swap. 3D's separate cloud row (`office_saves`) keeps only 3D shift data.
5. **Reset-proof.** The merge runs once per device and marks `mergedAt`; a second run does nothing.

## Known limits
- Same rank bought in both games after the copy: one purchase is wasted.
- A merged total below 0 becomes 0.
- Resuming a half-finished 2D shift in 3D is not part of this.
