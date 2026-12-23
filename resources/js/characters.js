// The Sewniverse's characters, which turn. Each is a picture until it's nearly in view, and stays one if it can't be drawn in 3D.
const list = document.querySelector('.characters')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const circle = Math.PI * 2
const lookingAhead = 0.16 // a little from above
const characters = new Map()
const moving = new Set()

let stage = null
let starting = null
let last = 0

const paint = character => {
  stage.draw(character.model, character.context, character.yaw, character.pitch)
  const degrees = Math.round(((character.yaw % circle) + circle) % circle * 360 / circle) % 360
  character.element.setAttribute('aria-valuenow', degrees)
  character.element.setAttribute('aria-valuetext', `${degrees}°`)
}

const step = (character, seconds) => {
  if (character.held) {
    return true
  }

  // It coasts after a push, or eases the rest of the way to where a key or its first turn sends it.
  if (character.goal === null) {
    character.yaw += character.speed * seconds
    character.speed *= Math.exp(-seconds * 3.2)
  } else {
    character.yaw += (character.goal - character.yaw) * (1 - Math.exp(-seconds * 4.5))
  }

  character.pitch += (lookingAhead - character.pitch) * (1 - Math.exp(-seconds * 4))

  const done = character.goal === null ? Math.abs(character.speed) < 0.02 : Math.abs(character.goal - character.yaw) < 0.002

  if (done && Math.abs(character.pitch - lookingAhead) < 0.002) {
    character.yaw = character.goal ?? character.yaw
    character.pitch = lookingAhead
    return false
  }

  return true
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

const listen = character => {
  const { element } = character

  element.addEventListener('pointerdown', event => {
    if (event.button) {
      return
    }

    element.setPointerCapture(event.pointerId)
    Object.assign(character, { held: true, goal: null, speed: 0, x: event.clientX, y: event.clientY, at: event.timeStamp })
    move(character)
  })

  element.addEventListener('pointermove', event => {
    if (!character.held) {
      return
    }

    // Half a turn from one side to the other. A finger can't tilt it, because up and down scroll the page.
    const by = (event.clientX - character.x) / element.clientWidth * Math.PI * 1.2
    const seconds = Math.max(0.001, (event.timeStamp - character.at) / 1000)
    character.yaw += by
    character.speed += (by / seconds - character.speed) * 0.4

    if (event.pointerType === 'mouse') {
      character.pitch = Math.max(-0.5, Math.min(0.8, character.pitch + (event.clientY - character.y) / element.clientWidth * 1.6))
    }

    Object.assign(character, { x: event.clientX, y: event.clientY, at: event.timeStamp })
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

  element.addEventListener('keydown', event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]

    if (by) {
      event.preventDefault()
      turnTo(character, (character.goal ?? character.yaw) + by * Math.PI / 6)
    } else if (event.key === 'Home') {
      event.preventDefault()
      turnTo(character, Math.round(character.yaw / circle) * circle)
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

  // Once round, to show that it can.
  if (!calm.matches) {
    turnTo(character, circle)
  }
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
  characters.set(element, { element, yaw: 0, pitch: lookingAhead, speed: 0, goal: null, held: false, visible: false, loading: false })
  views.observe(element)
})
