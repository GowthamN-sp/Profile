# Portfolio upgrade — December 20, 2026

The portfolio now includes the complete professional page sequence, interactive project case studies, engineering insights, technology context, public developer activity and a polished version of the existing streaming assistant. The native JavaScript, Node API and Vercel architecture is preserved. No project dependencies were added.

## Repository and existing work

- Remote verified: `https://github.com/GowthamN-sp/Profile.git`.
- Branch retained: `feature/animated-portfolio`.
- The working tree already contained an animated portfolio patch and uncommitted changes when work began. `git apply --reverse --check D:\Gowtham-Profile.patch` passed, confirming that patch was already applied. A forward check rejected the already-present changes. The patch was not applied again.
- Existing fonts, project artwork, screenshots, résumé assets, carousel, assistant, conversation persistence, Markdown, voice controls, API protections and deployment settings were retained.
- No commit, push or deployment was performed. The aggregate Git diff includes the user's pre-existing changes.

## Implemented experience

- A black, indigo and violet design system with local Inter fonts, responsive type, restrained borders, consistent buttons and visible focus states.
- Slow ambient lights, a technical dot grid, sparse particles, a desktop cursor spotlight and subtle parallax. Section colors transition gradually; hidden-tab and off-screen animation pauses are supported, along with reduced motion.
- Sticky navigation with all eight section links, compact scrolling state, active-section indicators, a progress line, responsive menu, résumé download and searchable Ctrl+K / Cmd+K navigation palette.
- The original hero concept, with improved typography, availability indicator, contact action, social links and three stacked project previews. Rotation runs every six seconds and pauses during carousel interaction.
- A data-driven About section and four professional highlights. The project count derives from the project array. The 50–60% LLM figure is explicitly tied to Gowtham's contribution to Brightpath's reply-rating workflow.
- Five expandable professional contributions, a scroll-illuminated timeline, technologies and a workflow-specific metric.
- Five project cards with a larger DevPilot feature, distinct technical artwork, source links, available demos, status labels, hover previews and explicit touch-accessible Preview controls.
- Detailed native project dialogs with overview, problem, solution, features, challenges, decisions, architecture, stack, available screenshots and platform limitations. Escape, native focus trapping, focus restoration and scroll restoration are covered by browser checks.
- Local monitoring, document retrieval, voice ordering, 21-landmark gesture and messaging simulations. Controls demonstrate incident/recovery states, grounded answers, sample carts/orders, pinch gestures and message delivery. They make no production requests, payment requests or camera requests.
- Six expandable engineering notes based on the supplied portfolio evidence. No unverified code snippets, private Brightpath internals or new company metrics were invented.
- Six technology categories with local SVG brand marks, color hover states, descriptions and related-project links. No proficiency percentages.
- Balanced GitHub and LeetCode panels with skeletons, bounded requests, verified counters, charts, calendars, timestamps, profile links, retry controls and clean unavailable states.
- Academic timeline with degree, CGPA, university and professional training. Earlier academics remain expandable.
- Contact actions use canonical profile data, including email copy feedback, phone, résumé and social links.
- Existing assistant streaming, stop, retry, clear, minimize, Markdown, copy, voice, conversation storage and local fallback behavior remain intact.

## Public data and evidence boundaries

GitHub data comes from public user, repository and public-event endpoints. The heatmap is explicitly a bounded public-event history, not an annual contributions calendar or a commit count. Language counts describe the primary language of up to 100 recently updated non-fork repositories. Optional endpoint failures preserve available user counts.

LeetCode uses public accepted-problem counts and the supplied submission calendar. If the calendar field is unsupported, counts are retried independently. A current streak is not inferred. No private GitHub token, scraping service or new integration secret was introduced.

Successful data is cached for five minutes, failures for one minute, and concurrent same-provider requests are deduplicated per process. GitHub requests have eight-second deadlines; LeetCode requests have five-second deadlines with a counts-only retry when needed. The frontend imposes a twelve-second deadline.

Project details draw from `portfolio.json` and the existing project verification notes. Brightpath implementation remains private, ChatU stays In Development, VisionControl remains a Windows desktop application with hardware/tracking limitations, and Savora payments stay in test mode. Actual screenshots are available for DevPilot, CodeLens-AI and Savora; the other projects use custom illustrations.

## Modified and added files

| Files                                                   | Purpose                                                                                             |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `public/data/portfolio.json`                            | About, highlights, contribution details, engineering notes, skills, activity and contact content    |
| `public/index.html`                                     | Complete page structure, navigation palette, semantic controls, font preload and modal hooks        |
| `public/js/app.js`, `public/js/profile.js`              | Integrate the new sections and canonical data, lazy preview creation, modal details and restoration |
| `public/js/features/sections.js`                        | Professional sections and project detail rendering                                                  |
| `public/js/features/previews.js`, `demo-controls.js`    | Shared miniature applications and local simulation controls                                         |
| `public/js/features/motion.js`                          | Reveal, counter, visibility, parallax, lighting and pointer interactions                            |
| `public/js/features/palette.js`                         | Searchable keyboard navigation                                                                      |
| `public/js/features/skills.js`, `activity.js`           | Technology context and public activity panels                                                       |
| `public/styles/main.css`, `previews.css`, `premium.css` | Core style cleanup, shared application previews and the premium section system                      |
| `public/assets/technology/`                             | Local SVG logos and asset provenance                                                                |
| `server/activity.mjs`, `server/service.mjs`             | Bounded provider normalization, caching, deduplication and failure handling                         |
| `server/build.mjs`                                      | Include active feature modules while excluding legacy-only templates                                |
| `tests/activity.test.mjs`, `tests/browser-check.mjs`    | Provider regressions, responsive interactions, data fallbacks and screenshots                       |
| `README.md`, this report                                | Maintenance, data-source semantics and delivery notes                                               |

