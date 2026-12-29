// Draws Parole's guardroom, based on App/Stage.swift, across the full width of the page.
// Wide screens are 288 art pixels across with the cells on the floor; narrow ones are 130, with the cells on the wall.
export type Mood = 'flat' | 'yes' | 'no' | 'ask' | 'think'
const INK = '#24150c', FACE = '#dcb071', SHADE = '#a8703c', TEAL = '#2f625e', CARD = '#fbf0d8', BRASS = '#e5b455'
const WALL = '#b08050', MORTAR = '#9a6b3f', LIGHT = '#bd8d5a', BASE = '#6d432a', FLOOR = '#54331f', PLANK = '#452817', HOLE = '#38210f', BAR = '#8c5c35', EDGE = '#b98650'

export function drawRoom(canvas: HTMLCanvasElement, calm: MediaQueryList) {
  const c = canvas.getContext('2d')!, back = document.createElement('canvas'), stage = canvas.parentElement!
  let K = 4, W = 0, H = 0, FL = 0, GX = 0, CW = 0, CH = 0, CX = 0, CY = 0, wide = true, pen = c
  let mood: Mood = 'no', bar = 0, goal = 0, since = -1e4, last = 0, seen = false, frame = 0
  const r = (x: number, y: number, w: number, h: number, tone: string) => { if (w > 0 && h > 0) { pen.fillStyle = tone; pen.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K) } }

  const sill = () => Math.max(6, Math.round((FL - CH) / 2) - 18) // top of the window

  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    wide = matchMedia('(min-width:901px)').matches
    for (const x of [canvas, back]) { x.width = Math.round(w * dpr); x.height = Math.round(h * dpr) }
    K = Math.max(1, wide ? Math.min(Math.round(canvas.width / 288), Math.floor(canvas.height / 118)) : Math.round(canvas.width / 130)); W = Math.ceil(canvas.width / K); H = Math.ceil(canvas.height / K)
    FL = H - (wide ? 17 + Math.round(Math.max(0, H - 140) * .6) : 13); CW = wide ? 34 : 38; CH = wide ? 56 : 38
    const off = wide && w > 2000 ? Math.max(0, Math.round((W - 280) / 2)) : 0 // huge screens: keep everyone together in the middle
    CX = wide ? 12 + off : Math.round((W - 3 * CW - 4) / 2); CY = wide ? FL : 42
    GX = wide ? CX + 3 * (CW + 2) + 21 : Math.round(W / 2) - 19
    const px = (n: number) => `${n * K / dpr}px`
    for (const [k, v] of Object.entries({ '--gx': GX + 17, '--gy': FL - 45, '--cx': CX, '--cy': wide ? CY - CH - 1 : CY + 1, '--cw': CW, '--tl': wide ? CX + 3 * (CW + 2) + 1 : 4, '--cg': 2, '--off': off, '--wx': CX + 2 * CW - 4, '--wy': sill(), '--ww': wide ? 30 : 0, '--wh': wide ? 24 : 0 })) stage.style.setProperty(k, px(v))
    backdrop(); draw(performance.now())
  }
  /** Everything that never moves: bricks, window, floor, and the light falling through. */
  function backdrop() {
    pen = back.getContext('2d')!
    r(0, 0, W, H, WALL)
    for (let y = 0, n = 0; y < FL - 12; y += 8, n++) {
      r(0, y + 7, W, 1, MORTAR)
      for (let x = (n % 2) * 9 - 9; x < W; x += 18) { r(x, y, 1, 7, MORTAR); if ((x * 7 + n * 13) % 5 === 0) r(x + 1, y, 17, 1, LIGHT) }
    }
    r(0, FL - 12, W, 12, BASE); r(0, FL - 13, W, 1, INK); r(0, FL - 11, W, 1, SHADE)
    r(0, FL, W, H - FL, FLOOR); r(0, FL, W, 1, INK)
    for (let y = FL + 5, n = 0; y < H; y += 5, n++) { r(0, y, W, 1, PLANK); for (let x = 20 + n * 17; x < W; x += 52) r(x, y - 4, 1, 4, PLANK) }
    const wx = CX + 2 * CW - 4, wy = sill()
    // The beam lands on the wall and floor only, so the cells and the guard keep their blacks.
    const g = pen; g.save(); g.globalCompositeOperation = 'screen'; g.filter = `blur(${K * 2}px)`
    const from = wx, to = GX - 22, span = 30
    const beam = g.createLinearGradient(from * K, 0, to * K, FL * K); beam.addColorStop(0, 'rgb(255 214 130/.55)'); beam.addColorStop(1, 'rgb(255 176 84/.16)')
    g.fillStyle = beam; g.beginPath(); g.moveTo(from * K, (wy + 6) * K); g.lineTo((from + span) * K, (wy + 6) * K); g.lineTo((to + span * 2.6) * K, (FL + 8) * K); g.lineTo(to * K, (FL + 8) * K); if (wide) g.fill()
    g.filter = 'none'; const mid = GX + 17, pool = g.createRadialGradient(mid * K, (FL - 26) * K, 0, mid * K, (FL - 26) * K, (wide ? 62 : 58) * K)
    pool.addColorStop(0, 'rgb(255 196 104/.42)'); pool.addColorStop(1, 'rgb(255 170 80/0)'); g.fillStyle = pool; g.fillRect(0, 0, back.width, back.height)
    g.restore()
    if (wide) {
      r(wx - 2, wy - 2, 34, 28, INK); r(wx - 4, wy + 24, 38, 3, INK); r(wx - 3, wy + 24, 36, 1, SHADE)
      for (const [i, t] of ['#fbe3a0', '#fde8ac', '#ffedb8', '#ffdc90', '#f5b05c', '#e78f49', '#c96f3f', '#3f6c68'].entries()) r(wx, wy + i * 3, 30, 3, t)
      r(wx + 12, wy + 11, 7, 7, '#fff6d8'); for (const b of [6, 14, 22]) r(wx + b, wy, 2, 24, INK); r(wx, wy + 11, 30, 1, INK)
    }
    pen = c
  }
  /** An app with its little legs. x is its middle, y the ground. */
  function app(i: number, x: number, y: number, step: number) {
    x = Math.round(x); y = Math.round(y)
    r(x - 4 + step, y - 4, 2, 4, INK); r(x + 2 - step, y - 4, 2, 4 - step, INK)
    r(x - 7, y - 18, 14, 14, INK); r(x - 6, y - 17, 12, 12, CARD)
    if (i === 0) { r(x - 3, y - 15, 2, 8, INK); r(x - 1, y - 14, 2, 6, INK); r(x + 1, y - 13, 2, 4, INK); r(x + 3, y - 12, 1, 2, INK) } // play
    if (i === 1) { r(x, y - 15, 1, 7, INK); r(x - 3, y - 10, 3, 3, INK); r(x + 1, y - 14, 2, 2, INK) }                                // note
    if (i === 2) { r(x - 4, y - 14, 8, 7, INK); r(x - 2, y - 12, 4, 3, CARD); r(x - 1, y - 15, 3, 1, INK) }                          // camera
  }
  function cell(i: number, up: number, shake: number) {
    const x = CX + i * (CW + 2), y = CY - CH, q = i === 0 ? shake : 0, m = x + CW / 2, free = up > 0 && i === 0
    r(x, y, CW, CH, INK); r(x + 2, y + 2, CW - 4, CH - 4, HOLE); r(x + 2, CY - 6, CW - 4, 4, '#4a2d18')
    r(m - 8, CY - 10, 16, 2, SHADE); r(m - 7, CY - 8, 2, 4, SHADE); r(m + 5, CY - 8, 2, 4, SHADE)
    const len = Math.round((CH - 6) * (1 - up)) + 2
    for (let b = wide ? 4 : 6; b < CW - 4; b += 6) { r(x + b + q, y + 2, 2, len, BAR); r(x + b + q, y + 2, 1, len, EDGE) }
    if (free) return
    app(i, m, CY - 3, 0)
    r(x + 2, y + 13, CW - 4, 2, BAR); r(x + 2, y + 13, CW - 4, 1, EDGE)
    r(m - 4 + q, y + 11, 8, 7, INK); r(m - 3 + q, y + 12, 6, 5, BRASS); r(m - 3 + q, y + 8, 6, 3, INK); r(m - 1 + q, y + 9, 2, 2, HOLE); r(m - 1 + q, y + 13, 2, 3, INK)
  }
  function guard(shake: number, blink: boolean) {
    const X = GX + shake, Y = FL - 40
    r(X - 2, FL + 1, 40, 2, PLANK)
    r(X + 2, Y + 10, 30, 27, INK); r(X, Y + 13, 34, 21, INK); r(X + 4, Y + 12, 26, 23, FACE); r(X + 2, Y + 15, 30, 17, FACE)
    r(wide ? X + 30 : X + 2, Y + 16, 2, 15, SHADE); r(X + 5, Y + 33, 24, 2, SHADE)
    r(X + 7, Y + 1, 20, 9, INK); r(X + 9, Y, 16, 2, INK); r(X + 9, Y + 2, 16, 5, TEAL); r(X + 15, Y + 2, 4, 4, BRASS); r(X + 16, Y + 3, 2, 2, INK); r(X + 3, Y + 9, 34, 3, INK)
    if (wide) { r(X + 2, Y + 15, 1, 17, '#ffe3a3'); r(X + 4, Y + 12, 1, 3, '#ffe3a3'); r(X + 9, Y + 2, 1, 5, '#7fb3a6') } // sun from the window
    r(X + 5, Y + 27, 3, 2, '#cf7d4b'); r(X + 26, Y + 27, 3, 2, '#cf7d4b')
    for (const [i, e] of [X + 9, X + 20].entries()) {
      if (mood === 'yes') { r(e, Y + 21, 1, 2, INK); r(e + 1, Y + 20, 3, 1, INK); r(e + 4, Y + 21, 1, 2, INK); continue }
      if (blink) { r(e, Y + 21, 5, 1, INK); continue }
      const by = Y + (mood === 'ask' || mood === 'think' ? 15 : 17), h = mood === 'no' ? 3 : mood === 'ask' ? 5 : 4
      if (mood === 'no') { r(e - 1 + (i ? 0 : 4), by + 1, 3, 2, INK); r(e - 1 + (i ? 2 : 0), by, 5, 2, INK) }
      else r(e - 1, by - (mood === 'ask' && i ? 1 : 0), 7, 2, INK)
      r(e + .5, mood === 'think' ? Y + 18 : Y + 24 - h, 4, h, INK)
    }
    if (mood === 'yes') { r(X + 13, Y + 26, 2, 1, INK); r(X + 14, Y + 27, 6, 1, INK); r(X + 19, Y + 26, 2, 1, INK) }
    else if (mood === 'no') { r(X + 14, Y + 27, 6, 1, INK); r(X + 13, Y + 28, 1, 1, INK); r(X + 20, Y + 28, 1, 1, INK) }
    else r(X + 14, Y + 28, 6, 1, INK)
    for (const l of [7, 21]) { r(X + l, Y + 37, 6, 5, INK); r(X + l, FL - 1, 8, 3, INK) }
    r(X + 34, Y + 22, 3, 5, INK)
    const x = X + 39, y = Y + 26
    r(x - 4, y - 7, 8, 8, INK); r(x - 3, y - 6, 6, 6, BRASS); r(x - 1, y - 4, 2, 2, INK); r(x - 2, y + 1, 4, 9, INK); r(x - 1, y, 2, 9, BRASS); r(x + 1, y + 3, 3, 3, INK); r(x + 1, y + 4, 2, 1, BRASS); r(x + 1, y + 6, 3, 3, INK); r(x + 1, y + 7, 2, 1, BRASS)
  }
  function draw(t: number) {
    if (!W) return
    const age = t - since, still = calm.matches, wag = !still && age < 420 ? (Math.floor(age / 70) % 2 ? 1 : -1) : 0
    c.drawImage(back, 0, 0)
    for (let i = 0; i < 3; i++) cell(i, i ? 0 : bar, mood === 'no' ? wag : 0)
    guard(mood === 'no' ? wag : 0, !still && mood !== 'no' && mood !== 'think' && t % 4700 < 130)
    // Bars up, a hop out of the cell, then a stroll past the guard and out of sight.
    const out = age - 220, far = wide ? 1500 : 900
    if (goal && !still && out < 460 + far) {
      const hop = Math.min(1, Math.max(0, out / 460)), walk = Math.max(0, (out - 460) / far), x0 = CX + CW / 2, x1 = x0 + (wide ? 14 : 0)
      app(0, x0 + (x1 - x0) * hop + (W + 12 - x1) * walk, CY - 3 + (FL + 5 - CY + 3) * hop * hop - (wide ? 34 : 18) * hop * (1 - hop), walk > 0 ? Math.floor(t / 90) % 2 : 0)
    }
  }
  function loop(t: number) {
    if (calm.matches) bar = goal
    else bar += Math.sign(goal - bar) * Math.min(Math.abs(goal - bar), (t - last) / 240)
    last = t; draw(t)
    frame = seen && !calm.matches ? requestAnimationFrame(loop) : 0
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop) } }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake() }).observe(canvas)
  calm.addEventListener('change', wake)
  new ResizeObserver(size).observe(canvas); size()
  return { react(next: Mood, open: boolean) { mood = next; goal = open ? 1 : 0; since = performance.now(); wake() } }
}
