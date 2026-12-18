# HUD motion diagnostics — M_Rline Diag 2.1.36

This is an instrumented candidate, **not** a new stable release or a fix for the symptom. The renderer, image dimensions, FPS selection, native HUD priority, guard events, vehicle-state checks and navigation behavior are deliberately unchanged. No process priority, system policy, OEM warnings or vehicle settings are modified.

## Controlled comparison

On a closed test site or bench, have a passenger operate the head unit. Keep the same HUD layout, selected FPS, driving mode and navigation configuration throughout. Leave each state running for 20–30 seconds to capture a full 10-second window:

1. Main screen visible, vehicle stationary.
2. Main screen hidden, vehicle stationary.
3. Main screen hidden, vehicle moving.
4. Main screen visible, vehicle moving.

Stop the vehicle before retrieving logs. Open Settings > Logs > Redline or collect the rotating redline.log and redline.log.1 from the application's data directory. Look for "hud: diag" lines. Repeat with the same settings, if needed. Do not interact with the app while driving.

## Reading the results

- targetFps is the selected pacing target; tickFps measures callbacks during observed stable-state intervals, not physical display FPS.
- maxLateMs, meanWorkMs and missed distinguish scheduler wake-up delay from local per-tick work. boundaryMs flags time around transitions that cannot be safely assigned to either state.
- accepted/rejected/unchanged count tach updates at the client handoff; acceptance is not evidence that the instrument cluster displayed a frame.
- notReady/noLayer/paused distinguish disconnection, absent layers and the renderer reporting a blocked target. Pauses and guard decisions are preserved.
- rpmValid/rpmChanges are sampled values, not the underlying signal notification rate; steady RPM or electric operation can yield no changes.
- If tickFps stays steady but rejects increase, examine the client/renderer flow. If callbacks stay steady and unchanged dominates even when values change, inspect signal updates and frame keys. Actual display performance still requires observation or renderer-side evidence.
- Logs are local, bounded by the existing rotating app logger, with no speed, RPM, navigation route or identifying vehicle data recorded by the diagnostic.

M_Rline Diag retains the technical application ID redline and the previous lossless/Classic transport choices. M_STORE distribution is explicitly experimental; prior release assets are retained. Reinstall the previously qualified stable app if the candidate is not suitable.

## 2.1.38 optimization and timing

Built from M_Rline Diag 2.1.37. The existing independent deadline timer still drops missed frames and reads current state; selected FPS, resources, resolution, layouts and display guards are unchanged. Cache drawing options until settings or profile change, and derive both lossless and classic rectangle choices from a single scan in lossless mode; the transmitted pixels and fallback are unchanged.

`sourceSamples` counts dispatched live car samples in the observed state, not just changed RPM and not upstream bus packets. `maxAgeMs` is the maximum time since the last live sample at observation. `phases` reports [mean ms, max ms, count] for tach drawing, diff selection, and packing/client handoff. It does not measure renderer-to-glass latency.

Install only on a parked vehicle first. In a controlled motion comparison, retain the previous HUD settings and collect both foreground and background windows after parking.
