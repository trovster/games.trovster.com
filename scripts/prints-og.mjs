// Draws the share image for Tiny Tarmac's 3D prints: node scripts/prints-og.mjs
// It's resources/images/prints-og.html, saved as source/img/tiny-tarmac/prints/og-image.jpg.
// Needs Playwright's headless Chromium, and npm i --no-save playwright-core
import { chromium } from 'playwright-core'
import { readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--allow-file-access-from-files'] })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(pathToFileURL(join(root, 'resources/images/prints-og.html')).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: join(root, 'source/img/tiny-tarmac/prints/og-image.jpg'), quality: 88 })
await browser.close()
