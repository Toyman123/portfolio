// Renders the Lumi Cam stage photos with Lumi Cam's own film renderer.
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
const s = await createServer({ configFile: false, logLevel: 'error', server: { port: 5231, fs: { strict: false } } }); await s.listen()
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
p.on('pageerror', e => console.log(e.message))
await p.goto('http://localhost:5231/tools/films.html'); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 40000 })
for (const [k, u] of Object.entries(await p.evaluate(() => window.out))) { const d = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`src/assets/rooftop-${k}.webp`, d); console.log(k, d.length) }
await b.close(); await s.close()
