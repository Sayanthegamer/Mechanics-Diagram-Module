---
phase: 13
slug: faradays-lenzs-law-lab
status: approved
nyquist_compliant: false
wave_0_complete: true
created: 2026-06-12
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser UI verification |
| **Config file** | none |
| **Quick run command** | `npm run dev` |
| **Full suite command** | `npm run build` |
| **Estimated runtime** | ~60 seconds |

---

## Sampling Rate

- **After every task commit:** Run manual visual verification in browser
- **After every plan wave:** Run full manual verification checklist
- **Before `/gsd-verify-work`:** Manual checklist must be fully verified
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 13-01-01 | 01 | 1 | EMI-01 | — | N/A | manual | `npm run build` | ✅ | ✅ green |
| 13-01-02 | 01 | 1 | EMI-02 | — | N/A | manual | `npm run build` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| **Motional EMF Rails** | EMI-01 | Rod movement and velocity stabilization is visual. | 1. Load the EMI simulator (Motional EMF Rails mode).<br>2. Increase "Applied Pulling Force" slider.<br>3. Verify the bar accelerates and stabilizes at a terminal velocity.<br>4. Check that mechanical input power ($F_{ext} v$) matches electrical heat dissipation ($I^2 R$) at terminal velocity. |
| **Spring Damping & Induction** | EMI-02 | Spring oscillation and EMF spikes are transient visual assets. | 1. Load the Moving Magnet & Coil mode.<br>2. Toggle "Suspended Spring Mode" on.<br>3. Release the magnet. Verify it oscillates and induces sinusoidal flux/EMF curves.<br>4. Toggle "Electromagnetic Damping" on and verify the oscillations decay rapidly compared to standard air damping. |
| **Manual Magnet Dragging** | EMI-02 | Canvas cursor dragging requires interactive human input. | 1. In Moving Magnet mode, uncheck "Suspended Spring Mode".<br>2. Click and drag the magnet back and forth with the cursor.<br>3. Verify that the dynamic induced EMF spikes in magnitude and direction corresponding to hand movement speed. |

---

## Validation Sign-Off

- [x] All tasks have manual verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s
- [x] `nyquist_compliant: false` set in frontmatter (manual validation only)

**Approval:** approved 2026-06-12
