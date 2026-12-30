# Gowtham N. | Portfolio

A portfolio for a Python Backend & AI Full Stack Developer in Bengaluru. It covers education, professional experience, and engineering case studies for DevPilot, CodeLens-AI, Savora, VisionControl AI, and TinyCache.

## What you can explore

- The homepage rotates through three featured previews. Hover or focus to pause, or use the carousel controls.
- Five project cards open detailed views with problems, solutions, features, architecture, screenshots and source links. Miniature application previews are clearly labeled simulations; touch users can toggle them with the Preview button.
- About, professional highlights, a contribution timeline, engineering insights, interactive technologies, developer activity, education and contact share one continuous scrolling page.
- Use **Ctrl+K / Cmd+K** to search sections and projects. Escape closes the palette and project dialogs; focus and page position are restored.
- Ambient lighting, particles, counters, hover reflections and scroll reveals respect reduced motion. Off-screen previews and hidden-tab animations pause.
- Public GitHub and LeetCode activity loads as its section approaches the viewport. If a source is unavailable, the panel links to the profile and offers a retry.
- Ask Me uses the existing streaming API. Without provider credentials, the assistant answers from the portfolio data.

The source uses native JavaScript modules and CSS, with small Node.js API handlers. The existing esbuild dependency bundles and minifies the production JavaScript and stylesheets.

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
