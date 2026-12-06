# Gowtham N. — implementation and verification

Historical implementation notes. See [the current pre-deployment report](PRE_DEPLOYMENT_REPORT.md) for the latest changes and verification.

Implemented locally on December 4, 2026. No dependencies were added. No commit, push or deployment was performed, and `.env` was not edited.

## Repository audit

Reviewed `public/index.html`, all browser modules, `public/styles/main.css`, the complete public profile JSON, all three Vercel handlers, shared API service, local server, build script, tests, package scripts, Vercel configuration, README, prior implementation notes, CI and ignore rules. The supplied folder has no `.git` metadata, so Git status and a baseline diff are unavailable. Existing content, profile links, API wrappers and deployment configuration were retained.

The supplied brief ends immediately after the “AI backend requirements” heading. Implementation follows the detailed backend requirements in its preceding sections.

The architecture remains vanilla JavaScript with hash routing, delegated page interactions and one public content JSON. Node serves local assets and shared API handlers; Vercel functions call the same service. Existing rate limits, daily provider quota, grounding, local answers, résumé printing, recruiter matching, public statistics, project demos and the separate unpublished Life chapter remain.

## Visual system

Cinema black, charcoal, warm ivory and muted gold; system sans-serif body text and Georgia serif headings require no font requests. The home page now introduces the academic and professional work through an editorial heading, a typographic engineering notebook, chapter navigation, academic results, project evidence and a conversation invitation. No photographs were generated or added.

Shared tokens define typography, spacing, palette, radii, shadows, durations, breakpoint documentation and stacking layers. Media queries use literal widths because custom properties cannot be evaluated as media-query conditions. Grain is a subtle embedded SVG texture. Lightweight SVG icons are shared by the home page and widget. Reduced-motion rules suppress animation, transitions and hover movement. Footer spacing reserves room for the launcher.

## Persistent assistant

`public/js/chat.js` owns a single widget under `#assistant-widget`, outside `#app`. Page rendering cannot recreate its launcher, panel, messages or textarea. The previous chat dialog and route-rendered launcher were removed.

- Desktop: 400px floating, non-modal panel above the gold pill launcher; maximum 650px height constrained by the viewport. Desktop chat never calls `showModal()`.
- Mobile, at 600px or below: 56px circular launcher and full-viewport dialog, safe-area padding, background inertness and scroll locking, focus containment, Escape/close return focus, 44px controls and no initial textarea focus. Visual Viewport events resize and position the panel above a shrinking viewport. Resizing releases modal behavior while retaining the conversation.
- Welcome view: route-aware suggestions and portfolio grounding. No fake online indicator. Availability copy identifies local support or the latest request outcome.
- Messages: source labels, timestamps, copy, read aloud, retry after failure, validated related routes, thinking state and accessible answer announcements. New answers scroll only when the visitor is near the bottom. Reading position survives updates.
- Composer: textarea grows to 120px, Enter sends, Shift+Enter inserts a line break, IME composition is respected, 600-character limit, pending requests disable send and prevent duplicates. Drafts survive minimize, navigation, viewport changes and tab reload.
- Clear conversation requires inline confirmation. It clears draft and messages, stops speech and cancels requests. A generation guard prevents late responses from restoring cleared content.
- Retry creates a new visible turn and sends complete earlier successful turns as context. Browser speech recognition/playback degrade to explanatory messages when unsupported. Dictation is reviewed before sending.

Session storage retains at most 24 messages plus a draft under `becoming-chat-v1`; memory works if storage is blocked. This uses the current browser tab session rather than permanent local storage. No conversation is written to server storage. Speech recognition may use a browser speech service; optional AI questions and recent context go only to configured Groq. Recruiter matching retains its explicit optional AI review.

## Rendering and API safety

`public/js/markdown.js` supports paragraphs, line breaks, bold, bullet lists, inline code and fenced code. It escapes all input before inserting fixed, allowlisted HTML tags. Raw HTML, images, arbitrary links and executable URLs are never interpreted. Related portfolio links use a separate route allowlist. The renderer intentionally implements a small Markdown subset.

`POST /api/ask` remains compatible with `{ "question": "..." }` and existing recruiter `{ "task": "match", "question": "..." }` requests. An optional `history` array contains only role/content objects:

```json
{
  "question": "What stack does it use?",
  "history": [
    { "role": "user", "content": "Tell me about DevPilot" },
    { "role": "assistant", "content": "A developer monitoring project." }
  ]
}
```

The server rejects invalid roles (including system/tool), wrong order, unfinished turns, empty content, more than eight history messages, user messages over 600 characters, assistant messages over 1,200 characters and aggregate history over 7,200 characters. It copies only validated role/content fields. The body ceiling is 24,000 characters to accommodate escaped history. Question limits remain 600 characters, or 4,000 for recruiter review.

The server owns the sole system instruction and treats all client history, including assistant-role text, as untrusted context. Published profile grounding remains authoritative; unpublished Life content and environment variables are excluded from the provider context. Validation cannot eliminate model prompt injection, so AI answers remain labeled and should be checked against published evidence.

Existing per-requester limits, daily provider-call limits, upstream timeout, output bounds and local fallback remain. Upstream failures add `retryable: true`; quota exhaustion returns a labeled local answer. Limits remain process-local, not distributed limits or provider billing guarantees.

## Verification results

- **15 unit/service tests passed**: original 11 plus Markdown safety, history validation, mocked Groq multi-turn/failure behavior and bounded request bodies.
- **12 application/API/server modules passed syntax checks.**
- **Production build passed**, producing `dist/` with the new widget modules and stylesheet.
- **48 installed-Chrome checks passed**, using an isolated temporary profile and local mock API. Coverage includes non-modal desktop behavior, inert provider HTML, complete follow-up context, duplicate prevention, reading-position preservation, stable launcher identity, route/session/draft persistence, fallback/retry, clear cancellation and in-flight cancellation, mobile inertness/focus/Escape, resize preservation and reduced-height viewport. All 12 primary/detail routes passed mobile overflow checks, with additional 320px checks. The skill and architecture explorers, binary search, safe terminal, recruiter matching, recruiter mode, navigation palette and reduced-motion behavior also passed. No JavaScript exceptions were observed.
- **Screenshots inspected**: desktop home/chat and mobile home/chat. Artifacts and machine-readable results are in `artifacts/qa/`, which is ignored by Git.
- **Live HTTP smoke checks passed** for HTML, both stylesheets, new modules, profile JSON, status and a valid assistant request. The assistant returned expected academic information through a **local fallback because Groq was unavailable in this environment**. A successful live Groq completion was not verified. Mocked requests verified the new outbound contract.

Run `npm test`, `npm run build` and, with Node 22+ and installed Chrome/Edge, `npm run test:browser`. Set `BROWSER_PATH` for another installed Chromium executable. Browser QA uses no npm packages, provider calls, personal browser profiles or `.env` edits. Windows sandbox restrictions may require permission for browser renderers. Native Computer Use was unavailable; installed headless Chrome ran successfully outside the restricted sandbox.

## Remaining verification limits

Actual iOS/Android keyboards, safe-area hardware, microphone permission, speech services, clipboard policy and screen-reader behavior need device/manual testing. The smaller-viewport test checks composer geometry, not a real operating-system keyboard. Vercel deployment, external GitHub/LeetCode statistics, optional DevPilot monitoring and provider account limits were not reverified. Historical project test counts and personal qualifications were preserved rather than independently verified. No Lighthouse score is claimed.
