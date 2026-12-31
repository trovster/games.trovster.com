# games.trovster.com

AI-built games, playable in the browser. A static site built with [Jigsaw](https://jigsaw.tighten.com) and deployed to GitHub Pages.

## Requirements

- PHP 8.5 with GD
- Node, the version in `.nvmrc`

## Development

```sh
composer install
npm install
flock type node
```

Set `APP_URL=https://games.trovster.test` in `.env` to use absolute URLs for share images and canonical links. Open https://games.trovster.test and Flock starts Vite on demand. Vite builds the Jigsaw pages into `build_local/`, serves their assets through the same URL, and reloads when the source changes.

Run `npm run build` to compile the production assets and generate the static site in `build_production/`.

## Layout

| Folder | Holds |
| --- | --- |
| `source/` | The pages, images and favicons that are published. `source/_games/` keeps its underscore: Jigsaw reads a collection from `source/_{name}` and never publishes an underscored folder. |
| `resources/views/` | Blade layouts and component views. |
| `resources/{css,js,fonts,icons,images}/` | Built by Vite, or read at build time. |
| `scripts/` | `characters.mjs`, which takes the Sewniverse's characters out of their games, `truck.mjs` and `tiny-tarmac-lettering.mjs`, which take Tiny Tarmac's truck and lettering out of its game, `flat-out.mjs`, which takes the cars and tracks out of the Flat Out games, and the stages, strips and arenas out of the ones that are Off the Circuit, and the tracks out of Two Wheels, `pub-sign-pieces.py` and `pub-sign.mjs`, which draw the Dog & Duffer's sign, `worlds.mjs`, which takes a picture of the world in each of Tiny Tarmac’s originals and odd jobs, of the Tiny Tides' islands and courses, and of Tiny Turbulence's county, `paper-craft-logo.py` and `sewniverse-logo.py`, which draw those logos, `vehicles.mjs`, which takes the vehicles out of the games where you choose one, `parcels.mjs`, which takes the parcels out of Night Sort, `boats-and-plane.mjs`, which takes the boats out of the Tiny Tides and the plane out of Tiny Turbulence, `series-artwork.mjs`, which draws the picture at the top of each series page, `prints.py`, which makes Tiny Tarmac's 3D prints and their drawings, `prints-og.mjs`, which draws their share image, and `press-kit.mjs`, which draws Tiny Tarmac's press kit. |
| `src/` | PHP: class-based components in `src/View/Components/` (`Icon.php` is `<x-icon>`, registered in `bootstrap.php`), helpers in `src/Support/`, and the share-image listener. |

## Content

Each game is a Markdown file in `source/_games/`, its images in `source/img/games/{game}/`. Set `enabled: true` to publish it; `order` sets its place on the home page, and `categories` the filters it appears under there, e.g. `[Driving, Racing]`: reuse them, or a new name (without a comma) adds a filter. `paperCraft: true` moves the game from the main list to the Paper Craft landing page, `tinyTarmac: true` to the Tiny Tarmac landing page, `tinyTarmacArcade: true` to Tiny Tarmac’s Arcade section, `tinyTarmacFlatOut: true` to Tiny Tarmac’s Flat Out games, `tinyTarmacOffCircuit: true` to the ones that aren’t on a circuit, which have their own heading in the same part of the page, `tinyTarmacTwoWheels: true` to the motorbikes of Two Wheels, `tinyTarmacOriginal: true` (with `tinyTarmac: true`) to its originals, `tinyTide: true` (with `tinyTarmac: true`) to its Tiny Tide section, `tinyTurbulence: true` (with `tinyTarmac: true`) to its Tiny Turbulence section, `dogAndDuffer: true` to the Dog & Duffer landing page, and `sewniverse: true` to the Sewniverse landing page. The homepage filters apply only to standalone games. `colours` takes six-digit hex values only, with `background` darker than `accent`: the QR code uses both. An optional `border` colours the card's border on the home page, for artwork that blends into `background`. `logoScale` (default 1) draws a wide, single-line logo larger, or a tall badge smaller (e.g. 0.8). `logoPosition` moves the logo from the centre, for artwork with its subject in the way: `left` (halfway down) or `top-left`.

Each series has its own landing page at `/paper-craft/`, `/tiny-tarmac/`, `/dog-and-duffer/` or `/sewniverse/`. Its game pages live beneath it: for example `/paper-craft/whoosh/` and `/tiny-tarmac/airport/`. The original Tiny Tarmac games use `/tiny-tarmac/1/`, `/tiny-tarmac/2/` and `/tiny-tarmac/3/`; the series prefix is omitted from the other Tiny Tarmac game slugs. The Tiny Tide games and Tiny Turbulence are on that page too, but keep their own addresses: `/tiny-tide/`, `/tiny-tide-2/`, `/tiny-tide-3/` and `/tiny-turbulence/`. The homepage has a box for each series above the rest of the games, with its logo and a link; the games themselves appear on their landing pages. Old game-page addresses redirect to their new locations, except `/tiny-tarmac/`, which is now the series landing page.

The artwork is 2400 × 1200, with 600 and 1200 pixel wide copies beside it for the srcset on the home page cards and the game page hero (`artwork-600.webp`, `artwork-1200.webp`): `magick artwork.webp -resize 600x -quality 80 artwork-600.webp`.

The Tiny racing games have the dots from their title screens down the left of their artwork, in the same colour. `scripts/dots.mjs` adds them to the `brand/artwork.webp` in each game's folder, and makes all three sizes, so run it instead of copying a new one over (`playwright-core` is installed without saving, and the games' folders are beside this one):

