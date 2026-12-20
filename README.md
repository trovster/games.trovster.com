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

Locally, Flock serves `build_local/` at https://games.trovster.test (`flock root build_local`, a PHP site). `.env` needs `APP_URL=https://games.trovster.test` so `npm run dev` serves assets over Flock's certificate. Without `npm run dev`, run `vendor/bin/jigsaw build` after `npm run build`.

## Content

Each game is a Markdown file in `source/_games/`, its images in `source/img/games/{game}/`. Set `enabled: true` to publish it; `order` sets its place on the home page. `colours` takes hex values only.

The home page's share image, `og-image.webp`, is drawn at build time by `src/Listeners/GenerateOgImage.php` from the first two games.

## Icons

Hugeicons is the only icon set and needs no prefix: `<x-icon name="arrow-left-02" />`. Only the icons in use are kept, in `source/_assets/icons/`. Copy new ones from trovster.com's `storage/app/hugeicons/`; a missing icon fails the build.

## Checks

```sh
npm run build    # the tests read a build, so build first
composer test    # PHPUnit
composer lint    # Duster (`composer fix` to fix)
composer rector  # Rector, dry run
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: the checks, then a deploy to GitHub Pages. In the repository settings, Pages uses "GitHub Actions" as the source and `games.trovster.com` as the custom domain.
