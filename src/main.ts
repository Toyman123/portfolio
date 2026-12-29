import { childSupport } from './lib/cssa'
import { EXERCISES } from './lib/exercises'
import { decide, type Task, type Verdict } from './lib/guard'
import { parseWorkoutNote } from './lib/parser'
import { drawRoom } from './lib/room'
import natural from './assets/rooftop-lm1.webp'
import golden from './assets/rooftop-lm2.webp'
import disposable from './assets/rooftop-lm3.webp'
import cine from './assets/rooftop-lm4.webp'
import mono from './assets/rooftop-lm5.webp'

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)]
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/* Theme */
const darkQuery = matchMedia('(prefers-color-scheme: dark)')
const themeButton = $<HTMLButtonElement>('#theme')
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : darkQuery.matches)
const labelTheme = () => themeButton.setAttribute('aria-label', `Switch to ${isDark() ? 'light' : 'dark'} theme`)
let turns = 0, turnsDone = 0
themeButton.addEventListener('click', () => {
  const flip = () => {
    const next = isDark() ? 'light' : 'dark'
    root.dataset.theme = next
    try { localStorage.setItem('theme', next) } catch { /* private window */ }
    labelTheme()
  }
  if (document.startViewTransition && !calm.matches) {
    const at = themeButton.getBoundingClientRect()
    root.style.setProperty('--ix', `${at.x + at.width / 2}px`); root.style.setProperty('--iy', `${at.y + at.height / 2}px`)
    root.classList.add('iris')
    const turn = document.startViewTransition(flip)
    turn.ready.catch(() => { /* a quick second click skips the first */ })
    turn.finished.finally(() => { if (++turnsDone === turns) root.classList.remove('iris') })
    turns++
  } else flip()
})
darkQuery.addEventListener('change', labelTheme)
labelTheme()

/* Plays a stage's entrance once, when it first scrolls into view. Touching the stage ends it. */
function enter(target: HTMLElement, ms: number, start?: () => void) {
  if (calm.matches || target.getBoundingClientRect().top < innerHeight) return
  target.classList.add('wait')
  const end = () => { target.classList.remove('wait', 'go'); target.querySelectorAll('.new').forEach((n) => n.classList.remove('new')) }
  /* Browsers always report once straight away. If this one doesn't, show everything. */
  const unseen = setTimeout(end, 4000)
  new IntersectionObserver((entries, watch) => {
    clearTimeout(unseen)
    if (!entries.some((e) => e.isIntersecting)) return
    watch.disconnect()
    if (!target.classList.contains('wait')) return
    target.classList.replace('wait', 'go'); start?.()
    setTimeout(end, ms)
  }, { rootMargin: '0px 0px -22% 0px' }).observe(target)
  for (const type of ['pointerdown', 'keydown', 'input']) target.addEventListener(type, end, { once: true })
  addEventListener('beforeprint', end)
}

