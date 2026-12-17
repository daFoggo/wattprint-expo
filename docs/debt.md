# Debt

## 2026-12-11 UI polish deferred by the owner

The owner finds the UI still plain and untidy, the alert parts most of all (home banner, alerts screen). Deferred until
the web-parity features are finished (`docs/work/2026-12-11-expo-web-parity`). Redo them from `docs/design-system/`.

## 2026-12-17 Unused `deviceId` param on `/add-watch`

Moving device alert setup into `DeviceAlertOptions` left `deviceId` unused in `src/app/(app)/add-watch.tsx`,
`src/screens/alerts/add-watch-screen.tsx`, and `src/screens/alerts/components/add-watch-provider.tsx` (the only
remaining caller is `alerts-screen.tsx` with no params). Remove the dead `deviceId` path when `/add-watch` is next
touched.

## 2026-12-17 `VoiceStageField` per-frame `SkPicture` cost unmeasured on Pixel 8a

`src/screens/wappi/components/voice-stage-field.tsx` rebuilds the Bayer-dither `SkPicture` on the UI thread each frame
while the clock runs. Measure frame times on Pixel 8a (`3C081JEKB17021`) in a release build and switch to a Skia
`RuntimeEffect` shader if per-frame `PictureRecorder` allocations drop frames (see `docs/work/2026-12-17-wappi-voice-handsfree/review.md`).

## 2026-12-17 Wappi voice noise floor and device checks not verified

The minimum-sample VAD floor may collapse to the -42 dB clamp in a noisy room (one low `maxAmplitude` window decides it).
Mic, audio focus, call interruption and light/dark en/vi screenshots of the voice screen were not run (no device).
Check on the Pixel 8a (see `docs/work/2026-12-17-wappi-voice-handsfree/review.md`).
