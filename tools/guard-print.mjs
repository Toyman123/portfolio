// Makes Parole's opening print from the demo's own screen: node tools/guard-print.mjs (dev server on 5240)
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' })
await p.goto('http://localhost:5240/'); await p.waitForTimeout(1500); await p.addStyleTag({ content: 'body::before,.sheet-p,.nav{display:none!important}' })
await p.locator('.parole').scrollIntoViewIfNeeded(); await p.waitForTimeout(800)
await p.locator('#said').evaluate(n => { n.style.display = 'none' }); await p.locator('#line').evaluate(n => { n.textContent = 'Nope.'; n.style.cssText = 'width:auto;font-size:1.6rem;--tail:50%'; n.style.margin = '0'; n.parentElement.style.cssText = 'left:var(--gx);right:auto;width:auto;translate:-50% -100%' })
const r = await p.locator('.parole').boundingBox(), x = parseFloat(await p.locator('.parole').evaluate(n => n.style.getPropertyValue('--gx'))) + 18, h = r.height - 170
const shot = (await p.screenshot({ clip: { x: x - h * .355, y: r.y + 150, width: h * .71, height: h } })).toString('base64')
for (const [name, w] of [['guard-original', 1000], ['guard-film', 1000], ['guard-original-s', 560], ['guard-film-s', 560]]) {
  const u = await p.evaluate(async ([s, w, film]) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode()
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / .71); const g = c.getContext('2d')
    if (!film) g.filter = 'saturate(.35) brightness(1.06)'
    g.drawImage(i, 0, 0, c.width, c.height); g.filter = 'none'
    if (film) {
      const v = g.createRadialGradient(w * .5, c.height * .5, w * .3, w * .5, c.height * .5, w * .95); v.addColorStop(0, 'rgb(255 190 90/.05)'); v.addColorStop(1, 'rgb(90 35 5/.4)')
      g.globalCompositeOperation = 'multiply'; g.fillStyle = v; g.fillRect(0, 0, w, c.height)
      const d = g.getImageData(0, 0, w, c.height); let n = 7
      for (let k = 0; k < d.data.length; k += 4) { n = (n * 16807) % 2147483647; const e = (n / 2147483647 - .5) * 30; for (let q = 0; q < 3; q++) d.data[k + q] += e }
      g.putImageData(d, 0, 0)
    }
    return c.toDataURL('image/webp', .8)
  }, [shot, w, name.includes('film')])
  const d = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`src/assets/${name}.webp`, d); console.log(name, d.length)
}
await b.close()
