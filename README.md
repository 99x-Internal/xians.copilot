# Xians Copilot: website

Published with GitHub Pages from `public/`, on every push to `main`. No build step.

| Page | For | Limit |
|---|---|---|
| `index.html` | Business leaders. One action: book a demo | 550 words |
| `compare.html` | Choosing between options | 600 |
| `trust.html` | Leadership, security, IT | 600 |
| `technical.html` | IT and developers | 700 |
| `demo/` | The product, answering from a recording | |

```bash
python3 -m http.server -d public 8000     # look at it: http://localhost:8000
node scripts/check-site.mjs               # length, links, images, weight
node scripts/check-clean.mjs              # nothing private
node scripts/shots.mjs                    # retake the pictures from the demo (needs Chrome)
```

## Record the demo again

In the framework repository. `--live` uses Claude and costs money, up to the ceiling; answers that fail the checks are left out.

```bash
node examples/dashboard-demo/record.ts --out ../xians.copilot/public/demo --theme theme.css --back ../
node examples/dashboard-demo/record.ts --out ../xians.copilot/public/demo --theme theme.css --back ../ --live --max-cost 2
```

Then retake the pictures. The contact address is in each page's "Book a demo" link.
