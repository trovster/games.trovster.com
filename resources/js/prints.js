// Tiny Tarmac's 3D prints, which come apart. Each is a line drawing until it's nearly in view, and stays one if it can't be drawn in 3D.
const page = document.querySelector('[data-prints]')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const circle = Math.PI * 2
const sheets = new Map()
const moving = new Set()

let starting = null
let stage = null
let last = 0

const paint = sheet => {
  stage.draw(sheet)
  const degrees = Math.round((((sheet.front - sheet.yaw) % circle) + circle) % circle * 360 / circle) % 360
  sheet.element.setAttribute('aria-valuenow', degrees)
  sheet.element.setAttribute('aria-valuetext', `${degrees}°`)
}

// Each part is on its own spring, some looser than others, so they don't all arrive together.
const spring = (sheet, seconds) => {
  let still = true

  sheet.parts.forEach((part, i) => {
    const stiff = 95 - 50 * ((i * 0.618) % 1)
    part.speed += ((sheet.apart - part.at) * stiff - part.speed * Math.sqrt(stiff) * 0.95) * seconds
    part.at += part.speed * seconds

    if (part.at < 0) { // it lands on the one below
      part.at = 0
      part.speed *= -0.3
    }

    if (Math.abs(sheet.apart - part.at) < 0.001 && Math.abs(part.speed) < 0.01) {
      part.at = sheet.apart
      part.speed = 0
    } else {
      still = false
    }
  })

  return still
}

const turn = (sheet, seconds) => {
  if (sheet.held) {
    return false
  }

  // It coasts after a push, or eases the rest of the way to where a key sends it.
  if (sheet.goal === null) {
    sheet.yaw += sheet.speed * seconds
    sheet.speed *= Math.exp(-seconds * 3.2)
  } else {
    sheet.yaw += (sheet.goal - sheet.yaw) * (1 - Math.exp(-seconds * 4.5))
  }

  const still = sheet.goal === null ? Math.abs(sheet.speed) < 0.02 : Math.abs(sheet.goal - sheet.yaw) < 0.002

  if (still) {
    sheet.yaw = sheet.goal ?? sheet.yaw
    sheet.speed = 0
  }

  return still
}

const frame = now => {
  const seconds = Math.min(0.033, (now - last) / 1000)
  last = now

  moving.forEach(sheet => {
    const still = [spring(sheet, seconds), turn(sheet, seconds)].every(Boolean)

    if (still) {
      moving.delete(sheet)
    }

    if (sheet.visible) {
      paint(sheet)
    }
  })

  if (moving.size) {
    requestAnimationFrame(frame)
  }
}

const move = sheet => {
  if (!moving.size) {
    last = performance.now()
    requestAnimationFrame(frame)
  }

  moving.add(sheet)
}

const turnTo = (sheet, goal) => {
  sheet.goal = goal

  if (calm.matches) {
    sheet.yaw = goal
    paint(sheet)
  } else {
    move(sheet)
  }
}

// 0 is together, and 1 is as far apart as they go.
const pull = (sheet, apart) => {
  sheet.apart = apart
  sheet.slider.value = apart * 100

  if (calm.matches) {
    sheet.parts.forEach(part => Object.assign(part, { at: apart, speed: 0 }))
    paint(sheet)
  } else {
    move(sheet)
  }
}

