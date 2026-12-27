// Draws the Dog & Duffer's sign and the lettering for its button: node scripts/pub-sign.mjs
// The sign is resources/images/pub-sign.html, in two pictures the same size, so that the board can swing from the bracket. The font comes from ../games/puck-around.
// Needs Playwright's headless Chromium, ImageMagick, and npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const out = join(root, 'source/img/dog-and-duffer')
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--allow-file-access-from-files'] })
const page = await browser.newPage({ viewport: { width: 1000, height: 1290 } })
mkdirSync(out, { recursive: true })
await page.goto(pathToFileURL(join(root, 'resources/images/pub-sign.html')).href)
await page.evaluate(() => document.fonts.ready)

for (const name of ['bracket', 'board', 'lettering']) {
  // What isn't in this picture is taken out, and not only hidden: hiding everything hides what the painting is clipped to.
  const png = await page.evaluate(name => {
    const [bracket, board] = ['bracket', 'board'].map(id => document.getElementById(id))
    bracket.style.display = name === 'bracket' ? '' : 'none'
    board.style.display = name === 'bracket' ? 'none' : ''
    for (const part of board.children) {
      part.style.display = name === 'lettering' && part.id !== 'name' ? 'none' : ''
    }
  }, name).then(() => page.screenshot({ omitBackground: true }))
  execFileSync('magick', ['-', ...(name === 'lettering' ? ['-trim', '+repage'] : []), '-quality', '88', '-define', 'webp:alpha-quality=90', join(out, `${name}.webp`)], { input: png })
}
await browser.close()