/* Prints can be slid around the table. A flick keeps going until friction stops it; a plain click still opens the project. */
const table = $('.lineup')
let top = 1
$$<HTMLAnchorElement>('.obj').forEach((o) => {
  let x = 0, y = 0, spin = 0, vx = 0, vy = 0, frame = 0, dragged = false
  let from: { id: number; px: number; py: number; x: number; y: number; lean: number } | null = null
  let last = { x: 0, y: 0, t: 0 }
  /* Stays on the table, so a print never covers the intro or its buttons. */
  const place = () => {
    const edge = table.offsetLeft / 2
    const nx = Math.min(Math.max(x, -o.offsetLeft - edge), table.clientWidth - o.offsetLeft - o.offsetWidth + edge)
    const ny = Math.min(Math.max(y, -o.offsetTop), table.clientHeight - o.offsetTop - o.offsetHeight)
    if (nx !== x) vx *= -.35
    if (ny !== y) vy *= -.35
    x = nx; y = ny
    o.style.setProperty('--dx', `${x}px`); o.style.setProperty('--dy', `${y}px`); o.style.setProperty('--spin', `${spin}deg`)
  }
  const stop = () => { cancelAnimationFrame(frame); o.classList.remove('sliding') }
  const coast = () => {
    let was = performance.now()
    o.classList.add('sliding')
    const step = (now: number) => {
      const dt = Math.min(Math.max(now - was, 0), 40); was = now
      x += vx * dt; y += vy * dt; spin = Math.max(-16, Math.min(16, spin + vx * dt * .02))
      const drag = Math.exp(-dt / 210); vx *= drag; vy *= drag
      place()
      if (Math.hypot(vx, vy) > .015) frame = requestAnimationFrame(step); else stop()
    }
    frame = requestAnimationFrame(step)
  }
  o.addEventListener('dragstart', (e) => e.preventDefault())
  o.addEventListener('pointerdown', (e) => {
    dragged = false
    if (e.button || !e.isPrimary || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (o.getAnimations().some((n) => (n as CSSAnimation).animationName === 'slide' && n.playState === 'running')) return
    stop(); vx = vy = 0
    const box = o.getBoundingClientRect()
    from = { id: e.pointerId, px: e.clientX, py: e.clientY, x, y, lean: (e.clientY - box.y) / box.height - .5 }
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
  })
  o.addEventListener('pointermove', (e) => {
    if (!from || e.pointerId !== from.id) return
    const mx = e.clientX - from.px, my = e.clientY - from.py
    if (!dragged) {
      if (Math.hypot(mx, my) < 7) return
      dragged = true; o.setPointerCapture(e.pointerId); o.classList.add('held'); o.style.zIndex = String(++top)
    }
    const dt = Math.max(e.timeStamp - last.t, 1), dx = e.clientX - last.x
    vx = vx * .6 + (dx / dt) * .4; vy = vy * .6 + ((e.clientY - last.y) / dt) * .4
    /* Pulling a print by its bottom edge turns it the other way from pulling its top. */
    spin = Math.max(-16, Math.min(16, spin - dx * from.lean * .08))
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
    x = from.x + mx; y = from.y + my; place()
  })
  const drop = (e: PointerEvent) => {
    if (!from || e.pointerId !== from.id) return
    from = null; o.classList.remove('held')
    if (!dragged) return
    setTimeout(() => { dragged = false })
    if (e.type === 'pointerup' && !calm.matches && e.timeStamp - last.t < 80) coast()
  }
  o.addEventListener('pointerup', drop); o.addEventListener('pointercancel', drop)
  o.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopImmediatePropagation() } })
  let width = innerWidth
  addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; stop(); x = y = spin = 0; place() })
})

/* Opening lineup: each print develops once. Hovering wipes it from the plain photo to the film look. */
const objects = $$<HTMLAnchorElement>('.obj')
objects.forEach((o, i) => {
  if (calm.matches) { o.classList.add('after'); return }
  o.classList.add('after')
  const settled = performance.now() + 2900 + i * 220, art = o.querySelector<HTMLElement>('.obj-art')!
  o.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const box = o.getBoundingClientRect(), x = (e.clientX - box.x) / box.width, y = (e.clientY - box.y) / box.height
    for (const [k, v] of [['--ry', `${(x - .5) * 14}deg`], ['--rx', `${(.5 - y) * 10}deg`], ['--mx', `${x * 100}%`], ['--my', `${y * 100}%`]]) art.style.setProperty(k, v)
  })
  o.addEventListener('pointerleave', () => { art.style.removeProperty('--rx'); art.style.removeProperty('--ry') })
  let timer = 0
  const replay = () => { clearTimeout(timer); o.classList.remove('after'); timer = window.setTimeout(() => o.classList.add('after'), 420) }
  o.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && performance.now() > settled) replay() })
  o.addEventListener('click', (e) => {
    const section = $(o.hash)
    if (!document.startViewTransition || calm.matches || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    clearTimeout(timer); o.classList.add('after')
    document.startViewTransition(() => {
      history.pushState(null, '', o.hash)
      section.scrollIntoView({ behavior: 'instant' })
    })
    section.querySelector<HTMLElement>('h2')!.tabIndex = -1
    section.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true })
  })
})

