# Gowtham N. — Professional Portfolio

A lightweight, photograph-free portfolio for a Python Backend & AI Full Stack Developer. Education comes first, followed by professional experience and project evidence. Unpublished Life content is excluded from navigation and search.

## Setup and development

Use Node.js 22+ and npm:

```sh
npm ci
npm run dev
```

Open the printed URL, normally `http://127.0.0.1:5173`. Set `PORT` if that port is busy. No framework, Docker, database or paid service is required. Prettier and esbuild are development dependencies; the server uses Node built-ins.

The local server loads an existing `.env` without overwriting it. If none exists, copy `.env.example` to `.env` and configure the integrations you need. Never replace an existing `.env` with the example.

## Checks and formatting

```sh
npm test
npm run format
npm run format:check
npm run build
npm run test:browser
```

Browser checks require Node 22+ and installed Chrome/Edge/Chromium. Set `BROWSER_PATH` if necessary. They use a temporary profile, local mock AI responses and eight viewport widths. Results and screenshots go to ignored `artifacts/qa/`. Set `QA_BUILD=1` to crawl `dist/` after building. Real microphone permissions, hardware trackpads and external provider behavior require separate testing.

Prettier formats authored JavaScript, HTML, CSS, JSON, YAML and Markdown using two spaces. Generated `dist/`, assets, dependencies, local environment files and QA artifacts are excluded. Edit `public/`, never `dist/`. The build minifies JavaScript and CSS automatically.

## Content editing

`public/data/portfolio.json` is the canonical public profile: identity, approved contact details, navigation, education, career, skills, projects, screenshot metadata, architecture, journal, achievements and assistant context. Adding a project updates listings, case studies, search and AI context automatically. Preserve stable project IDs referenced by skills and journal entries.

Project images live under `public/assets/projects/<id>/`. Each supplied image has a full-size WebP, 640px and 960px alternatives, a preserved original, caption, alt text and dimensions. Add matching `image.sources` entries when supplying another image. Mapping: DevPilot = image 1, Savora = image 2, CodeLens AI = image 3. Never publish private screenshots.

### Add or replace your résumé

Put your original PDF in `public/assets/documents/Gowtham-N.pdf`, then set `identity.resumeUrl` in `public/data/portfolio.json`:

```json
"resumeUrl": "/assets/documents/Gowtham-N.pdf"
```

Contact, the résumé page and quick navigation use that PDF for viewing/downloading. The uploaded PDF is copied unchanged to `dist/`; builds never regenerate or overwrite it. A separate `gowtham-n-resume.pdf` is generated from profile data as a fallback, and the printable HTML profile remains available.

### Edit project demo links

Edit the matching project's `demo` field in **`public/data/portfolio.json`**, not `dist/data/portfolio.json`. Use ordinary JSON URLs such as `"demo": "https://devpilot-demo-tau.vercel.app/"` without Markdown backslashes. The development server reads `public/`. For production, run `npm run build`, then refresh the page; `dist/` is regenerated from `public/` and manual changes there are overwritten.

The GN favicon and social preview are under `public/assets/`; review the social preview if identity branding changes.

All JSON is publicly downloadable, including hidden UI content. Leave future Life stories and private information out until approved for publication. Current Life content contains only an unpublished placeholder. The supplied original résumé was checked and its engineering/training/employment dates and project technology details were synchronized. Missing school institutions remain unfilled where supporting information is unavailable. Historical project test figures are archived in internal documentation.

## Features

Hash routes, recruiter mode, job-description matching, optional AI matching, skill evidence, architecture explorers, journal, terminal, binary search, simulated API/RAG/incident labs, public statistics and the floating Ask Me AI widget remain available. Projects now include DevPilot, CodeLens-AI, Savora, VisionControl AI and ChatU, in that order; the original three remain homepage flagships. Project filters and related projects are generated from canonical data. Screenshots expand in keyboard-accessible native dialogs. Quick navigation supports Ctrl/Cmd+K, technology search, grouped results, arrow keys, Enter, Escape and quick actions.

