// Makes the link preview picture from the opening: node tools/social.mjs (dev server on 5240)
import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' })
await p.goto('http://localhost:5240/'); await p.addStyleTag({ content: '.nav,.actions{display:none!important}.hero{min-height:630px!important;padding:34px 48px 30px!important;gap:26px!important}h1{font-size:118px!important}.hero-side p{font-size:22px!important}.obj .obj-art{height:270px!important}.obj{margin-top:0!important}' })
await p.waitForTimeout(3500); await p.screenshot({ path: 'public/social.jpg', type: 'jpeg', quality: 86 }); await b.close()