```sh
node scripts/dots.mjs tiny-tarmac-kerb-appeal   # without a name, all of them
```

The home page's share image, `og-image.webp`, is drawn at build time by `src/Listeners/GenerateOgImage.php`. It shows no particular game, so new ones don't date it. Its tiles, `resources/images/tiles.svg`, are also the pattern at the top and bottom of the home page, where they repeat every eight across and two down. After editing them, export `og-tiles.svg`, which tilts and crops them, over `og-tiles.webp` at 700 × 630 on a transparent background, from a browser: ImageMagick tilts them the wrong way.

`docs/series-logos.md` says where each series logo comes from, and how to draw it again.

### The top of a series page

The picture behind each series' logo is `source/img/{series}/artwork.webp`, in the same sizes as the games' artwork, and it fades into the page the same way. The page's share image, `og-image.jpg`, is the same picture with the logo on it, so draw it again after changing a logo too. Each is one scene, in `scripts/series-artwork/{series}.js`, made by the code of the games in that series: a classroom with something from every Paper Craft game in it, the shelf in the pub, with the duck from its sign in a frame, Rocket Hop's Earth with the other Sewniverse characters, and Tiny Tarmac's town with a bit of most of its kinds of game. The middle is left clear for the logo, and phones only show the middle half. After changing a scene, or something in a game that's in one (`playwright-core` is installed without saving, and the games' folders are beside this one):

```sh
node scripts/series-artwork.mjs sewniverse   # without a name, all four
node scripts/series-artwork.mjs sewniverse --draft=/tmp/look.png   # to look first, without saving it
```

The Sewniverse's also draws Thimble, on the ground and with his engine lit (`rocket.webp` and `rocket-flying.webp`), for the button beside the introduction. `resources/js/sewniverse.js` sends him off over the top right corner. `resources/js/leave.js` brings him back, and Paper Craft's toys too.

### Paper Craft's paper toys

The ball, the plane, the lantern and the boat beside Paper Craft's introduction, or below it when there's no room, are pictures in `source/img/paper-craft/`, drawn by the games' own code: `BallView` from Crumple Zone, crumpled from lined paper, a red Dart from Whoosh's `PlaneView`, an orange Barrel, lit, from Lantern's `LanternView` (its glow is CSS), and a blue Classic from Drift's `BoatView`, without its reflection. Each leaves the page its own way (`resources/js/paper-craft.js`). The ball is lit from where you look, so that turning the picture looks the same as rolling the ball.

The newspapers are always visible below the Paper Craft games. Each game's newspaper has a 1050 × 1485 `newspaper.webp` for reading and a 600-pixel-wide `newspaper-600.webp` for the responsive thumbnails. Create the smaller copy from the original with `cwebp -q 75 -m 6 -resize 600 0 newspaper.webp -o newspaper-600.webp`.

### Tiny Tarmac's dividers

The truck is before the Originals, Night Sort's conveyor belt is before the Arcade, the race track is before Flat Out, the boats are before Tiny Tide, and the plane is before Tiny Turbulence. The truck comes from `source/models/truck.glb`, the parcels on the belt from `source/models/parcels.glb`, the boats from `source/models/boats.glb` (the red boat from Tiny Tide and the tug from Tiny Tide 3), and the plane from `source/models/plane.glb`. The sea and its sand are `resources/images/water.svg`, and the plane's strip is drawn to the game's measurements. `resources/js/truck.js` draws them once they are nearly in view, and animates them when clicked. The series logo, `source/img/tiny-tarmac/lettering.webp`, is the game's logo without its truck, lamppost and tagline. The prints' logo and the press kit's are the same with a yellow plate, and `resources/images/prints-logo.webp` is that without its white edge, for light backgrounds. All of them come from the games, so after changing the truck, the logo, the parcels, the boats or the plane (`playwright-core` is installed without saving, and the games' folders are beside this one):

```sh
node scripts/truck.mjs
node scripts/parcels.mjs
node scripts/boats-and-plane.mjs
node scripts/tiny-tarmac-lettering.mjs
```

### Big Red

The truck beside Tiny Tarmac's introduction, or below it on phones, turns left and right when it's dragged. It goes once round the first time it comes into view, to show that it can, unless somebody has turned it by then (`data-spin`). It works the same way as the Sewniverse's characters below, with the same scripts, and its model is the dividers' `source/models/truck.glb`. After changing the truck, take its picture again:

```sh
node scripts/characters.mjs pictures https://games.trovster.test/tiny-tarmac/
```

### Flat Out's cars and tracks

On the race track before the Flat Out games, the truck waits behind a car from each of them, in the games' order; it stays away from narrow screens. The cars come from `source/models/flat-out.glb`. The pictures of the tracks on those games' pages, listed under `tracks` in their Markdown files, are of the tracks themselves, built by each game's own code. The script writes each track's `outline` there too, so that only the track itself answers to the mouse. Each picture is 1600 pixels wide, with 400, 800 and 1200 pixel copies beside it (`track-high-street-400.webp`): the thumbnails use the first two, and the full-screen view uses whichever fits the screen. The games that are Off the Circuit, and Two Wheels, don't have a car on the race track, and `tracksTitle` says what theirs are called: `Stages` for Beyond the Map, `Strips` for Quick Off the Mark, `Arenas` for Crush Hour. After changing a car or a track (`playwright-core` is installed without saving, and the games' folders are beside this one):

```sh
node scripts/flat-out.mjs cars
node scripts/flat-out.mjs tracks loose-ends   # without a name, all of them
```

### Tiny Tarmac's worlds, the Tiny Tides' and the Tiny Turbulences'

The picture under The World on the pages of the originals and the odd jobs, listed under `world` in their Markdown files, is of the game's first mission, built by the game's own code. The script writes its `outline` there too. It's 2400 pixels wide, with 800 and 1200 pixel copies. Escape has three, so they are listed under `tracks`, with `tracksTitle: Worlds`, in the same sizes as the tracks above. Tiny Tide and Tiny Tide 3 have a world each, and the six courses of Tiny Tide 2 and Tiny Turbulence 2 are listed like Escape's worlds, with `tracksTitle: Courses`; the pale band that shows where each course goes isn't in the game. Tiny Turbulence has one too, without the plane, the clouds, the birds or the arrow to the next strip. A game that is already running with `npm run dev` has to be stopped first. After changing a world (with the same setup as the tracks above):

```sh
node scripts/worlds.mjs tiny-tarmac-farm   # without a name, all of them
```

### Tiny Tarmac's 3D prints

`/tiny-tarmac/prints/` has models to download and print. The Tiny Tarmac page links to it, under a shorter copy of Big Red's sheet. `source/tiny-tarmac/prints.blade.php` has the words, and `scripts/prints.py` makes everything else: the models in `source/models/prints/`, the line drawings in `source/img/tiny-tarmac/prints/`, and the three measured views in `resources/images/prints/`. `kits.json` lists what's in each kit, where each part goes, and how far it moves when the kit comes apart in `resources/js/prints.js`. The script stops if a part can't be printed or doesn't fit with the others. Big Red comes from the game's `print/big-red` folder beside this one, and the script also makes `Big-Red-A1-AMS-Kit.3mf`, which is its kit with the paint and filaments of the four-colour truck. The same colours are in `kits.json`, as `paint`, for the page. After changing a model:

```bash
uv run scripts/prints.py cottage town   # without a name, all of them
```

The page's printing times and weights are from slicing every part in Bambu Studio, for an A1 with 0.16 mm layers, three walls and 12% infill, so they need changing by hand. `FIT`, near the top of the script, is the gap between parts that go together.

The page's share image is `resources/images/prints-og.html`, and says how many drawings there are. After changing it, Big Red's drawing or the logo (`playwright-core` is installed without saving):

```sh
node scripts/prints-og.mjs
```

### Tiny Tarmac's press kit

`/tiny-tarmac/press-kit/` has logos, artwork, wallpapers and films to download, and the bottom of the Tiny Tarmac page links to it. The words are in `source/tiny-tarmac/press-kit.blade.php`, the downloads in `source/press-kit/tiny-tarmac/`, and the page's smaller copies of them in `source/img/tiny-tarmac/press-kit/`. `src/Listeners/GeneratePressKit.php` puts everything but the films in one zip at build time.

`scripts/press-kit.mjs` draws all of the pictures, in scenes made by the games' own code, and the page's share image. The logos are the games' own, and the SVGs have their lettering turned into shapes. After changing a logo, the truck or a scene (`playwright-core` is installed without saving, `uv` and ImageMagick are needed too, and the games' folders are beside this one):

