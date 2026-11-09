# MC-30 — dependency integration and preliminary visual scope

Status: **PARTIAL — production and independent visual review outstanding**.
This document records preparation, not acceptance or release authorization.

## Dependency integration

- MC-29: `37965485b6fa49038fd6b33f874e5ca89e9643eb`.
- MC-20: `115a1acdb59683aa8dbe71ce5a865fef9b116631`.
- MC-21: `1dc9aa0d85d418709cfaccd41fe1f2335462c672`.
- MC-22: `6ad4fec7fb19404509bc08a50bf9ce9312e5768e`.
- MC-20 is an ancestor of MC-21, which is an ancestor of MC-22. Their common ancestor with MC-29 is `3490c0f71eb6eaa89588b7a6d75bb3b6066cd094`.
- The isolated MC-30 branch starts at MC-22 and cherry-picks the single MC-29 commit as `d5ecebe`. The conflict in `preview/landing/app.routes.ts` preserves both the internal asset route and catalogue routes. The automatically combined server routes retain both. The original branches remain unchanged.
- On this integrated revision, `node --test scripts/check-mc29-assets.test.mjs` passed 12 tests and `node scripts/check-mc29-assets.mjs` verified the three inherited files. These checks do not establish technical truth or mobile legibility. Angular build, SSR and browser regression have not yet been run on this revision.

## Preliminary requirements matrix

The [asset pipeline](ASSET-PIPELINE.md) prioritizes the ecosystem and identifies family imagery and technical diagrams. A row is a candidate brief, not a completed or accepted asset; page/copy approval and detailed composition still require confirmation. All are internal concepts, with bilingual descriptions and no public authorization. The MC20–22 technical facts in `../catalog/` are the source for the limits below.

| Family | Intended concept and purpose | Acceptance constraint |
| --- | --- | --- |
| NAV | Navigation software interface; explain its software role. | No hardware product, licensed chart, real nautical data or verified navigation claim. |
| HUB | Conceptual gateway; explain the onboard data boundary. | No frozen enclosure, BOM, connectors or performance claim. |
| AIS | Receive-only traffic awareness concept. | No transmission, licensed decoder claim or tested RF integration. |
| SENSE | Sensor relationship concept. | No unverified accuracy, ingress rating, calibration or independent connectivity. |
| WATCH | Monitoring and notification concept. | No claim of implemented ingestion or guaranteed alerts. |
| WEATHER | Illustrative forecast service concept. | No contracted provider, licensed map or evaluated forecast implied. |
| DISPLAY | Dedicated display concept. | No invented physical specifications or PILOT control authority. |
| PILOT | Supervised control safety boundary. | Safety gate blocked; no autonomous or remote steering, installation or certified safety integration. |
| FLEET | Professional organization and read-only data access concept. | No deployment, customer, SLA or vessel control; access defaults to NO_ACCESS. |

Any relationship diagram must classify each connection against its actual source evidence, distinguish proposed and blocked links, and remain readable with a structured alternative at mobile widths. Inherited MC-29 assets remain `REVIEW_PENDING`. No new product asset is represented as created or accepted here.

## Outstanding work and gates

Produce and inspect the actual assets, extend the existing manifest and internal preview, implement adversarial and semantic controls, and run final-revision build, SSR, accessibility, responsive and regression checks. The existing DeepSeek desktop specialist workflow has not been verified as accessible from this session; Codex read-only reviews are not evidence of a DeepSeek Harness review. External image generation remains blocked pending verified provider, rights and written spend authorization. Manual assistive-technology and independent marine/visual reviews remain outstanding. Public use, indexation and deployment remain unauthorized; no MC-31 work has started.