/* Navigation follows the project on screen. */
const navLinks = $$<HTMLAnchorElement>('.nav nav a')
const watcher = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const link = navLinks.find((a) => a.hash === `#${e.target.id}`)
    if (e.isIntersecting) link?.setAttribute('aria-current', 'true')
    else link?.removeAttribute('aria-current')
  }
}, { rootMargin: '-45% 0px -54% 0px' })
$$('.project').forEach((s) => watcher.observe(s))

/* Divorce filing */
const usd = (v: number, digits = 0) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits })
const num = (v: number, digits = 2) => v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const a = $<HTMLInputElement>('#in-a'), b = $<HTMLInputElement>('#in-b')
function file() {
  const kids = +$<HTMLInputElement>('input[name=kids]:checked').value
  const r = childSupport(+a.value, +b.value, kids)
  const values: Record<string, string> = {
    monthly: num(r.monthly), annual: num(r.annual), obligation: num(r.obligation), proRata: num(r.proRata), share: (r.share * 100).toFixed(2), otherShare: (100 - r.share * 100).toFixed(2),
    payor: num(+a.value, 0), other: num(+b.value, 0), kids: String(kids), zero: '0',
  }
  const marks: Record<string, boolean> = { always: true, payorHigher: +a.value >= +b.value, otherHigher: +b.value > +a.value, under: !r.overCap, over: r.overCap, [`kids${kids}`]: true }
  $('#out-a').textContent = usd(+a.value); $('#out-b').textContent = usd(+b.value)
  a.setAttribute('aria-valuetext', usd(+a.value)); b.setAttribute('aria-valuetext', usd(+b.value))
  $('#monthly').textContent = usd(r.monthly, 2)
  $('#rule').textContent = r.lowIncome
    ? 'New York’s low-income rule lowers the amount here. JD-4 still asks for the full share on one line, so an attorney checks it.'
    : r.overCap ? 'This example uses the first $193,000 of combined income. Parents or a court can go higher.' : `${Math.round(r.percentage * 100)}% of combined income, split by each parent’s share.`
  $$('.x').forEach((x) => { x.hidden = !marks[x.dataset.x!] })
  $$('.v').forEach((dd) => {
    const next = values[dd.dataset.v!]
    if (dd.textContent === next) return
    dd.textContent = next
    if (!calm.matches) { dd.getAnimations().forEach((x) => x.cancel()); dd.animate([{ backgroundColor: 'var(--hit)' }, {}], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }) }
  })
}
$('.inputs').addEventListener('input', file)
enter($('.filing'), 2700)
/* A finger that lands on a slider and then scrolls the page puts the slider back. */
for (const r of $$<HTMLInputElement>('input[type=range]')) {
  let was = r.value
  r.addEventListener('pointerdown', () => { was = r.value })
  r.addEventListener('pointercancel', () => { requestAnimationFrame(() => { r.value = was; r.dispatchEvent(new Event('input', { bubbles: true })) }) })
}
file()

/* OptimalLifts */
const START = 'incline press 70x7 70x7\nohp 95 8,8,6\nlateral raises 3x12 @ 20\nfelt strong'
const note = $<HTMLTextAreaElement>('#note'), log = $('#log')
const el = (tag: string, cls = '', text = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n }
let seen = new Set<string>()
function parse() {
  const result = parseWorkoutNote(note.value, EXERCISES), lines = note.value.split('\n'), now = new Set<string>()
  const rows: HTMLElement[] = []
  for (const { exercise, sets, comment, sourceLines } of result.exercises) {
    const row = el('div', 'ex'), title = el('h3', '', exercise.name)
    const typed = lines[sourceLines[0] - 1].trim().toLowerCase()
    const alias = [...exercise.aliases].sort((x, y) => y.length - x.length).find((n) => typed.startsWith(n))
    if (alias && !typed.startsWith(exercise.name.toLowerCase())) title.append(el('span', '', `from “${alias}”`))
    const list = el('ul')
    for (const s of sets) {
      const load = s.unit ? `${s.weight} ${s.unit}` : `${s.weight}`
      list.append(el('li', '', `${s.bodyweight ? (s.weight ? `BW + ${load}` : 'BW') : load} × ${s.reps}`))
    }
    row.append(title, list)
    if (comment) row.append(el('p', '', comment))
    now.add(exercise.id)
    if (!seen.has(exercise.id)) row.classList.add('new')
    rows.push(row)
  }
  for (const i of result.issues) {
    const row = el('div', 'ex issue')
    row.append(el('h3', '', i.text), el('p', '', i.message))
    rows.push(row)
  }
  if (!rows.length) { const row = el('div', 'ex empty'); row.append(el('p', '', 'Type an exercise and its sets, like “ohp 95x8”.')); rows.push(row) }
  seen = now
  log.replaceChildren(...rows)
}
note.value = START
note.addEventListener('input', parse)
$$<HTMLButtonElement>('[data-add]').forEach((btn) => btn.addEventListener('click', () => {
  note.value = `${note.value.trimEnd()}\n${btn.dataset.add}`.trimStart()
  note.scrollTop = note.scrollHeight
  parse()
}))
$('#note-reset').addEventListener('click', () => { note.value = START; parse() })
parse()
enter($('.lifts'), 3000)

