# Troy Goetz portfolio

One static page (Vite and TypeScript) with small working versions of four projects.

```bash
npm install
npm run dev       # work on it
npm test          # child support port vs. figures from the Python original
npm run build     # makes dist/, ready for any static host
```

- `index.html`: all the words. `src/style.css`: the look. `src/main.ts`: the demos.
- `src/lib/parser.ts` is based on OptimalLifts' parser; its first lines say what differs.
- `src/lib/cssa.ts` is a port of `cssa.py` from ny-divorce-skills.
- `src/lib/guard.ts` is a port of Parole's backup word rules, tested against 784 answers from the Swift original. `src/lib/room.ts` draws his guardroom.
- `tools/check.mjs` uses every control on the page (`desktop`, `phone`, `webkit` or `calm`).
- `tools/guard-print.mjs` makes Parole's opening print from the demo's own scene.
- `tools/prints.mjs` makes the opening photo for Divorce Filing.
- `tools/small.mjs` makes the phone-sized copies of the opening photos.
- `vite.config.ts` puts the site's address in the link preview (`SITE_URL`, or Vercel's own setting).
- `tools/resume.mjs` makes the public resume without a phone number.

## Photos

All CC0, from Wikimedia Commons, put through Lumi Cam's films with `tools/films.mjs`, `tools/tiles.mjs` and `tools/scenes.mjs`.

- "Rooftop Skateboarding", Flo Karr
- "Pair of 8kg dumbbells", Cyril Saulnier

Court pages are excerpts of the blank New York State forms.
