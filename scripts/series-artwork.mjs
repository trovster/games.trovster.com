// Draws the picture at the top of each series page: node scripts/series-artwork.mjs [paper-craft | dog-and-duffer | sewniverse | tiny-tarmac …]
// Needs the games beside this folder, in ../games, with their packages installed, Playwright's headless Chromium, ImageMagick, and
// npm i --no-save playwright-core
// Each scene in scripts/series-artwork/ is built from the code of the games in its series, all in one page, so they share one copy of three.js.
// It's saved as source/img/<series>/artwork.webp, 2400 × 1200, with 1200 and 600 pixel wide copies, like the games' own, and with the logo on it for sharing, as og-image.jpg.
// A scene's `pieces` are pictures for the page below, each drawn on its own and see-through: source/img/<series>/<piece>.webp.
// Add --draft=<file.png> to look at one of them at half the size, without saving it.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..'), games = resolve(root, '../games')
const args = process.argv.slice(2), draft = args.find(arg => arg.startsWith('--draft='))?.slice(8), only = args.filter(arg => !arg.startsWith('--'))
const series = readdirSync(join(import.meta.dirname, 'series-artwork')).map(file => file.replace('.js', '')).filter(name => !only.length || only.includes(name))
const work = mkdtempSync(join(tmpdir(), 'series-artwork-')), picture = join(work, 'picture.png')
const cache = join(homedir(), 'Library/Caches/ms-playwright')
const shell = readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)

const server = await createServer({
  configFile: false, root: games, publicDir: false, cacheDir: join(work, 'vite'), logLevel: 'error',
  resolve: { alias: [{ find: /^three\/addons/, replacement: join(games, 'whoosh/node_modules/three/examples/jsm') }, { find: /^three$/, replacement: join(games, 'whoosh/node_modules/three/build/three.module.js') }] },
  optimizeDeps: { noDiscovery: true },
  server: { host: '127.0.0.1', port: 5270, hmr: false, watch: null, fs: { allow: [games, root] } }
})
const browser = await chromium.launch({ executablePath: join(cache, shell, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })

try {
  await server.listen()
  const url = server.resolvedUrls.local[0]
  /** Draws one picture, a scene or one of its pieces, on a page of its own. */
  const draw = async (name, piece) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: draft ? 1 : 2 })
    page.on('pageerror', error => console.error(name, error.message))
    page.on('console', message => message.type() === 'error' && console.error(name, message.text()))
    await page.route(`${url}empty`, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><style>body { margin: 0; overflow: hidden }</style><body></body>' }))
    // The games ask for their fabrics and pictures from the top of their own site.
    await page.route(`${url}assets/**`, route => {
      const { pathname } = new URL(route.request().url())
      const file = readdirSync(games).flatMap(game => game === 'tiny' ? readdirSync(join(games, game)).map(tiny => join(game, tiny)) : game).map(game => join(games, game, 'public', pathname)).find(existsSync)
      return file ? route.fulfill({ path: file }) : route.abort()
    })
    await page.goto(`${url}empty`)
    const pieces = await page.evaluate(async ([scene, piece]) => {
      const { default: draw, pieces = {} } = await import(scene)
      await (piece ? pieces[piece] : draw)()
      return Object.keys(pieces)
    }, [`/@fs${import.meta.dirname}/series-artwork/${name}.js`, piece])
    await page.screenshot({ path: picture, omitBackground: true, ...piece && { clip: await page.locator('canvas').boundingBox() } })
    await page.close()
    return pieces
  }

  for (const name of series) {
    const pieces = await draw(name)
    if (draft) { copyFileSync(picture, draft); continue }
    for (const [size, quality, suffix] of [[2400, 72, ''], [1200, 80, '-1200'], [600, 80, '-600']]) {
      execFileSync('magick', [picture, '-resize', `${size}x`, '-quality', String(quality), join(root, `source/img/${name}/artwork${suffix}.webp`)])
    }
    const logo = ['logo', 'lettering'].map(file => join(root, `source/img/${name}/${file}.webp`)).find(existsSync)
    execFileSync('magick', [
      picture, '-resize', 'x630', '-gravity', 'center', '-crop', '1200x630+0+0', '+repage',
      '(', logo, '-resize', '560x370', '(', '+clone', '-background', 'black', '-shadow', '55x14+0+14', ')', '+swap', '-background', 'none', '-layers', 'merge', '+repage', ')',
      '-composite', '-quality', '86', '-strip', join(root, `source/img/${name}/og-image.jpg`)
    ])
    for (const piece of pieces) {
      await draw(name, piece)
      execFileSync('magick', [picture, '-resize', 'x800', '-quality', '82', '-define', 'webp:alpha-quality=85', join(root, `source/img/${name}/${piece}.webp`)])
    }
    console.log([name, ...pieces].join(', '))
  }
} finally {
  await browser.close()
  await server.close()
  rmSync(work, { recursive: true, force: true })
}
