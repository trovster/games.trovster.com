const root = document.documentElement
const icon = document.querySelector('link[data-favicon]')
let artwork = null
let currentColour = null

const updateFavicon = () => {
  if (!artwork) {
    return
  }

  const styles = window.getComputedStyle(document.body)
  const colour = styles.getPropertyValue('--accent').trim() ||
    styles.getPropertyValue('--project-color-highlight').trim() ||
    document.querySelector('meta[name="theme-color"]')?.content ||
    artwork.getAttribute('color')

  if (!colour || colour === currentColour) {
    return
  }

  artwork.setAttribute('color', colour)
  icon.href = `data:image/svg+xml,${encodeURIComponent(new window.XMLSerializer().serializeToString(artwork))}`
  currentColour = colour
}

const loadFavicon = async () => {
  if (!icon) {
    return
  }

  try {
    const response = await window.fetch(icon.href)

    if (!response.ok) {
      return
    }

    const document = new window.DOMParser().parseFromString(await response.text(), 'image/svg+xml')

    if (document.querySelector('parsererror')) {
      return
    }

    artwork = document.documentElement
    updateFavicon()
  } catch (error) {}
}

root.addEventListener('themeChanged', updateFavicon)
root.addEventListener('projectThemeChanged', updateFavicon)

loadFavicon()
