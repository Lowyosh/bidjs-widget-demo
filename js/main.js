// JS propio de Carchic. Mantener al mínimo: BidJS gestiona toda la lógica de subasta.

// Login hero: solo visible en #!/login
function syncLoginHero() {
  var hero = document.getElementById('carchic-login-hero')
  if (!hero) return
  hero.hidden = location.hash !== '#!/login'
}
window.addEventListener('hashchange', syncLoginHero)
syncLoginHero()

// Aviso de registro: solo visible en #!/login y #!/register
function syncRegisterNotice() {
  var notice = document.getElementById('carchic-register-notice')
  if (!notice) return
  notice.hidden = location.hash !== '#!/login' && location.hash.indexOf('#!/register') !== 0
}
window.addEventListener('hashchange', syncRegisterNotice)
syncRegisterNotice()

// Secciones solo visibles en inicio (hero, cómo pujar, subasta pasada, FAQ) (hash vacío o #!/)
function syncCarouselHero() {
  var hash = location.hash
  var isHome = hash === '' || hash === '#' || hash === '#!/'
  document.querySelectorAll('.carchic-hero-carousel, .carchic-how-to, .carchic-past-auction, .carchic-faq').forEach(function (el) {
    el.hidden = !isHome
  })
}
window.addEventListener('hashchange', syncCarouselHero)
syncCarouselHero()

// Hero carousel
;(function () {
  var track = document.querySelector('.carchic-carousel-track')
  if (!track) return
  var dots = document.querySelectorAll('.carchic-carousel-dot')
  var current = 0
  var count = 3
  var timer

  function goTo(index) {
    current = (index + count) % count
    track.style.transform = 'translateX(-' + (current * 100 / count) + '%)'
    dots.forEach(function (d, i) {
      d.classList.toggle('is-active', i === current)
    })
  }

  function start() {
    timer = setInterval(function () { goTo(current + 1) }, 10000)
  }

  dots.forEach(function (dot, i) {
    dot.addEventListener('click', function () {
      clearInterval(timer)
      goTo(i)
      start()
    })
  })

  start()
})()

document.querySelector('.carchic-menu-toggle').addEventListener('click', function () {
  document.querySelector('.menu-carchic-desktop').classList.toggle('is-open')
})

// Animaciones de entrada (scroll-triggered)
const animObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible')
      animObserver.unobserve(entry.target)
    }
  })
}, { threshold: 0.12 })

document.querySelectorAll('.carchic-animate').forEach(function (el) {
  animObserver.observe(el)
})

