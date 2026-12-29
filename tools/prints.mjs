// Makes the opening photo of Divorce Filing: node tools/prints.mjs <lumi-cam folder> <UCS-111 page as a 3060x3960 image> [output folder]
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
const [, , lumi, form, dir = 'src/assets'] = process.argv
const s = await createServer({ configFile: false, logLevel: 'error', server: { port: 5233, fs: { strict: false } } }); await s.listen()
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
await p.goto(`http://localhost:5233/tools/prints.html?lumi=${encodeURIComponent(lumi)}&form=${encodeURIComponent(form)}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 40000 })
for (const [k, u] of Object.entries(await p.evaluate(() => window.out))) { const d = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${dir}/${k}.webp`, d); console.log(k, d.length) }
await b.close(); await s.close()
