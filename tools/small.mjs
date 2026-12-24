// Makes 560px copies of the opening photos for phones: node tools/small.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage(), dir = 'src/assets/'
for (const n of ['forms-original', 'forms-lm3', 'gym-original', 'gym-lm4', 'phone-original', 'phone-lm3', 'rooftop-original', 'rooftop-lm2']) {
  const u = await p.evaluate(async ([s, w]) => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * i.height / i.width); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .76) }, ['data:image/webp;base64,' + readFileSync(`${dir}${n}.webp`).toString('base64'), n.startsWith('rooftop') ? 800 : 560])
  const d = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${dir}${n}-s.webp`, d); console.log(n, d.length)
}
await b.close()
