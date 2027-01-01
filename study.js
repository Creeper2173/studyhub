'use strict'
const $ = (pattern, root = document) => root.querySelector(pattern)
const all = (pattern, root = document) => Array.from(root.querySelectorAll(pattern))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.documentElement
const header = $('.header'),
  menu = $('.menu'),
  theme = $('.theme')
const links = all('nav a')
const press = (buttons, active) => buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === active))
const clamp = (t) => Math.max(0, Math.min(1, t))
const ramp = (t, a, b) => {
  const v = clamp((t - a) / (b - a))
  return v * v * (3 - 2 * v)
}
const ease = 'cubic-bezier(.23,1,.32,1)'
// Each face is an independent pose. The same character lives in the phone and on the weather stage.
const mascot = `<span class="orb" aria-hidden="true" data-face="0"><span class="globe">
 <svg viewBox="0 0 100 65" class="face">
 <ellipse class="cheek" cx="16" cy="39" rx="15" ry="9"/><ellipse class="cheek" cx="84" cy="39" rx="15" ry="9"/>
 <g class="sleepy"><path d="M17 23c0 10 14 10 14 0m38 0c0 10 14 10 14 0M42 38c3 10 14 10 16 0"/></g>
 <g class="laugh"><path d="M17 27c0-10 14-10 14 0m38 0c0-10 14-10 14 0"/><path fill="#522717" d="M36 35q14 3 28 0c-1 24-27 24-28 0Z"/><ellipse class="lip" cx="50" cy="48" rx="7" ry="3"/></g>
 <g class="wink"><ellipse class="open" cx="24" cy="23" rx="5" ry="7"/><path d="M69 25c2-9 12-9 14 0M41 37c4 12 15 12 18 0"/></g>
 <g class="peek"><path d="M17 31c2 9 12 9 14 0m38 0c2 9 12 9 14 0M42 44q7 5 16 0"/></g>
 <g class="yawn"><path d="M17 23c0 10 14 10 14 0m38 0c0 10 14 10 14 0"/><ellipse class="open" cx="50" cy="39" rx="6" ry="9"/></g>
 <g class="curious"><ellipse class="open" cx="24" cy="24" rx="5.3" ry="7"/><ellipse class="open" cx="76" cy="24" rx="5.3" ry="7"/><path d="M41 38q9 13 18 0"/></g>
 </svg></span></span>`
all('[data-orb]').forEach((el) => {
  el.innerHTML = mascot
})
function nudge(el) {
  const orb = $('.orb', el)
  const face = (Number(orb.dataset.face) + 1) % 6
  orb.dataset.face = face
  if (!reduced.matches)
    orb.animate(
      [
        { scale: '1' },
        { scale: '1.09 .88', offset: 0.22 },
        { scale: '.94 1.1', translate: '0 -8%', offset: 0.56 },
        { scale: '1' },
      ],
      { duration: 490, easing: 'ease-in-out' },
    )
}
// The schedule and import panel use illustrative course data, never a school login.
const courses = [
  ['高等数学', 1, 2],
  ['大学英语', 1, 4],
  ['数据结构', 2, 3],
  ['大学体育', 2, 6],
  ['线性代数', 3, 2],
  ['程序设计', 3, 5],
  ['高等数学', 4, 3],
  ['英语听力', 4, 6],
  ['大学语文', 5, 2],
  ['艺术鉴赏', 5, 5],
]
$('.week-grid').innerHTML =
  [...'一二三四五'].map((day) => `<b>周${day}</b>`).join('') +
  courses
    .map(([name, c, r], i) => `<span style="grid-column:${c};grid-row:${r}/span 2;--i:${i}">${name}</span>`)
    .join('')
// The sunny poses stay interactive. Overcast light and precipitation use the app's
// cool sky, independent of the warmer illustrated surroundings.
const palettes = [
  ['#342533', '#70413e', '#ffdac7', '#dbb4ad', '#a86564'],
  ['#ffedbb', '#fff6df', '#fff28e', '#ffca40', '#f59732'],
  ['#ffdab0', '#fff1da', '#fff28e', '#ffad2e', '#ef5106'],
  ['#ffaf82', '#ffe7cb', '#ffe39d', '#ff8061', '#d63757'],
  ['#151f31', '#29374b', '#ecfdff', '#8ecbff', '#4976aa'],
]
const sky = $('.theater'),
  hours = all('.hours button'),
  modes = all('.modes button')
