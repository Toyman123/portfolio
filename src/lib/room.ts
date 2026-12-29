// Draws Parole's room, ported from App/Stage.swift. Everything sits on a grid of 98 by 135 art pixels.
export type Mood = 'flat' | 'yes' | 'no' | 'ask' | 'think'
// The page's paper and ink, in place of the app's green.
const INK = '#2b1a10', MID = '#8a5a34', SOFT = '#c9a877', BG = '#ecdcb8', CARD = '#fbf5e6'
const W = 98, FL = 131, CH = 36, CW = 30, K = 4, GX = 28

export function drawRoom(canvas: HTMLCanvasElement, calm: MediaQueryList) {
  const c = canvas.getContext('2d')!
  let mood: Mood = 'no', bar = 0, goal = 0, since = -1e4, last = 0, seen = false, frame = 0
  const r = (x: number, y: number, w: number, h: number, tone: string) => { if (w > 0 && h > 0) { c.fillStyle = tone; c.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K) } }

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
    const x = 3 + i * (CW + 1), h = CH - 6, q = i === 0 ? shake : 0, m = x + CW / 2
    r(x, 2, CW, CH - 2, INK); r(x + 2, 4, CW - 4, h, BG)
    for (const b of [4, 9, CW - 11, CW - 6]) r(x + b + q, 4, 2, Math.round((h - 3) * (1 - up)) + 3, MID)
    if (up > 0 && i === 0) { r(x + 9, h - 3, CW - 18, 3, SOFT); r(x + 10, h, 2, 4, SOFT); r(x + CW - 12, h, 2, 4, SOFT); return }
    r(x + 2, 10, CW - 4, 2, MID)
    app(i, m, CH - 3, 0)
    r(m - 4 + q, 8, 8, 7, INK); r(m - 3 + q, 5, 6, 3, INK); r(m - 1 + q, 6, 2, 2, BG); r(m - 1 + q, 10, 2, 3, BG)     // lock
  }
  function guard(shake: number, blink: boolean) {
    const X = GX + shake, Y = FL - 42
    r(X + 2, Y + 10, 30, 27, INK); r(X, Y + 13, 34, 21, INK); r(X + 4, Y + 12, 26, 23, SOFT); r(X + 2, Y + 15, 30, 17, SOFT)
    r(X + 2, Y + 16, 2, 15, MID); r(X + 5, Y + 33, 24, 2, MID)
    r(X + 7, Y + 1, 20, 9, INK); r(X + 9, Y, 16, 2, INK); r(X + 9, Y + 2, 16, 5, MID); r(X + 15, Y + 2, 4, 4, BG); r(X + 16, Y + 3, 2, 2, INK); r(X + 3, Y + 9, 34, 3, INK)
    r(X + 5, Y + 27, 3, 2, MID); r(X + 26, Y + 27, 3, 2, MID)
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
    for (const l of [7, 21]) { r(X + l, Y + 37, 6, 5, INK); r(X + l, FL - 3, 8, 3, INK) }
    r(X + 34, Y + 22, 3, 5, INK)
    const x = X + 39, y = Y + 26
    r(x - 3, y - 6, 6, 6, INK); r(x - 1, y - 4, 2, 2, BG); r(x - 1, y, 2, 8, INK); r(x + 1, y + 4, 2, 1, INK); r(x + 1, y + 6, 2, 2, INK)
  }
  function draw(t: number) {
    const age = t - since, still = calm.matches, wag = !still && age < 420 ? (Math.floor(age / 70) % 2 ? 1 : -1) : 0
    c.fillStyle = BG; c.fillRect(0, 0, canvas.width, canvas.height)
    for (const [x, y] of [[6, 58], [80, 54], [84, 80], [3, 86]]) { r(x, y, 8, 1, SOFT); r(x + 4, y + 3, 8, 1, SOFT) }
    for (let i = 0; i < 3; i++) cell(i, i ? 0 : bar, mood === 'no' ? wag : 0)
    const d = W - 22
    // Bars up, a hop down from the cell, then out of the door.
    const out = goal && !still ? age - 220 : -1, hop = Math.min(1, out / 460), walk = Math.min(1, Math.max(0, (out - 460) / 620)), door = out > 300 && out < 1300
    r(d, FL - 42, 20, 42, INK)
    if (door) { r(d + 3, FL - 39, 14, 39, INK); r(d + 3, FL - 39, 4, 39, MID); r(d + 4, FL - 20, 2, 2, BG) }
    else { r(d + 3, FL - 39, 14, 39, MID); r(d + 5, FL - 35, 10, 8, INK); r(d + 6, FL - 34, 8, 6, SOFT); r(d + 13, FL - 19, 2, 3, INK) }
    r(3, FL - 15, 19, 3, INK); r(5, FL - 12, 2, 12, INK); r(18, FL - 12, 2, 12, INK); r(7, FL - 21, 6, 6, INK); r(13, FL - 20, 2, 1, INK); r(14, FL - 19, 1, 2, INK); r(13, FL - 17, 2, 1, INK)
    const s = still ? 0 : Math.floor(t / 500) % 2; r(8 + s, FL - 25, 1, 2, MID); r(11 - s, FL - 27, 1, 2, MID)
    r(0, FL, W, 2, INK); for (let i = 0; i < 10; i++) r(i * 14 + (i % 2) * 3, FL + 3, 6, 1, MID)
    guard(mood === 'no' ? wag : 0, !still && mood !== 'no' && mood !== 'think' && t % 4700 < 130)
    if (goal && !still && out < 1080) {
      const p = Math.max(0, hop), x = 18 + (64 - 18) * p + (d + 10 - 64) * walk, y = CH - 3 + (FL - CH + 3) * p * p - 14 * 4 * p * (1 - p) * .5
      app(0, x, y, walk > 0 ? Math.floor(t / 90) % 2 : 0)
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
  draw(0)
  return { react(next: Mood, open: boolean) { mood = next; goal = open ? 1 : 0; since = performance.now(); wake() } }
}
