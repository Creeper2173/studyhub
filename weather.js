'use strict'

// StudyHub 1.8.17 · port of AtmosphericWeatherScene, WeatherTransition and
// PrecipitationField. The website centres the app's right pane in a wider sky.
function createStudyWeather(stage, reducedMotion) {
  const source = stage.querySelector('img')
  const sky = stage.querySelector('.sky-banks').getContext('2d')
  const drops = stage.querySelector('.sky-drops').getContext('2d')
  const touch = matchMedia('(pointer: coarse)')
  const TAU = 2 * Math.PI
  const clamp = (t) => Math.max(0, Math.min(1, t))
  const mix = (a, b, t) => a + (b - a) * t
  const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))
  const color = (a, b, t) => a.map((c, i) => Math.round(mix(c, b[i], t)))
  const rgb = (c) => `rgb(${c.join(',')})`
  function surface(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d')
  }

  // Same seeded XorWow stream and sample order as Kotlin Random(Int).
  function field(snow) {
    let x = snow ? 73 : 63,
      y = 0,
      z = 0,
      w = 0,
      v = ~x,
      plus = x << 10
    function random() {
      let t = x ^ (x >>> 2)
      x = y
      y = z
      z = w
      w = v
      v = t ^ (t << 1) ^ v ^ (v << 4)
      plus = (plus + 362437) | 0
      return ((v + plus) >>> 8) / 16777216
    }
    for (let i = 0; i < 64; i++) random()
    return Array.from({ length: snow ? 93 : 111 }, (_, i) => {
      const depth = random()
      const laps = snow ? 5 + Math.floor(6 * depth) : 25 + Math.floor(21 * depth)
      return { i, depth, laps, start: random(), phase: random(), reach: random(), variation: random() }
    }).sort((a, b) => a.depth - b.depth)
  }
  const rain = field(false),
    snow = field(true)
  function flake(soft) {
    const brush = surface(48, 48)
    const g = brush.createRadialGradient(24, 24, 0, 24, 24, 24)
    const stops = soft
      ? [
          [0, '#fff'],
          [0.38, '#ffffffd4'],
          [1, '#ffffff00'],
        ]
      : [
          [0, '#fff'],
          [0.35, '#fff'],
          [0.55, '#ffffffba'],
          [0.72, '#7696ba44'],
          [1, '#7696ba00'],
        ]
    for (const [at, c] of stops) g.addColorStop(at, c)
    brush.fillStyle = g
    brush.fillRect(0, 0, 48, 48)
    return brush.canvas
  }
  const flakeBrushes = [flake(false), flake(true)]
  function streak(night) {
    const g = drops.createLinearGradient(0, -1, 0, 0)
    const c = color([35, 87, 125], [203, 237, 255], night)
    for (const [at, alpha] of [
      [0, 0],
      [0.66, 0.58],
      [1, 0.94],
    ]) {
      g.addColorStop(at, `rgba(${c.join(',')},${alpha})`)
    }
    return g
  }
  let width = 0,
    height = 0,
    d = 0,
    right = 0
  function drawField(tracks, level, tick, night) {
    if (level <= 0) return
    const frozen = tracks === snow
    const count = 12 * Math.min(1, level) + level * level * (frozen ? 9 : 11)
    const wind = Math.sin(2 * TAU * tick)
    // Leave a little space for the diffuse light on either side of the cloud bank.
    const left = (width - right * d) / 2
    if (!frozen) {
      drops.strokeStyle = streak(night)
      drops.lineCap = 'round'
    }
    for (const t of tracks) {
      const weight = clamp((count - t.i) / 5)
      if (!weight) continue
      const cycles = tick * t.laps + t.phase
      const lap = Math.floor(cycles),
        p = cycles - lap
      const origin = (t.start + (lap % t.laps) * 0.381966) % 1
      const start = -0.082 - 0.052 * t.variation
      const y = mix(start, 0.38 + 0.155 * t.reach, p)
      const alpha = weight * smooth(Math.min(p * 6, (1 - p) * 4.2)) * (0.41 + t.depth * 0.58)
      if (frozen) {
        const wave = Math.sin(TAU * (t.variation + p * (1 + t.depth)))
        const x = origin * (right + 0.09) - 0.018 - p * 0.063 + 0.021 * wind + (0.01 + 0.031 * t.depth) * wave
        const r = d * (0.00245 + 0.0058 * t.depth ** 2 + 0.00045 * level)
        const rx = r * 1.98,
          ry = r * (1.7 + 0.53 * t.variation)
        drops.globalAlpha = alpha * (0.91 + 0.08 * wave)
        drops.drawImage(
          flakeBrushes[+(t.depth > 0.87)],
          left + x * d - rx,
          height / 2 + y * d - ry,
          2 * rx,
          2 * ry,
        )
      } else {
        const slope = 0.147 + 0.12 * t.depth + 0.035 * t.variation + 0.024 * wind
        const x = origin * (right + 0.23) - (y - start) * slope
        const length = (0.018 + level * 0.01) * (0.57 + t.depth * 1.04)
        const pixels = length * d
        drops.globalAlpha = alpha
        drops.setTransform(pixels, 0, 0, pixels, left + d * x, height / 2 + d * y)
        drops.lineWidth = (0.00165 + 0.00275 * t.depth) / length
        drops.beginPath()
        drops.moveTo(0, 0)
        drops.lineTo(slope, -1)
        drops.stroke()
      }
    }
    drops.resetTransform()
    drops.globalAlpha = 1
  }

  // The two halves of each light map store a*(1-luminance) and a*luminance.
  // Tint once on change and combine additively. No canvas pixel reads or server required.
  let mask,
    atlas,
    previous,
    tintStart = 0,
    pendingTint = true
  // Keep only the two daytime presets most frequently toggled on touch screens.
  const daylight = []
  function lightMap(night, ice, cover) {
    if (!source.naturalWidth) return
    const srcW = source.naturalWidth / 2,
      srcH = source.naturalHeight / 3
    const w = touch.matches ? Math.min(srcW, Math.ceil(d * 1.68)) : srcW
    const h = Math.round((srcH * w) / srcW)
    const cacheable = touch.matches && !night && (ice || cover === 1)
    if (cacheable && daylight[+ice]?.canvas.width === w) return daylight[+ice]
    if (mask?.canvas.width !== 2 * w) mask = surface(w * 2, h)
    const cool = night ? [79, 125, 178] : [117, 186, 239]
    const white = night ? [193, 225, 255] : [255, 255, 255]
    const shade = color(
      night ? [64, 96, 146] : [132, 178, 222],
      night ? [32, 66, 114] : [85, 138, 192],
      ice ? 0.14 : cover,
    )
    const light = color(white, night ? [244, 246, 255] : [255, 240, 221], 0.09)
    const back = [color(shade, cool, 0.33), color(light, cool, 0.23)]
    const front = [shade, light]
    const mist = [color(cool, night ? [28, 48, 74] : [232, 245, 253], 0.36), white]
    const atlas = surface(w, h * 5)
    atlas.globalCompositeOperation = 'lighter'
    // Each bank and crest has its own backlit and front-lit version.
    const paint = (row, incoming, pair) => {
      mask.globalCompositeOperation = 'copy'
      mask.drawImage(source, 0, incoming * srcH, 2 * srcW, srcH, 0, 0, 2 * w, h)
      mask.globalCompositeOperation = 'source-in'
      for (let col = 0; col < 2; col++) {
        mask.save()
        mask.beginPath()
        mask.rect(col * w, 0, w, h)
        mask.clip()
        mask.fillStyle = rgb(pair[col])
        mask.fillRect(col * w, 0, w, h)
        mask.restore()
        atlas.drawImage(mask.canvas, col * w, 0, w, h, 0, row * h, w, h)
      }
    }
    paint(0, 0, back)
    paint(1, 1, back)
    paint(2, 0, front)
    paint(3, 1, front)
    paint(4, 2, mist)
    if (cacheable) daylight[+ice] = atlas
    return atlas
  }
  function tint(night, ice, cover, now) {
    const next = lightMap(night, ice, cover)
    if (!next) return
    previous = atlas === next ? null : atlas
    atlas = next
    tintStart = now
    pendingTint = false
  }
  function drawBanks(layer, f, a, opacity) {
    if (!layer || !opacity) return
    const texture = layer.canvas,
      h = texture.height / 5
    const drift = 0.075 * Math.sin(a + 0.45),
      level = (f.rain + f.snow) / 3
    function paint(row, x, y, scale, alpha) {
      if (alpha <= 0) return
      sky.globalAlpha = alpha * opacity
      sky.drawImage(
        texture,
        0,
        row * h,
        texture.width,
        h,
        width / 2 + (x - 0.94) * d,
        height / 2 + (y - 0.35 * scale) * d,
        1.68 * d,
        0.6 * scale * d,
      )
    }
    paint(0, -0.074 + drift + 0.08 * (1 - f.far), f.y - 0.139, 0.87, f.far * (0.58 + 0.19 * level))
    paint(1, -0.044 + drift + 0.105 * (1 - f.near), f.y - 0.04, 1.02, 0.94 * f.near)
    paint(2, 0.042 + 0.066 * Math.sin(2 * a - 0.62) + 0.21 * (1 - f.near), f.y + 0.029, 1.08, 0.98 * f.near)
    paint(3, -0.152 + 0.049 * Math.sin(2 * a + 0.7) + 0.16 * (1 - f.far), f.y + 0.086, 0.66, 0.76 * f.far)
    paint(4, -0.08 * Math.cos(a), 0.067, 0.8, 0.42 * f.near)
    sky.globalAlpha = 1
  }
  function frame(mode, level) {
    const wet = mode !== 'sun'
    return {
      near: +wet,
      far: +wet,
      y: wet ? -0.065 - (0.034 * level) / 3 : 0.16,
      cover: wet ? 0.46 + (0.54 * level) / 3 : 0,
      rain: mode === 'rain' ? level : 0,
      snow: mode === 'snow' ? level : 0,
    }
  }
  function blend(from, to, p) {
    if (p >= 1) return to
    const arriving = to.cover >= from.cover
    const ease = (a, b) => smooth((p - a) / (b - a))
    const fall =
      !from.rain && !from.snow ? ease(0.33, 1) : !to.rain && !to.snow ? ease(0, 0.62) : ease(0.04, 0.96)
    return {
      near: mix(from.near, to.near, arriving ? ease(0.1, 0.88) : ease(0.12, 0.9)),
      far: mix(from.far, to.far, arriving ? ease(0, 0.77) : ease(0.19, 1)),
      y: mix(from.y, to.y, smooth(p)),
      cover: mix(from.cover, to.cover, arriving ? ease(0, 0.91) : ease(0.08, 1)),
      rain: mix(from.rain, to.rain, fall),
      snow: mix(from.snow, to.snow, fall),
    }
  }
  let from = frame('sun', 0),
    target = from,
    night = false,
    started = 0
  let visible = false,
    request = 0,
    phase = 0,
    last = 0,
    lastTick = -1,
    lastSky = -1
  function render(now) {
    request = 0
    if (!width || !visible || document.hidden) return
    const still = reducedMotion.matches
    if (still) from = target
    const f = still ? target : blend(from, target, (now - started) / 1650)
    if (last && !still) phase += Math.max(0, Math.min(now - last, 64))
    last = now
    const tick = Math.floor(phase * 0.03)
    if (tick !== lastTick || still || !f.cover) {
      drops.clearRect(0, 0, width, height)
      drawField(rain, f.rain, (tick % 720) / 720, +night)
      drawField(snow, f.snow, (tick % 720) / 720, +night)
      lastTick = tick
    }
    if (Math.floor(tick / 2) !== lastSky || still || !f.cover) {
      sky.clearRect(0, 0, width, height)
      if (pendingTint && target.cover) tint(night, target.snow > 0, target.cover, now)
      const ratio = still || !previous ? 1 : smooth((now - tintStart) / 680)
      if (ratio === 1) previous = null
      const angle = ((Math.floor(tick / 2) % 360) / 360) * TAU
      // Lighter precipitation retains a muted glow behind the distant bank.
      // At full cover there is only diffuse skylight, just like the app.
      if (f.cover > 0 && f.cover < 1) {
        const halo = sky.createRadialGradient(0, 0, 0, 0, 0, 0.48 * d)
        halo.addColorStop(0, night ? '#d6ecff' : '#fff8e9')
        halo.addColorStop(1, night ? '#d6ecff00' : '#fff8e900')
        sky.save()
        sky.translate(width / 2 - 0.16 * d, height / 2 - 0.18 * d)
        sky.scale(1, 0.6)
        sky.globalAlpha = (1 - f.cover) * f.far * 0.8
        sky.fillStyle = halo
        sky.fillRect(-0.5 * d, -0.5 * d, d, d)
        sky.restore()
      }
      drawBanks(previous, f, angle, 1 - ratio)
      drawBanks(atlas, f, angle, ratio)
      lastSky = Math.floor(tick / 2)
    }
    if (
      !still &&
      !document.documentElement.classList.contains('boarding') &&
      (f.cover || f.near || f.far || target.cover)
    )
      request = requestAnimationFrame(render)
    else last = 0
  }
  function refresh() {
    cancelAnimationFrame(request)
    last = 0
    lastTick = lastSky = -1
    render(performance.now())
  }
  function resize() {
    const scale = Math.min(devicePixelRatio || 1, touch.matches ? 1.75 : 2.5)
    width = Math.round(stage.clientWidth * scale)
    height = Math.round(stage.clientHeight * scale)
    d = Math.min(height * 0.986, width * 0.8)
    right = Math.min(1.04, (width / d) * 0.72)
    for (const ctx of [sky, drops]) {
      ctx.canvas.width = width
      ctx.canvas.height = height
    }
    refresh()
  }
  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  }).observe(stage)
  source.addEventListener('load', refresh)
  function warmDaylight() {
    const warm = (ice) => {
      if (d && !document.hidden) lightMap(false, ice, 1)
    }
    requestIdleCallback(() => {
      warm(false)
      requestIdleCallback(() => warm(true))
    })
  }
  function startWeather() {
    refresh()
    if (!touch.matches || !('requestIdleCallback' in window)) return
    if (source.naturalWidth) warmDaylight()
    else source.addEventListener('load', warmDaylight, { once: true })
  }
  if (document.documentElement.classList.contains('boarding'))
    window.addEventListener('studyready', startWeather, { once: true })
  else startWeather()
  document.addEventListener('visibilitychange', refresh)
  reducedMotion.addEventListener('change', refresh)
  return (mode, level, dark) => {
    const now = performance.now()
    const next = frame(mode, level)
    const changed = next.rain !== target.rain || next.snow !== target.snow
    if (dark !== night || (changed && !(next.snow && target.snow))) pendingTint = true
    if (changed) {
      from = reducedMotion.matches ? target : blend(from, target, (now - started) / 1650)
      started = now
      target = next
    }
    night = dark
    refresh()
  }
}
