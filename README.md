# Aerospace & Defense Constellation

A two-view explorer of the US aerospace & defense ecosystem, built for Stanford
GSB first-years figuring out where to recruit.

| View | Question it answers |
|---|---|
| [`prototype/index.html`](prototype/index.html) | *Who else works on this problem?* — a 3D constellation. Ten capability clusters act as gravity wells; companies, investors and buyers orbit the problems they touch. |
| [`prototype/valuechain.html`](prototype/valuechain.html) | *Where are the gaps?* — the value chain from raw materials to fielded capability. Ten segments with coverage, chokepoints, players and unbuilt opportunities. |

One question per view. See [`CLAUDE.md`](CLAUDE.md) for the standing brief and
[`docs/`](docs/) for the product and data thinking behind it.

## Run it locally

Double-click `prototype/index.html`. That's it — no build, no server, no npm.

All data lives in `prototype/data.js` and is loaded by both views with a
`<script src>` tag, which is what makes `file://` work (`fetch()` is
CORS-blocked there). There is exactly one copy of the data; do not add a second.

## Stack

Plain HTML + CSS + vanilla JS. The constellation view uses `3d-force-graph@1.80.0`,
vendored in `prototype/vendor/` with its MIT license; the value chain view has no
dependencies at all. The site makes no third-party requests and works offline. Node logos are local SVGs in `prototype/logos/`
(each with a source in `LOGOS`), so nothing is fetched from a logo service.
Total payload is about 1940 KB as of 2026-11-12 (the 3D library is ~1.3 MB of that, gzipped in transit).

## Check the data

```
node scripts/check-data.js                  # validate prototype/data.js
node scripts/check-data.js path/to/copy.js  # validate another copy
node scripts/test-check-data.js             # prove it rejects broken copies
```

Zero dependencies (plain Node, no npm). `check-data.js` runs the validation gate in
[`data/SCHEMA.md`](data/SCHEMA.md): every org row, player row, logo and money edge carries
an https source, every chokepoint fact carries a `src`, every key and edge endpoint
resolves to a real node, and there are no orphans or duplicates. It exits 0 when clean
and exits 1 with one `✗` line per problem. `test-check-data.js` writes deliberately
broken copies to a temp folder (missing source, missing chokepoint `src`, edge to an
unknown id, and more) and asserts each one fails. Neither script touches the real data.

## Data honesty

Every row carries a `source` URL, and every investor and buyer edge carries its
own evidence URL (`EDGE_SRC`) — an edge without one is not drawn. Chokepoint **facts** have a `src` field and
were checked against a named public source. `domestic` percentages and `risk`
ratings are **analyst judgement**, and the UI says so wherever it shows them.
Unverified relationships are left out rather than guessed.

The site currently ships `noindex` in three places (`robots.txt`, the
`X-Robots-Tag` header in `vercel.json`, and a meta tag in both HTML files)
because it is a working draft carrying estimates. See
[`DEPLOY.md`](DEPLOY.md#when-youre-ready-to-make-it-public) before lifting that.

## Deploy

Static hosting, no server. See [`DEPLOY.md`](DEPLOY.md) — the GitHub → Vercel
import needs no build settings; the root `vercel.json` serves `prototype/` and
sets the headers.