```bash
node scripts/press-kit.mjs night-shift logos   # without a name, all of them
node scripts/press-kit.mjs night-shift --draft=/tmp/look   # to look first, small, without saving it
```

The films aren't made here. They were exported from `brag-output/`, which isn't in the repository. The one of the series is also the trailer at the top of the Tiny Tarmac page. They play in `resources/views/partials/film.blade.php`, with controls from `resources/js/film.js`.

### The Dog & Duffer's sign

The pub's sign is drawn in `resources/images/pub-sign.html`. The dog, the duffer and the name on it are cut out of the series logo by `pub-sign-pieces.py`, so run that first if the logo changes. The board and the bracket are separate pictures in `source/img/dog-and-duffer/`, so that the board swings when it's clicked (`resources/js/dog-and-duffer.js`). After editing the drawing (`playwright-core` is installed without saving, and Puck Around's folder, which has the font, is beside this one):

```sh
uv run scripts/pub-sign-pieces.py
node scripts/pub-sign.mjs
```

### The Sewniverse's characters

The Sewniverse landing page shows them below its games, as models you can spin. `resources/views/partials/characters.blade.php` lists them, with Spool and the Runaway Stitch commented out. Each is a picture from `source/img/characters/` until it's nearly in view: then `resources/js/characters.js` loads three.js, the character's model from `source/models/` and the fabrics it's made of from `source/img/fabrics/`. The planets have no model: they are spheres, dressed in the fabrics of the same name. Without JavaScript or WebGL, the pictures stay.

All of those files come from the games themselves, by `scripts/characters.mjs`. Its first lines say what it needs. After changing a character in a game:

```sh
node scripts/characters.mjs patch   # its model; without a name, all of them
node scripts/characters.mjs pictures https://games.trovster.test
```

### The games' vehicles

A game with a choice of vehicles shows them on its page, above its tracks or its world. They are listed under `vehicles` in its Markdown file: `id`, `name`, an `alt` that finishes "Nipper, …, in a round pool.", and a `line` that ends with a full stop, which can be left out. `vehiclesTitle` says what they're called, such as `Bikes`. They turn the same way as the Sewniverse's characters, with the same scripts.

`vehiclesStand` says what they're on, from `resources/js/stands.js`. A new one needs its words for the `alt` in `resources/views/layouts/game.blade.php` too, unless it's a turntable:

| Stand | Game |
| --- | --- |
| `turntable`, without a `vehiclesStand` | Tiny Tarmac: grey, with a striped edge |
| `pool` | Tiny Tide 2: the boat turns, and the water doesn't |
| `runway` | Tiny Turbulence 2: its mown strip |
| `deck` | Tailhook: a piece of the carrier |
| `road` | Rough Draft: drawn in ink |
| `podium` | Hairpin Heroes: the one in its garage, lit in each vehicle's `colour` |
| `disc` | Turbo Poly Rally: plain |

The models are the games' own, by `scripts/vehicles.mjs`. Its first lines say what it needs, and `GAMES` says how each game makes its vehicles, so a new game needs a few lines there. After changing a vehicle in a game:

```sh
node scripts/vehicles.mjs models tiny-tide-2 nipper   # without names, all of them
node scripts/vehicles.mjs pictures https://games.trovster.test tiny-tide-2
```

## Icons

Hugeicons is the only icon set and needs no prefix: `<x-icon name="arrow-left-02" />`. Only the icons in use are kept, in `resources/icons/`. Copy new ones from trovster.com's `storage/app/hugeicons/`; a missing icon fails the build.

## Checks

```sh
npm run build    # the tests read a build, so build first
composer test    # PHPUnit
composer lint    # Duster (`composer fix` to fix)
composer rector  # Rector, dry run
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: the checks, then a deploy to GitHub Pages. Enable Pages, with "GitHub Actions" as the source, before the first push: the workflow asks Pages for the site's URL and builds every link from it.

Without a custom domain the site is served from a sub-folder, https://trovster.github.io/games.trovster.com/. Add `games.trovster.com` as the custom domain, point its DNS at GitHub, then re-run the workflow: links follow the new URL, and GitHub redirects the sub-folder to the domain. Locally, and for tests, the base URL comes from `config.php` and `config.testing.php`.
