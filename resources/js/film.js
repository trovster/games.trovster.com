import './screenshots.js' // which stops a click outside the popover from landing on what's underneath

const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

// The films in partials/film.blade.php: they play while their popover is open, with these controls instead of the browser's.
document.querySelectorAll('.film').forEach(player => {
  const popover = player.parentElement
  const film = player.querySelector('video')
  const seek = player.querySelector('.film__seek')
  const time = player.querySelector('.film__time')
  const [play, mute, fullscreen] = ['play', 'mute', 'fullscreen'].map(name => player.querySelector(`[data-film="${name}"]`))
  const length = Number(seek.max)
  let frame

  const toggle = () => film.paused ? film.play().catch(() => {}) : film.pause() // refused, or closed before it began: it's still paused, and says so
  const skip = seconds => {
    film.currentTime = Math.min(Math.max(film.currentTime + seconds, 0), length)
  }

  const show = () => {
    const now = Math.min(film.currentTime, length)
    seek.value = now
    seek.style.setProperty('--played', `${now / length * 100}%`)
    seek.setAttribute('aria-valuetext', `${Math.floor(now)} of ${length} seconds`)
    time.textContent = `${clock(now)} / ${clock(length)}`
    play.setAttribute('aria-label', film.paused ? 'Play' : 'Pause')
    player.toggleAttribute('data-playing', !film.paused)
  }

  // Every frame, as timeupdate is only a few times a second and the truck would jump along.
  const follow = () => {
    show()
    cancelAnimationFrame(frame)
    if (!film.paused) {
      frame = requestAnimationFrame(follow)
    }
  }

  film.controls = false
  play.parentElement.hidden = false
  fullscreen.hidden = !document.fullscreenEnabled && !film.webkitEnterFullscreen

  ;['playing', 'pause', 'seeked', 'ended'].forEach(name => film.addEventListener(name, follow))
  film.addEventListener('play', show)
  film.addEventListener('waiting', () => {
    cancelAnimationFrame(frame)
    time.textContent = 'Loading…'
  })
  film.addEventListener('error', () => {
    cancelAnimationFrame(frame)
    time.textContent = 'Didn’t load'
  })
  film.addEventListener('volumechange', () => {
    mute.setAttribute('aria-pressed', film.muted)
  })

  film.addEventListener('click', toggle)
  play.addEventListener('click', toggle)
  mute.addEventListener('click', () => {
    film.muted = !film.muted
  })
  seek.addEventListener('input', () => {
    film.currentTime = seek.value
    show()
  })

  // Only the film itself can fill the screen on an iPhone, with the phone's own controls.
  fullscreen.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else if (document.fullscreenEnabled) {
      player.requestFullscreen()
    } else if (film.readyState) {
      film.webkitEnterFullscreen()
    }
  })

  player.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.target.matches('button')) {
      toggle()
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      skip(event.key === 'ArrowLeft' ? -5 : 5)
    } else {
      return
    }
    event.preventDefault()
  })

  // Before the toggle, as Safari only allows sound during the press itself.
  popover.addEventListener('beforetoggle', event => {
    if (event.newState === 'open') {
      toggle()
      return
    }

    film.pause()
    if (document.fullscreenElement) {
      document.exitFullscreen()
    }
  })

  // Tabbing past the last of the controls would carry on behind the popover.
  popover.addEventListener('focusout', event => {
    if (event.relatedTarget && !popover.contains(event.relatedTarget)) {
      popover.hidePopover()
    }
  })
})
