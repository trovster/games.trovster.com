import jigsaw from '@tighten/jigsaw-vite-plugin'
import { defineConfig, loadEnv } from 'vite'
import jigsawDev from './scripts/jigsaw-dev.mjs'

export default defineConfig(({ command, mode }) => {
  if (command === 'serve') {
    const { APP_URL = 'https://games.trovster.test' } = loadEnv(mode, process.cwd(), 'APP_URL')

    // Flock terminates HTTPS and passes Vite its loopback port on the command line.
    return {
      appType: 'custom',
      publicDir: 'build_local',
      server: {
        host: '127.0.0.1',
        allowedHosts: [new URL(APP_URL).hostname],
        watch: { ignored: ['**/build_local/**/*.html', '**/source/assets/build/**'] }
      },
      plugins: [jigsawDev()]
    }
  }

  return {
    // Relative, so the CSS finds its images when the site is in a sub-folder too.
    base: '',
    plugins: [jigsaw({
      input: [
        'resources/css/games.css',
        'resources/js/truck.js',
        'resources/js/sewniverse.js',
        'resources/js/characters.js',
        'resources/js/dog-and-duffer.js',
        'resources/js/favicon.js',
        'resources/js/film.js',
        'resources/js/filter.js',
        'resources/js/newspapers.js',
        'resources/js/paper-craft.js',
        'resources/js/prints.js',
        'resources/js/screenshots.js',
        'resources/js/series-hero.js',
        'resources/js/tiny-tarmac.js',
        'resources/js/tiles.js'
      ]
    })]
  }
})
