# EduX Tool Finder

EduX helps teachers inspect evidence for classroom tools and request an evaluation for a specific age group, subject and task. The catalogue presents illustrated tool cards. Each report includes the recommendation, criterion findings, source inventory and review history.

## Run locally

Use Node.js 22.13 or newer.

```sh
npm ci
npx playwright install chromium
npm run dev
```

The dev command starts Next.js and the evaluation worker. Open the address printed by Next.js. With Google Chrome already installed, you can instead set `EDUX_BROWSER_CHANNEL=chrome` in `.env.local`. The first run creates the SQLite database and local demonstration accounts. Copy settings from `.env.example` when you need to override the defaults.

## Evaluate a tool

1. Open **Submit a tool** and continue as the demo teacher. Enter the tool’s public URL, subject, age group and classroom task. Optional TXT, Markdown and PDF attachments are private. Original uploads expire after 30 days and can be deleted from the report.
2. Submit the form to start the worker. The private report updates as the run moves from queued to running and returns its findings. Open a criterion for the observed result or expand **Source inventory** to inspect the retrieved evidence. Reopen the report later in **My reports** using the same account.
3. To try the live simulation adapter, use [PhET Balancing Act](https://phet.colorado.edu/en/simulations/balancing-act), ages 12–14, physics, predicting how mass and distance affect balance. This adapter retrieves official sources and runs a scoped, isolated browser check. The three illustrative catalogue profiles have labelled example baselines.
4. **Account** lets you switch local demo roles. The assigned reviewer can add firsthand observations and produce a new revision. The moderator can independently approve a listing, decline it, or request a separate public-only baseline after approval.

Evaluations currently run with deterministic rules. They use operator-approved public sources, supported uploads and approved task checks. New domains awaiting approval still receive an evaluation using available evidence. Missing evidence leaves a criterion unknown. Set additional reviewed hostnames in `EDUX_ALLOWED_HOSTS`. A model API key is unnecessary for this mode.

## Interface

The English interface uses bundled Inter, shared light and dark colour tokens, and the media-card patterns in the supplied Malo visual guide. Appearance follows the system by default and can be overridden in the footer. Motion respects the reduced-motion preference.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Playwright launches an isolated test database, web server and worker on port 3115. To use installed Google Chrome, run `EDUX_TEST_BROWSER=chrome npm run test:e2e`.

For a production-mode local run, use `npm run build` followed by `npm start`. For hosting, use persistent storage, HTTPS and a fresh hosted database with the environment settings in `.env.example`.