Email and phone links use native handlers. Clipboard actions announce success or offer a manual alternative. There is no contact form or message submission backend.

## Environment variables

| Variable              | Purpose                                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| `GROQ_API_KEY`        | Optional server-only Groq credential; never place it in public data.          |
| `GROQ_MODEL`          | Existing account-enabled model identifier; no model is hardcoded.             |
| `AI_DAILY_LIMIT`      | Best-effort per-instance daily AI cap, default 40, bounded to 0–500.          |
| `DEVPILOT_STATUS_URL` | Optional public HTTPS read-only status endpoint.                              |
| `SITE_URL`            | Public HTTPS production origin for canonical URL, Open Graph URL and sitemap. |
| `PORT`                | Local port, default 5173.                                                     |
| `SERVE_BUILD`         | Set to `1` to preview generated `dist/` locally.                              |

`VERCEL_PROJECT_PRODUCTION_URL` is the production-origin fallback. Without an origin, the build omits the canonical URL and produces an empty sitemap instead of inventing a hostname. Set `SITE_URL` before release.

## AI and live integrations

The floating assistant requests genuine Groq streaming through `POST /api/ask` with `Accept: text/event-stream`. The server forwards incremental `delta.content` in `meta`, `delta`, `done` and `error` SSE events. Plain JSON requests remain backward compatible, including optional recruiter AI matching. No complete-answer typing animation is presented as provider streaming.

The server has a 16-second stream timeout inside Vercel's configured 20-second function duration. Browser stop/close/clear cancellation aborts the active request; a disconnected client aborts the provider fetch. Two streams per requester are admitted atomically. All admitted requests consume the existing rate and daily quotas even if canceled. Upstream failures before text produce an honest local fallback; failures after partial text preserve the response and expose retry. Interrupted answers are excluded from later provider history.

The compact composer starts at 44px, expands to 120px, and shows the 600-character counter at 480 characters. Enter submits, Shift+Enter adds a line, and IME composition is preserved. The widget retains drafts, bounded tab-session conversations, reading position, stop/retry, clipboard, speech, related links and a scroll-to-latest control. Mobile includes portrait/landscape layouts and viewport/safe-area handling.

The Markdown renderer admits only fixed, escaped markup for paragraphs, emphasis, lists, headings, code and validated links. Tables become stacked fields, raw HTML cannot execute, and reasoning fields/tagged blocks are not sent to the browser. Visitor history is untrusted and cannot supply system/tool roles. The assistant answers from public canonical data and explicitly acknowledges missing information.

Voice input depends on browser speech recognition and permissions; some browsers send transcription to their own service. Read-aloud uses browser speech synthesis. Never paste confidential data into chat or matching.

Limits are per process: eight requests/minute per requester and a configurable daily AI count. Serverless instances do not share counters, and restarts reset them. These are not guaranteed global free-tier or spending caps. Provider-side quotas remain necessary; no paid service is mandatory. Existing Groq configuration is preserved.

GitHub and LeetCode statistics load on demand and are cached for five minutes per instance. Their public endpoints may block automated access; failures show an honest unavailable state. DevPilot stays disabled until `integrations.devpilotEnabled` is true and the endpoint is configured. Expected response:

```json
{
  "services": [{ "name": "API", "status": "healthy", "latencyMs": 123 }]
}
```

DevPilot requests reject unsafe protocols, credentials, ports, redirects, private/reserved addresses and IPv6. DNS results are validated and pinned; use an endpoint with public IPv4 records. Visitors cannot choose monitoring destinations. Playground simulations never change real infrastructure.

## Repository layout

