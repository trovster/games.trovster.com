// The wall of the pub: Board Stupid's wallpaper, panelling and board, and on the shelf, Pot Luck's balls, Nine Lives' pins, Shove It's pucks and Table Manners' players. The dog has his picture on the wall in Board Stupid; here it's the duck's turn, from the pub's sign.
import sign from '../../resources/images/pub-sign.html?raw'

export default async () => {
  document.head.innerHTML += '<base href="/nine-lives/brand/">' // where the drawings find their font and their wood
  /** The pieces that a game's drawings are made from. */
  const pieces = async (game, ...names) => new Function(`${await (await fetch(`/${game}/brand/draw.js`)).text()}\nreturn { ${names.join(', ')} }`)()
  const { DEFS, SVG, cover, FIRE, pin } = await pieces('nine-lives', 'DEFS', 'SVG', 'cover', 'FIRE', 'pin')
  const { dartboard, dart } = await pieces('board-stupid', 'dartboard', 'dart')
  const { ball, black } = await pieces('pot-luck', 'ball', 'black')
  const { puck, RED, BLUE } = await pieces('shove-it', 'puck', 'RED', 'BLUE')
  const { front } = await pieces('table-manners', 'front')

  const SHELF = 830 // where everything stands
  const view = new DOMParser().parseFromString(sign, 'text/html')
  const [sky, clouds, hill, nearer, duck] = [...view.querySelector('[clip-path="url(#view)"]').children].map(part => part.outerHTML)
  const paints = ['sky', 'hill', 'hill2'].map(id => view.getElementById(id).outerHTML).join('')
  const at = (x, y, size, inside) => `<g transform="translate(${x} ${y}) scale(${size})">${inside}</g>`
  const stand = (x, size, wide, inside) => `<ellipse cx="${x + 14}" cy="${SHELF + 4}" rx="${wide}" ry="16" fill="#000" opacity="0.5" filter="url(#blur)"/>${at(x, SHELF, size, inside)}`
  const paper = Array.from({ length: 8 }, (_, j) => Array.from({ length: 18 }, (_, i) => `<path transform="translate(${i * 144 + (j % 2) * 72} ${j * 112 + 20})" d="M0-46C27-24 27 24 0 46-27 24-27-24 0-46ZM0-18v36M-40 0h10M30 0h10"/>`).join('')).join('')
  const shade = x => `<path d="M${x} 0V54" stroke="#17130f" stroke-width="10"/><path d="M${x - 46} 54H${x + 46}L${x + 128} 150Q${x} 176 ${x - 128} 150Z" fill="#0f5b40" stroke="url(#gold)" stroke-width="7" stroke-linejoin="round"/><path d="M${x - 40} 62H${x - 8}L${x - 34} 156Q${x - 82} 154 ${x - 112} 146Z" fill="#fff" opacity="0.16"/><ellipse cx="${x}" cy="156" rx="112" ry="13" fill="#ffe9b0"/>`

  document.body.innerHTML = `<svg viewBox="0 0 2400 1200" style="display:block;width:100vw;height:100vh" xmlns="${SVG}"><defs>${DEFS}${FIRE}${paints}
      <filter id="soft" x="-0.3" y="-0.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="22"/></filter>
      <radialGradient id="light" gradientUnits="userSpaceOnUse" cx="1200" cy="200" r="1500" gradientTransform="translate(0 40) scale(1 0.8)"><stop offset="0" stop-color="#ffd9a0" stop-opacity="0.5"/><stop offset="0.45" stop-color="#ffd9a0" stop-opacity="0.06"/><stop offset="1" stop-color="#12030a" stop-opacity="0.6"/></radialGradient>
    </defs>
    <rect width="2400" height="1200" fill="#6a1826"/><g opacity="0.34" fill="none" stroke="#f0b13c" stroke-width="6">${paper}</g>
    ${cover(`<rect y="${SHELF + 40}" width="2400" height="400"/>`, '#17503b', 'woodV')}<g stroke="#0a2c20" stroke-width="6">${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 104 + 40} ${SHELF + 60}V1200"/>`).join('')}</g>
    <circle cx="414" cy="446" r="296" fill="#000" opacity="0.55" filter="url(#soft)"/>${dartboard(390, 410, 285, { look: [0.8, 0.5] })}
    ${dart(300, 560, -4, 0.8, '#1b5fc4')}${dart(566, 176, 6, 0.8, '#e9a21f')}
    <g transform="translate(2076 290) rotate(-1.5)"><rect x="-160" y="-124" width="344" height="290" rx="6" fill="#000" opacity="0.55" filter="url(#soft)"/>
      <svg x="-136" y="-110" width="272" height="220" viewBox="290 238 400 324">${sky}${clouds}<g transform="translate(0 -110)">${hill}${nearer}</g>${duck}</svg>
      <g fill="none"><rect x="-150" y="-124" width="300" height="248" rx="3" stroke="#5a3a10" stroke-width="40"/><rect x="-150" y="-124" width="300" height="248" rx="3" stroke="url(#gold)" stroke-width="30"/><rect x="-137" y="-111" width="274" height="222" stroke="#5a3a10" stroke-width="4" opacity="0.7"/><path d="M-163 137V-137H163" stroke="#ffe9a6" stroke-width="3" opacity="0.8"/></g></g>
    <rect y="0" width="2400" height="1200" fill="url(#light)"/>
    ${[880, 1200, 1520].map(shade).join('')}
    ${cover(`<rect y="${SHELF}" width="2400" height="46"/>`, '#7a3f1c', 'wood')}<rect y="${SHELF}" width="2400" height="7" fill="#d58b4c" opacity="0.7"/><rect y="${SHELF + 46}" width="2400" height="26" fill="#000" opacity="0.35"/>
    ${ball(294, SHELF - 66, 66, '#f2b51f')}${at(148, SHELF - 78, 1, `<ellipse cx="14" cy="80" rx="80" ry="16" fill="#000" opacity="0.5" filter="url(#blur)"/>${black(0, 0, 78, { look: [0.8, -0.5] })}`)}
    ${puck(434, SHELF - 74, 74, RED, { look: [0.8, -0.2] })}${puck(552, SHELF - 70, 70, BLUE, { look: [-0.8, -0.2] })}${stand(1872, 1.25, 80, pin({ look: [-0.8, 0.2] }))}${stand(2008, 1.4, 90, pin({ look: [-0.5, -0.8] }))}
    ${stand(2148, 1.1, 60, front(BLUE, { look: [0.9, 0] }))}${stand(2278, 1.1, 60, front(RED, { look: [-0.9, 0] }))}
  </svg>`
  await document.fonts.ready
}
