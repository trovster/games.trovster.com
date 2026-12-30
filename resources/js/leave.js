// For the things on the series pages that leave when they're clicked. A moment later they're back for another go.
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** `leave` sends it off, and returns the animation. Without motion, it fades instead. */
export const listen = (toy, leave) => {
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
