# Gowtham N. | Portfolio

**Python Backend & AI Full Stack Developer** · Bengaluru, India

A portfolio showcasing my experience, education and engineering work, from Python APIs to AI-powered products. Explore project case studies, technical decisions and the tools behind them.

[Live portfolio](https://gowtham-n-portfolio.vercel.app/) · [Selected work](https://gowtham-n-portfolio.vercel.app/#projects) · [Contact](https://gowtham-n-portfolio.vercel.app/#contact) · [GitHub](https://github.com/GowthamN-sp)

## Selected work

| Project | Focus |
| --- | --- |
| DevPilot | API performance, incident and release monitoring. |
| CodeLens-AI | Document questions and answers with source passages. |
| Savora | Voice-powered food search and checkout. |
| VisionControl AI | Hand-gesture cursor control and virtual drawing. |
| TinyCache | A local cache explorer for expiry, LRU eviction and metrics. |

Explore the case studies for architecture, features and source links. Available demos are linked on the site; interactive card previews are simulations, not live production data.

## Portfolio features

- Browse experience, engineering notes, skills, education, developer activity and contact details.
- Search sections and projects with **Ctrl+K / Cmd+K**; Escape closes the palette and project dialogs.
- Responsive navigation and motion respect reduced-motion preferences; off-screen and hidden-tab animations pause.
- GitHub and LeetCode activity loads near the viewport, with profile links and retry options if a source is unavailable.
- Ask Me uses the streaming API and falls back to portfolio data when provider credentials are not configured.

## Built with

The site uses native JavaScript modules, HTML and CSS, with Node.js API handlers. esbuild bundles the production assets; Vercel hosts the site and functions. npm scripts run unit and browser checks.

## Run locally

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. To configure optional integrations, start with [`.env.example`](.env.example) and keep local credentials in `.env`.

```sh
npm run format:check
npm test
npm run build
npm run test:browser
```

Browser checks require Chrome, Edge, or Chromium. Set `BROWSER_PATH` if the runner cannot find it. Reports and screenshots are written to `artifacts/qa/`. Set `QA_BUILD=1` after a build to check the production output locally.

## Maintain the portfolio

| Location                                                   | Purpose                                                                    |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| [`public/data/portfolio.json`](public/data/portfolio.json) | Public profile, skills, project data, contact links, and assistant context |
| `public/assets/`                                           | Résumé, screenshots, favicon, and social preview                           |
| `public/js/` and `public/styles/`                          | Site navigation, page rendering, assistant UI, and styles                  |
| `api/` and `server/`                                       | Vercel functions, local server, and production build                       |
| `tests/`                                                   | Unit and browser checks                                                    |

Keep project IDs stable because animations, assistant links and skills reference them. Each project’s `showcase` object holds its short card description, colors, icon and engineering decision. Set a project's `demo` field to its live URL when available. To replace the résumé, add the PDF under `public/assets/documents/` and update `identity.resumeUrl`. Every field in the JSON can be downloaded publicly, including content hidden by the interface. Keep private content and credentials outside `public/`. The generated `dist/` directory is rebuilt from source.

## Deploy on Vercel

Import the GitHub repository, choose **Other**, and use the repository root. The checked-in [`vercel.json`](vercel.json) runs `npm run build`, publishes `dist/`, and configures the Node.js API functions and response headers. Use `npm ci` for dependency installation.

| Variable                        | Purpose                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                      | Canonical HTTPS origin for metadata and the sitemap. The build can use Vercel's production hostname when this is unset. |
| `GROQ_API_KEY` and `GROQ_MODEL` | Optional server-side settings for provider streaming.                                                                   |
| `AI_DAILY_LIMIT`                | Optional per-instance AI request limit. Defaults to 40.                                                                 |
| `DEVPILOT_STATUS_URL`           | Optional public HTTPS status endpoint. Also enable the DevPilot integration in the portfolio data.                      |

After deploying, check the homepage and mobile navigation, a project case study, the résumé download, and an Ask Me reply. When Groq is configured, also verify incremental delivery and cancellation. Serverless instances count AI requests independently, so use provider-side limits for an account-wide quota.

The historical implementation and pre-deployment reports under `docs/` describe earlier versions. Use the commands above and the upgrade report below for the current design.

## Content, motion and public activity

All profile and professional content stays in `public/data/portfolio.json`. The `about`, `highlights`, `career[].details`, `engineering`, `skills`, `activity` and `contact` fields drive the new sections. Featured project counts are derived from the project array. Project IDs also connect skill evidence, engineering notes and assistant links.

Feature modules under `public/js/features/` separate section rendering, project previews and local demo controls, navigation search, activity fetching, skill selection and motion. `main.css` retains the core layout, `previews.css` owns miniature application styles, and `premium.css` owns the section design and motion system. Older templates remain for regression tests and are excluded from production; the active feature modules are included in the build.

`/api/stats?kind=github` uses GitHub's public user, repository and public event endpoints. Language counts describe up to 100 recently updated non-fork repositories. The heatmap shows the latest 84 days of the public GitHub profile contribution calendar when its date cells and count labels can be verified. If that public page is unavailable or its markup changes, the chart falls back to the latest 100 public events, which are **not** a contribution or commit count. The fallback distinguishes days outside returned history from zero-event dates. Both use compact Sunday-first week columns. Optional calendar, repository, and event failures do not hide verified user counts.

`/api/stats?kind=leetcode` uses the public GraphQL profile for accepted-problem counts and its submission calendar. If the optional calendar field is unavailable, the server retries counts alone. Submission totals are separate from solved-problem counts. The source does not supply a current streak, so the site does not infer one.

Both integrations have upstream timeouts, five-minute successful response caching, one-minute failure caching and in-flight request deduplication. Caches and request limits are per server process or Vercel instance. The browser has its own timeout, skeletons, source notes and a last-updated timestamp. No API credentials or new environment settings are needed for these public integrations.

Technology logos are served locally; see [asset provenance](public/assets/technology/README.md). No animation or UI dependencies were added. Before/after screenshots, production browser results and local audit output are under `artifacts/qa/` and are intentionally ignored by Git. Browser activity figures in these screenshots are labeled QA fixtures; the running preview uses the actual public APIs.

See [the upgrade report](docs/PORTFOLIO_UPGRADE.md) for current validation and limitations.
