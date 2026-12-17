# Debt

## 2026-12-11 UI polish deferred by the owner

The owner finds the UI still plain and untidy, the alert parts most of all (home banner, alerts screen). Deferred until
the web-parity features are finished (`docs/work/2026-12-11-expo-web-parity`). Redo them from `docs/design-system/`.

## 2026-12-17 Unused `deviceId` param on `/add-watch`

Moving device alert setup into `DeviceAlertOptions` left `deviceId` unused in `src/app/(app)/add-watch.tsx`,
`src/screens/alerts/add-watch-screen.tsx`, and `src/screens/alerts/components/add-watch-provider.tsx` (the only
remaining caller is `alerts-screen.tsx` with no params). Remove the dead `deviceId` path when `/add-watch` is next
touched.

## 2026-12-17 Wappi voice: call and other-app audio focus not run on the device

`adb` cannot inject a phone call or a second app's audio on the Pixel 8a, so focus loss while the voice screen is in the
foreground (`interruptionMode: 'doNotMix'` in `src/features/copilot/voice/audio.ts`) is only covered by unit tests.
Check by hand: start a voice turn, play audio in another app or ring the phone, confirm the loop pauses and "Nói tiếp" resumes.

## 2026-12-17 `VoiceStageField` frame cost measured on a dev build only

Jank was 3.71% (p99 20 ms) in a dev build on the Pixel 8a. Repeat in a release build; if it is worse there, move the
per-frame `SkPicture` rebuild in `src/screens/wappi/components/voice-stage-field.tsx` to a Skia `RuntimeEffect`.
