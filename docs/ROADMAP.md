# Remaining roadmap

KrushiSetu is a development application. The demo uses synthetic data and mock financial records; it has no validated users, partnerships, payments or impact claims.

## M5 — Finish demo readiness

- Obtain a Marathi-speaking review of translations and terminology, including farmer, consumer and coordinator workflows. Names and content entered by users are shown as entered, not automatically translated.
- Perform a complete accessibility review with keyboard and screen readers, and test on representative mobile devices and browsers. Automated keyboard, label and viewport checks cover only a subset of accessibility requirements.
- Run the updated CI workflow on GitHub and rehearse the synthetic demo using `docs/demo/LOCAL_DEMO.md`. Do not use demo accounts or data for a real pilot.

## M6 — Prepare and validate a pilot

- Interview farmers, coordinators and consumers; verify demand, pickup logistics, pricing, costs and consent. Record real evidence and identify potential partners rather than assuming them.
- Define the operational process for farmer confirmation, stock reconciliation, no-shows, quality disputes, cancellations and support. Implement and test any missing workflows before involving participants.
- Add production-grade coordinator administration and auditing, account recovery, email ownership checks, rate limiting, monitoring, backups and a security/privacy review. Deploy securely with HTTPS and least-privilege access only after review.
- Work with qualified advisers on applicable agricultural marketing, food-safety, privacy, consumer, tax and payment rules. Any real-money collection or farmer payout requires a separate design and approval; current payment and settlement records are mock only.
- Measure pilot outcomes from real data: fulfillment, on-time pickup, repeat usage, farmer net realization, consumer prices, spoilage and contribution margin. Document methodology, sample size and limitations.
- Prepare evidence-backed financial projections and investor material after the pilot; do not claim confirmed impact, funding or launch until verified.

M5 development work alone is not a production-readiness or pilot-readiness approval. Schedule and scope for M6 depend on actual research and operational decisions.
