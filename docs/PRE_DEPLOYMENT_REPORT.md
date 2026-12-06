# Pre-deployment report — Gowtham N. portfolio

Review date: December 6, 2026 (Asia/Calcutta).

This report covers the production-readiness audit, the VisionControl/streaming upgrade, and the subsequent public-content cleanup. Application changes are implemented locally. Nothing was committed, pushed or deployed. The supplied folder has no `.git` metadata, so a tracked-file baseline diff was unavailable.

## 1. Verdict and release blockers

**NOT READY TO DEPLOY.** The application builds and local regression checks pass, including a real Groq stream. Two release checks remain outstanding:

- Configure a verified public production origin through `SITE_URL` or the Vercel production-domain environment variable. Neither is currently set locally. Absolute social image URLs, a canonical URL and the populated root sitemap require this origin.
- Verify an authorized Vercel preview, particularly incremental first-token delivery, cancellation, security headers, public assets, résumé download and environment configuration. No deployment was authorized, so end-to-end hosted buffering behavior is not claimed.

LinkedIn/LeetCode profile automation restrictions, optional unconfigured monitoring, physical-device speech testing and VisionControl hardware testing are limitations described below, rather than concealed application failures.

## 2. Issues identified and fixed

- Empty institutions produced trailing separators in quick-navigation labels. Optional metadata now joins only nonempty trimmed values.
- Invalid nested routes and nonexistent project IDs could be indexed like valid pages. They now render a 404 view with `noindex` and a 404 title.
- Switching from an image preview to quick navigation could leave overlapping dialogs and incorrect scroll-lock cleanup. Opening a dialog now closes the other, and cleanup waits until all dialogs close.
- Local rate limiting trusted visitor-supplied `x-real-ip`. Outside Vercel, socket identity is now used; platform forwarding identity is accepted only at the Vercel boundary and must parse as an IP address.
- Streamed JSON bodies could corrupt multibyte characters split across chunks. Bytes are now accumulated within a strict 24,000-byte limit and decoded once.
- Streaming admission had a race around asynchronous preparation. Slots are now reserved before the await and always released in `finally`.
- The initial page render scrolled to zero unnecessarily, forcing layout before first paint. Initial position is now left to the browser, while actual route changes retain their top reset. Hidden chat input is not measured for autosizing.
- Chat previously buffered a JSON answer, supported a small Markdown subset and used a vertically oversized composer. Genuine streaming, safer richer formatting, cancellation and compact layout are implemented.
- Public project statuses and homepage evidence contained dated deployment checks, historical test figures and audit caveats. These are now internal documentation, with concise public statuses and professional copy.

No framework migration or unrelated feature redesign was performed.

## 3. VisionControl AI integration