The existing generated résumé PDF also refreshes through the retained local/build workflow. Files such as `.gitattributes`, favicon, assistant and local-server changes were already dirty on arrival; their existing work was retained. `package.json`, the lockfile, environment values and `vercel.json` were not changed by this upgrade.

## Validation

- `npm run format:check`: passed.
- `npm test`: 41 tests passed, including six new public-activity normalization and failure-handling tests.
- `npm run build`: passed. Active frontend feature modules are present in `dist/`.
- Browser suite: 152 checks passed across the requested viewport widths. Source and production results are recorded in `artifacts/qa/`.
- Viewports: 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels, plus a short mobile landscape viewport.
- Coverage includes section order, heading/metric clipping, page overflow, menus, palette filtering and keyboard selection, all five project dialogs, screenshot loading, focus and scroll restoration, all five local simulation interactions, engineering notes, skill context, email copy, PDF download, reduced motion and activity success/failure/retry states.
- Existing chat coverage includes streamed tokens, request history, duplicate prevention, cancellation, interrupted responses, retries, Markdown safety, reading-position preservation, clear confirmation, mobile focus containment, composer sizing and landscape behavior.
- Browser diagnostics contain no unexpected console errors, JavaScript exceptions or failed network requests. Intentional 503 responses and canceled test requests are recorded separately.
- Actual local GitHub and LeetCode requests returned available public data, and repeated responses verified server caching. The real local assistant returned a grounded education answer over SSE using the local profile fallback; the résumé endpoint returned a valid PDF.

`npm ci` was unnecessary: dependencies were already installed and neither package manifest nor lockfile changed. Node/npm were outside the sandbox's executable access, so the installed Node 22 runtime was used through reviewed commands.

## Performance and limitations

Production JS is bundled and tree-shaken, and the four stylesheets are bundled into one minified stylesheet by the existing esbuild dependency. Source files remain modular. Fonts, technology icons and project screenshots are local; responsive WebP sources are used in project dialogs. Hidden card previews are created only on first interaction. Heavy animation frameworks and WebGL were not added. Pointer and scroll work is frame-throttled, and the cursor spotlight moves using transforms.

The first mobile Lighthouse audit identified small carousel targets, mismatched preview labels and unnecessary initial preview layout. These were corrected before the final audit. The local Lighthouse 12.8.2 audits produced these lab results:

| Category       | Desktop | Throttled mobile |
| -------------- | ------- | ---------------- |
| Performance    | 99      | 92               |
| Accessibility  | 100     | 100              |
| Best practices | 100     | 100              |
| SEO            | 100     | 100              |

Desktop: LCP 0.5 s, total blocking time 0 ms, CLS 0.068.

Throttled mobile: LCP 2.0 s, total blocking time 310 ms, CLS 0.

The final isolated audits meet the requested performance target above 90 on desktop and mobile. Scores varied across earlier local runs, so these lab measurements should not be treated as field guarantees. Mobile still has 310 ms of total blocking time that could be reduced further. Audit JSON files remain in `artifacts/qa/`.

Remaining limits:

- `SITE_URL` is unset. The build correctly omits canonical origin, structured data and sitemap origin until a deployment origin is configured.
- Live Groq credentials were not configured for this validation. Streaming provider behavior is covered by mocked unit/browser scenarios; the actual local SSE fallback was exercised.
- Public upstream data can become unavailable or rate limited. The site displays profile links without fabricated statistics. Caches and quotas are process-local, as before.
- Actual project backend, authentication, webcam, voice-service and payment flows are outside these local portfolio simulations. Project demonstrations are clearly labeled; microphone capture was not requested during testing.
- Lighthouse measurements are local lab results, not a guarantee of field performance or a formal WCAG certification. Full visual review used browser-generated screenshots because the connected interactive browser host was unavailable.

## Review artifacts and local preview

- Development preview: `http://127.0.0.1:5173`.
- Local production preview: `http://127.0.0.1:5174`.
- Before screenshots: `artifacts/qa/before/`.
- After screenshots: `artifacts/qa/desktop-*.png` and `artifacts/qa/mobile-*.png`.
- Activity screenshots in the browser test use deterministic QA-only fixtures. The actual running preview requests the public APIs; live availability is recorded in `artifacts/qa/live-api-results.json`.
- Browser diagnostics, test results, audit reports and server logs remain local and ignored by Git.
- Server process IDs are recorded in `artifacts/qa/server-processes.json`.

The aggregate tracked diff at delivery changes 14 files, with approximately 2,850 added lines and 1,835 removed lines, plus 39 untracked files. Those totals include the pre-existing animated patch, three font files and profile module. The new untracked files include the upgrade report, feature modules, styles, provider normalization, tests and 22 local SVG technology marks with provenance documentation. Exact counts and paths are recorded in `artifacts/qa/git-summary.json`.

Both previews are left running locally. Nothing was committed, pushed or deployed.
