// Checks that the income controls stay inside their paper at every width: node tools/fits.mjs
import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage(); let bad = 0
await p.goto('http://localhost:5240/'); await p.locator('#in-a').fill('250000'); await p.locator('#in-b').fill('250000'); await p.locator('.seg label').nth(4).click()
for (const width of [320, 360, 390, 700, 701, 820, 861, 900, 1024, 1200, 1280, 1440, 1480, 1481, 1920]) {
  await p.setViewportSize({ width, height: 900 }); await p.waitForTimeout(120)
  const room = await p.evaluate(() => { const s = document.querySelector('.inputs'), edge = s.getBoundingClientRect().right; return Math.round(Math.min(...[...s.querySelectorAll('span,output,strong,p,legend')].map(n => { const r = document.createRange(); r.selectNodeContents(n); return edge - r.getBoundingClientRect().right }))) })
  if (room < 8) bad++; console.log(width, room < 8 ? 'FAIL' : 'ok', `${room}px to spare`)
}
await b.close(); process.exit(bad ? 1 : 0)
