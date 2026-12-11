# mteam.space

Matthew Edelen's personal site. Everything on the page is made of one size of dot: the dots walk in, build the
words, and play little pictures from physics, math, art and culture in whatever space is free.

- `engine.js`: the dots (WebGL point sprites, 2D canvas fallback), layout, routing, and picture scheduling
- `pictures/`: the pictures (`core.js` + `set-*.js`); `/pictures` on the dev server is the board of all of them
- `content.js`: the words on the home page; `posts/`: the writing (markdown, also editable with Pages CMS via `.pages.yml`)
- `worker.js` + `wrangler.jsonc`: the Cloudflare Worker that serves the built site and `/live.json`
- `hub/`: the small server on my always-on box that turns today's totals (followers, words typed, prompts, steps...) into `/live.json`

```sh
npm install
npm run dev      # http://localhost:4777
npm run site     # build dist/site
```

Pushing to `main` deploys (`.github/workflows/deploy.yml`).

Fonts: Figtree (SIL OFL, `Figtree-OFL.txt`).
