// The Sewniverse's characters, which spin when they're dragged. Each is a picture until it's nearly in view, and stays one if it can't be drawn in 3D.
const details = document.querySelector('.characters')
const list = details.querySelector('ul')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const circle = Math.PI * 2
const sway = 0.07 // how far a push swings what hangs on a thread
const pace = 3.6 // and how fast
const characters = new Map()
const moving = new Set()

let stage = null
let starting = null
let last = 0

const paint = character => {
  stage.draw(character.model, character.context, character.yaw, character.swing)
  const degrees = Math.round(((character.yaw % circle) + circle) % circle * 360 / circle) % 360
  character.element.setAttribute('aria-valuenow', degrees)
  character.element.setAttribute('aria-valuetext', `${degrees}°`)
}

const step = (character, seconds) => {
  character.push -= (character.swing * pace ** 2 + character.push * 1.4) * seconds
  character.swing += character.push * seconds

  const hanging = Math.abs(character.swing) < 0.001 && Math.abs(character.push) < 0.004

  if (hanging) {
    character.swing = character.push = 0
  }

  if (character.held) {
    return true
  }

  // It coasts after a push, or eases the rest of the way to where a key sends it.
  if (character.goal === null) {
    character.yaw += character.speed * seconds
    character.speed *= Math.exp(-seconds * 3.2)
  } else {
    character.yaw += (character.goal - character.yaw) * (1 - Math.exp(-seconds * 4.5))
  }

  const done = character.goal === null ? Math.abs(character.speed) < 0.02 : Math.abs(character.goal - character.yaw) < 0.002

  if (done) {
    character.yaw = character.goal ?? character.yaw
    character.speed = 0
  }

  return !done || !hanging
}

const frame = now => {
  const seconds = Math.min(0.05, (now - last) / 1000)
  last = now

  moving.forEach(character => {
    if (!step(character, seconds)) {
      moving.delete(character)
    }

    if (character.visible) {
      paint(character)
    }
  })

  if (moving.size) {
    requestAnimationFrame(frame)
  }
}

const move = character => {
  if (!moving.size) {
    last = performance.now()
    requestAnimationFrame(frame)
  }

  moving.add(character)
}

const turnTo = (character, goal) => {
  character.goal = goal

  if (calm.matches) {
    character.yaw = goal
    paint(character)
  } else {
    move(character)
  }
}

const faceFront = character => turnTo(character, Math.round(character.yaw / circle) * circle)

// What hangs on a thread swings, and everyone else turns to face you. It's the same swing however often it's pushed, so that it never leaves its picture.
const tap = (character, way) => {
  if (!('hangs' in character.element.dataset)) {
    faceFront(character)
  } else if (!calm.matches) {
    character.push = way * pace * Math.sqrt(sway ** 2 - Math.min(sway, Math.abs(character.swing)) ** 2)
    move(character)
  }
}

const listen = character => {
  const { element } = character

  element.addEventListener('pointerdown', event => {
    if (event.button) {
      return
    }

    element.setPointerCapture(event.pointerId)
    Object.assign(character, { held: true, goal: null, speed: 0, from: event.clientX, x: event.clientX, at: event.timeStamp })
    move(character)
  })

  element.addEventListener('pointermove', event => {
    if (!character.held) {
      return
    }

    // Half a turn from one side to the other. It only spins: up and down scroll the page.
    const by = (event.clientX - character.x) / element.clientWidth * Math.PI * 1.2
    const seconds = Math.max(0.001, (event.timeStamp - character.at) / 1000)
    character.yaw += by
    character.speed += (by / seconds - character.speed) * 0.4

    Object.assign(character, { x: event.clientX, at: event.timeStamp })
  })

  const release = event => {
    // Held still before letting go, or moving at all when less movement is wanted: it stays where it is.
    if (calm.matches || event.timeStamp - character.at > 80) {
      character.speed = 0
    }

    character.speed = Math.max(-14, Math.min(14, character.speed))
    character.held = false
  }

  element.addEventListener('pointerup', release)
  element.addEventListener('pointercancel', release)

  // A click, not the end of a drag. It pushes what hangs away from that side.
  element.addEventListener('click', event => {
    if (Math.abs(event.clientX - character.from) < 5) {
      const { left, width } = element.getBoundingClientRect()
      tap(character, event.clientX < left + width / 2 ? 1 : -1)
    }
  })

  element.addEventListener('keydown', event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]

    if (by) {
      event.preventDefault()
      turnTo(character, (character.goal ?? character.yaw) + by * Math.PI / 6)
    } else if (event.key === 'Home') {
      event.preventDefault()
      faceFront(character)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      tap(character, 1)
    }
  })
}