/* Parole */
const app = $('#guard'), lock = $<HTMLButtonElement>('#lock'), clock = $('#clock')
const TASKS: Task[] = [{ title: 'Finish essay', size: 120, at: 17 * 60 }, { title: 'Gym', size: 60 }]
const room = drawRoom($<HTMLCanvasElement>('#room'), calm), boxes = $$<HTMLInputElement>('[data-task]'), reason = $<HTMLInputElement>('#reason')
const day = { now: 13 * 60, breaksTaken: 0, refusals: 0, vague: 0, usedMinutes: 0 }
let ends = 0, ticking = 0, thinking = 0
const tick = () => boxes.forEach((b, i) => { TASKS[i].done = b.checked })
function shut() { clearInterval(ticking); ends = 0; app.classList.remove('open'); clock.textContent = 'Locked' }
function count() {
  const s = Math.max(0, Math.round((ends - Date.now()) / 1000))
  clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  if (!s) { shut(); room.react('flat', false); speak('Time’s up. Back inside.') }
}
const speak = (line: string) => { const p = $('#line'); p.textContent = line; p.classList.remove('dots'); hug(p); pop(p) }
/* A box around wrapped text keeps the full width; this closes it to the longest line, and aims the tail at the guard. */
function hug(n: HTMLElement) {
  n.style.width = ''; n.style.marginLeft = ''
  const text = document.createRange(), s = getComputedStyle(n); text.selectNodeContents(n.querySelector('span') ?? n)
  n.style.width = `${Math.ceil(Math.max(0, ...[...text.getClientRects()].map(q => q.width)) + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight)) + 1}px`
  const talk = $('.talk'), at = parseFloat(getComputedStyle(app).getPropertyValue('--gx')) - parseFloat(getComputedStyle(app).getPropertyValue('--tl'))
  const left = Math.max(0, Math.min(talk.offsetWidth - n.offsetWidth, at - n.offsetWidth * (n.id === 'line' ? .5 : .28)))
  n.style.marginLeft = `${left}px`; n.style.setProperty('--tail', `${at - left}px`)
}
const hugAll = () => { hug($('#said')); hug($('#line')) }
document.fonts.ready.then(hugAll); addEventListener('resize', hugAll)
/* Restarts a bubble's little rise. */
const pop = (n: HTMLElement) => { if (!calm.matches) n.animate({ opacity: [0, 1], transform: ['translateY(10px) scale(.96)', 'none'] }, { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }) }
function plead(message: string) {
  clearTimeout(thinking)
  $('#said span').textContent = message; hug($('#said')); pop($('#said'))
  if ($('.talk').getBoundingClientRect().top < 60) app.scrollIntoView({ block: 'start' }) // on phones the sheet can push him out of view
  if (ends) shut()
  if (calm.matches) return answer(message)
  $('#line').textContent = '…'; $('#line').classList.add('dots'); hug($('#line')); pop($('#line')); room.react('think', false)
  thinking = window.setTimeout(answer, 600, message)
}
function answer(message: string) {
  const other = /\b(tik ?tok|insta(gram)?|ig)\b/i.test(message) && !/\byou ?tube\b|\babout (tik ?tok|insta)/i.test(message)
  const v: Verdict = other ? { decision: 'chat', line: 'Only YouTube is up for parole here.', minutes: 0 } : decide({ message, app: 'YouTube', tasks: TASKS, ...day })
  // Changing the list works in the app, but here the two tasks are fixed.
  if (v.edits) v.line = 'You can change the list in the app, not here.'
  if (v.finished !== undefined) { boxes[v.finished].checked = true; tick() }
  if (v.decision === 'refuse') day.refusals++
  if (v.decision === 'ask') day.vague++
  const open = v.decision === 'open'
  if (open) {
    day.usedMinutes += v.minutes; if (v.isBreak) day.breaksTaken++
    ends = Date.now() + v.minutes * 60000; app.classList.add('open'); count(); ticking = window.setInterval(count, 1000)
  }
  speak(v.line)
  room.react(open ? 'yes' : v.decision === 'refuse' ? 'no' : v.decision === 'ask' ? 'ask' : 'flat', open)
  $('#heard').textContent = `The guard says: ${v.line}${open ? ` YouTube is open for ${v.minutes} minutes.` : ''}`
}
lock.addEventListener('click', () => { shut(); room.react('flat', false); speak('Good. Back inside.'); $('#heard').textContent = 'YouTube is locked.'; reason.focus({ preventScroll: true }) })
boxes.forEach((b) => b.addEventListener('change', () => { if (!b.checked) day.breaksTaken = Math.min(day.breaksTaken, boxes.filter((x) => x.checked).length); tick() }))
$('#plea').addEventListener('submit', (e) => {
  e.preventDefault()
  const text = reason.value.trim()
  if (!text) return reason.focus()
  plead(text); reason.value = ''
  if (matchMedia('(pointer: coarse)').matches) reason.blur() // puts the keyboard away so the guard shows
})
$$('.excuses button').forEach((b) => b.addEventListener('click', () => plead(b.textContent!)))
tick()
enter($('.parole'), 1200)

