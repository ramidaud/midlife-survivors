# Cedarblock house as a 3D level (started Dec 17)

Rami modeled the Cedarblock Airbnb house (github.com/ramidaud/cedarblock) and wants it as a level: house plus yard.

## Done
- `dev/cedarblock/tools/cb2glb.py` converts the site's `preview/house.bin` into six GLB parts (yard, lower level, main floor, upstairs, main walls and roof, upstairs roof). Meters, real placement kept.
- `dev/cedarblock/` is a viewer with a tick box per part. `?q=phone` (default under 900 px) and `?q=high`, `?look=0` for raw colors.

## Dec 17, step 2: Phone version and the game's look
- Phone GLBs (`phone_part*.glb`, about 9 MB total): geometry simplified, foliage and clutter thinned, textures at 256 px. About 100k triangles and about 100 draw calls per pass (the page shows both passes added together).
- Look: three hard toon steps, warm sun plus cool floor bounce, one 2048 shadow map, dark outlines (one merged hull per part). High loads the full model and folds repeated props into instanced meshes.
- Not yet at the Phone gate: still about 9 MB, over the 5 MB room target. Next: merge props, reduce yard texture, test on iPhone at the next milestone.

## Next steps (one at a time)
1. Phone gate: get the download down toward 5 MB and the calls down.
2. Walk the hero through it: collision footprints for walls and furniture, stairs, doors with two ways out of every room.
3. Light and look: Clean 3D toon pass, tilt-shift check.
4. Stage entry and enemies once Rami has walked it.

Site credits (Poly by Google squirrel and butterfly, CC BY 3.0) cover the wildlife only, not the house.
