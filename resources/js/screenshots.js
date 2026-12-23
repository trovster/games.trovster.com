const steps = {
  ArrowLeft: 'previous',
  ArrowRight: 'next'
}

const popovers = document.querySelectorAll('.project__screenshot-popover')
const buttons = document.querySelectorAll('[data-project-screenshot]')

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
    }
  })
})

window.addEventListener('resize', () => {
  const current = document.querySelector('.project__screenshot-popover:popover-open')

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

    // Focus is restored to this trigger when the popover closes. Moving it first stops the page scrolling mid-swap.
    document.querySelector(`.project__screenshot-trigger[popovertarget="${target.id}"]`)?.focus({ preventScroll: true })

    // fitArrows measures the layout, which applies the swap before the transitions come back.
    document.documentElement.dataset.screenshotSwap = ''
    current.hidePopover()
    target.showPopover()
    fitArrows(target)
    delete document.documentElement.dataset.screenshotSwap
    target.querySelector(`[data-project-screenshot="${button.dataset.projectScreenshot}"]`)?.focus()
  })
})

document.addEventListener('keydown', event => {
  const step = steps[event.key]
  const current = document.querySelector('.project__screenshot-popover:popover-open')

  if (!step || !current) {
    return
  }

  event.preventDefault()
  current.querySelector(`[data-project-screenshot="${step}"]`)?.click()
})

// Swipe anywhere on the page, as the popover is small on a phone.
let swipe = null

document.addEventListener('touchstart', event => {
  const popover = document.querySelector('.project__screenshot-popover:popover-open')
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
