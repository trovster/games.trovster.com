import jigsaw from '@tighten/jigsaw-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    jigsaw({
      input: [
        'resources/css/games.css',
        'resources/js/favicon.js',
        'resources/js/screenshots.js'
      ],
      refresh: {
        files: ['config*.php', 'bootstrap.php', 'source/**/*.{md,php}', 'resources/views/**', 'resources/icons/**', 'src/**']
      }
    })
  ]
})
