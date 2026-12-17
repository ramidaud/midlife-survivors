# Cedarblock house as a 3D level (started Dec 17)

Rami modeled the Cedarblock Airbnb house (github.com/ramidaud/cedarblock) and wants it as a level: house plus yard.

## Done
- `dev/cedarblock/tools/cb2glb.py` converts the site's `preview/house.bin` into six GLB parts (yard, lower level, main floor, upstairs, main walls and roof, upstairs roof). Meters, real placement kept.
- `dev/cedarblock/` is a viewer with a tick box per part. About 16 MB of GLB, High quality only.

## Next steps (one at a time)
1. Phone version: main floor alone is about 520k vertices. Needs clutter pruned or merged to fit the room budget.
2. Walk the hero through it: collision footprints for walls and furniture, stairs, doors with two ways out of every room.
3. Light and look: Clean 3D toon pass, tilt-shift check.
4. Stage entry and enemies once Rami has walked it.

Site credits (Poly by Google squirrel and butterfly, CC BY 3.0) cover the wildlife only, not the house.
