# Series logos

The Dog & Duffer's logo, and the drawing that Paper Craft's is cut from, were created with the built-in image generation tool as transparent PNGs, then resized to 1200 pixels wide and converted to WebP. The supplied references were existing artwork in this repository. The Sewniverse's and Tiny Tarmac's are made from their games' own logos.

## Paper Craft

- Asset: `source/img/paper-craft/logo.webp`
- Drawn by `uv run scripts/paper-craft-logo.py`, which takes the letters, the plane, the crane and a paper ball out of `resources/images/paper-craft.webp`, in quieter colours and without its thick outlines, speed lines and scraps, as these are relaxing games. The line of dots is from the games' own logos.
- The prompt below is for `resources/images/paper-craft.webp`.
- Reference: `source/img/games/whoosh/artwork-600.webp`
- Prompt: Use case: logo-brand. Create a transparent-background series logo for a browser game collection. Exact lettering: "PAPER CRAFT". Theme: playful schoolroom paper crafts, paper planes, folds and scrunched paper. Match the warm, simple stylised material and colour palette of the supplied game screenshot. Make lettering dominant and highly legible, wide landscape composition, like a finished game logo, with strong contrasting outline so it reads over game artwork. No extra words, taglines, background scene, frame or watermark.

## The Dog & Duffer

- Asset: `source/img/dog-and-duffer/logo.webp`
- Reference: `source/img/dog-and-duffer/board.webp`
- Prompt: Use case: logo-brand. Create a transparent-background series logo for a British pub games collection. Exact lettering: "THE DOG & DUFFER". Refer to the supplied existing pub sign for brand identity: warm gold lettering, deep green, friendly spaniel and flat-capped old man. A compact illustrated title mark with a traditional pub sign character, legible wide silhouette, bold outlines and a clear title, suitable over artwork. No background scene, no extra words, no tagline, no watermark.

## The Sewniverse

- Asset: `source/img/sewniverse/logo.webp`
- Drawn by `scripts/sewniverse-logo.py` in Blender, with the felt letters, stitches and lamps from Button Fling's logo, so that it matches the games. Button Fling's `docs/artwork.md` says how to make the font file, and its folder is beside this one:

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/sewniverse-logo.py -- /tmp/grandstander-700.ttf 1600
```

## Tiny Tarmac

- Asset: `source/img/tiny-tarmac/lettering.webp`
- Drawn by `node scripts/tiny-tarmac-lettering.mjs`: the first game's logo, without its truck, lamppost and tagline.

Each game's `source/img/games/{game}/logo.webp` is a copy of its own `public/assets/ui/logo.webp`. In the Tiny Tarmacs that has space around it, so it's cropped to a box shared by the whole group, which keeps the lettering in the same place from one to the next. For example, `magick logo.webp -crop 1466x928+12+0 +repage -resize 1200x -quality 92 …`:

| Group | Box |
| --- | --- |
| Originals | `1476x793+16+0` |
| Odd Jobs and Escape! | `1466x928+12+0` |
| Arcade | `1476x945+12+4` |
| Flat Out and Off the Circuit | `1466x862+12+44` |
| Two Wheels | `1466x927+12+10` |

Tiny Tide's and Tiny Turbulence's are already cropped. Tiny Turbulence 2's comes from its `brand/lettering.webp`, without the tagline.
