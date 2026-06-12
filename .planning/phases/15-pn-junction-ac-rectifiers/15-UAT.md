---
status: testing
phase: 15-pn-junction-ac-rectifiers
source: [.planning/phases/15-pn-junction-ac-rectifiers/15-01-SUMMARY.md]
started: 2026-06-12T19:13:00Z
updated: 2026-06-12T19:13:00Z
---

## Current Test

number: 1
name: Preset Selection & Layout
expected: |
  Select "Semiconductors: PN Junction Diode Lab" from the preset dropdown.
  The main canvas should show a P-N junction box labeled with P and N regions.
  The graph card should display "Real-Time Graph: DIODE I-V CHARACTERISTIC" showing an empty grid.
  Next, toggle to "Semiconductors: Half-Wave Rectifier". The canvas title should change to "AC Rectifier: HALF-WAVE RECTIFIER CIRCUIT" and the graph should update to "DOUBLE-CHANNEL OSCILLOSCOPE (Y-T)".
awaiting: user response

## Tests

### 1. Preset Selection & Layout
expected: Dropdown preset switching loads corresponding canvas and graph layouts for PN Junction Diode and AC Rectifiers.
result: pending

### 2. PN Junction Bias Control & Recombination
expected: Sliding bias voltage from -15V to 5V updates depletion zone width, exposes static acceptor/donor ions under reverse bias, starts particle flow/recombination under forward bias, and traces the Sweep Dot on the I-V graph (with breakdown at -12V).
result: pending

### 3. Half-Wave & Full-Wave Rectification
expected: Rectifier circuit animations show green-glowing conducting diodes and grayed-out off-diodes corresponding to the AC input cycle.
result: pending

### 4. Capacitor Filtering & Smoothing
expected: Increasing filter capacitance dynamically filters the rectified oscilloscope lobes, showing exponential RC decay curves on the Output voltage trace.
result: pending

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps

