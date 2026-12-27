// The pub's sign swings when it's clicked, and comes to rest before it can swing again.
const sign = document.querySelector('.pub-sign')

sign.addEventListener('click', () => sign.classList.add('pub-sign--swinging'))
sign.addEventListener('animationend', () => sign.classList.remove('pub-sign--swinging'))
