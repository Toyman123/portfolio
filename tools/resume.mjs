// Makes the public resume: no phone number. node tools/resume.mjs <resume.html>
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
let h = readFileSync(process.argv[2], 'utf8')
const cut = (re, to) => { if (!re.test(h)) throw new Error('not found: ' + re); h = h.replace(re, to) }
cut(/\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\s*<i>\|<\/i>/, '')
if (/\d{3}\)?[-. ]\d{3}[-. ]\d{4}|tel:/.test(h)) throw new Error('private detail left in')
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
await p.setContent(h); await p.pdf({ path: 'public/Troy_Goetz_Resume.pdf', preferCSSPageSize: true, printBackground: true })
await b.close(); console.log('resume ok')
