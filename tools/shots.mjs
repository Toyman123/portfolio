// node tools/shots.mjs <width> <height> <light|dark> <name>
import { chromium } from '@playwright/test'
const [w, h, theme, name] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome' })
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, colorScheme: theme, hasTouch: +w < 700, isMobile: +w < 700 })).newPage()
p.on('console', m => m.type() === 'error' && console.log(name, 'console:', m.text())); p.on('pageerror', e => console.log(name, 'error:', e.message))
await p.goto('http://localhost:5240/'); await p.waitForTimeout(3600)
await p.screenshot({ path: `.impeccable/shots/${name}-0top.png` })
for (const s of ['filing', 'lifts', 'rotblock', 'lumi', 'background']) {
  await p.evaluate(s => document.getElementById(s).scrollIntoView({ behavior: 'instant' }), s); await p.waitForTimeout(500)
  if (+w < 700) { const box = await p.locator('#' + s).boundingBox(); await p.locator('#' + s).screenshot({ path: `.impeccable/shots/${name}-${s}.png` }) }
  else await p.screenshot({ path: `.impeccable/shots/${name}-${s}.png` })
}
await p.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })); await p.waitForTimeout(300); await p.screenshot({ path: `.impeccable/shots/${name}-z.png` })
console.log(name, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth))
await b.close()
