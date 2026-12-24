// node tools/crop.mjs <image> <out.png> <width> [x y w h as fractions]
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const [i, o, W, x = 0, y = 0, w = 1, h = 1] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
await p.setContent(`<body style="margin:0"><img src="data:image/jpeg;base64,${readFileSync(i, 'base64')}">`)
const u = await p.evaluate(async ([W, x, y, w, h]) => { const m = document.images[0]; await m.decode(); const c = document.createElement('canvas'), a = m.naturalWidth * w, b = m.naturalHeight * h; c.width = W; c.height = W * b / a; c.getContext('2d').drawImage(m, m.naturalWidth * x, m.naturalHeight * y, a, b, 0, 0, c.width, c.height); return c.toDataURL('image/png') }, [+W, +x, +y, +w, +h])
;(await import('node:fs')).writeFileSync(o, Buffer.from(u.split(',')[1], 'base64')); await b.close()