// Ancla a secciones legales (ej. terms.html#privacidad): BidJS reescribe
// el hash con su propio enrutador hashbang al inicializarse, deshaciendo
// el salto nativo del navegador. Forzamos el scroll una vez cargada la
// página, y de nuevo poco después por si BidJS lo pisa al arrancar.
;(function () {
  var targetId = location.hash.slice(1)
  var target = targetId && document.getElementById(targetId)
  if (!target) return

  function scrollToAnchor() {
    document.getElementById(targetId).scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  window.addEventListener('load', function () {
    scrollToAnchor()
    setTimeout(scrollToAnchor, 500)
  })
})()

// Demo "Cómo pujar": réplica estática de un lote de BidJS para explicar
// Bid, Autobid y Make Offer. No toca #bidjs ni hace pujas reales.
;(function () {
  var demo = document.querySelector('.carchic-demo')
  if (!demo) return

  var INCREMENT = 200
  var START = { price: 10400, bids: 28 }
  var state, timers = []

  function $(sel) { return demo.querySelector(sel) }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €' }
  function parse(v) { return parseInt(String(v).replace(/\D/g, ''), 10) || 0 }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)) }
  function stopTimers() { timers.forEach(clearTimeout); timers = [] }

  function render(flash) {
    var next = state.price + INCREMENT
    var badges = state.leading
      ? '<span class="carchic-demo__badge">Below Reserve</span><span class="carchic-demo__badge carchic-demo__badge--leading">Highest Bidder</span>'
      : '<span class="carchic-demo__badge">Below Reserve</span>' + (state.bidded ? '<span class="carchic-demo__badge">Outbid</span>' : '')
    $('[data-demo="badges"]').innerHTML = badges
    $('[data-demo="bids"]').textContent = state.bids + ' Bids'
    $('[data-demo="bid-label"]').textContent = 'Bid ' + fmt(next)
    var price = $('[data-demo="price"]')
    price.textContent = fmt(state.price)
    if (flash) {
      price.classList.remove('is-updated')
      void price.offsetWidth
      price.classList.add('is-updated')
    }
  }

  function log(text) {
    var list = $('[data-demo="log"]')
    var li = document.createElement('li')
    li.textContent = text
    list.insertBefore(li, list.firstChild)
    while (list.children.length > 4) list.removeChild(list.lastChild)
  }

  function place(amount) {
    state.price = amount
    state.bids++
    state.bidded = true
    render(true)
  }

  // Otro usuario puja; si hay autobid activo, el sistema responde por ti
  function rivalBids(rounds) {
    later(function () {
      place(state.price + INCREMENT)
      state.leading = false
      log('Otro usuario puja ' + fmt(state.price) + '.')
      if (state.max && state.max >= state.price + INCREMENT) {
        later(function () {
          place(state.price + INCREMENT)
          state.leading = true
          render()
          log('Tu autobid responde con ' + fmt(state.price) + ' (máximo ' + fmt(state.max) + ').')
          if (rounds > 1) rivalBids(rounds - 1)
        }, 900)
      } else {
        render()
        log(state.max ? 'Han superado tu máximo de ' + fmt(state.max) + '. Puedes subirlo.' : 'Te han superado: vuelve a pujar o activa un autobid.')
        state.max = null
      }
    }, 2200)
  }

  // --- Pasos y modales ---
  var steps = document.querySelectorAll('.carchic-how-to-step')

  function setStep(mode) {
    steps.forEach(function (s) { s.classList.toggle('is-active', s.dataset.mode === mode) })
    demo.querySelectorAll('[data-open]').forEach(function (b) { b.classList.toggle('is-hint', b.dataset.open === mode) })
  }

  function open(panel) {
    $('[data-demo="overlay"]').hidden = false
    demo.querySelectorAll('[data-panel]').forEach(function (p) {
      p.hidden = p.dataset.panel !== panel
      var err = p.querySelector('[data-error]')
      if (err) err.hidden = true
    })
    var input = $('[data-panel="' + panel + '"] input[type="text"]')
    if (input) { input.value = ''; input.focus() }
  }

  function close() { $('[data-demo="overlay"]').hidden = true }

  function error(form, text) {
    var err = form.querySelector('[data-error]')
    err.textContent = text
    err.hidden = false
  }

  steps.forEach(function (s) {
    s.addEventListener('click', function () { setStep(s.dataset.mode) })
  })

  demo.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var mode = b.dataset.open
      setStep(mode)
      if (mode === 'bid') $('[data-demo="confirm-amount"]').textContent = fmt(state.price + INCREMENT)
      open(mode)
    })
  })

  demo.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close) })

  $('[data-confirm="bid"]').addEventListener('click', function () {
    close()
    stopTimers()
    place(state.price + INCREMENT)
    state.leading = true
    render()
    log('Has pujado ' + fmt(state.price) + '. Vas en cabeza.')
    rivalBids(1)
  })

  $('[data-panel="autobid"]').addEventListener('submit', function (e) {
    e.preventDefault()
    var max = parse(this.querySelector('input').value)
    var next = state.price + INCREMENT
    if (max < next) return error(this, 'El máximo debe ser de al menos ' + fmt(next) + '.')
    close()
    stopTimers()
    state.max = max
    if (!state.leading) place(next)
    state.leading = true
    render()
    log('Autobid activo hasta ' + fmt(max) + '. Vas en cabeza con ' + fmt(state.price) + '.')
    rivalBids(3)
  })

  $('[data-panel="offer"]').addEventListener('submit', function (e) {
    e.preventDefault()
    var amount = parse(this.querySelector('input').value)
    if (amount <= state.price) return error(this, 'La oferta debe superar la puja actual de ' + fmt(state.price) + '.')
    $('[data-demo="success-text"]').textContent = 'Your offer of ' + fmt(amount) + ' on Lot 1 is pending review'
    open('success')
    log('Oferta de ' + fmt(amount) + ' enviada. Carchic la revisará con el propietario.')
  })

  function reset() {
    stopTimers()
    state = { price: START.price, bids: START.bids, leading: false, bidded: true, max: null }
    $('[data-demo="log"]').innerHTML = ''
    close()
    render()
    setStep('bid')
  }

  $('[data-demo="reset"]').addEventListener('click', reset)
  reset()
})()
