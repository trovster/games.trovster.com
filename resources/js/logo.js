import { repaint } from './tile.js'

const logo = document.querySelector('.games-header__logo')

logo.addEventListener('pointerenter', () => repaint(logo))
logo.addEventListener('focus', () => logo.matches(':focus-visible') && repaint(logo))
