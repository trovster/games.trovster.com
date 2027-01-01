// Draws the Tiny Tarmac series logo, and the ones for its prints and its press kit: node scripts/tiny-tarmac-lettering.mjs
// They are in tiny-tarmac-logo.mjs. The prints also have one without the white edge, for the paper of their share image.
// Needs Playwright's headless Chromium, ImageMagick, and npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { lettering, plated } from './tiny-tarmac-logo.mjs'

const root = resolve(import.meta.dirname, '..')
const game = resolve(root, '../games/tiny/tiny-tarmac'), prints = plated('PRINTS', 330)
const LOGOS = {
  'source/img/tiny-tarmac/lettering.webp': lettering,
  'source/img/tiny-tarmac/prints/logo.webp': prints,
  'source/img/tiny-tarmac/press-kit/logo.webp': plated('PRESS KIT', 440),
  'resources/images/prints-logo.webp': prints.replace(/<g fill="#fff" stroke="#fff".*?<\/g>/s, ''),
}
const font = readFileSync(join(game, 'node_modules/@fontsource/barlow/files/barlow-latin-900-italic.woff2')).toString('base64')
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
mkdirSync(join(root, 'source/img/tiny-tarmac/press-kit'), { recursive: true })
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell') })
const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } })
for (const [file, svg] of Object.entries(LOGOS)) {
  await page.setContent(`<style>@font-face{font-family:Barlow;font-weight:900;font-style:italic;src:url(data:font/woff2;base64,${font})}body{margin:0}svg{display:block;width:1800px}</style>${svg}`)
  await page.evaluate(() => document.fonts.ready)
  const png = await page.screenshot({ omitBackground: true })
  execFileSync('magick', ['-', '-trim', '+repage', '-resize', '1100x', '-quality', '90', '-define', 'webp:alpha-quality=90', join(root, file)], { input: png })
}
await browser.close()
