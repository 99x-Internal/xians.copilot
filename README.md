# Xians Copilot: website

Published with GitHub Pages from `public/`, on every push to `main`. No build step.

| Page | For | Limit |
|---|---|---|
| `index.html` | Business leaders. One action: book a demo | 550 words |
| `compare.html` | Choosing between options | 900 |
| `trust.html` | Leadership, security, IT | 600 |
| `technical.html` | IT and developers | 700 |
| `working-with-99x.html` | Buyers: how 99x works with you, support, FAQ | 700 |
| `demo/` | The product, answering from a recording | |
| `docs/` | Developers: the framework's documentation, an MkDocs Material site. Built from the framework repository; do not edit here | |

```bash
python3 -m http.server -d public 8000     # look at it: http://localhost:8000
node scripts/check-site.mjs               # length, links, images, weight
node scripts/check-clean.mjs              # nothing private
node scripts/shots.mjs                    # retake the pictures from the demo (needs Chrome)
```

## Update the docs

In the framework repository, with its changes committed (every page names the commit it shows):

```bash
npm run docs:setup         # once: installs MkDocs Material (Python 3.9+)
npm run docs:sync          # writes ../xians.copilot/public/docs
```

Then check and commit here.

## Record the demo again

In the framework repository. `--live` uses Claude and costs money, up to the ceiling; answers that fail the checks are left out.

```bash
node examples/dashboard-demo/record.ts --out ../xians.copilot/public/demo --theme theme.css --back ../
node examples/dashboard-demo/record.ts --out ../xians.copilot/public/demo --theme theme.css --back ../ --live --max-cost 2
```

To add new sample questions (for example an action) without recording everything again, add `--keep`: the answers
already in `recording.json` stay, and only new sample questions are recorded, with what happens after Confirm. Keep the
page's title with `--title "Recorded demo: explaining a figure and acting on it"`.

Then retake the pictures. The contact address is in each page's "Book a session" links.
