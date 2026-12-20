import jigsaw from '@tighten/jigsaw-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    jigsaw({
      input: [
        'source/_assets/css/games.css',
        'source/_assets/js/favicon.js',
        'source/_assets/js/screenshots.js'
      ],
      refresh: true
    })
  ]
})