const listen = sheet => {
  const { element, slider } = sheet

  slider.addEventListener('input', () => pull(sheet, slider.value / 100))

  element.addEventListener('pointerdown', event => {
    if (event.button) {
      return
    }

    element.setPointerCapture(event.pointerId)
    Object.assign(sheet, { held: true, goal: null, speed: 0, from: event.clientX, x: event.clientX, stamp: event.timeStamp })
    move(sheet)
  })

  element.addEventListener('pointermove', event => {
    if (!sheet.held) {
      return
    }

    // It only spins: up and down scroll the page.
    const by = (event.clientX - sheet.x) / element.clientWidth * Math.PI * 1.2
    const seconds = Math.max(0.001, (event.timeStamp - sheet.stamp) / 1000)
    sheet.yaw += by
    sheet.speed += (by / seconds - sheet.speed) * 0.4

    Object.assign(sheet, { x: event.clientX, stamp: event.timeStamp })
  })

  const release = event => {
    // Held still before letting go, or moving at all when less movement is wanted: it stays where it is.
    if (calm.matches || event.timeStamp - sheet.stamp > 80) {
      sheet.speed = 0
    }

    sheet.speed = Math.max(-14, Math.min(14, sheet.speed))
    sheet.held = false
  }

  element.addEventListener('pointerup', release)
  element.addEventListener('pointercancel', release)

  // A click, not the end of a drag.
  element.addEventListener('click', event => {
    if (Math.abs(event.clientX - sheet.from) < 5) {
      pull(sheet, sheet.apart > 0.5 ? 0 : 1)
    }
  })

  element.addEventListener('keydown', event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]

    if (by) {
      event.preventDefault()
      turnTo(sheet, (sheet.goal ?? sheet.yaw) + by * Math.PI / 6)
    } else if (event.key === 'Home') {
      event.preventDefault()
      turnTo(sheet, Math.round((sheet.yaw - sheet.front) / circle) * circle + sheet.front)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      pull(sheet, sheet.apart > 0.5 ? 0 : 1)
    }
  })

  // Pointing at a part in the list picks it out in the drawing.
  sheet.article.querySelectorAll('[data-part]').forEach(row => {
    const pick = part => () => {
      sheet.pick = part
      paint(sheet)
    }

    const part = Number(row.dataset.part)
    row.addEventListener('pointerenter', pick(part))
    row.addEventListener('pointerleave', pick(null))
    row.addEventListener('focusin', pick(part))
    row.addEventListener('focusout', pick(null))
  })
}

const resize = sheet => {
  const { canvas } = sheet.context
  const density = Math.min(2, devicePixelRatio)
  const width = Math.round(sheet.element.clientWidth * density)
  const height = Math.round(sheet.element.clientHeight * density)

  if (width && height && (canvas.width !== width || canvas.height !== height)) {
    Object.assign(canvas, { width, height })
    sheet.density = density
    paint(sheet)
  }
}

const show = async sheet => {
  const { element } = sheet
  const canvas = document.createElement('canvas')

  sheet.loading = true
  starting ??= Promise.all([import('./prints-stage.js'), document.fonts.load('700 16px Barlow')]).then(([{ createStage }]) => createStage(page.dataset.prints))
  stage = await starting
  sheet.kit = await stage.load(element.dataset.print)
  sheet.parts = sheet.kit.pieces.map(() => ({ at: calm.matches ? 1 : 0, speed: 0 }))
  sheet.context = canvas.getContext('2d')

  Object.entries({ role: 'slider', tabindex: 0, 'aria-label': `Turn ${element.dataset.name}`, 'aria-valuemin': 0, 'aria-valuemax': 359 }).forEach(([name, value]) => element.setAttribute(name, value))
  element.append(canvas)
  resize(sheet)
  sheet.article.dataset.ready = ''
  listen(sheet)
  sizes.observe(element)
  comes.observe(element)
}

const sizes = new ResizeObserver(entries => entries.forEach(({ target }) => resize(sheets.get(target))))

// It's together until it's properly on the screen, so that you see it come apart.
const comes = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting) {
    comes.unobserve(target)
    pull(sheets.get(target), Number(target.dataset.apart ?? 1))
  }
}), { threshold: 0.6 })

const views = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
  const sheet = sheets.get(target)
  sheet.visible = isIntersecting

  if (isIntersecting && !sheet.loading) {
    show(sheet).catch(error => console.warn(`${target.dataset.name} stays a drawing:`, error))
  } else if (isIntersecting && sheet.context) {
    paint(sheet)
  }
}), { rootMargin: '300px' })

page.querySelectorAll('[data-print]').forEach(element => {
  const front = -32 / 360 * circle // as in the line drawings
  const article = element.closest('.print')
  sheets.set(element, { element, article, slider: article.querySelector('input[type="range"]'), front, yaw: front, speed: 0, goal: null, apart: 0, pick: null, held: false, visible: false, loading: false })
  views.observe(element)
})