/* Lumi Cam */
const FILMS: Record<string, [string, string]> = { lm1: ['Natural', natural], lm2: ['Golden', golden], lm3: ['Disposable', disposable], lm4: ['Cine', cine], lm5: ['Mono', mono] }
const lumi = $('#lumi-stage'), wipe = $<HTMLInputElement>('#wipe')
wipe.addEventListener('input', () => { lumi.style.setProperty('--x', `${wipe.value}%`); wipe.setAttribute('aria-valuetext', `${Math.round(100 - +wipe.value)}% film`) })
let wanted = 'lm2'
$$<HTMLButtonElement>('[data-film]').forEach((btn) => btn.addEventListener('click', async () => {
  const id = btn.dataset.film!, [name, src] = FILMS[id], img = $<HTMLImageElement>('#film-img')
  wanted = id
  $$('[data-film]').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)))
  const next = new Image(); next.src = src
  try { await next.decode() } catch { return }
  if (wanted !== id) return
  const old = img.cloneNode() as HTMLImageElement
  old.removeAttribute('id'); old.alt = ''; old.className = 'fading'
  img.after(old); img.src = src
  $('#film-tag').textContent = name
  if (!calm.matches) {
    const leak = el('div', 'leak'); $('.lumi .tag').before(leak)
    leak.animate([{ opacity: 0 }, { opacity: .95, offset: .3 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }).finished.finally(() => leak.remove())
  }
  if (calm.matches) old.remove()
  else old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' }).finished.finally(() => old.remove())
}))
$$('[data-film]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.film === 'lm2')))

enter($('.cv'), 1100)

/* Email */
const copy = $<HTMLButtonElement>('#copy')
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('troygoetz10@gmail.com'); copy.textContent = 'Copied' }
  catch { copy.textContent = 'Select the address to copy' }
  setTimeout(() => { copy.textContent = 'Copy email' }, 2200)
})
