import { listen } from './leave.js'

// Thimble lights his engine, shakes, and is off, curving away over the top right corner of the screen.
const blast = (button, picture) => {
  const { left, bottom, width, height } = picture.getBoundingClientRect()
  const across = document.documentElement.clientWidth - left + height * 0.5 // on his side by then
  const up = bottom + height * 0.25
  const timing = { delay: 500, duration: 700 + Math.hypot(across, up) * 0.5 }
  const steps = Array.from({ length: 25 }, (_, i) => i / 24)

  button.classList.add('felt-rocket--flying')
  picture.animate({ translate: ['0', `${width * 0.012}px ${height * 0.01}px`, `${width * -0.012}px 0`, '0'] }, { duration: 100, iterations: 5 })
  picture.animate({ rotate: steps.map(t => `${Math.atan2(3 * across * t ** 2, 2 * up * t || 1)}rad`) }, timing) // nose first, along the curve
  const flight = button.animate({ translate: steps.map(t => `${across * t ** 3}px ${-up * t ** 2}px`) }, timing)
  flight.finished.then(() => button.classList.remove('felt-rocket--flying'))
  return flight
}

listen(document.querySelector('.felt-rocket'), blast)
