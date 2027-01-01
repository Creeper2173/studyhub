/* A paper bird in model space. +X is the beak, +Y is up, +Z faces us.
   Each face is projected from shared vertices, including the two moving folds. */
'use strict'
let fibreTile
function flightPaper(rng) {
  if (fibreTile) return fibreTile
  // Paper fibres stay attached to their faces as they turn.
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const ctx = tile.getContext('2d')
  const data = ctx.createImageData(256, 256)
  for (let i = 0; i < data.data.length; i += 4) {
    const v = rng() < 0.64 ? 255 : 16
    data.data[i] = v
    data.data[i + 1] = v
    data.data[i + 2] = v
    data.data[i + 3] = rng() ** 2 * 29
  }
  ctx.putImageData(data, 0, 0)
  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle = i % 4 ? '#fff8dd19' : '#34100924'
    ctx.fillRect(256 * rng(), 256 * rng(), 1 + rng() * 3, 0.6 + rng())
  }
  fibreTile = tile
  return tile
}
const paperInks = [false, true].map((night) =>
  Array.from({ length: 257 }, (_, i) => {
    const t = i / 256,
      low = night ? [91, 17, 20] : [136, 11, 8],
      high = night ? [255, 128, 75] : [255, 114, 72]
    const channels = low.map((v, c) => Math.round(v + (high[c] - v) * (c ? t * t : Math.min(1, t * 1.55))))
    return `rgb(${channels.join(',')})`
  }),
)
function makeFlight(canvas, grass, launch, reduced) {
  const context = canvas.getContext('2d')
  const verge = grass?.getContext('2d')
  const { sin, cos, min, max, PI } = Math
  const unit = (x) => min(1, max(0, x))
  const smooth = (x) => unit(x) ** 2 * (3 - 2 * unit(x))
  const range = (x, a, b) => smooth((x - a) / (b - a))
  const mix = (x, y, t) => x + (y - x) * t
  let seed = 604
  const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  let dockX = 0,
    dockY = 0,
    width,
    height,
    ratio,
    visible = false,
    frame = 0,
    progress = 0,
    phase = 0,
    last = 0
  let mouseX = 0,
    mouseY = 0,
    tilt = 0,
    nod = 0,
    flap = 0,
    pulse = 0,
    previousWind = 0,
    grassHeight = 0
  let grip = null,
    pull = 0,
    tug = 0
  const compact = matchMedia('(pointer: coarse)').matches
  const tile = flightPaper(rng)
  const paper = context.createPattern(tile, 'repeat')
  const blades = Array.from({ length: grass ? 176 : 0 }, (_, i) => ({
    edge: i % 2 === 0,
    x: rng() ** 2,
    y: rng(),
    a: rng(),
    depth: rng(),
    height: rng(),
    seed: rng(),
  }))
  const specks = Array.from({ length: grass ? 45 : 0 }, () => ({
    x: rng(),
    y: rng(),
    speed: rng(),
    phase: rng() * 2 * PI,
  }))
  function meadow(t) {
    if (!verge) return
    const g = verge,
      w = width,
      h = grassHeight
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, w, h)
    const m = min(w < 740 ? w * 1.5 : w, h * 6)
    for (const b of blades) {
      const x = b.edge ? b.x * w * 0.41 : w - b.x * w * 0.41
      const y = h * (0.88 + 0.15 * b.y)
      const wind = sin(t * 1.68 + (8 * x) / w + b.a) + 0.4 * sin(t * 2.5 + (19 * x) / w)
      const length = h * (0.15 + 0.72 * b.height ** 2) * (1 - 0.67 * b.x)
      const dx = length * ((b.a - 0.4) * 0.76 + wind * 0.097 - 0.11 * tilt)
      const dy = Math.sqrt(length ** 2 - dx ** 2)
      const bw = (0.00045 + b.depth * 0.00069) * m
      const endX = x + dx,
        endY = y - dy
      g.fillStyle =
        b.seed < 0.04 ? '#f8f5c38a' : b.depth > 0.7 ? '#22471ea3' : b.a > 0.6 ? '#8c9e27a1' : '#4a6a1da3'
      g.beginPath()
      g.moveTo(x - bw, y)
      g.quadraticCurveTo(x + dx * 0.24 - bw, y - 0.63 * dy, endX, endY)
      g.quadraticCurveTo(x + dx * 0.24 + bw, y - 0.65 * dy, x + bw, y)
      g.fill()
      if (b.seed < 0.155 && b.height > 0.38) {
        g.save()
        g.translate(endX, endY)
        g.rotate(Math.atan2(dx * 1.72, dy))
        for (let k = 0; k < 16; k++) {
          g.fillStyle = k % 3 === 0 ? '#fcf5b5de' : '#dfd7779e'
          g.beginPath()
          g.ellipse(
            (k % 2 ? 1 : -1) * bw,
            -bw * k * 1.01,
            bw * 0.7,
            bw * (3.8 - k * 0.1),
            k % 2 ? 0.48 : -0.48,
            0,
            PI * 2,
          )
          g.fill()
        }
        g.restore()
      }
    }
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  function normal(a, b, c) {
    const [x, y, z] = sub(a, b),
      [l, m, n] = sub(c, b)
    const v = [y * n - z * m, z * l - x * n, x * m - y * l],
      len = Math.hypot(...v) || 1
    return v.map((u) => (u / len) * (v[2] < 0 ? -1 : 1))
  }
  function bird(cx, cy, scale, yaw, bank, pitch, fold, time, night) {
    const s = sin(yaw),
      c = cos(yaw),
      sb = sin(bank),
      cb = cos(bank),
      sp = sin(pitch),
      cp = cos(pitch)
    function vertex(x, y, z) {
      const xx = x * c + z * s,
        zz = z * c - x * s,
        yy = y * cp - zz * sp
      const point = [xx * cb - yy * sb, xx * sb + yy * cb, zz * cp + y * sp]
      const k = (scale * 5.2) / (5.2 - point[2])
      point.screen = [cx + point[0] * k, cy - point[1] * k]
      return point
    }
    const V = vertex,
      faces = []
    const face = (shade, ...v) => faces.push({ shade, v, depth: v.reduce((a, p) => a + p[2], 0) / v.length })
    const top = V(0.02, 0.34, 0),
      keel = V(0.06, -0.37, 0),
      neck = V(0.49, 0.035, 0),
      rear = V(-0.54, 0.015, 0)
    const throat = V(1.053, 0.625 + 0.024 * sin(time * 2), 0),
      crown = V(1.12, 0.86 + 0.024 * sin(time * 2), 0)
    const chin = V(1.26, 0.66 + 0.024 * sin(time * 2), 0),
      tip = V(1.55, 0.44 + 0.024 * sin(time * 2), 0)
    const tail = V(-1.68, 0.26 + 0.057 * cos(time * 1.5), 0)
    for (const side of [-1, 1]) {
      const n = V(0.35, -0.112, 0.13 * side),
        r = V(-0.36, -0.114, 0.13 * side),
        body = V(0.016, -0.02, 0.32 * side)
      const foldA = V(0.476, 0.056, 0.034 * side),
        foldB = V(-0.54, 0.035, 0.032 * side)
      const brow = V(1.19, 0.77 + 0.024 * sin(time * 2), 0.073 * side)
      // The neck and tail are folded back on themselves, exposing a narrow liner.
      face(-0.05, tail, foldB, r)
      face(0.03, tail, r, keel)
      face(0.035, tail, foldB, top)
      face(-0.15, tail, V(-0.49, 0.078, 0.04 * side), foldB)
      face(0.06, crown, foldA, n)
      face(-0.08, crown, n, keel, throat)
      face(0.09, crown, brow, tip)
      face(-0.18, tip, brow, chin, throat)
      face(0.02, crown, throat, brow)
      face(-0.125, throat, chin, brow)
      face(0.11, top, neck, body)
      face(-0.08, top, body, rear)
      face(-0.09, rear, body, keel)
      face(-0.23, neck, keel, body)
      face(-0.08, n, r, keel)
      face(-0.17, n, foldA, body)
      face(-0.19, body, r, foldB)
      const a = fold + (side > 0 ? -0.08 : 0.12)
      const end = V(-0.35, 1.53 * sin(a), side * (0.25 + 1.53 * cos(a)))
      const seam = V(-0.12, 0.18 + 0.46 * sin(a), side * (0.22 + 0.46 * cos(a)))
      const wingRear = V(-0.56, 0.05, 0.19 * side),
        wingFront = V(0.42, 0.014, 0.19 * side)
      face(0.025, wingRear, seam, end)
      face(0.14, seam, wingFront, end)
      face(-0.04, wingRear, body, seam)
      face(0.03, body, wingFront, seam)
      face(-0.15, wingRear, r, body)
      face(-0.24, body, n, wingFront)
    }
    faces.sort((a, b) => a.depth - b.depth)
    const g = context
    const ink = paperInks[+night]
    const color = (u) => ink[Math.round(unit(u) * 256)]
    for (const { shade, v } of faces) {
      const [a, b, c] = v,
        [nx, ny, nz] = normal(a, b, c)
      const light = 0.42 + 0.43 * (ny * 0.83 - nx * 0.51 + nz * 0.26) + shade
      const gradient = g.createLinearGradient(...a.screen, ...c.screen)
      gradient.addColorStop(0, color(light + 0.135))
      gradient.addColorStop(1, color(light - 0.119))
      g.beginPath()
      g.moveTo(...a.screen)
      for (let j = 1; j < v.length; j++) g.lineTo(...v[j].screen)
      g.closePath()
      g.fillStyle = gradient
      g.fill()
      g.strokeStyle = color(light)
      g.lineWidth = 0.58
      g.stroke()
      if (
        scale > 38 &&
        (!compact ||
          Math.abs(
            (a.screen[0] - b.screen[0]) * (c.screen[1] - b.screen[1]) -
              (c.screen[0] - b.screen[0]) * (a.screen[1] - b.screen[1]),
          ) > 270)
      ) {
        g.save()
        g.translate(...a.screen)
        g.rotate(Math.atan2(b.screen[1] - a.screen[1], b.screen[0] - a.screen[0]))
        g.scale(scale / 260, scale / 260)
        g.fillStyle = paper
        g.fill()
        g.restore()
      }
      g.strokeStyle = light > 0.45 ? 'rgba(255,228,164,.44)' : 'rgba(91,3,4,.18)'
      g.lineWidth = min(1.5, scale * 0.005)
      g.stroke()
    }
  }
  // Streaks are streamlines, not the track of a pre-baked flight. Only their
  // crests catch the light. The same phase drives the grass on the banks.
  function wind(t, p) {
    const g = context,
      w = width,
      h = height
    const air = range(p, 0, 0.29) * (1 - range(p, 0.42, 0.78))
    g.save()
    g.globalAlpha = (1 - range(p, 0.44, 0.88)) * 0.74
    for (let i = 0; i < 6; i++) {
      const speed = t * (0.073 + i * 0.006) + p * 0.81
      const v = (speed + 0.19 * i) % 1
      const offset = (0.23 + 0.059 * i) * h + sin(t * 0.83 + i * 3) * 0.032 * h
      const len = w * (0.21 + i * 0.016),
        x = v * (w + len * 1.4) - len * 1.1
      const gradient = g.createLinearGradient(x, 0, x + len, 0)
      gradient.addColorStop(0, '#fffde000')
      gradient.addColorStop(0.72, '#fffceaaf')
      gradient.addColorStop(1, '#ffffef00')
      g.strokeStyle = gradient
      g.lineWidth = 0.7 + air * 1.4
      g.beginPath()
      for (let k = 0; k < 27; k++) {
        const at = x + (k / 26) * len
        g.lineTo(
          at,
          offset +
            0.033 * h * sin((at / w) * 7 - 0.34 * t + i) +
            air * 0.19 * h * Math.cos((at / w) * 4 - 0.5 * t + i * 0.37),
        )
      }
      g.stroke()
    }
    g.restore()
  }
  // On touch screens carry the wide turn on the compositor. Undo that lens in
  // local drawing coordinates so the folded model still projects to the same place.
  let tracked = false
  function lens(p) {
    const rise = sin(range(p, 0, 0.66) * PI)
    return { x: 0.16 * rise, y: 0.08 * rise, zoom: 1 + 0.88 * rise }
  }
  function render(now) {
    frame = 0
    if (!visible || document.hidden || !width || !height) return
    const still = reduced.matches
    const dt = min(0.05, (now - last) / 1000)
    last = now
    if (!still) phase += dt
    const t = still ? 0 : phase,
      p = progress,
      small = width < 761 && height > width * 0.84
    tilt += (mouseX - tilt) * min(1, dt * 4.4)
    nod += (mouseY - nod) * min(1, dt * 4.4)
    tug = still ? 0 : mix(tug, pull, 1 - Math.exp(-dt * (grip ? 22 : 8)))
    pulse = still ? 0 : max(0, pulse - dt * 1.1)
    flap = still ? 0 : sin((1 - pulse) * PI) * pulse * 1.42
    const g = context,
      w = width,
      h = height
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, w, h)
    if (p >= 0.975) return
    if (tracked && p > 0 && p < 0.66) {
      const { x, y, zoom } = lens(p)
      g.translate(w / 2, h / 2)
      g.scale(1 / zoom, 1 / zoom)
      g.translate(-w * (0.5 + x), -h * (0.5 + y))
    }
    if (grass && p < 0.74 && (!previousWind || (!compact && now - previousWind > 40) || still)) {
      meadow(t)
      previousWind = now
    }
    if (grass && !still) wind(t, p)
    for (const m of specks) {
      const x = ((m.x + t * (0.011 + 0.014 * m.speed) + p * 0.57) % 1) * w
      const y = (m.y * 0.69 + 0.35 - 0.12 * p + 0.04 * sin(m.phase + t * 1.1)) * h
      const radius = 0.45 + m.speed * 1.32
      g.fillStyle = `rgba(255,255,228,${(0.3 + sin(m.phase + t * 1.48) * 0.22) * (1 - 0.58 * p)})`
      g.beginPath()
      g.ellipse(x, y, radius * 1.54, radius * 0.72, m.phase + t, 0, PI * 2)
      g.fill()
    }
    const turn = range(p, 0, 0.66),
      lift = range(p, 0.26, 0.85)
    const flight = sin(turn * PI),
      beat = sin(t * 1.69 + 0.52 + turn * PI * 2)
    const ambient = still ? 0 : 1
    const home = range(p, 0.47, 0.97)
    const drift = (1 - home) * ambient
    const mobile = small || w <= 540
    const x =
      mix(w * (0.5 + 0.16 * flight - 0.29 * lift), dockX, home) +
      drift * (tug * 0.157 * w + tilt * 0.018 * w + sin(t * 0.81) * 0.009 * w)
    const y =
      mix(h * ((grass ? (mobile ? 0.321 : 0.311) : 0.227) + 0.185 * flight - 0.169 * lift), dockY, home) +
      drift * h * (0.012 * sin(t * 1.69 - 0.77) + 0.009 * nod - 0.101 * flap)
    const size =
      (grass
        ? min(w * (mobile ? 0.197 : 0.097), h * (mobile ? 0.12 : h < 440 ? 0.097 : 0.122))
        : min(w * 0.084, h * 0.064)) *
      (1 + 1.56 * flight - 0.58 * lift) *
      (1 - home * 0.85)
    const yaw = -0.69 + 0.061 * ambient * cos(t * 0.73) + 0.147 * tilt + 0.38 * tug - 1.87 * turn
    const pitch = -0.018 + 0.073 * ambient * sin(t * 0.97) + 0.11 * nod + 0.62 * flight + 0.09 * lift
    const flapAngle =
      0.785 +
      0.251 * beat * ambient +
      0.063 * sin(t * 1.1) * ambient +
      0.57 * flap * sin(13 * pulse) +
      0.12 * turn
    g.globalAlpha = 1 - range(p, 0.78, 0.97)
    bird(
      x,
      y,
      size,
      yaw,
      -0.083 +
        0.042 * ambient * sin(t * 1.14) +
        0.063 * tilt -
        0.23 * tug -
        0.54 * flight -
        0.23 * sin(lift * PI) +
        0.36 * flap,
      pitch,
      flapAngle,
      t,
      document.documentElement.dataset.theme === 'night',
    )
    g.globalAlpha = 1
    // Only the cover can dismiss the loader. studyready schedules the next frame.
    if (document.documentElement.classList.contains('boarding')) {
      if (launch) window.dispatchEvent(new Event('craneready'))
    } else if (!still) request()
  }
  function request() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render)
  }
  function fit() {
    const dock = document.querySelector('.brand svg').getBoundingClientRect()
    dockX = dock.x + dock.width / 2
    dockY = dock.y + dock.height / 2
    width = canvas.clientWidth
    height = canvas.clientHeight
    grassHeight = grass?.clientHeight || 0
    ratio = min(compact ? 1.75 : 2, devicePixelRatio || 1, 2200 / width)
    for (const el of [canvas, grass])
      if (el) {
        el.width = el.clientWidth * ratio
        el.height = el.clientHeight * ratio
      }
    previousWind = 0
    request()
  }
  new ResizeObserver(fit).observe(canvas)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    request()
  }).observe(canvas)
  reduced.addEventListener('change', () => {
    mouseX = mouseY = tilt = nod = 0
    request()
  })
  document.addEventListener('visibilitychange', request)
  window.addEventListener('studyready', request, { once: true })
  if (launch) {
    launch.onclick = () => {
      pulse = 1
    }
    launch.addEventListener('pointerdown', (e) => {
      if (reduced.matches || !e.isPrimary || e.button !== 0) return
      grip = { id: e.pointerId, x: e.clientX }
      launch.setPointerCapture(e.pointerId)
    })
    launch.addEventListener('pointermove', (e) => {
      if (grip?.id !== e.pointerId) return
      pull = Math.tanh((e.clientX - grip.x) / (width * 0.21))
    })
    const release = (e) => {
      if (grip?.id !== e.pointerId) return
      if (e.type === 'pointerup' && Math.abs(pull) > 0.06) pulse = 1
      grip = null
      pull = 0
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      launch.addEventListener(type, release)
    window.addEventListener(
      'pointermove',
      (e) => {
        if (reduced.matches || e.pointerType === 'touch' || !visible) return
        mouseX = (e.clientX / width) * 2 - 1
        mouseY = (e.clientY / height) * 2 - 1
      },
      { passive: true },
    )
    document.addEventListener('pointerleave', () => {
      mouseX = mouseY = 0
    })
  }
  function move(p) {
    if ((progress === p && !reduced.matches) || (progress >= 0.975 && p >= 0.975)) return
    progress = p
    request()
  }
  move.attach = (register, end) => {
    tracked = !!register
    if (tracked)
      register(canvas, 0, end * 0.66, 28, (t) => {
        const { x, y, zoom } = lens(t * 0.66)
        return { transform: `translate3d(${100 * x}%,${100 * y}%,0) scale(${zoom})` }
      })
    request()
  }
  return move
}
