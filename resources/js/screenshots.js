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
