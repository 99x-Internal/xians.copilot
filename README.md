# Xians Copilot: website

The public pitch site for Xians Copilot Framework, published with GitHub Pages from `public/`.

| Path | What it is |
|---|---|
| `public/index.html` | The pitch page. One file, no build step |
| `public/demo/` | The real dashboard page, answering from a recording, so it runs without a server |
| `public/demo/replay.js` | Answers the page's requests from `recording.json` |
| `scripts/check-clean.mjs` | Fails if anything private is about to be published. Runs before every deploy |

## Preview locally

Any static file server works, for example:

```bash
python3 -m http.server -d public 8000     # http://localhost:8000
```

## Publish

Push to `main`. The workflow in `.github/workflows/pages.yml` checks the files and publishes `public/`.
Once, in the repository settings: **Pages → Build and deployment → Source: GitHub Actions**.

## Update the demo recording

The recording comes from the framework repository's dashboard demo:

```bash
# in the framework repository
node examples/dashboard-demo/record.ts --out ../xians.copilot/public/demo           # scripted answers, no cost
node examples/dashboard-demo/record.ts --out ../xians.copilot/public/demo --live    # Claude's answers, ANTHROPIC_API_KEY needed
```

The demo data is generated. No real company's data belongs on this site.

## Before sharing

- Replace the placeholder contact in `public/index.html` (search for `CONTACT:`) with the approved address.
- Check names, claims and branding with whoever approves the release.