```text
public/
  assets/{projects,documents}/
  data/portfolio.json
  js/
    app.js                     # routing and feature orchestration
    views.js                   # page rendering
    components/                # shared markup and project presentation
    features/dialogs.js        # command palette and screenshot previews
    utils/html.js              # readable HTML template helper
    chat.js                    # widget state, viewport, voice and cancellation
    components/chat-messages.js # safe message presentation
    services/chat-transport.js  # browser streaming + legacy JSON transport
    utils/sse.js               # shared byte-safe SSE parser
    utils/conversation.js      # bounded history and canonical routes
    utils/visible-content.js   # hidden-reasoning filtering
    core.js                    # safe links, algorithms, local answers
  styles/
    tokens.css                 # base design tokens
    main.css                   # shared components and base responsive rules
    layout.css                 # portfolio layout and responsive refinements
    components/refinements.css # contact, screenshots and dialogs
    chat.css
api/                           # Vercel entry points
server/                        # handlers, network policy, build and PDF generation
tests/                         # unit, security and browser regression checks
docs/PRE_DEPLOYMENT_REPORT.md
dist/                         # generated static output, ignored
```

## Vercel deployment

1. Run all checks and review [the pre-deployment report](docs/PRE_DEPLOYMENT_REPORT.md).
2. Set `SITE_URL` to the verified HTTPS origin in the build environment. Add optional Groq variables through Vercel settings, preserving existing values.
3. Use the Other framework preset, install with `npm ci`, build with `npm run build`, and publish `dist/`. `vercel.json` configures serverless functions, public-profile inclusion and security headers.
4. Check a preview deployment's APIs, social preview, downloadable PDF, hash links and mobile behavior before release. A static-only host supports local answers but needs the Node API functions for live integrations.

Routes use `/#/...` and are not independently indexed documents. The sitemap contains only the root. Invalid hash routes show a custom 404 view; unknown server paths return HTTP 404. Unpublished Life sets client-side `noindex`; hash routes still share the root document for indexing.

Production preview: build, set `SERVE_BUILD=1`, and run `npm start`. The preview uses minified assets, gzip and asset cache headers; Vercel supplies edge compression in production. No commit, push or deployment is performed by the refinement task.

## VisionControl AI

The fourth project is a Windows webcam desktop application, verified against its repository README, requirements, Qt camera worker, mode router, gesture engine and canvas history implementation. It has no configured browser demo. Its case study lists the verified features, ten architecture components and their connections, engineering challenges and hardware/lighting/model-download limitations. Six new evidence-linked skills and a gesture-reliability journal entry come from the same canonical data. No VisionControl screenshot or replacement JSON was attached to the upgrade brief, so existing content was merged and the established fallback artwork is used. Add approved screenshot metadata using the current `image`/`sources` schema when assets are available.

## Streaming deployment verification

Vercel's Node runtime supports streaming responses; see [Vercel streaming documentation](https://vercel.com/docs/functions/streaming-functions) and [Groq streaming completions](https://console.groq.com/docs/text-chat). The existing Node handlers use `res.write()`/`res.end()` with `text/event-stream`, `no-cache, no-transform` and no buffering/compression in the local API path. No paid SDK, service or extra production dependency was added.

Local provider streaming and production-preview behavior are tested, but a deployed Vercel preview's first-token timing, cancellation and proxy buffering must still be checked before release. Do not infer deployed behavior from localhost. Set the verified `SITE_URL`, keep the existing Groq key/model in server-only Vercel variables, then review the pre-deployment report. JSON/local fallbacks remain available if a provider or deployment cannot stream.

## Public project copy

Project status labels live only in each project's `status` field in `public/data/portfolio.json`. Use accurate, concise values: Live Demo Available, Desktop Application, In Development or Completed. A reachable demo link does not imply every backend workflow is certified. Keep meaningful limitations (for example Windows/webcam requirements or test-mode payments) public, and keep dated deployment checks, historical CI figures and verification notes in [project verification notes](docs/PROJECT_VERIFICATION_NOTES.md) and the [deployment report](docs/PRE_DEPLOYMENT_REPORT.md). The optional monitoring section appears only when `integrations.devpilotEnabled` is enabled.
