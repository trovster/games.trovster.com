import jigsaw from '@tighten/jigsaw-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative, so the CSS finds its images when the site is in a sub-folder too.
  base: '',
  // Not Vite's 5173: the games use it on every address, and macOS lets this site share it instead of moving on.
  server: { port: 5300 },
  plugins: [
    jigsaw({
      input: [
        'resources/css/games.css',
        'resources/js/characters.js',
        'resources/js/favicon.js',
        'resources/js/filter.js',
        'resources/js/newspapers.js',
        'resources/js/paper-craft.js',
        'resources/js/screenshots.js',
        'resources/js/tiles.js'
      ],
      refresh: {
        files: ['config*.php', 'bootstrap.php', 'source/**/*.{md,php}', 'resources/views/**', 'resources/icons/**', 'src/**']
      }
    })
  ]
})
