import jigsaw from '@tighten/jigsaw-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  // Not Vite's 5173: the games use it on every address, and macOS lets this site share it instead of moving on.
  server: { port: 5300 },
  plugins: [
    jigsaw({
      input: [
        'resources/css/games.css',
        'resources/js/favicon.js',
        'resources/js/filter.js',
        'resources/js/screenshots.js'
      ],
      refresh: {
        files: ['config*.php', 'bootstrap.php', 'source/**/*.{md,php}', 'resources/views/**', 'resources/icons/**', 'src/**']
      }
    })
  ]
})
