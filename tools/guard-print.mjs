// Makes Parole's opening print from the demo's own screen: node tools/guard-print.mjs (dev server on 5240)
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 4, colorScheme: 'light', reducedMotion: 'reduce' })
await p.goto('http://localhost:5240/'); await p.addStyleTag({ content: 'body::before{display:none!important}' })
await p.locator('#guard').scrollIntoViewIfNeeded(); await p.waitForTimeout(800)
const r = await p.locator('#guard').boundingBox(), shot = (await p.screenshot({ clip: { x: r.x + 2, y: r.y + 2, width: 292, height: 412 } })).toString('base64')
for (const [name, w] of [['guard-original', 1000], ['guard-film', 1000], ['guard-original-s', 560], ['guard-film-s', 560]]) {
  const u = await p.evaluate(async ([s, w, film]) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode()
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 412 / 292); const g = c.getContext('2d')
    if (!film) g.filter = 'saturate(.35) brightness(1.06)'
    g.drawImage(i, 0, 0, c.width, c.height); g.filter = 'none'
    if (film) {
      const v = g.createRadialGradient(w * .5, c.height * .5, w * .3, w * .5, c.height * .5, w * .95); v.addColorStop(0, 'rgb(255 190 90/.16)'); v.addColorStop(1, 'rgb(90 35 5/.62)')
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
