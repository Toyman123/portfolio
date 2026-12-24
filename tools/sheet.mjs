// Contact sheet: node tools/sheet.mjs <folder> <out.png>
import { readdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const [d, o] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1500, height: 900 } })
await p.setContent('<body style="margin:8px;display:flex;flex-wrap:wrap;gap:8px;font:16px sans-serif">' + readdirSync(d).filter(f => /\.(jpg|webp|png)$/.test(f)).map(f => `<div><img style="height:230px;display:block" src="data:image/jpeg;base64,${readFileSync(d + '/' + f, 'base64')}">${f}</div>`).join(''))
await p.waitForTimeout(500); await p.screenshot({ path: o, fullPage: true }); await b.close()
