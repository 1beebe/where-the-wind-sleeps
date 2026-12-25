# Where the Wind Sleeps

A calm 3D flying game for phone or computer, served at https://wind.lbeebe.com.

Everything in `public/` is the site. Cloudflare publishes it with `npx wrangler deploy` on each push to `main`; `wrangler.jsonc` holds the name and the address.

To publish a new build of the game, run `./update.sh path/to/index.html`, then commit. The script points the page at the copies of three.js 0.180.0 and the fonts kept here, so the site loads nothing from other sites.

three.js is MIT licensed. Fondamento and Alegreya Sans are under the SIL Open Font License.
