"""Pack the original Take Five paintings into native art. Run with Pillow."""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "source"
OUTPUT = HERE.parents[2] / "assets" / "take-five"

COWBOY_CELL = (96, 96)
PROP_CELL = (72, 80)
ACTION_CELL = (112, 96)


def cells(image, columns, rows):
    for row in range(rows):
        for column in range(columns):
            yield image.crop((
                column * image.width // columns, row * image.height // rows,
                (column + 1) * image.width // columns, (row + 1) * image.height // rows,
            ))


def subject(cell):
    alpha = cell.getchannel("A").point(lambda value: 255 if value >= 175 else 0)
    return cell.crop(alpha.getbbox())


def painted_sprite(image, *, width=None, height=None):
    if width is None:
        width = round(image.width * height / image.height)
    if height is None:
        height = round(image.height * width / image.width)
    # Prepare a proportional 3x painting, then make an exact 3:1 reduction.
    painting = image.resize((width * 3, height * 3), Image.Resampling.LANCZOS)
    sprite = painting.resize((width, height), Image.Resampling.BOX)
    sprite.putalpha(sprite.getchannel("A").point(lambda value: 255 if value >= 175 else 0))
    return sprite


def pack(name, frames, size, columns, offsets):
    width, height = size
    atlas = Image.new("RGBA", (columns * width, ((len(frames) - 1) // columns + 1) * height))
    for index, (sprite, (x, y)) in enumerate(zip(frames, offsets, strict=True)):
        assert 0 <= x <= width - sprite.width and 0 <= y <= height - sprite.height, (name, index)
        atlas.alpha_composite(sprite, (index % columns * width + x, index // columns * height + y))
    atlas.save(OUTPUT / name, optimize=True)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    patio = Image.open(SOURCE / "patio.png").convert("RGB")
    patio = patio.resize((864, 672), Image.Resampling.LANCZOS)
    patio.resize((288, 224), Image.Resampling.BOX).save(OUTPUT / "patio.png", optimize=True)

    cowboy = Image.open(SOURCE / "cowboy-poses.png").convert("RGBA")
    heights = [64, 64, 64, 60, 55, 50, 64, 64, 64, 64, 64, 59, 54, 54, 54, 52]
    poses = [
        painted_sprite(subject(cell), height=height)
        for cell, height in zip(cells(cowboy, 4, 4), heights, strict=True)
    ]
    pack("cowboy.png", poses, COWBOY_CELL, 4,
         [((96 - sprite.width) // 2, 88 - sprite.height) for sprite in poses])

    props = Image.open(SOURCE / "props.png").convert("RGBA")
    painted_props = [
        painted_sprite(subject(cell), width=width)
        for cell, width in zip(cells(props, 3, 2), [48, 48, 48, 62, 48, 8], strict=True)
    ]
    pack("props.png", painted_props, PROP_CELL, 3,
         [((72 - sprite.width) // 2, 76 - sprite.height) for sprite in painted_props])

    actions = Image.open(SOURCE / "cooler-action.png").convert("RGBA")
    action_poses = [painted_sprite(subject(cell), width=width)
                    for cell, width in zip(cells(actions, 4, 1), ACTION_WIDTHS, strict=True)]
    pack("cooler-action.png", action_poses, ACTION_CELL, 4,
         [(x, 88 - sprite.height) for sprite, x in zip(action_poses, ACTION_LEFT, strict=True)])


# These offsets line up the bottom center of the same cooler across the action poses.
ACTION_WIDTHS = [62, 61, 62, 65]
ACTION_LEFT = [39, 40, 40, 36]

if __name__ == "__main__":
    main()
