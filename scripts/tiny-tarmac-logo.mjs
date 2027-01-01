// Tiny Tarmac's logo, from ../games/tiny/tiny-tarmac/src/ui/logo.ts, without the truck, the lamppost and the tagline, as an SVG. It needs Barlow's black italic.
import { resolve } from 'node:path'

const { LOGO } = await import(resolve(import.meta.dirname, '../../games/tiny/tiny-tarmac/src/ui/logo.ts'))
export const lettering = LOGO
  .replace(/<g transform="translate\(560 27\)">.*?<\/g><path d="M868 196.*?\/>/s, '') // the white edges round the truck and the lamppost
  .replace(/<g transform="translate\(562 26\)">.*(?=<\/g><\/svg>)/s, '') // the truck, the lamppost and the tagline

/** With the Odd Jobs' yellow plate under it, and a word or two on that, `wide` out of the plate's 610. */
export const plated = (words, wide) => lettering
  .replace('viewBox="0 -20 1000 540"', 'viewBox="0 -20 1000 620"')
  .replace('<path d="M78 66', '<path d="M196 414h610l-14 102H182z"/>$&') // its white edge
  .replace('</g></svg>', `<path fill="#ffbe3d" stroke="#26272d" stroke-width="10" stroke-linejoin="round" d="M196 416h610l-14 100H182z"/><text x="494" y="497" text-anchor="middle" font-family="Barlow, sans-serif" font-weight="900" font-style="italic" font-size="90" fill="#26272d" textLength="${wide}" lengthAdjust="spacingAndGlyphs">${words}</text>$&`)
