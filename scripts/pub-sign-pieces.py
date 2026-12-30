# /// script
# dependencies = ["numpy", "pillow", "scipy"]
# ///
"""Cuts the dog, the duffer and the lettering out of the Dog & Duffer's logo, for its sign: uv run scripts/pub-sign-pieces.py
source/img/dog-and-duffer/logo.webp -> resources/images/pub-sign-{characters,the,name}.webp, which resources/images/pub-sign.html puts on the board."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
INK, K = (22, 11, 5), 2  # K: how much bigger they are cut, for smoother edges
logo = Image.open(ROOT / 'source/img/dog-and-duffer/logo.webp').convert('RGBA')
logo = np.array(logo.resize((logo.width * K, logo.height * K), Image.LANCZOS)).astype(float)
r, g, b, a = np.moveaxis(logo, 2, 0)
green = (r < 45) & (g - r > 18) & (g > b)
# What is painted: not the board's green, nor the ink round everything.
painted = (a > 200) & (np.maximum(r, np.maximum(g, b)) > 60) & ~green
pieces, count = ndimage.label(painted)
places, sizes = ndimage.find_objects(pieces), ndimage.sum(painted, pieces, range(1, count + 1))


def cut(name, box, outline, drop=0, black=None):
    """Everything painted that lies wholly inside a box of the logo, with a line of ink round it. drop makes the ink thicker underneath.
    black is a box round something as dark as the ink, to be kept too."""
    x0, y0, x1, y1 = (v * K for v in box)
    inside = [i for i, (y, x) in enumerate(places, 1) if sizes[i - 1] > 30 * K * K and x.start >= x0 and x.stop <= x1 and y.start >= y0 and y.stop <= y1]
    shape = np.isin(pieces, inside)
    away = ndimage.distance_transform_edt(~shape)
    solid = ndimage.binary_closing(shape, iterations=6 * K) | (away < outline * K)
    if black:
        x0, y0, x1, y1 = (v * K for v in black)
        solid[y0:y1, x0:x1] |= ~ndimage.binary_dilation(green, iterations=K)[y0:y1, x0:x1]
    holes, n = ndimage.label(~solid)
    for i, board in enumerate(ndimage.mean(green, holes, range(1, n + 1)), 1):
        if i != holes[0, 0] and board < 0.2:  # an eye, a nose or a ball, and not the board behind them
            solid |= holes == i
    for down in range(drop * K):
        solid |= np.roll(solid, 1, 0)
    # The logo's own pixels up to the middle of the outline, then plain ink, so that none of the green comes with them.
    keep = np.clip(outline * K * 0.4 - away, 0, 1)[..., None]
    enclosed = ndimage.binary_erosion(solid, iterations=round(outline * K * 0.9))[..., None] & ~(g - r > 8)[..., None]
    colour = np.where(enclosed, logo[..., :3], logo[..., :3] * keep + np.array(INK) * (1 - keep))
    alpha = ndimage.gaussian_filter(solid.astype(float), 0.8 * K / 2)[..., None] * 255
    picture = Image.fromarray(np.dstack([colour, alpha]).clip(0, 255).astype(np.uint8), 'RGBA')
    picture = picture.crop(picture.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox())
    picture.save(ROOT / f'resources/images/pub-sign-{name}.webp', quality=92, method=6)
    print(name, picture.size)


cut('characters', (225, 70, 975, 540), 7, black=(360, 385, 500, 490))  # the ball on his collar
cut('the', (55, 560, 305, 710), 4, 3)
cut('name', (305, 560, 1150, 710), 4, 3)
