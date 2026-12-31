# Where the Wind Sleeps

A calm 3D flying game for phone or computer, served at https://wind.lbeebe.com.

## How I made this

I'm not a gamer. I kept seeing beautiful worlds people were building with AI, skateboarding downhill, biking downhill, and I loved the world building. I wanted to try my hand at it.

So on Christmas Eve 2026 I asked Claude for a stunning 3D game I could play in a browser, inspired by *Nausicaä of the Valley of the Wind*, and told it I'd need help making it fun. I tried the first version that night and couldn't figure out how to get the notes. Then I went to bed, and it kept working.

From there I directed, a lot of it from my phone. I'd play, say what bothered me, and play again. The haze washed everything out. There were too many giants. The valley could talk a touch less. My Grok agent took a pass at the visuals too.

A few ideas held it together: the hero of the game is the scenery, the valley is a character as much as a setting, and every view needs something big, something medium and something small.

There are no image or sound files in here. The valley and its music are all drawn and played by code. Have a look around.

## How it runs

Everything in `public/` is the site. The live game is published from a separate private repository, and nothing deploys from this one. To host your own copy on Cloudflare, put your own name and D1 database id in `wrangler.jsonc`, then run `npx wrangler deploy`. The Worker in `src/worker.js` stores anonymous play events, including how many frames a second each part of the story ran at (`frame_pace`), and Flight Journal notes. Visit `?notrack=1` to keep play events off on that browser. The Worker accepts posts only from the game's own page and limits how many each visitor can send per minute.

`public/_headers` tells browsers to load code, fonts and data only from this site, plus Cloudflare Web Analytics, which Cloudflare adds to the page itself. If a future version needs something from another address, add that address there or the browser will block it.

The game's source is in `src/`. To publish a change, run `bash src/build.sh`, which joins the parts into `pub/index.html`, then `./update.sh pub/index.html`, then commit. The script points the page at the copies of three.js 0.180.0 and the fonts kept here, so the site loads nothing from other sites.

## License

The source is available for noncommercial use under the PolyForm Noncommercial License 1.0.0. You can play with it, learn from it, remix it and share it for noncommercial purposes. Every copy you share must include the license terms, or a link to them, and the Required Notice line in `NOTICE.md`. Commercial use is not permitted without prior written permission from Ligaya Beebe. To request it, visit [lbeebe.com](https://lbeebe.com). See `LICENSE.md` for the terms and `NOTICE.md` for the credit line, the title and the story.

If you share something you made with it, a visible credit is welcome too: "Based on Where the Wind Sleeps by Ligaya Beebe, wind.lbeebe.com."

three.js is MIT licensed. Fondamento and Alegreya Sans are under the SIL Open Font License; the license texts are in `public/fonts/`.
