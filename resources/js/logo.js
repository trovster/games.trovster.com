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

const logo = document.querySelector('.games-header__logo')
let current

// Never the same colour twice in a row, which would look as if nothing had been picked.
const pick = () => {
  const others = colours.filter(colour => colour !== current)

  current = others[Math.floor(Math.random() * others.length)]
  logo.style.setProperty('--logo-background', current[0])
  logo.style.setProperty('--logo-text', current[1])
}

logo.addEventListener('pointerenter', pick)
logo.addEventListener('focus', () => logo.matches(':focus-visible') && pick())
