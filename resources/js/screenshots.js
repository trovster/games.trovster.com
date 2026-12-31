const steps = {
  ArrowLeft: 'previous',
  ArrowRight: 'next'
}

const popovers = document.querySelectorAll('.project__screenshot-popover')
const buttons = document.querySelectorAll('[data-project-screenshot]')
const openGallery = () => document.querySelector('.project__screenshot-popover:popover-open')
const focusPage = popover => popover.querySelector('[autofocus]').focus({ preventScroll: true })

// Only show the arrows when they fit beside the popover, with the same gap to the viewport edge.
const fitArrows = popover => {
  const pagination = popover.querySelector('.project__screenshot-pagination')

  if (!pagination) {
    return
  }

  pagination.hidden = false

  const previous = pagination.firstElementChild.getBoundingClientRect()
  const gap = popover.getBoundingClientRect().left - previous.right

  pagination.hidden = previous.left < gap
}

popovers.forEach(popover => {
  popover.addEventListener('toggle', event => {
    if (event.newState === 'open') {
      fitArrows(popover)
      if (!popover.contains(document.activeElement)) {
        focusPage(popover)
      }
    }
  })
})

window.addEventListener('resize', () => {
  const current = openGallery()

  if (current) {
    fitArrows(current)
  }
})

// Swap popovers instead of stacking them, which is what popovertarget does from inside another popover.
buttons.forEach(button => {
  button.addEventListener('click', event => {
    const current = button.closest('[popover]')
    const target = button.popoverTargetElement

    if (!current || !target) {
      return
    }

    event.preventDefault()
    target.dispatchEvent(new CustomEvent('gallery-swap', {
      detail: { from: current, direction: button.dataset.projectScreenshot }
    }))

    // fitArrows measures the layout, which applies the swap before the transitions come back.
    document.documentElement.dataset.screenshotSwap = ''
    current.hidePopover()
    // Give the new popover a return target without scrolling the grid.
    document.querySelector(`.project__screenshot-trigger[popovertarget="${target.id}"]`)?.focus({ preventScroll: true })
    target.showPopover()
    fitArrows(target)
    delete document.documentElement.dataset.screenshotSwap
    target.querySelector(`[data-project-screenshot="${button.dataset.projectScreenshot}"]`)?.focus({ preventScroll: true })
  })
})

document.addEventListener('focusin', event => {
  const current = openGallery()

  if (current && !current.contains(event.target)) {
    focusPage(current)
  }
})

document.addEventListener('keydown', event => {
  const current = openGallery()
  if (!current) {
    return
  }

  if (event.key === 'Tab') {
    event.preventDefault()
    const visible = [...current.querySelectorAll('button:not(:disabled)')]
      .filter(button => button.getClientRects().length && getComputedStyle(button).visibility === 'visible')
    const index = visible.indexOf(document.activeElement)
    const next = event.shiftKey ? visible[index - 1] ?? visible.at(-1) : visible[index + 1] ?? visible[0]

    if (next) {
      next.focus({ preventScroll: true })
    } else {
      focusPage(current)
    }
    return
  }

  const step = steps[event.key]
  if (!step) {
    return
  }

  event.preventDefault()
  current.querySelector(`[data-project-screenshot="${step}"]`)?.click()
})

// Swipe anywhere on the page, as the popover is small on a phone.
let swipe = null

document.addEventListener('touchstart', event => {
  const popover = openGallery()
  const [touch] = event.touches

  // Two fingers are zooming, and one finger on a zoomed page is looking around the screenshot.
  swipe = popover && event.touches.length === 1 && window.visualViewport.scale < 1.01
    ? { popover, x: touch.clientX, y: touch.clientY }
    : null
}, { passive: true })

// The page behind stays put: iPhones don't always respect its `overflow: hidden`.
document.addEventListener('touchmove', event => {
  if (swipe && event.cancelable) {
    event.preventDefault()
  }
}, { passive: false })

document.addEventListener('touchend', event => {
  if (!swipe) {
    return
  }

  const [touch] = event.changedTouches
  const { popover } = swipe
  const x = touch.clientX - swipe.x
  const y = touch.clientY - swipe.y

  swipe = null

  if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y)) {
    return
  }

  // The popover from the start of the swipe, as lifting a finger outside it has already closed it.
  popover.querySelector(`[data-project-screenshot="${x < 0 ? 'next' : 'previous'}"]`)?.click()
})

// Films play while their popover is open. Before the toggle, as Safari only allows sound during the press itself.
document.querySelectorAll('.game__lightbox > video').forEach(film => {
  const popover = film.parentElement

  popover.addEventListener('beforetoggle', event => {
    if (event.newState === 'open') {
      film.play().catch(() => {}) // it has its own play button
    } else {
      film.pause()
    }
  })

  // Tabbing past the last of the film's controls would carry on behind it.
  popover.addEventListener('focusout', event => {
    if (event.relatedTarget && !popover.contains(event.relatedTarget)) {
      popover.hidePopover()
    }
  })
})

// A tap outside a popover closes it before its click fires, so the click would land on whatever is underneath.
let pressedWithPopover = null

document.addEventListener('pointerdown', () => {
  pressedWithPopover = document.querySelector(':popover-open')
}, true)

document.addEventListener('click', event => {
  // Clicks from the keyboard or a script have no detail, and no press before them.
  if (event.detail && pressedWithPopover && !pressedWithPopover.contains(event.target)) {
    event.preventDefault()
    event.stopPropagation()
  }
}, true)
