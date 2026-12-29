// Draws Parole's room, ported from App/Stage.swift. Everything sits on a grid of 130 by 156 art pixels.
export type Mood = 'flat' | 'yes' | 'no' | 'ask'
const INK = '#1b2114', MID = '#5c6b3d', SOFT = '#9aaa66', BG = '#c3cf8d', CARD = '#f8faf0'
const W = 130, FL = 148, CH = 40, CW = 40, K = 4

export function drawRoom(canvas: HTMLCanvasElement, calm: MediaQueryList) {
  const c = canvas.getContext('2d')!
  let mood: Mood = 'no', bar = 0, goal = 0, since = -1e4, last = 0, seen = false, frame = 0
  const r = (x: number, y: number, w: number, h: number, tone: string) => { if (w > 0 && h > 0) { c.fillStyle = tone; c.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K) } }

  function cell(i: number, up: number, shake: number) {
    const x = 4 + i * (CW + 1), h = CH - 6, q = i === 0 ? shake : 0, m = x + CW / 2
    r(x, 2, CW, CH - 2, INK); r(x + 2, 4, CW - 4, h, BG)
    for (const b of [6, 13, CW - 15, CW - 8]) r(x + b + q, 4, 2, Math.round((h - 3) * (1 - up)) + 3, MID)
    if (up > .5) { r(x + 9, h - 3, CW - 18, 3, SOFT); r(x + 10, h, 2, 4, SOFT); r(x + CW - 12, h, 2, 4, SOFT); return }
    r(x + 2, 10, CW - 4, 2, MID)
    r(m - 7, CH - 21, 14, 14, INK); r(m - 6, CH - 20, 12, 12, CARD); r(m - 4, CH - 7, 2, 4, INK); r(m + 2, CH - 7, 2, 4, INK)
    if (i === 0) { r(m - 3, CH - 18, 2, 8, INK); r(m - 1, CH - 17, 2, 6, INK); r(m + 1, CH - 16, 2, 4, INK); r(m + 3, CH - 15, 1, 2, INK) }             // play
    if (i === 1) { r(m, CH - 18, 1, 7, INK); r(m - 3, CH - 13, 3, 3, INK); r(m + 1, CH - 17, 2, 2, INK) }              // note
    if (i === 2) { r(m - 4, CH - 17, 8, 7, INK); r(m - 2, CH - 15, 4, 3, CARD); r(m - 1, CH - 18, 3, 1, INK) }         // camera
    r(m - 4 + q, 8, 8, 7, INK); r(m - 3 + q, 5, 6, 3, INK); r(m - 1 + q, 6, 2, 2, BG); r(m - 1 + q, 10, 2, 3, BG)     // lock
  }
  function guard(shake: number, blink: boolean) {
    const X = 48 + shake, Y = FL - 42
    r(X + 2, Y + 10, 30, 27, INK); r(X, Y + 13, 34, 21, INK); r(X + 4, Y + 12, 26, 23, SOFT); r(X + 2, Y + 15, 30, 17, SOFT)
    r(X + 2, Y + 16, 2, 15, MID); r(X + 5, Y + 33, 24, 2, MID)
    r(X + 7, Y + 1, 20, 9, INK); r(X + 9, Y, 16, 2, INK); r(X + 9, Y + 2, 16, 5, MID); r(X + 15, Y + 2, 4, 4, BG); r(X + 16, Y + 3, 2, 2, INK); r(X + 3, Y + 9, 34, 3, INK)
    r(X + 5, Y + 27, 3, 2, MID); r(X + 26, Y + 27, 3, 2, MID)
    for (const [i, e] of [X + 9, X + 20].entries()) {
      if (mood === 'yes') { r(e, Y + 21, 1, 2, INK); r(e + 1, Y + 20, 3, 1, INK); r(e + 4, Y + 21, 1, 2, INK); continue }
      if (blink) { r(e, Y + 21, 5, 1, INK); continue }
      const by = Y + (mood === 'ask' ? 15 : 17), h = mood === 'no' ? 3 : mood === 'ask' ? 5 : 4
      if (mood === 'no') { r(e - 1 + (i ? 0 : 4), by + 1, 3, 2, INK); r(e - 1 + (i ? 2 : 0), by, 5, 2, INK) }
      else r(e - 1, by - (mood === 'ask' && i ? 1 : 0), 7, 2, INK)
      r(e + .5, Y + 24 - h, 4, h, INK)
    }
    if (mood === 'yes') { r(X + 13, Y + 26, 2, 1, INK); r(X + 14, Y + 27, 6, 1, INK); r(X + 19, Y + 26, 2, 1, INK) }
    else if (mood === 'no') { r(X + 14, Y + 27, 6, 1, INK); r(X + 13, Y + 28, 1, 1, INK); r(X + 20, Y + 28, 1, 1, INK) }
    else r(X + 14, Y + 28, 6, 1, INK)
    for (const l of [7, 21]) { r(X + l, Y + 37, 6, 5, INK); r(X + l, FL - 3, 8, 3, INK) }
    r(X + 34, Y + 22, 3, 5, INK)
    const x = X + 39, y = Y + 26
    r(x - 3, y - 6, 6, 6, INK); r(x - 1, y - 4, 2, 2, BG); r(x - 1, y, 2, 8, INK); r(x + 1, y + 4, 2, 1, INK); r(x + 1, y + 6, 2, 2, INK)
  }
  function draw(t: number) {
    const age = t - since, still = calm.matches, wag = !still && age < 420 ? (Math.floor(age / 70) % 2 ? 1 : -1) : 0
    c.fillStyle = BG; c.fillRect(0, 0, canvas.width, canvas.height)
    for (const [x, y] of [[8, 66], [104, 58], [98, 88], [5, 98]]) { r(x, y, 8, 1, SOFT); r(x + 4, y + 3, 8, 1, SOFT) }
    for (let i = 0; i < 3; i++) cell(i, i ? 0 : bar, mood === 'no' ? wag : 0)
    const d = W - 22
    r(d, FL - 42, 20, 42, INK); r(d + 3, FL - 39, 14, 39, MID); r(d + 5, FL - 35, 10, 8, INK); r(d + 6, FL - 34, 8, 6, SOFT); r(d + 13, FL - 19, 2, 3, INK)
    r(3, FL - 15, 19, 3, INK); r(5, FL - 12, 2, 12, INK); r(18, FL - 12, 2, 12, INK); r(7, FL - 21, 6, 6, INK); r(13, FL - 20, 2, 1, INK); r(14, FL - 19, 1, 2, INK); r(13, FL - 17, 2, 1, INK)
    const s = still ? 0 : Math.floor(t / 500) % 2; r(8 + s, FL - 25, 1, 2, MID); r(11 - s, FL - 27, 1, 2, MID)
    r(0, FL, W, 2, INK); for (let i = 0; i < 10; i++) r(i * 14 + (i % 2) * 3, FL + 4 + (i % 2) * 2, 6, 1, MID)
    guard(mood === 'no' ? wag : 0, !still && mood !== 'no' && t % 4700 < 130)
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
  draw(0)
  return { react(next: Mood, open: boolean) { mood = next; goal = open ? 1 : 0; since = performance.now(); wake() } }
}