const resize = character => {
  const size = Math.round(character.element.clientWidth * Math.min(2, devicePixelRatio))

  if (size && character.context.canvas.width !== size) {
    character.context.canvas.width = character.context.canvas.height = size
    paint(character)
  }
}

const show = async character => {
  const { element } = character
  const canvas = document.createElement('canvas')

  character.loading = true
  starting ??= import('./characters-stage.js').then(({ createStage }) => createStage(list.dataset))
  stage = await starting
  character.model = await stage.load(element.dataset.character, 'hangs' in element.dataset)
  character.context = canvas.getContext('2d')

  Object.entries({ role: 'slider', tabindex: 0, 'aria-label': `Turn ${element.dataset.name}`, 'aria-valuemin': 0, 'aria-valuemax': 359 }).forEach(([name, value]) => element.setAttribute(name, value))
  resize(character)
  element.append(canvas)
  element.dataset.ready = ''
  listen(character)
  sizes.observe(element)
}

const sizes = new ResizeObserver(entries => entries.forEach(({ target }) => resize(characters.get(target))))

const views = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
  const character = characters.get(target)
  character.visible = isIntersecting

  if (isIntersecting && !character.loading) {
    show(character).catch(error => console.warn(`${target.dataset.name} stays a picture:`, error))
  }
}), { rootMargin: '100px' })

list.querySelectorAll('[data-character]').forEach(element => {
  characters.set(element, { element, yaw: 0, speed: 0, goal: null, swing: 0, push: 0, held: false, visible: false, loading: false })
  views.observe(element)
})

// Resize the wrapper so the grid and its spacing stay fixed as it is revealed.
const animateDropdown = dropdown => {
  const summary = dropdown.querySelector('summary')
  const content = dropdown.querySelector('.games__disclosure-content')
  let animation
  let opening

  const finish = open => {
    dropdown.open = open
    delete dropdown.dataset.animating
    animation = null
  }

  const setOpen = open => {
    if (calm.matches) {
      animation?.cancel()
      finish(open)
      return
    }

    if (animation) {
      if (opening !== open) {
        opening = open
        dropdown.dataset.animating = open ? 'opening' : 'closing'
        animation.reverse()
      }
      return
    }

    if (dropdown.open === open) {
      return
    }

    opening = open
    dropdown.open = true
    dropdown.dataset.animating = open ? 'opening' : 'closing'
    animation = content.animate(
      { height: [`${content.offsetHeight}px`, '0px'] },
      { duration: 500, easing: 'ease-in-out', direction: open ? 'reverse' : 'normal' }
    )
    animation.onfinish = () => finish(opening)
  }

  summary.addEventListener('click', event => {
    event.preventDefault()
    setOpen(!(animation ? opening : dropdown.open))
  })

  return setOpen
}

// "Meet the characters" and "read the newspapers" open them too, as does arriving at either address. Before the browser scrolls, so that there's room to.
;[details, document.querySelector('.newspapers')].forEach(dropdown => {
  const setOpen = animateDropdown(dropdown)
  const hash = `#${dropdown.querySelector('h3').id}`

  document.querySelector(`a[href="${hash}"]`).addEventListener('click', () => {
    setOpen(true)
  })

  if (location.hash === hash) {
    dropdown.open = true
    dropdown.scrollIntoView()
  }
})