const strength = $('.strength'),
  levels = all('button', strength)
const weather = createStudyWeather($('.stage'), reduced)
const intensity = { rain: 3, snow: 3 }
function skyUpdate(hour, mode) {
  const wet = mode !== 'sun'
  const night = hour === 0 || hour === 4
  const ice = mode === 'snow'
  const level = intensity[mode] || 0
  const changed = sky.dataset.weather !== mode
  const [base, fade, hi, mid, low] = palettes[hour]
  sky.dataset.hour = hour
  sky.dataset.weather = mode
  sky.dataset.level = level
  // The screen wash follows the app's SolarPalette.withWeather intensity curve.
  const screen = ['#22213a', '#f7f7ec', '#f7f5f2', '#fbf0ec', '#101b2c'][hour]
  const wash = night ? (ice ? '#304a74' : '#193b5d') : ice ? '#edfaff' : '#d7f4ff'
  const skyBase = `color-mix(in oklab, ${screen}, ${wash} ${34 + 12 * level}%)`
  const backdrop = CSS.supports('color', skyBase) ? skyBase : wash
  const style = {
    '--weather-bg': wet ? backdrop : base,
    '--weather-fade': wet ? (night ? '#172c45' : ice ? '#e3eafd' : '#d4e6f9') : fade,
    '--sky-dim': night ? '#fff9ec' : wet ? '#142c44' : '#3b2220',
    '--sunlight': hi,
    '--sun': mid,
    '--shade': low,
    '--sky-air': night ? '79 125 178' : '117 186 239',
    '--sky-depth': wet ? (ice ? '.79' : '.56') : '0',
    '--weather-duration': changed ? '1.65s' : '.68s',
    '--cloud-filter': night ? 'hue-rotate(175deg)' : 'none',
  }
  Object.entries(style).forEach(([k, v]) => sky.style.setProperty(k, v))
  const sun = $('.sky-sun', sky)
  sun.disabled = wet
  sun.setAttribute('aria-hidden', wet)
  if (!wet) $('.orb', sun).dataset.face = [4, 1, 2, 5, 0][hour]
  $('.sun-hint').hidden = wet
  strength.hidden = !wet
  if (wet) {
    const labels = ice ? ['小雪', '中雪', '大雪'] : ['小雨', '中雨', '大雨']
    levels.forEach((button, i) => (button.textContent = labels[i]))
    press(levels, level - 1)
  }
  weather(mode, level, night)
  press(hours, hour)
  press(
    modes,
    modes.findIndex((b) => b.dataset.weather === mode),
  )
}
hours.forEach((b, i) => {
  b.style.setProperty('--hi', palettes[i][2])
  b.style.setProperty('--lo', palettes[i][4])
  b.onclick = () => skyUpdate(i, sky.dataset.weather)
})
modes.forEach((b) => (b.onclick = () => skyUpdate(Number(sky.dataset.hour), b.dataset.weather)))
levels.forEach(
  (button, i) =>
    (button.onclick = () => {
      intensity[sky.dataset.weather] = i + 1
      skyUpdate(Number(sky.dataset.hour), sky.dataset.weather)
    }),
)
const previewWeather = new URLSearchParams(location.search).get('weather')
skyUpdate(1, ['rain', 'snow'].includes(previewWeather) ? previewWeather : 'sun')
// Video sources are attached only after an explicit play request.
const videos = [
  ['academic', '在学习中心查看学分进度、切换成绩学年，再打开单科成绩明细。'],
  ['time', '在首页的随动配色面板，从凌晨依次切换到夜晚。'],
  ['weather', '首页天气区域特写，展示晴天、云层、雨雪和雾的变化。'],
]
const dialog = $('.player'),
  video = $('video'),
  films = all('.films button')
