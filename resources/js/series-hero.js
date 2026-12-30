// Reveal homepage heroes when they enter the viewport; pages and reduced-motion users need no observer.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const heroes = document.querySelectorAll('.series-feature .series-hero')
  const observer = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) {
      target.dataset.reveal = 'visible'
      observer.unobserve(target)
    }
  }), { threshold: 0.1 })

  heroes.forEach(hero => {
    hero.dataset.reveal = 'waiting'
    observer.observe(hero)
  })
}
