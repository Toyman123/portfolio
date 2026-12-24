// Close-up of the filled court pages: node tools/pages.mjs
import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1440, height: 900 } })
await p.goto('http://localhost:5240/'); await p.locator('#in-a').fill('140000'); await p.locator('.forms').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500)
await p.locator('.forms').screenshot({ path: '.impeccable/shots/pages.png' }); await b.close()
