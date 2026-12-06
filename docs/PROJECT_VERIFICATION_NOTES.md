# Project verification notes

Internal documentation. These audit details are intentionally excluded from public project cards and case studies.

## Previous public status notes

- **DevPilot**: Public demo link provided by the owner; service availability may vary
- **CodeLens-AI**: Demo homepage reachable on December 6, 2026; application workflows not independently verified
- **Savora**: Demo homepage reachable on December 6, 2026; application workflows not independently verified
- **VisionControl AI**: Windows desktop application · webcam required · no browser demo
- **ChatU**: Development / verification required

## Historical project test figures

- DevPilot tests: 74. Historical reported passing run · Nov 27, 2026. These are historical owner-supplied figures, not a current CI result.
- CodeLens-AI tests: 30. Historical reported passing run; not a live CI result. These are historical owner-supplied figures, not a current CI result.

## Availability interpretation

The DevPilot, CodeLens-AI and Savora demo homepages returned HTTP 200 during the December 6, 2026 audit. The public label “Live Demo Available” describes an accessible demo link; it does not certify all backend, authentication, voice or payment flows. Savora payments remain explicitly test-mode.

VisionControl is a Windows desktop application with no configured browser demo. Its webcam/lighting requirements, initial model download, primary-display mapping and experimental optional controls remain public functional limitations. Hardware FPS, handwriting accuracy, end-to-end latency and physical desktop input have not been independently verified.

ChatU remains In Development. No completed-production or deployment claim is made.

See PRE_DEPLOYMENT_REPORT.md for the current application audit, Groq results, security checks, deployment configuration and remaining release blockers.