function play(i) {
  const [id, caption] = videos[i]
  if (!dialog.open) dialog.showModal()
  press(films, i)
  $('.transcript').textContent = caption
  video.poster = `./assets/${id}-cover.webp`
  video.src = `./assets/${id}.mp4`
  video.play().catch((err) => {
    if (err.name === 'NotSupportedError')
      $('.transcript').textContent = '当前浏览器无法播放，请使用支持 MP4 的浏览器打开。'
  })
}
all('[data-film]').forEach((button) => (button.onclick = () => play(Number(button.dataset.film))))
films.forEach((button, i) => (button.onclick = () => play(i)))
$('.dismiss').onclick = () => dialog.close()
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close()
  }
})
dialog.addEventListener('close', () => {
  video.pause()
  video.removeAttribute('src')
  video.removeAttribute('poster')
  video.load()
})
$('.sky-sun').onclick = () => nudge($('.sky-sun'))
const launch = $('.launch'),
  pin = $('.pin'),
  journey = $('.journey')
const fly = makeFlight($('.crane'), $('.bent-grass'), launch, reduced)
const returning = makeFlight($('.returning'), null, null, reduced)
function setMenu(open) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
  menu.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单')
}
menu.onclick = (e) => {
  const opening = !header.classList.contains('open')
  setMenu(opening)
  if (opening && e.detail === 0) requestAnimationFrame(() => links[0].focus())
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu')) setMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
header.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false)
})
matchMedia('(min-width:761px)').addEventListener('change', () => setMenu(false))
theme.onclick = () => {
  const dark = root.dataset.theme !== 'night'
  root.dataset.theme = dark ? 'night' : 'day'
  $('use', theme).setAttribute('href', dark ? '#sun' : '#moon')
  theme.setAttribute('aria-label', dark ? '切换日景' : '切换夜景')
  $('meta[name=theme-color]').content = dark ? '#142a2e' : '#c1e1df'
  skyUpdate(dark ? 4 : 1, sky.dataset.weather)
  returning(0)
  update()
}
const tabs = all('.feature-list button'),
  slides = all('.slide'),
  showcase = $('.showcase'),
  phone = $('.device')
const descriptions = [
  '登录教务系统，核对课表、成绩、考试和培养方案，一次保存到手机。',
  '按周看课表，提前设好提醒。下一节课在哪间教室，拿起手机就知道。',
  '按学年看均分和绩点。点开一门课，平时分和期末成绩都能查到。',
  '按模块核对已修学分，找出还差的必修课，下学期选什么心里有数。',
]
const colors = ['#e2ecdb', '#f2e7c9', '#f4ded0', '#d8e9e3']
const notepads = all('.leaf')
// Ink diagrams hidden in the fold of each page, drawn when the page turns.
const marginNotes = [
  [
    'M4 51 Q38 60 46 22 Q37 5 25 17 Q14 29 51 43 L90 11 L68 62 L51 43 M52 42 L90 11 L58 52 L46 63 L48 46',
    'M12 17 L20 25 L36 6 M44 16 L88 15 M10 40 L18 47 L34 30 M43 38 L92 36 M10 61 L17 68 L32 49 M44 59 L82 57',
  ],
  [
    'M15 14 L86 12 L85 63 L14 65Z M15 26 L86 24 M34 14 L33 64 M53 13 L52 63 M69 13 L69 62 M14 45 L84 43 M20 33 L27 40 L42 25',
    'M49 11 C4 9 3 66 50 66 C94 65 91 10 49 11 M48 22 L49 39 L65 44 M18 5 L7 16 M77 4 L89 15',
  ],
  [
    'M6 57 L28 36 L39 43 L65 14 L86 19 M62 23 L64 11 L81 13 M6 66 L94 64',
    'M31 32 Q40 23 47 33 Q49 43 31 42 Q24 37 29 32 M47 32 Q45 55 32 56 M54 36 Q56 25 66 31 Q74 38 54 55 L73 54 M63 15 C-3 -2 -19 79 51 69 C109 62 99 8 48 13',
  ],
  [
    'M6 27 L49 9 L94 27 L49 45Z M21 35 L20 51 Q46 70 78 50 L78 34 M89 30 L90 55',
    'M16 34 L37 53 L81 12 M7 65 L78 62 M28 70 L92 67',
  ],
]
const noteArt = marginNotes.map((pair) =>
  pair.map((d) => `<svg viewBox="0 0 100 76"><path pathLength="1" d="${d}"/></svg>`),
)
const title = $('#features-title'),
  description = $('.feature-copy'),
  number = $('.number')
