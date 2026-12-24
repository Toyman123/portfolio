import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' })
await Promise.all([['desktop', 1440, 900, 'light'], ['desktop-dark', 1440, 900, 'dark'], ['mobile', 390, 844, 'light'], ['mobile-dark', 390, 844, 'dark']].map(async ([n, w, h, colorScheme]) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, colorScheme, reducedMotion: 'reduce' })).newPage()
  await p.goto('http://localhost:5240/'); await p.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager' })); await p.waitForTimeout(900)
  if (n === 'mobile') console.log('films overflow', await p.locator('.films').evaluate(x => x.scrollWidth - x.clientWidth))
  await p.screenshot({ path: `.impeccable/review/${n}.png`, fullPage: true })
}))
await b.close()
