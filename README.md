# Where the Wind Sleeps

A calm 3D flying game for phone or computer, served at https://wind.lbeebe.com.

Everything in `public/` is the site. Cloudflare publishes it with `npx wrangler deploy` on each push to `main`; `wrangler.jsonc` holds the name, the address, and the `wind-telemetry` D1 binding. The Worker in `src/worker.js` stores anonymous play events, including how many frames a second each part of the story ran at (`frame_pace`), and Flight Journal notes. Visit `?notrack=1` to keep play events off on that browser. The Worker accepts posts only from the game's own page and limits how many each visitor can send per minute.

`public/_headers` tells browsers to load code, fonts and data only from this site, plus Cloudflare Web Analytics, which Cloudflare adds to the page itself. If a future version needs something from another address, add that address there or the browser will block it.

The game's source is in `src/`. To publish a change, run `bash src/build.sh`, which joins the parts into `pub/index.html`, then `./update.sh pub/index.html`, then commit. The script points the page at the copies of three.js 0.180.0 and the fonts kept here, so the site loads nothing from other sites.

three.js is MIT licensed. Fondamento and Alegreya Sans are under the SIL Open Font License.