const checkmark = $('.brand svg')
const cover = $('.cover'),
  chapters = $('.features'),
  paperSky = $('.paper-sky'),
  foot = $('.footline')
const letters = all('#title span'),
  tagline = $('.intro'),
  chapterInfo = $('.chapter-info'),
  strip = $('.feature-list')
const haze = $('.pin .haze'),
  bankA = $('.pin .left'),
  bankB = $('.pin .right'),
  ridge = $('.pin .ridge'),
  hill = $('.pin .slope'),
  near = $('.pin .near'),
  grass = $('.bent-grass'),
  shade = $('.shade')
const pages = Array.from({ length: 12 }, (_, i) => {
  const sheet = document.createElement('i')
  $('.sheets').append(sheet)
  sheet.style.width = `${2.6 + (i % 4) * 1.7}vmin`
  return sheet
})
let current = -1,
  active = -1,
  queued = 0,
  entry = 1,
  step = 1,
  skyAt = 1,
  faqAt = 1,
  swiping = null
function change(index, animate) {
  if (current === index) return
  const dir = Math.sign(index - current)
  current = index
  press(tabs, index)
  slides.forEach((el, i) => {
    el.classList.toggle('active', index === i)
    el.setAttribute('aria-hidden', index !== i)
  })
  showcase.dataset.feature = index
  notepads.forEach((el, i) => {
    $('span', el).innerHTML = noteArt[index][i]
    if (!animate || reduced.matches) return
    const side = i ? 1 : -1
    el.getAnimations().forEach((a) => a.cancel())
    el.animate(
      [
        { transform: 'translate3d(0,0,0) rotate(0deg)' },
        {
          transform: `translate3d(${side * 24}%,-13%,0) rotateY(${dir * 68}deg) rotate(${side * 18}deg)`,
          offset: 0.37,
        },
        { transform: `translate3d(${-side * 22}%,3%,0) rotateY(${dir * 211}deg)`, offset: 0.65 },
        { transform: `translate3d(0,0,0) rotateY(${dir * 360}deg)` },
      ],
      { duration: 740, delay: 60 * i, easing: ease },
    )
  })
  root.style.setProperty('--tint', colors[index])
  title.textContent = tabs[index].textContent
  description.textContent = descriptions[index]
  number.textContent = `0${index + 1}`
  $('.feature-list i').style.transform = `translateX(${index * 100}%)`
  if (animate && !reduced.matches) {
    phone.getAnimations().forEach((a) => a.cancel())
    phone.animate([{ rotate: 'y 0deg' }, { rotate: `y ${dir * -14}deg`, offset: 0.31 }, { rotate: 'y 0deg' }], {
      duration: 640,
      easing: ease,
    })
    for (const [i, el] of [title, number, description].entries()) {
      el.getAnimations().forEach((a) => a.cancel())
      el.animate(
        [
          {
            opacity: 0,
            transform: `translate3d(0,${dir * 16}px,0)`,
            clipPath: `inset(${dir > 0 ? '100% 0 0' : '0 0 100%'})`,
          },
          { opacity: 1, transform: 'none', clipPath: 'inset(0%)' },
        ],
        { duration: 530, delay: 45 * i, easing: ease, fill: 'backwards' },
      )
    }
  }
}
const offset = (i) => entry + step * i
function choose(i) {
  const index = (i + 4) % 4
  if (index === current && Math.abs(scrollY - offset(index)) < step * 0.45) return
  // Skip unrelated chapters on a long jump. Keep scroll position as the single source of truth.
  scrollTo({ top: offset(index), behavior: 'instant' })
  update(true)
}
tabs.forEach((b, i) => (b.onclick = () => choose(i)))
$('.prev').onclick = () => choose(current - 1)
$('.next').onclick = () => choose(current + 1)
showcase.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || !e.isPrimary) return
  swiping = { x: e.clientX, y: e.clientY }
  showcase.setPointerCapture(e.pointerId)
})
showcase.addEventListener('pointermove', (e) => {
  if (!swiping || !e.isPrimary || reduced.matches) return
  const delta = Math.max(-85, Math.min(85, e.clientX - swiping.x))
  phone.style.transform = `translate3d(${delta * 0.41}px,0,0) rotateY(${delta * 0.24}deg) rotateZ(${delta * 0.019}deg)`
})
showcase.addEventListener('pointercancel', () => {
  swiping = null
  update()
})
showcase.addEventListener('pointerup', (e) => {
  if (!swiping || !e.isPrimary) return
  const dx = e.clientX - swiping.x,
    dy = e.clientY - swiping.y
  swiping = null
  if (Math.abs(dx) > Math.max(30, Math.abs(dy))) choose(current + (dx < 0 ? 1 : -1))
  else if (Math.abs(dx) < 9 && Math.abs(dy) < 9 && !reduced.matches) {
    const slide = slides[current]
    slide.classList.remove('active')
    void slide.offsetWidth
    slide.classList.add('active')
  }
  update()
})
function position(el, x, y, scale = 1, angle = 0) {
  el.style.transform = `translate3d(${x}%,${y}%,0) rotate(${angle}deg) scale(${scale})`
}
function paint(p, chapter, wipe) {
  const still = reduced.matches,
    t = still ? +(p >= 0.54) : p
  const enter = ramp(t, 0.38, 0.955),
    rise = ramp(t, 0.05, 0.98),
    arc = Math.sin(rise * Math.PI)
  const wasOn = chapters.classList.contains('entered'),
    open = t > 0.31
  chapters.classList.toggle('entered', open)
  launch.inert = cover.inert = t > 0.3
  change(Math.round(chapter), wasOn && open)
  fly(t)
  if (t < 1 || cover.style.visibility !== 'hidden') {
    checkmark.style.opacity = still ? 1 : 1 - ramp(t, 0.2, 0.55) + ramp(t, 0.79, 0.97)
    cover.style.visibility = t === 1 ? 'hidden' : 'visible'
    letters.forEach((letter, i) => {
      const out = ramp(t, 0.025 * i, 0.316 + 0.033 * i)
      letter.style.opacity = 1 - out
      position(letter, (-1.5 + i) * out * 49, 78 * out, 1 + out * 0.22, (-1.5 + i) * out * 12)
    })
    for (const el of [tagline, foot]) {
      const exit = ramp(t, 0, el === foot ? 0.23 : 0.34)
      el.style.opacity = 1 - exit
      position(el, 0, 45 * exit)
    }
    position(bankA, -30 * rise, 43 * rise, 1 + rise * 0.35)
    position(bankB, 29 * rise, 71 * rise, 1 + rise * 0.41)
    position(ridge, 0, 99 * rise, 1 + 0.7 * rise)
    position(hill, 0, 121 * rise, 1 + rise * 0.85)
    position(near, 0, 172 * rise, 1 + rise * 1.1)
    position(grass, 0, 214 * rise, 1 + rise * 1.3)
    haze.style.opacity = shade.style.opacity = 1 - rise
    paperSky.style.opacity = ramp(t, 0.24, 0.96) * 0.97
  }
  if (!open && t === 0) {
    pages.forEach((s) => (s.style.opacity = 0))
    return
  }
  const exit = 1 - enter,
    angle = still ? 0 : Math.sin(chapter * Math.PI * 2)
  const direction = [-1, 1, -1, 1]
  for (const [i, sheet] of pages.entries()) {
    const side = direction[i % 4],
      q = chapter * 0.89 + i * 2.47 + t * 2.17
    const x = 50 + side * ((28 + 16 * Math.cos(q)) * enter + arc * (20 + (i % 3) * 7)),
      y = 58 + 41 * Math.sin(q) + exit * 31
    const z = 1.3 + 0.92 * Math.cos(q) + arc * 2
    sheet.style.opacity = still ? 0 : ramp(t, 0.22, 0.6) * (0.25 + arc * 0.61) * clamp((Math.abs(x - 50) - 14) / 15)
    sheet.style.transform = `translate3d(${x}vw,${y}svh,0) rotateY(${64 * q}deg) rotateX(${47 * q}deg) rotateZ(${38 * q}deg) scale(${z})`
  }
  chapters.style.opacity = ramp(t, 0.42, 0.76)
  const exitCopy = ramp(wipe, 0, 0.255),
    exitNotes = ramp(wipe, 0.01, 0.36)
  chapterInfo.style.opacity = strip.style.opacity = ramp(t, 0.61, 0.88) * (1 - exitCopy)
  $('.demo-controls').style.opacity =
    $('.live').style.opacity =
    $('.orbit').style.opacity =
      ramp(t, 0.71, 0.97) * (1 - exitCopy)
  $('.leaves').style.opacity = ramp(t, 0.67, 0.95) * (1 - exitNotes)
  $('.leaves').style.transform = `scale(${0.54 + enter * 0.46}) rotate(${exit * 52 + angle * 5}deg)`
  position(chapterInfo, 0, exit * 37 - 12 * exitCopy)
  position(strip, 0, exit * 56 - 25 * exitCopy)
  if (!swiping)
    phone.style.transform = `translate3d(${exit * 24}%,${exit * 83}%,0) rotateY(${exit * -68 + angle * 8}deg) rotateZ(${exit * 23 + angle * 2.2}deg) scale(${1 - exit * 0.38})`
}
// Only interpolate the camera. Wheel, touch, history and keyboard scrolling stay native.
// When input stops on the close-up, finish the shot without changing the scroll offset.
let camera = 0,
  goal = 0,
  previousY = 0,
  lastTick = 0,
  restTimer = 0,
  settle = null
