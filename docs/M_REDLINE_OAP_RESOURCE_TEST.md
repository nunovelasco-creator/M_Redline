# M_Rline Diag 2.1.37 — bounded resource experiment

The vehicle logs showed a reproducible decline in callback rate in the background while moving, with no cluster client rejections. Classic and Lossless exhibited the same symptom.

This candidate changes only app-local OAP resource settings relative to 2.1.36: cpuLimit 60 to 70, priority PRIO_LOW to PRIO_MEDIUM, and backgroundPriority 200 to 150. The medium/150 combination is also present in the existing MGU Store and Waze-on-Cluster package manifests. The meaning and enforcement of these values on the target firmware still need physical validation.

The HUD engine, app identity, navigation, image quality, OEM warning arbitration, guard, permissions and renderer dependencies are unchanged. No operating-system policy or OEM process is modified. Test on a bench or stationary vehicle first; stop using the candidate if original instrument indications or MGU responsiveness are affected. Compare the same HUD layout, FPS target and Classic/Lossless selection against the previous test. Any motion test should take place only in a controlled site with a passenger handling the head unit. Save logs after stopping. Prior immutable releases are retained; revert the app-local manifest settings if required.
