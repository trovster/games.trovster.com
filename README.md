# games.trovster.com

AI-built games, playable in the browser. A static site built with [Jigsaw](https://jigsaw.tighten.com) and deployed to GitHub Pages.

## Requirements

- PHP 8.5 with GD
- Node, the version in `.nvmrc`

## Development

```sh
composer install
npm install
npm run dev     # Vite with live reload; Jigsaw rebuilds build_local/
npm run build   # Vite, then `jigsaw build production` into build_production/
```

Locally, Flock serves `build_local/` at https://games.trovster.test (`flock root build_local`, a PHP site). `.env` needs `APP_URL=https://games.trovster.test`: it is the local base URL, so share images and canonical links are full URLs, and `npm run dev` serves assets over Flock's certificate. Without `npm run dev`, run `vendor/bin/jigsaw build` after `npm run build`.

## Layout

| Folder | Holds |
| --- | --- |
| `source/` | The pages, images and favicons that are published. `source/_games/` keeps its underscore: Jigsaw reads a collection from `source/_{name}` and never publishes an underscored folder. |
| `resources/views/` | Blade layouts and component views. |
| `resources/{css,js,fonts,icons}/` | Built by Vite, or read at build time. |
| `src/` | PHP: class-based components in `src/View/Components/` (`Icon.php` is `<x-icon>`, registered in `bootstrap.php`), helpers in `src/Support/`, and the share-image listener. |

## Content

Each game is a Markdown file in `source/_games/`, its images in `source/img/games/{game}/`. Set `enabled: true` to publish it; `order` sets its place on the home page. `colours` takes hex values only. `logoScale` (default 1) draws a wide, single-line logo larger, or a tall badge smaller (e.g. 0.8). `logoPosition: top-left` moves the logo there from the centre, for artwork with its subject in the middle.

The artwork is 2400 × 1200, with 600 and 1200 pixel wide copies beside it for the srcset on the home page cards and the game page hero (`artwork-600.webp`, `artwork-1200.webp`): `magick artwork.webp -resize 600x -quality 80 artwork-600.webp`.

The home page's share image, `og-image.webp`, is drawn at build time by `src/Listeners/GenerateOgImage.php` from the first two games.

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
