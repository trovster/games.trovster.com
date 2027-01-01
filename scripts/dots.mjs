// Puts the dots from a racing game's title screen down the left of its artwork:
//   node scripts/dots.mjs [game…]    as source/img/games/<game>/artwork.webp, with its smaller copies
// It starts from brand/artwork.webp in the game's folder, which has no dots, and takes their colour from its styles, so it can be run again.
// Needs the games beside this folder, in ../games/tiny, Playwright's headless Chromium, ImageMagick, and npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..'), GAMES = ['tiny-tarmac-kerb-appeal', 'tiny-tarmac-heavy-traffic', 'tiny-tarmac-mud-scramble', 'tiny-tarmac-open-wheels', 'tiny-tarmac-loose-ends', 'tiny-tarmac-silent-running', 'tiny-tarmac-quick-off-the-mark', 'tiny-tarmac-beyond-the-map', 'tiny-tarmac-knee-down', 'tiny-tarmac-big-air', 'tiny-tarmac-full-lock', 'tiny-turbulence-2'] // Tiny Tide 2's artwork was drawn with its dots
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell') })
const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: 2 }) // the dots are the size they are on a title screen 1200 pixels wide

for (const game of process.argv.length > 2 ? process.argv.slice(2) : GAMES) {
  const folder = resolve(root, '../games/tiny', game), css = readFileSync(join(folder, 'src/style.css'), 'utf8')
  const rule = css.match(/^\.title::before \{ (.*) \}$/m)?.[1], colour = rule?.match(/var\((--[\w-]+)\)/)?.[1], value = css.match(new RegExp(`${colour}: *(#[0-9a-f]+)`, 'i'))?.[1]
  if (!value) throw new Error(`${game} has no dots on its title screen`)
  await page.setContent(`<style>:root { ${colour}: ${value} } body { margin: 0; isolation: isolate } img { display: block; width: 1200px; height: 600px } .title::before { ${rule} z-index: 1 }</style><div class="title"><img src="data:image/webp;base64,${readFileSync(join(folder, 'brand/artwork.webp'), 'base64')}"></div>`)
  await page.evaluate(() => document.images[0].decode())
  const input = await page.screenshot(), out = join(root, 'source/img/games', game, 'artwork')
  for (const [width, name] of [[2400, ''], [1200, '-1200'], [600, '-600']]) execFileSync('magick', ['png:-', '-resize', `${width}x`, '-quality', '80', '-strip', `${out}${name}.webp`], { input })
  console.log(game, value)
}
await browser.close()
