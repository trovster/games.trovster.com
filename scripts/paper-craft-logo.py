# /// script
# dependencies = ["numpy", "pillow", "scipy"]
# ///
"""Paper Craft's logo, and the lettering for its button: uv run scripts/paper-craft-logo.py
Both are cut out of resources/images/paper-craft.webp, a louder drawing: its letters, plane, crane and a paper ball, in quieter colours and without the thick outline round them."""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'source/img/paper-craft'
WHITE, CREAM, TERRACOTTA, GOLD = (238, 236, 230), (250, 240, 219), (222, 141, 105), (232, 190, 110)
drawing = np.array(Image.open(ROOT / 'resources/images/paper-craft.webp').convert('RGBA')).astype(float)
light = drawing[..., :3] @ [0.3, 0.59, 0.11]
pieces, _ = ndimage.label((light > 85) & (drawing[..., 3] > 128))


def polygon(points, k=4):
    """A shape as big as the drawing, from 0 to 1, with soft edges."""
    shape = Image.new('L', (drawing.shape[1] * k, drawing.shape[0] * k))
    ImageDraw.Draw(shape).polygon([(x * k, y * k) for x, y in points], fill=255)
    return np.array(shape.resize((drawing.shape[1], drawing.shape[0]), Image.BOX)) / 255


def piece(x, y, tint, depth=0.6, lining=None, mend=None):
    """The piece of paper at a point in the drawing, as big as the drawing, in one colour. depth is how much of its folds' light and shade to keep.
    lining is the colour for the parts that were red, and mend is a corner to give back, where something was in front of it."""
    assert pieces[y, x], f'There is no paper at {x}, {y}, only the outline.'
    paper = pieces == pieces[y, x]
    holes, n = ndimage.label(~paper)
    for i, size in enumerate(ndimage.sum(~paper, holes, range(1, n + 1)), 1):
        if size < 200:  # a dark crease, and not the middle of a letter
            paper |= holes == i
    # Its light and shade are spread outwards over the edge, where they are mixed with the outline, and its edge is as soft as the drawing's.
    inside = ndimage.binary_erosion(paper, iterations=2)
    _, (row, column) = ndimage.distance_transform_edt(~inside, return_indices=True)
    shade = light[row, column]
    alpha = np.where(inside, 1, np.clip((light - 65) / (shade * 0.9 - 65), 0, 1)) * ndimage.binary_dilation(paper)
    given = polygon(mend) if mend else np.zeros_like(light)
    shade = shade + (np.median(light[inside]) - shade) * ndimage.gaussian_filter(ndimage.maximum_filter(given, 7), 2)
    colour = np.array(tint) * (1 + (shade / np.median(light[inside]) - 1) * depth)[..., None]
    if lining:
        red = drawing[..., 0][row, column] - drawing[..., 1][row, column] > 95
        lined = np.array(lining) * (1 + (shade / np.median(shade[red & inside]) - 1) * depth)[..., None]
        colour += (lined - colour) * ndimage.gaussian_filter(red.astype(float), 0.8)[..., None]
    return Image.fromarray(np.dstack([colour, np.maximum(alpha, given) * 255]).clip(0, 255).astype(np.uint8), 'RGBA')


def shadow(picture, down, blur, strength):
    """The picture, with a soft shadow under it."""
    dark = Image.new('RGBA', picture.size, (30, 18, 10, 0))
    dark.putalpha(picture.getchannel('A').point(lambda a: a * strength).filter(ImageFilter.GaussianBlur(blur)))
    under = Image.new('RGBA', picture.size)
    under.alpha_composite(dark, (0, down))
    under.alpha_composite(picture)
    return under


def trim(picture):
    return picture.crop(picture.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())


def save(picture, name):
    trim(picture).save(OUT / f'{name}.webp', quality=90, method=6)


MEND = {  # where the plane was in front of the E and the R
    705: [(790, 152.3), (820, 150.7), (819.3, 166), (790, 166)],
    850: [(905, 162.7), (951, 164.2), (957, 167.5), (940, 186), (925, 192), (908, 172)],
}
PAPER = [piece(x, y, CREAM, 0.8, mend=MEND.get(x)) for x, y in ((240, 330), (400, 320), (560, 300), (705, 300), (850, 300))]
CRAFT = [piece(x, y, TERRACOTTA) for x, y in ((215, 470), (395, 500), (550, 520), (735, 500), (880, 500))]
CRANE = piece(145, 330, GOLD, 0.9)
PLANE = piece(938, 60, CREAM, 0.9, lining=TERRACOTTA)
BALL = piece(999, 525, WHITE, 0.8)

# The logo: the way the plane has flown, over the name, is the line of dots from the games' own logos.
logo = Image.new('RGBA', (1240, 660))
for paper, at in (*((p, (20, 46)) for p in PAPER + CRAFT), (CRANE, (12, 46)), (PLANE, (50, 14)), (BALL, (24, 22))):
    logo.alpha_composite(paper, at)
start, one, two, end = (96, 212), (170, 40), (500, 60), (812, 96)
path = [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(start, one, two, end)) for t in (i / 2000 for i in range(2001))]
dots, gone = Image.new('L', (logo.width * 4, logo.height * 4)), 0
for a, b in zip(path, path[1:]):
    if gone <= 0:
        ImageDraw.Draw(dots).ellipse([(v + r) * 4 for r in (-5.5, 5.5) for v in a], fill=255)
        gone = 30
    gone -= math.dist(a, b)
trail = Image.new('RGBA', logo.size, (*CREAM, 0))
trail.putalpha(dots.resize(logo.size, Image.LANCZOS).point(lambda a: a * 0.75))
logo.alpha_composite(trail)
save(shadow(logo, 5, 6, 0.45), 'logo')

# The button's lettering: the same letters, in a line, and all as tall as each other.
line, x = Image.new('RGBA', (1200, 130)), 10
for letter in PAPER + CRAFT:
    letter = trim(letter)
    letter = letter.resize((round(letter.width * 100 / letter.height), 100), Image.LANCZOS)
    line.alpha_composite(letter, (x, 10))
    x += letter.width + 6
save(shadow(line, 3, 3, 0.45), 'lettering')
