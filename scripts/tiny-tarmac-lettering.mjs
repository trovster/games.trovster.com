// Draws the lettering for the Tiny Tarmac button: node scripts/tiny-tarmac-lettering.mjs
// It is Tiny Tarmac's logo, from ../games/tiny-tarmac/src/ui/logo.ts, without the truck, its boxes and the tagline.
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
  .replace(/<g transform="translate\(560 27\)">.*?<\/g>/s, '') // the white edge round the truck
  .replace(/<g transform="translate\(562 26\)">.*?<\/g>\s*(?=<g transform="translate\(872)/s, '') // the truck
  .replace(/<text x="500" y="488".*?<\/text>/s, '') // the tagline
const font = readFileSync(join(game, 'node_modules/@fontsource/barlow/files/barlow-latin-900-italic.woff2')).toString('base64')
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell') })
const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } })
await page.setContent(`<style>@font-face{font-family:Barlow;font-weight:900;font-style:italic;src:url(data:font/woff2;base64,${font})}body{margin:0}svg{display:block;width:1800px}</style>${lettering}`)
await page.evaluate(() => document.fonts.ready)
const png = await page.screenshot({ omitBackground: true })
await browser.close()
execFileSync('magick', ['-', '-trim', '+repage', '-resize', '1100x', '-quality', '90', '-define', 'webp:alpha-quality=90', join(root, 'source/img/tiny-tarmac/lettering.webp')], { input: png })