let viewHeight = 1,
  cx = 0,
  cy = 0,
  openingRadius = 0
const weatherStop = $('#sky'),
  weatherBody = $('.theater-wrap'),
  weatherTitle = $('.sky-heading')
const weatherTools = all('.modes,.hours,.weather-detail')
function draw(now) {
  queued = 0
  const dt = Math.min(0.05, (now - lastTick) / 1000)
  lastTick = now
  const gap = goal - camera
  camera =
    reduced.matches || Math.abs(gap) < 0.0007
      ? goal
      : camera + Math.sign(gap) * Math.min(dt * 1.94, Math.abs(gap) * (1 - Math.exp(-dt * 18)))
  const y = Math.max(0, scrollY)
  const p = clamp(camera),
    chapter = Math.max(0, Math.min(3, (y - entry) / step))
  const wipe = ramp((y - skyAt) / viewHeight, -0.89, -0.025)
  const index = y >= faqAt - innerHeight * 0.33 ? 3 : wipe > 0.52 ? 2 : p > 0.54 ? 1 : 0
  if (y < skyAt + viewHeight || current === -1) paint(p, chapter, reduced.matches ? 0 : wipe)
  const iris = !reduced.matches && y > skyAt - viewHeight && y < skyAt
  const hidden = !reduced.matches && y <= skyAt - viewHeight
  sky.style.visibility = hidden ? 'hidden' : 'visible'
  sky.style.transform = iris ? `translate3d(0,${y - skyAt}px,0)` : 'none'
  sky.style.clipPath = iris ? `circle(${openingRadius * wipe}px at ${cx}px ${cy}px)` : 'none'
  // The opening starts on the device. Keep whole lines clear of its moving edge.
  const heading = iris ? ramp(wipe, 0.78, 0.995) : 1,
    controls = iris ? ramp(wipe, 0.39, 0.69) : 1
  weatherTitle.style.opacity = heading
  weatherTitle.style.transform = `translateY(${(1 - heading) * 21}px)`
  for (const el of weatherTools) el.style.opacity = controls
  weatherBody.style.opacity = iris ? ramp(wipe, 0.035, 0.29) : 1
  weatherBody.style.transform = iris ? `scale(${0.68 + wipe * 0.32})` : 'none'
  sky.inert = hidden || (iris && wipe < 0.62)
  chapters.inert = p < 0.68 || (!reduced.matches && wipe > 0.2)
  header.classList.toggle('scrolled', wipe > 0.48)
  if (index !== active) {
    active = index
    links.forEach((a, i) =>
      i === index ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'),
    )
  }
  if (goal !== camera) queue()
}
function queue() {
  if (!queued) queued = requestAnimationFrame(draw)
}
function update(immediate = false) {
  const y = Math.max(0, scrollY),
    raw = clamp(y / entry)
  const movingUp = y < previousY
  previousY = y
  clearTimeout(restTimer)
  if (raw === 0 || raw === 1 || immediate || reduced.matches) settle = null
  // If the hand reverses after a pause, continue from the settled pose instead
  // of jumping back to the old scroll fraction. Neither route writes scrollY.
  goal = !settle ? raw : settle.end ? clamp(raw / settle.at) : clamp((raw - settle.at) / (1 - settle.at))
  if (immediate || reduced.matches || y > skyAt - viewHeight) camera = goal
  if (!reduced.matches && goal > 0 && goal < 1) {
    restTimer = setTimeout(() => {
      const end = +(raw > (movingUp ? 0.64 : 0.34))
      if (!settle || settle.end !== end) settle = { at: raw, end }
      goal = end
      queue()
    }, 340)
  }
  queue()
}
function measure() {
  entry = $('#features').offsetTop
  viewHeight = pin.offsetHeight
  skyAt = weatherStop.offsetTop
  faqAt = $('#faq').offsetTop
  step = (skyAt - viewHeight * 1.36 - entry) / 3
  const box = showcase.getBoundingClientRect(),
    area = pin.getBoundingClientRect()
  cx = box.left + box.width / 2
  cy = box.top - area.top + box.height / 2
  openingRadius = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, sky.offsetHeight - cy)) + 3
  weatherBody.style.transformOrigin = `${cx - weatherBody.offsetLeft}px ${cy - weatherBody.offsetTop}px`
  update(true)
}
addEventListener('scroll', () => update(), { passive: true })
addEventListener('pageshow', measure)
// Allow sequential keyboard navigation across the layers that share one screen.
function focusScene(id, back = false) {
  const top = { features: entry, sky: skyAt, home: 0 }[id]
  scrollTo({ top, behavior: 'instant' })
  update(true)
  requestAnimationFrame(() => {
    const target =
      id === 'home'
        ? launch
        : id === 'sky'
          ? $('.sky-heading button')
          : back
            ? $('.live').offsetWidth
              ? $('.live')
              : tabs.at(-1)
            : $('.prev')
    target.focus({ preventScroll: true })
  })
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || dialog.open) return
  const item = document.activeElement
  if (e.shiftKey) {
    if (item === $('.prev')) focusScene('home')
    else if (item === $('.sky-heading button')) focusScene('features', true)
    else return
  } else {
    if (item === launch) focusScene('features')
    else if (item === ($('.live').offsetWidth ? $('.live') : tabs.at(-1))) focusScene('sky')
    else return
  }
  e.preventDefault()
})
for (const link of all('a[href="#features"],a[href="#sky"]'))
  link.addEventListener('click', (e) => {
    if (e.detail === 0) {
      e.preventDefault()
      history.pushState(null, '', link.hash)
      focusScene(link.hash.slice(1))
    }
  })
const resize = new ResizeObserver(measure)
for (const el of [journey, sky, showcase]) resize.observe(el)
reduced.addEventListener('change', measure)
const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        target.classList.add('visible')
        reveal.unobserve(target)
      }
    }),
  { threshold: 0.08 },
)
all('.reveal').forEach((el) => reveal.observe(el))
const quiet = new IntersectionObserver((entries) =>
  entries.forEach(({ target, isIntersecting }) => target.classList.toggle('idle', !isIntersecting)),
)
all('.pin,.theater,.footer').forEach((el) => quiet.observe(el))
root.classList.add('js')
measure()
if (!reduced.matches && scrollY < 10 && !location.hash) {
  ;[...letters, tagline, foot].forEach((el, i) =>
    el.animate(
      [
        { opacity: 0, translate: '0 25%' },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: 920, delay: 65 * i, easing: ease, fill: 'backwards' },
    ),
  )
}
