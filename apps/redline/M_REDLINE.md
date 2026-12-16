# M_Redline 2.1.25 — experimental

Original Redline 2.1.24 by cauliflowermossgrape and contributors (MIT, original component licenses retained). Original layouts, controls, settings, icon, signal reads, shift/engine logic and renderer dependencies unchanged.

- Display name M_Redline. Internal ID redline intentionally retained for in-place replacement; do not install both.
- Existing autostart and independent HUD loop retained; log foreground/background transitions. MainApp shutdown, safe boot, Stop All and vehicle-off protections unchanged.
- Monotonic HUD scheduler, adaptive 10/20/30 FPS ceiling, missed deadline skipping, full refresh after rejected pixel updates.
- Logs measure application tick rate, missed deadlines, late timing, mean processing time and accepted/rejected/unchanged updates, not physical display FPS.
- No changes to shared renderers or map/call priority rules. Coexistence is not yet validated.

Candidate source: Store Sources > Add source > nunovelasco-creator/M_Redline > main. The fork contains other upstream apps; select only M_Redline. Central M_STORE requires eligible compiled release artifacts; this source commit does not create one.

Validate parked: enable HUD, leave via Home/Back, confirm continuity and return, compare logs with other overlays disabled then one at a time; confirm OEM warnings and shutdown retain priority. No claim of fixed stutter until tested.

## 2.1.26
Approved M_Redline icon applied to app and Store catalog. 140×140 PNG, optimized for the Store tile. No functional changes.
