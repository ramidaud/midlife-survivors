# Take Five patio art kit

## Character and camera

The Coldwar Cowboy keeps his light tan felt hat, slate work jacket, cream collar, teal ID lanyard, brown trousers and scuffed boots. The sky-blue stripe identifies the seltzer from the cooler to the chair. Keep the can visible above the hand when it matters. The [turnaround](cowboy-turnaround.png) shows front, profile, back and seated proportions. The stool in the seated drawing is a reference for the pose. The game uses its own slate-blue lawn chair.

The world is a fixed 288 × 224 patio viewed from a low three-quarter angle. It displays at 1× on smaller screens and 2× when it fits. The fence and hedge form the far edge of the painting. The cooler, chair and birdbath are separate sprites. The clear strip in the foreground gives the Cowboy a route around the cooler.

## Sprite sheets

| Sheet | Grid | Registration | Frame order |
| --- | --- | --- | --- |
| [Cowboy](../../../assets/take-five/cowboy.png) | 4 × 4, 96 × 96 per cell | Boots at (48, 88) | Stand, left strides, alternate lid/rummage poses, raise can, grin, right carry strides, lower can, ease down, seated with can, sip, rest, doze |
| [Cooler action](../../../assets/take-five/cooler-action.png) | 4 × 1, 112 × 96 per cell | Cooler center at (80, 88) | Crack lid, lift ice pack, reach past it, raise seltzer |
| [Props](../../../assets/take-five/props.png) | 3 × 2, 72 × 80 per cell | Base center at (36, 76) | Closed cooler, open cooler, open with ice pack, chair, birdbath, can |
| [Patio](../../../assets/take-five/patio.png) | One 288 × 224 plate | Top left at (0, 0) | Pavers, yard perimeter and fence |

The cooler close-up poses include the cooler and the Cowboy in one transparent frame. That preserves his grip on the lid and the ice pack. The separate cooler sprite takes over after he finds the can. The chair remains behind the seated body.

## Rebuild and review

The original paintings are in [source](source). The exact [prompts](prompts.md) include the character references and lighting. Run `python3 docs/design/take-five-art/pack_sprites.py` with Pillow to crop and register the frames, then reduce the 3× paintings to native pixels.

Open [Take Five](../../../experiments/take-five/index.html). For a short repeat from the approach to the first sip, add `?preview=seltzer` to the address. Add `&nocaptions=1` to judge the acting from the art alone. For the alternate nap, use `?preview=nap`. Both previews use their own clock and leave the saved afternoon intact.

Review the [native-size Cowboy comparison](qa/native-cowboy.png), [rendered storyboard](qa/storyboard.png), and [phone playtest](qa/phone.png).
