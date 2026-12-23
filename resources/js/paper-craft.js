// The paper ball rolls off the left of the page, the plane and the boat leave by the right, and the lantern by the top. A moment later they're back for another go.
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const roll = (ball, picture) => {
  const { right, width } = picture.getBoundingClientRect()
  const far = right + width * 0.25 // its shadow leaves as well
  const timing = { duration: 600 + far * 1.1, easing: 'cubic-bezier(0.35, 0.1, 0.7, 0.75)' }

  picture.animate({ rotate: ['0rad', `${-far / (width / 2)}rad`] }, timing) // as far round as it has rolled along
  return ball.animate({ translate: ['0', `${-far}px`] }, timing)
}

const fly = (plane, picture) => {
  const { left, width } = picture.getBoundingClientRect()
  const far = document.documentElement.clientWidth - left + width * 0.25
  const duration = 700 + far * 0.9

  // Drawn back, dipped to pick up speed, then up and away.
  picture.animate({
    translate: ['0 0', '0 0.25rem', '0 1.25rem', '0 -7rem'],
    rotate: ['0deg', '-5deg', '9deg', '-16deg'],
    offset: [0, 0.2, 0.5, 1],
    easing: 'ease-in-out'
  }, duration)
  return plane.animate({ translate: ['0', '-1.75rem', `${far}px`], offset: [0, 0.2, 1], easing: ['ease-out', 'cubic-bezier(0.4, 0, 0.8, 0.8)'] }, duration)
}

const rise = (lantern, picture) => {
  const far = picture.getBoundingClientRect().bottom + 48 // its glow leaves as well
  const duration = 450 + far * 0.7

  picture.animate({ translate: ['0', '0.5rem', '-0.5rem', '0.25rem'], rotate: ['0deg', '6deg', '-6deg', '3deg'], easing: 'ease-in-out' }, duration)
  return lantern.animate({ translate: ['0', `0 ${-far}px`] }, { duration, easing: 'cubic-bezier(0.45, 0, 0.85, 0.6)' })
}

const float = (boat, picture) => {
  const { left, width } = picture.getBoundingClientRect()
  const far = document.documentElement.clientWidth - left + width * 0.25
  const duration = 1500 + far * 2.5

  // It bobs and rocks on the water all the way.
  picture.animate({
    translate: ['0 0', '0 -0.3rem', '0 0', '0 -0.3rem', '0 0'],
    rotate: ['0deg', '-4deg', '0deg', '4deg', '0deg'],
    easing: 'ease-in-out'
  }, { duration: 1600, iterations: duration / 1600 })
  return boat.animate({ translate: ['0', `${far}px`] }, { duration, easing: 'cubic-bezier(0.4, 0, 0.8, 0.8)' })
}

const listen = (toy, leave) => {
  let away = false

  toy.addEventListener('click', async () => {
    if (away) {
      return
    }

    away = true
    await (calm.matches ? toy.animate({ opacity: [1, 0] }, 300) : leave(toy, toy.firstElementChild)).finished
    await toy.animate({ opacity: [0, 1] }, { delay: 900, duration: 400, fill: 'backwards' }).finished
    away = false
  })
}

listen(document.querySelector('.paper-toys__ball'), roll)
listen(document.querySelector('.paper-toys__plane'), fly)
listen(document.querySelector('.paper-toys__lantern'), rise)
listen(document.querySelector('.paper-toys__boat'), float)
