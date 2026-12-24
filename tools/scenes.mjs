// Renders the project scenes with Lumi Cam's own films: node tools/scenes.mjs <source folder> <output folder>
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
const s = await createServer({ configFile: false, logLevel: 'error', server: { port: 5233, fs: { strict: false } } }); await s.listen()
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
p.on('pageerror', e => console.log(e.message))
await p.goto(`http://localhost:5233/tools/scenes.html?src=${encodeURIComponent(process.argv[2])}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 40000 })
for (const [k, u] of Object.entries(await p.evaluate(() => window.out))) { const d = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${process.argv[3]}/${k}.webp`, d); console.log(k, d.length) }
await b.close(); await s.close()
