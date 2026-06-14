---
status: complete
phase: 15-pn-junction-ac-rectifiers
source: [.planning/phases/15-pn-junction-ac-rectifiers/15-01-SUMMARY.md]
started: 2026-06-12T19:13:00Z
updated: 2026-06-12T19:20:00Z
---

## Current Test

number: 4
name: Capacitor Filtering & Smoothing
expected: |
  1. Set Mode to "Half-Wave Rectifier" or "Full-Wave Bridge Rectifier".
  2. Increase filter capacitance from 0 to 100uF.
  3. Verify that the output oscilloscope trace shows smoothed capacitor filtering with exponential RC decay curves.
  4. Verify that current dots on the load resistor loop continue moving smoothly during the discharge phase and slow down/stop proportionally as output voltage decreases.
awaiting: user response

## Tests

### 1. Preset Selection & Layout
expected: Dropdown preset switching loads corresponding canvas and graph layouts for PN Junction Diode and AC Rectifiers.
result: pass

### 2. PN Junction Bias Control & Recombination
expected: Sliding bias voltage from -15V to 5V updates depletion zone width, exposes static acceptor/donor ions under reverse bias, starts particle flow/recombination under forward bias, and traces the Sweep Dot on the I-V graph (with breakdown at -12V).
result: pass

### 3. Half-Wave & Full-Wave Rectification
expected: Rectifier circuit animations show green-glowing conducting diodes and grayed-out off-diodes corresponding to the AC input cycle.
result: pass

### 4. Capacitor Filtering & Smoothing
expected: Increasing filter capacitance dynamically filters the rectified oscilloscope lobes, showing exponential RC decay curves on the Output voltage trace.
result: pass

## Summary

total: 4
passed: 4
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

