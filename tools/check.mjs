// Uses every control on the page. Run `npm run dev -- --port 5240` first.
import { chromium, webkit } from '@playwright/test'
const mode = process.argv[2] ?? 'desktop', mobile = mode === 'phone'
const b = mode === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
const ctx = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: mobile, reducedMotion: mode === 'calm' ? 'reduce' : 'no-preference' })
const p = await ctx.newPage(); p.setDefaultTimeout(8000); let bad = 0
const ok = (v, t) => { if (!v) bad++; console.log(mode, v ? 'ok  ' : 'FAIL', t) }
const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()))
await p.goto('http://localhost:5240/'); await p.waitForTimeout(mode === 'calm' ? 200 : 3000)
ok(await p.locator('.obj.after').count() === 4, 'all four opening tiles finish')
for (const id of ['filing', 'lifts', 'parole', 'lumi']) {
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.locator(`.obj[href="#${id}"]`).click(); await p.waitForTimeout(1100)
  const y = (await p.locator(`#${id} .stage`).boundingBox()).y; ok(y > 50 && y < 500, `opening ${id} lands on its demo (stage at ${Math.round(y)}px)`)
}
const dd = () => p.$$eval('.v[data-v=annual]', n => n.map(x => x.textContent)); const mo = () => p.$$eval('.v[data-v=monthly]', n => n.map(x => x.textContent).join())
await p.locator('#in-a').fill('140000'); let v = await dd(); ok(new Set(v).size === 1 && v[0] === '33,775.00' && await mo() === '2,814.58,2,814.58' && await p.locator('.v[data-v=proRata]').textContent() === '33,775.00', `income slider rewrites all three forms: ${v}`)
await p.locator('.seg label').nth(0).click(); v = await dd(); ok(new Set(v).size === 1 && v[0] === '22,967.00' && await p.locator('.x[data-x=kids1]').isVisible() && !await p.locator('.x[data-x=kids2]').isVisible() && await p.locator('.x[data-x=over]').first().isVisible(), `children changes the figure: ${v[0]}`)
ok((await p.locator('#rule').textContent()).includes('193,000'), 'cap note appears')
ok(await p.locator('.x[data-x=over]').count() === 2 && await p.locator('.x[data-x=over]').nth(1).isVisible(), 'over the cap, "does not" is ticked')
await p.locator('#in-a').fill('16000'); ok((await p.locator('#rule').textContent()).includes('low-income'), 'low-income note appears')
await p.locator('.seg label').nth(2).click(); await p.locator('#in-a').fill('24000'); await p.locator('#in-b').fill('10000'); v = await dd(); ok(new Set(v).size === 1 && v[0] === '2,454.00' && await p.locator('.v[data-v=proRata]').textContent() === '6,960.00' && (await p.locator('#rule').textContent()).includes('attorney'), `low income: owes ${v[0]}, JD-4 shows the full share and the note says so`)
await p.locator('.seg label').nth(4).click(); ok(await p.locator('.v[data-v=kids]').textContent() === '5', 'five children prints a number')
await p.locator('#in-a').fill('60000'); await p.locator('#in-b').fill('60000'); ok(await p.locator('.x[data-x=payorHigher]').isVisible() && !await p.locator('.x[data-x=otherHigher]').isVisible(), 'equal incomes tick one box')
await p.locator('#in-b').focus(); await p.keyboard.press('ArrowRight'); ok(await p.locator('#out-b').textContent() === '$61,000', 'slider works from the keyboard')
const ex = () => p.$$eval('#log .ex', n => n.map(x => x.innerText.replace(/\s+/g, ' ')))
ok((await ex()).length === 3, 'starting note gives three exercises')
for (const t of ['pull ups', 'cable row', 'pec deck']) await p.locator(`[data-add^="${t}"]`).click()
let e = await ex(); ok(e.some(x => x.includes('BW + 25 × 6') && x.includes('× 5')), 'pull ups parsed: ' + e.find(x => x.startsWith('Pull'))); ok(e.some(x => x.includes('Finish the set')), 'unclear line is flagged')
await p.locator('#note').fill('<img src=x onerror=alert(1)> 5x5\nrdl 225x5'); e = await ex(); ok(e.some(x => x.includes('Romanian Deadlift')) && await p.locator('#log img').count() === 0, 'typed HTML stays text')
await p.locator('#note').fill(''); ok((await ex())[0].startsWith('Type an exercise'), 'empty state'); await p.locator('#note-reset').click(); ok((await ex()).length === 3, 'start over')
if (mobile) for (const s of ['#in-a', '#wipe']) {
  await p.locator(s).evaluate(n => n.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(300)
  const c = await ctx.newCDPSession(p), r = await p.locator(s).boundingBox(), was = await p.locator(s).inputValue(), y0 = await p.evaluate(() => scrollY), X = Math.round(r.x + r.width * .8), Y = Math.round(r.y + r.height / 2)
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X, y: Y }] })
  for (let i = 1; i < 9; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X, y: Y - i * 22 }] }); await p.waitForTimeout(16) }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400)
  ok(await p.locator(s).inputValue() === was && await p.evaluate(() => scrollY) > y0 + 40, `swiping over ${s} scrolls and leaves it at ${was} (now ${await p.locator(s).inputValue()})`)
}
const line = () => p.locator('#line').textContent(), isOpen = () => p.locator('#guard').evaluate(n => n.classList.contains('open'))
const ask = async t => { await p.locator('#reason').fill(t); await p.locator('#reason').press('Enter'); await p.waitForTimeout(1000) }, pick = async i => { await p.locator('.excuses button').nth(i).click(); await p.waitForTimeout(1000) }
await pick(0); ok((await line()).includes('Nope') && !await isOpen(), 'putting it off is refused: ' + await line())
await pick(3); ok(await line() === 'Finish one thing, then ask me again.', 'no break before anything is done')
await p.screenshot({ path: `.impeccable/shots/${mode}-no.png` })
await pick(1); await p.waitForTimeout(1200); ok(await isOpen() && /^(10:00|9:5\d)$/.test(await p.locator('#clock').textContent()), 'a real reason opens it for ten minutes')
await p.screenshot({ path: `.impeccable/shots/${mode}-yes.png` })
await p.locator('#lock').click(); ok(!await isOpen() && await p.locator('#clock').textContent() === 'Locked', 'Lock it up puts it back')
await ask('i finished the gym'); ok(await p.locator('[data-task="1"]').isChecked() && !await isOpen(), 'saying a task is done ticks it')
await ask('i need a break'); ok(await isOpen() && /^(5:00|4:5\d)$/.test(await p.locator('#clock').textContent()), 'one finished task earns a break')
await ask('i need a break'); ok(!await isOpen(), 'but only one')
await ask('<img src=x onerror=alert(1)>'); ok(await p.locator('.talk img').count() === 0 && (await p.locator('#heard').textContent()).startsWith('The guard says'), 'typed HTML stays text')
await p.locator('#plea button').click(); ok(await p.locator('#said').textContent() === '<img src=x onerror=alert(1)>', 'an empty reason is ignored')
ok(await p.locator('.talk').evaluate(n => n.scrollHeight <= n.clientHeight + 8), 'his words fit')
await p.locator('#wipe').scrollIntoViewIfNeeded(); const box = await p.locator('#lumi-stage').boundingBox()
await p.mouse.move(box.x + box.width * .4, box.y + box.height * .4); await p.mouse.down(); await p.mouse.move(box.x + box.width * .75, box.y + box.height * .4, { steps: 5 }); await p.mouse.up()
const x = parseFloat(await p.locator('#lumi-stage').evaluate(n => n.style.getPropertyValue('--x'))); ok(Math.abs(x - 75) < 2, `dragging follows the pointer (${x}%)`)
for (const [i, n] of ['Natural', 'Golden', 'Disposable', 'Cine', 'Mono'].entries()) { await p.locator('[data-film]').nth(i).click(); await p.waitForFunction(n => document.querySelector('#film-tag').textContent === n && !document.querySelector('.fading'), n, { timeout: 3000 }).catch(() => {}); ok(await p.locator('#film-tag').textContent() === n && await p.locator('.fading').count() === 0, `film ${n}`) }
await p.screenshot({ path: `.impeccable/shots/${mode}-mono.png` })
const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor), was = await bg()
await p.locator('#theme').click(); await p.waitForTimeout(500); ok(await bg() !== was, 'theme switches'); const now = await bg(); await p.reload(); ok(await bg() === now, 'theme is remembered')
if (mode === 'desktop') { await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await p.locator('#copy').click(); ok(await p.evaluate(() => navigator.clipboard.readText()) === 'troygoetz10@gmail.com', 'email copies') }
const off = await p.$$eval('.v', ns => ns.map(n => { const r = document.createRange(); r.selectNodeContents(n); const t = r.getBoundingClientRect(), b = n.getBoundingClientRect(); return [n.dataset.v, Math.abs(t.x + t.width / 2 - b.x - b.width / 2), t.width - b.width] }))
ok(off.every(o => o[1] < 1.5 && o[2] < 3), 'every typed answer is centered and fits its blank ' + JSON.stringify(off.filter(o => o[1] >= 1.5 || o[2] >= 3)))
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll')
const r = await ctx.request.get('http://localhost:5240/Troy_Goetz_Resume.pdf'); ok(r.ok() && (await r.body()).subarray(0, 4).toString() === '%PDF', 'resume opens')
ok(errors.length === 0, `no errors ${errors}`); await b.close(); process.exit(bad ? 1 : 0)
