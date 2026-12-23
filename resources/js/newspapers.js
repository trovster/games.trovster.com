import './screenshots.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

const spinFromThumbnail = (page, thumbnail) => {
  const full = page.getBoundingClientRect()
  const x = thumbnail.left + thumbnail.width / 2 - full.left - full.width / 2
  const y = thumbnail.top + thumbnail.height / 2 - full.top - full.height / 2

  return page.animate({
    translate: [`${x}px ${y}px`, '0 0'],
    rotate: ['-1turn', '0turn'],
    scale: [thumbnail.width / full.width, 1]
  }, { duration: 550, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' })
}

document.querySelectorAll('.newspapers__thumbnail').forEach(button => {
  const popover = button.popoverTargetElement
  if (!popover) {
    return
  }

  const page = popover.querySelector('.newspapers__page')
  let swap
  let frame
  let animation
  let outgoing

  const finish = () => {
    outgoing?.remove()
    outgoing = null
    delete popover.dataset.animating
  }

  popover.addEventListener('gallery-swap', event => {
    swap = event.detail
  })

  popover.addEventListener('beforetoggle', event => {
    cancelAnimationFrame(frame)
    animation?.cancel()
    finish()

    if (event.newState !== 'open' || calm.matches) {
      swap = null
      return
    }

    const turn = swap
    swap = null
    const thumbnail = button.firstElementChild.getBoundingClientRect()
    popover.dataset.animating = ''

    // The popover can be measured once the browser puts it in the top layer.
    frame = requestAnimationFrame(() => {
      if (!popover.matches(':popover-open')) {
        finish()
        return
      }

      if (turn) {
        // The old front page becomes the back face of the turning sheet.
        outgoing = turn.from.querySelector('.newspapers__page img').cloneNode()
        outgoing.className = 'newspapers__outgoing'
        outgoing.alt = ''
        page.append(outgoing)
        const angle = turn.direction === 'next' ? 180 : -180
        animation = page.animate({
          transform: [`perspective(1200px) rotateY(${angle}deg)`, 'perspective(1200px) rotateY(0deg)']
        }, { duration: 470, easing: 'ease-in-out' })
      } else {
        animation = spinFromThumbnail(page, thumbnail)
      }

      animation.onfinish = finish
    })
  })
})
