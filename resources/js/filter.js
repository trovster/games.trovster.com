const filter = document.querySelector('.games__filter')
const cards = document.querySelectorAll('.game-card:not(.games__universe *)')

// Named, so the browser can follow each card to its new place.
cards.forEach((card, index) => {
  card.style.viewTransitionName = `game-card-${index}`
})

filter.addEventListener('change', event => {
  const category = event.target.value
  const update = () => cards.forEach(card => {
    card.hidden = category !== '' && !card.dataset.categories.split(',').includes(category)
  })

  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
  } else {
    document.startViewTransition(update)
  }
})
