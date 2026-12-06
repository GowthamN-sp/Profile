# Gowtham N. | Portfolio

A portfolio for a Python Backend & AI Full Stack Developer in Bengaluru. It covers education, professional experience, and engineering case studies for DevPilot, CodeLens-AI, Savora, VisionControl AI, and ChatU.

## What you can explore

- Project case studies with screenshots, architecture diagrams, source links, and demos where available.
- Recruiter mode, résumé download, and skill evidence tied to projects and experience.
- Ask Me, an assistant grounded in the public portfolio. With Groq configured, answers stream to the browser. When the provider is unavailable or unconfigured, the assistant uses local profile answers.
- An engineering journal and interactive demos for binary search, API behavior, incident handling, and retrieval-augmented generation.

The site uses native JavaScript modules and CSS, small Node.js handlers for the API, and esbuild for production assets.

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

Keep project IDs stable because skills and journal entries reference them. Set a project's `demo` field to its live URL when available. To replace the résumé, add the PDF under `public/assets/documents/` and update `identity.resumeUrl`. Every field in the JSON can be downloaded publicly, including content hidden by the interface. Keep private content and credentials outside `public/`. The generated `dist/` directory is rebuilt from source.

## Deploy on Vercel

Import the GitHub repository, choose **Other**, and use the repository root. The checked-in [`vercel.json`](vercel.json) runs `npm run build`, publishes `dist/`, and configures the Node.js API functions and response headers. Use `npm ci` for dependency installation.

| Variable                        | Purpose                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                      | Canonical HTTPS origin for metadata and the sitemap. The build can use Vercel's production hostname when this is unset. |
| `GROQ_API_KEY` and `GROQ_MODEL` | Optional server-side settings for provider streaming.                                                                   |
| `AI_DAILY_LIMIT`                | Optional per-instance AI request limit. Defaults to 40.                                                                 |
| `DEVPILOT_STATUS_URL`           | Optional public HTTPS status endpoint. Also enable the DevPilot integration in the portfolio data.                      |

After deploying, check the homepage and mobile navigation, a project case study, the résumé download, and an Ask Me reply. When Groq is configured, also verify incremental delivery and cancellation. Serverless instances count AI requests independently, so use provider-side limits for an account-wide quota.

See the [deployment checklist](docs/PRE_DEPLOYMENT_REPORT.md) and [project verification notes](docs/PROJECT_VERIFICATION_NOTES.md) for details.
