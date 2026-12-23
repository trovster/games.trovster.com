// The tiles' colours, each with the colour of the icon on it: see resources/images/tiles.svg.
const colours = [
  ['#0f5f63', '#fffaf0'],
  ['#1d2b57', '#fffaf0'],
  ['#1f7a45', '#fffaf0'],
  ['#5b3fa8', '#fffaf0'],
  ['#56c1f2', '#222'],
  ['#b9d957', '#222'],
  ['#f26a3d', '#222'],
  ['#f4b84e', '#222'],
  ['#f7a8b8', '#222']
]

// Never the same colour twice in a row, which would look as if nothing had been picked.
const paint = element => {
  const others = colours.filter(([background]) => background !== element.style.getPropertyValue('--tile-background'))
  const [background, text] = others[Math.floor(Math.random() * others.length)]

  element.style.setProperty('--tile-background', background)
  element.style.setProperty('--tile-text', text)
  element.dataset.tile = ''
}

const clear = element => delete element.dataset.tile

// Coloured while the pointer is over it, a finger is on it, or the keyboard has reached it. Not by :hover, which touch screens keep after a tap.
document.querySelectorAll('.games-header a, .games__filter label, .games__top, .characters summary, .newspapers summary, .popover__button').forEach(element => {
  element.addEventListener('pointerenter', () => paint(element))
  element.addEventListener('pointerleave', () => element.matches(':focus-visible') || clear(element))
  element.addEventListener('focus', () => element.matches(':focus-visible') && paint(element))
  element.addEventListener('blur', () => clear(element))
})
