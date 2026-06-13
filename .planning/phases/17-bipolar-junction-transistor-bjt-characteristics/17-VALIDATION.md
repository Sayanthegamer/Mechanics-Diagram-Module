---
phase: 17
slug: bipolar-junction-transistor-bjt-characteristics
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-13
---

# Phase 17 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | none (Manual/Visual UI verification) |
| **Config file** | none |
| **Quick run command** | `npm run verify` |
| **Full suite command** | `npm run verify` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run verify`
- **After every plan wave:** Run `npm run verify`
- **Before `/gsd-verify-work`:** Full suite must be green (tsc and build compilation pass)
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 17-01-01 | 01 | 1 | SE-05 | — | Input validation on sliders | manual | — | ❌ W0 | ⬜ pending |
| 17-01-02 | 01 | 1 | SE-05 | — | NPN/PNP visual and carrier logic | manual | — | ❌ W0 | ⬜ pending |
| 17-01-03 | 01 | 2 | SE-05 | — | Lab/Schematic views toggle | manual | — | ❌ W0 | ⬜ pending |
| 17-01-04 | 01 | 2 | SE-05 | — | Input/Output characteristics plots | manual | — | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| BJT Common Emitter simulation, NPN/PNP configurations, Lab/Schematic views, Input/Output graphs, sliders | SE-05 | Visual and interactive components must be verified by a human developer in the browser | 1. Run `npm run dev`. <br>2. Open browser to the local server. <br>3. Select the 'Bipolar Junction Transistor' preset. <br>4. Verify sliders ($V_{BB}$, $V_{CC}$, $\beta$) dynamically update the carrier animations and the active operating points on the telemetry curves. <br>5. Verify dropdown toggles NPN/PNP and changes carrier polarities. <br>6. Verify toggle switches between Lab and Schematic views. <br>7. Verify tabs inside graph card toggle between Input and Output characteristic curves. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