Repository inspection covered [README](https://github.com/GowthamN-sp/VisionControl/blob/main/README.md), [requirements](https://github.com/GowthamN-sp/VisionControl/blob/main/requirements.txt), [camera worker](https://github.com/GowthamN-sp/VisionControl/blob/main/visioncontrol/core/worker.py), [mode routing](https://github.com/GowthamN-sp/VisionControl/blob/main/visioncontrol/core/routing.py), [gesture engine](https://github.com/GowthamN-sp/VisionControl/blob/main/visioncontrol/gestures/engine.py) and [canvas history](https://github.com/GowthamN-sp/VisionControl/blob/main/visioncontrol/canvas/engine.py).

The canonical project describes the Windows webcam application, local OpenCV/MediaPipe processing, PySide6 workspaces, guarded PyAutoGUI input and isolated Air Canvas. Python plus all seven listed dependencies match repository requirements. Ten architecture components and their actual connections, implementation challenges and meaningful functional limits are represented. No independent hardware performance gain or browser deployment is claimed.

Order is DevPilot, CodeLens-AI, Savora, VisionControl AI, ChatU. The first three remain homepage flagships. VisionControl is available through Projects, Computer Vision filtering, recruiter mode, its case study, related projects, skills, journal, command palette, local answers and provider context. Six skills and Python's project references were updated without duplicates.

No separate replacement JSON or VisionControl screenshots accompanied the text brief. The current data was merged, preserving existing screenshots, contacts and résumé references. Existing fallback artwork is used for VisionControl; no fake screenshot or live demo URL was created.

## 4. Professional public content

All project status values remain in `public/data/portfolio.json`:

| Project          | Public status       |
| ---------------- | ------------------- |
| DevPilot         | Live Demo Available |
| CodeLens-AI      | Live Demo Available |
| Savora           | Live Demo Available |
| VisionControl AI | Desktop Application |
| ChatU            | In Development      |

The same status is rendered by cards and case studies. Live Demo Available means a configured reachable demo link; it is not an assertion that every authentication, backend, speech or payment workflow has been certified.

Historical DevPilot/CodeLens test figures, dated homepage checks and hardware-verification notes were moved to [PROJECT_VERIFICATION_NOTES.md](PROJECT_VERIFICATION_NOTES.md), outside the served static directory. Homepage focus cards now describe the documented academic result, applied AI and computer vision work, without invented numerical achievements. Screenshot captions no longer contain upload-process notes. Public copy no longer tells visitors how to edit content files or start the development server. Disabled live monitoring is not advertised; enabling the canonical integration flag restores its existing controls.

Preserved: AI privacy/error disclosures, simulation labels, Windows/webcam and lighting requirements, initial model download, primary-display/gaze constraints, experimental optional controls and Savora test-mode payments. The app does not claim production payment processing or live infrastructure for simulated tools.

## 5. AI response formatting

The server asks for concise third-person factual answers, short paragraphs, bold names and short lists. It explicitly discourages tables, HTML, decorative separators, repetition and unverified claims. Model/key configuration is unchanged.

The bounded renderer supports paragraphs, bold, italics, bullet/numbered lists, small headings, inline/fenced code and validated links. Raw HTML does not execute. Wide Markdown tables become stacked fields. Escaped HTML line breaks are normalized for display. Fenced code preserves escaped literal HTML. Incomplete syntax remains safe during streaming.

Local CGPA answers are generated from education data. Project, architecture, limitation, résumé and contact answers use current canonical content. Bounded user history supports explicit project follow-ups. Related-route metadata is accepted only for existing public routes and project IDs, excluding unpublished Life content.

## 6. Genuine streaming architecture

The existing `/api/ask` accepts `Accept: text/event-stream` for streaming; ordinary JSON consumers remain backward compatible. Groq receives `stream: true`. Incremental `choices[0].delta.content` is forwarded in SSE `meta`, `delta`, `done` and `error` events. The complete response is not fetched and then animated.

A shared TextDecoder/ReadableStream parser handles split UTF-8, partial event boundaries, comments, CRLF and multiline data. Provider reasoning fields, tool calls, instructions and diagnostic payloads are not forwarded. A bounded tag filter removes reasoning blocks whose opening/closing tags cross chunks. Empty, malformed and provider-error streams fall back before content or mark an existing partial response interrupted.

The API uses `text/event-stream`, `no-cache, no-transform`, `X-Accel-Buffering: no`, explicit writes and header flushing. Local static gzip is bypassed for API responses. Stream timeout is 16 seconds within Vercel's configured 20-second function duration; browser timeout is 22 seconds. Backpressure and disconnect handlers release upstream work and listeners.

The Node runtime's documented streaming support is described by [Vercel](https://vercel.com/docs/functions/streaming-functions); provider completion deltas are documented by [Groq](https://console.groq.com/docs/text-chat). These documents establish supported mechanisms, not a successful deployment of this portfolio. Hosted proxy buffering still needs the authorized preview check.

## 7. Stop, retry and conversation state

One assistant message is updated in requestAnimationFrame batches as chunks arrive, without rebuilding every prior message for each token. Typing dots disappear on first content; response actions appear after completion. Stop, close and clear abort the browser request. The server aborts upstream on client disconnect.

Partial content is preserved and marked interrupted. It is never silently mixed with an unrelated fallback. Retry creates a new visible turn. Clear invalidates generation IDs so late responses cannot modify a newer conversation. Simultaneous widget submissions are blocked. Interrupted/in-flight answers do not enter provider history.

Messages are limited to 24 in tab-session storage; recent provider history is at most eight alternating messages, 600 characters per user message, 1,200 per assistant message and 7,200 total. Interrupted saved streams recover as retryable responses. Drafts and reading position are preserved; a Latest answer action is shown when scrolled upward. Lifecycle cleanup removes listeners, animation work, recognition and active requests.

## 8. Desktop and mobile chat

The existing muted-gold launcher and dark panel remain. The desktop panel stays approximately 400px wide and 650px tall, constrained by viewport height. Header/source metadata is compact. The composer starts around 44px, grows to 120px, scrolls internally above that height and reveals its character count at 480 of 600 characters. Enter, Shift+Enter, IME and empty/duplicate submission behavior are preserved.

Mobile uses a full-width dynamic-viewport panel, safe-area padding and a compact composer. Coarse-pointer landscape layouts are supported. Opening focuses the panel rather than summoning a keyboard. The message region is flexible/scrollable, and closing restores the page lock and launcher focus. Reduced motion is respected.

Browser tests use viewport resizing to cover reduced keyboard space and portrait/landscape layouts. Actual iOS/Android virtual keyboards, physical microphones, trackpads and screen readers were not exercised. Voice transcription, denial and speech-output actions were tested with explicit mocks; these are not physical-device claims.

## 9. Preserved portfolio behavior

Continuous native document scrolling remains available on every route. There is no section snapping or wheel interception. Dialog-only body locks remain intentional and restore correctly. Keyboard PageDown, native wheel and emulated touch gestures were exercised.

GOWTHAM N. branding, academic-first content, approved phone/email, `mailto:`/`tel:`, clipboard feedback, three supplied project screenshots, uploaded original résumé, recruiter matching, terminal, binary search, API/RAG/incident simulations, all skill and architecture controls, project stories, journal, public statistics and separate unpublished Life placeholder are retained.

The original PDF is byte-identical in its uploaded location, `public/` and the production build. The independent generated profile fallback includes VisionControl, was rendered as two pages and visually inspected. The original uploaded PDF was not rewritten.

## 10. Files created and modified

| Responsibility                                     | Main paths                                                                               |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Canonical content/statuses                         | `public/data/portfolio.json`                                                             |
| Routing, filtering, public copy                    | `public/js/app.js`, `public/js/views.js`, `public/js/core.js`                            |
| Chat state, viewport and voice                     | `public/js/chat.js`                                                                      |
| Message presentation and transport                 | `public/js/components/chat-messages.js`, `public/js/services/chat-transport.js`          |
| Shared SSE, history, route and reasoning utilities | `public/js/utils/sse.js`, `conversation.js`, `visible-content.js`                        |
| Optional metadata and dialogs                      | `public/js/utils/metadata.js`, `public/js/features/dialogs.js`                           |
| Safe Markdown                                      | `public/js/markdown.js`                                                                  |
| Chat, filter and connection styles                 | `public/styles/chat.css`, `public/styles/components/refinements.css`                     |
| API validation, quotas and streaming               | `server/service.mjs`, `server/ask-stream.mjs`                                            |
| Canonical SEO generation                           | `server/build.mjs`                                                                       |
| Regression coverage                                | `tests/chat.test.mjs`, `refinements.test.mjs`, `streaming.test.mjs`, `browser-check.mjs` |
| Documentation                                      | `README.md`, this report, `PROJECT_VERIFICATION_NOTES.md`                                |

No new production dependency, paid SDK, database, Docker requirement or frontend framework was introduced. Source uses the existing two-space formatter. Generated assets remain excluded from formatting.

## 11. Automated results

`npm test`: **35 passed, 0 failed**. Existing coverage was retained. Added coverage includes VisionControl schema/order/evidence/no-demo behavior, status-copy constraints, optional metadata, request identity, multibyte request bodies, Markdown/table/XSS cases, byte/event boundaries, first-token-before-completion, provider errors, empty streams, timeout, disconnect cleanup, atomic concurrency, cancellation quota retention, bounded history and contextual local answers.

Timeout/disconnect and provider failure tests use controlled mocks. Real hardware reliability and production hosting behavior are not inferred from those tests. An early renderer regression affecting fenced HTML examples and a short-page scroll-test assumption were found during development and fixed; no final automated application failure remains.

`npm run format:check`: passed. `npm run build`: passed. The expected missing-origin warning remains. No configured lint script was omitted because the package has no separate lint script.

## 12. Browser crawl and diagnostics

The production build was crawled at 320, 375, 390, 430, 768, 1024, 1440 and 1920px. The selection covers 15 published routes, the unpublished-Life placeholder, and three invalid-route cases. Every selection was tested by hash navigation, direct load and refresh. All five project case studies were included.

The latest completed run passed **1,044 browser checks**. Coverage includes natural between-section scrolling, overflow, branding, controls, screenshots, all skill/architecture selections, project stories, category filtering, metadata cleanup, Ctrl/Cmd+K, arrows/Enter/Escape, mobile palette, clipboard, résumé, simulations, recruiter AI review, printing, history/drafts, progressive streaming in a stable bubble, stop/retry, clear and newer-generation isolation, long-answer reading position, stacked tables, short-input sizing, conditional counter, reduced motion and mobile landscape.

Diagnostics recorded zero JavaScript exceptions, zero unexpected console errors and zero unexpected failed/HTTP-error requests. One deliberate HTTP 503 fixture exercised fallback/retry; explicitly canceled requests from stop/clear/disconnect checks are separately recorded. Browser provider responses are labeled fixtures. Live provider/HTTP evidence is separate below.

Desktop/mobile home, contact, palette, chat, formatted replies, in-progress responses, image previews and landscape screenshots were visually inspected.

## 13. Actual provider and HTTP verification

One authorized live Groq stream through the production-like local HTTP endpoint returned status 200 with `text/event-stream; charset=utf-8`, 97 content events, 483 answer characters and valid completion metadata linking to VisionControl. First text arrived at 958ms and completion at 1,067ms. This is a single measured sample, not a guaranteed latency claim.

A separate real JSON request also returned an AI-generated answer, verifying non-streaming compatibility. The production HTTP audit passed 46 checks: body/method/content-type/history validation, private-path rejection, security headers, image/PDF/static delivery, original-PDF equality, profile identity/contact values, rate-limit enforcement and public-key exposure scanning. A repeated spoof-header sequence still reached HTTP 429 at the correct quota.

Ten production-configuration checks passed with a temporary example origin: canonical/absolute social URLs, valid Person JSON-LD, root-only sitemap and assets. The example origin was removed by rebuilding afterward. Existing `.env` hash comparisons were unchanged; no key/model value was printed or replaced.

## 14. External links and integrations

HTTP checks returned 200 for the GitHub profile, all five project repositories, all three configured project demos and the company website. These verify link reachability, not every remote application's workflow.

LinkedIn returned 999 and the LeetCode profile page returned 403 to automated requests. They require manual review in a normal browser; approved URLs were preserved. GitHub statistics returned three metrics and LeetCode statistics returned four metrics.

DevPilot's optional live-status integration is unconfigured and returns an honest unavailable result. Its public control is hidden while the enable flag is false. This does not disable or change the project's actual demo link.

## 15. Security and free-tier limits

API keys remain server-only. The public/build scan found no configured Groq key, credential patterns or `.env` files. Visitor input and AI output are escaped through a bounded Markdown grammar with validated link schemes. Client-supplied system/tool roles, invalid order and oversized question/history/body values are rejected. Stream metadata and related routes come from server-owned canonical information, rather than provider navigation fields.

Rate limiting remains eight requests/minute per requester and an environment-controlled daily provider cap (default 40, bounded 0–500). Two concurrent streams per requester are admitted atomically. Canceling consumes its quota; resource release does not refund it. Token and answer bounds remain in place. One real configured-model stream and JSON request succeeded; future free-tier availability is not guaranteed.

Counters/cache/admission state are per process, reset on restart and are not shared across serverless instances. They are not a global account spending cap. Use provider-side quotas and consider durable limiting for broad public traffic; no paid service was activated.

DevPilot status fetches reject unsafe schemes, credentials, nonstandard ports, redirects and private/reserved/IPv6 destinations, and pin validated public IPv4 DNS. CSP, nosniff, frame restrictions and referrer headers remain configured locally and for Vercel. Existing inline styling still requires CSP `unsafe-inline` for styles; inline executable scripts are not enabled.

## 16. Performance and accessibility

Production assets are minified; responsive WebP sizes, explicit dimensions, lazy loading, local system fonts, asset cache headers and production-preview gzip are preserved. API streams bypass static gzip and request no-transform behavior. Source remains readable and organized.

The latest production homepage Lighthouse measurements are recorded in the final verification record below. These are localhost laboratory measurements, not deployed field Core Web Vitals or a guarantee for all routes. Accessibility scores do not replace screen-reader testing. No benchmark improvement for VisionControl hardware is claimed.

## 17. SEO, static output and routing

The production build includes GN favicon, social PNG, project images, original PDF, `robots.txt` and `sitemap.xml`. Titles/descriptions/Open Graph/Twitter metadata are generated from the canonical identity. With a production origin, canonical/absolute social URLs and Person structured data are generated.

Hash routes are not separate indexable documents; sitemap entries are restricted to the actual deployment root. Invalid routes and unpublished Life use client-side noindex. An unknown static server path returns HTTP 404. In the final current build the origin is intentionally absent and the sitemap empty, rather than publishing localhost or an invented domain.

`vercel.json` retains `dist`, Node API entry points, profile inclusion and a 20-second duration. The same shared handler serves local Node and Vercel; source/API behavior is compatible by construction and tests. Actual deployed headers, streaming/buffering and environment propagation still require preview verification.

## 18. Required Vercel environment variables

| Variable              | Requirement                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `SITE_URL`            | Verified public HTTPS origin for release SEO; Vercel's production-domain variable is an automatic fallback. |
| `GROQ_API_KEY`        | Server-only secret required for live AI; preserve the existing value.                                       |
| `GROQ_MODEL`          | Existing account-enabled model; the configured model streamed successfully locally.                         |
| `AI_DAILY_LIMIT`      | Optional per-instance cap; default 40. Preserve current configuration.                                      |
| `DEVPILOT_STATUS_URL` | Optional trusted public HTTPS endpoint, only when the canonical integration flag is enabled.                |

`PORT` and `SERVE_BUILD` are local-preview controls, not required Vercel secrets. Local `.env` values do not automatically configure a Vercel project. No secret values were overwritten.

## 19. Remaining checks and deployment steps

1. Set the verified origin and existing server-only AI variables in Vercel; choose the tested Node 22 runtime, Other framework, `npm ci`, `npm run build`, output `dist`.
2. Review the owner-approved source content. Missing PUC/SSLC institutions were not invented. The uploaded original résumé is static; the independently generated profile reflects current portfolio additions.
3. With explicit deployment approval, verify a Vercel preview's streamed deltas before completion, stop/disconnect, JSON fallback, hash-route refreshes, assets, PDF, sharing metadata, security headers and provider limits.
4. Manually review LinkedIn/LeetCode profile access, actual mobile keyboards, screen readers and microphone permissions. VisionControl webcam/OS behavior requires its own physical Windows hardware test; the portfolio does not claim that was run.

VisionControl screenshots were not supplied and remain optional under the approved fallback design. Optional unconfigured monitoring is not a blocker. No paid infrastructure is required for the profile/local-answer path.

## 20. Final verification record

The latest full source run passed 35 automated tests, the production build and formatting verification. The latest completed production browser crawl passed 1,044 checks. Current application test failures: none. Release verdict: **NOT READY TO DEPLOY**, due to the verified-origin and hosted-preview checks above.

Machine-readable evidence and screenshots are in ignored `artifacts/qa/`: `results.json`, `browser-diagnostics.json`, `layout-metrics.json`, `production-audit.json`, `build-results.json`, `live-stream-results.json` and the production Lighthouse JSON reports. Detailed project verification notes are in `docs/PROJECT_VERIFICATION_NOTES.md` and are not copied to the public build.

| Production homepage measurement | Desktop | Mobile |
| ------------------------------- | ------- | ------ |
| Performance                     | 100     | 97     |
| Accessibility                   | 100     | 100    |
| Best practices                  | 100     | 100    |
| SEO                             | 100     | 100    |
| First contentful paint          | 0.4 s   | 1.4 s  |
| Largest contentful paint        | 0.5 s   | 1.8 s  |
| Total blocking time             | 30 ms   | 180 ms |
| Cumulative layout shift         | 0       | 0      |

Lighthouse 12.8.2 ran sequentially after the production browser crawl using installed Chrome. Mobile blocking time and render-blocking asset delivery remain optimization opportunities; no unsupported score or hardware benchmark is claimed.
