import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

export default function jigsawDev() {
  let pendingBuild

  async function build(root) {
    try {
      await run('php', ['vendor/bin/jigsaw', 'build', 'local'], {
        cwd: root,
        env: { ...process.env, JIGSAW_VITE_DEV: '1' }
      })
    } catch (error) {
      throw new Error([error.message, error.stdout].filter(Boolean).join('\n'), { cause: error })
    }
  }

  return {
    name: 'jigsaw-dev',

    async configResolved({ root }) {
      // Populate Vite's public directory before it starts accepting requests.
      pendingBuild = build(root)
      await pendingBuild
    },

    configureServer(server) {
      return () => server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next()

        const { pathname } = new URL(req.url, 'http://localhost')
        const page = extname(pathname) ? pathname : `${pathname.replace(/\/$/, '')}/index.html`
        if (!page.endsWith('.html')) return next()

        try {
          const html = await readFile(join(server.config.publicDir, page))
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(req.method === 'GET' ? html : undefined)
        } catch (error) {
          next(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? undefined : error)
        }
      })
    },

    async hotUpdate({ file, server }) {
      if (this.environment.name !== 'client') return

      const path = relative(server.config.root, file)
      if (!/^(?:source\/|resources\/(?:views|icons)\/|src\/|(?:config[^/]*|bootstrap)\.php$)/.test(path)) return

      const rebuild = () => build(server.config.root)
      pendingBuild = pendingBuild.then(rebuild, rebuild)
      await pendingBuild
      this.environment.hot.send({ type: 'full-reload', path: '*' })
      return []
    }
  }
}
