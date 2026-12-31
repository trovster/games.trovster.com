// Draws the Tiny Tarmac series logo, and the one for its prints: node scripts/tiny-tarmac-lettering.mjs
// It is Tiny Tarmac's logo, from ../games/tiny-tarmac/src/ui/logo.ts, without the truck, the lamppost and the tagline.
// The prints have the Odd Jobs' yellow plate under it, and one without the white edge, for the paper of their share image.
// Needs Playwright's headless Chromium, ImageMagick, and npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const game = resolve(root, '../games/tiny-tarmac')
const { LOGO } = await import(join(game, 'src/ui/logo.ts'))
const lettering = LOGO
  .replace(/<g transform="translate\(560 27\)">.*?<\/g><path d="M868 196.*?\/>/s, '') // the white edges round the truck and the lamppost
  .replace(/<g transform="translate\(562 26\)">.*(?=<\/g><\/svg>)/s, '') // the truck, the lamppost and the tagline
const plate = '<path fill="#ffbe3d" stroke="#26272d" stroke-width="10" stroke-linejoin="round" d="M196 416h610l-14 100H182z"/><text x="494" y="497" text-anchor="middle" font-family="Barlow, sans-serif" font-weight="900" font-style="italic" font-size="90" fill="#26272d" textLength="330" lengthAdjust="spacingAndGlyphs">PRINTS</text>'
const prints = lettering
  .replace('viewBox="0 -20 1000 540"', 'viewBox="0 -20 1000 620"')
  .replace('<path d="M78 66', '<path d="M196 414h610l-14 102H182z"/>$&') // its white edge
  .replace('</g></svg>', `${plate}$&`)
const LOGOS = {
  'source/img/tiny-tarmac/lettering.webp': lettering,
  'source/img/tiny-tarmac/prints/logo.webp': prints,
  'resources/images/prints-logo.webp': prints.replace(/<g fill="#fff" stroke="#fff".*?<\/g>/s, ''),
}
const font = readFileSync(join(game, 'node_modules/@fontsource/barlow/files/barlow-latin-900-italic.woff2')).toString('base64')
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell') })
const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } })
for (const [file, svg] of Object.entries(LOGOS)) {
  await page.setContent(`<style>@font-face{font-family:Barlow;font-weight:900;font-style:italic;src:url(data:font/woff2;base64,${font})}body{margin:0}svg{display:block;width:1800px}</style>${svg}`)
  await page.evaluate(() => document.fonts.ready)
  const png = await page.screenshot({ omitBackground: true })
  execFileSync('magick', ['-', '-trim', '+repage', '-resize', '1100x', '-quality', '90', '-define', 'webp:alpha-quality=90', join(root, file)], { input: png })
}
await browser.close()
