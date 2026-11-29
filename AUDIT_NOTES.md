# Static source audit — 2026-11-29

## Files inspected
- `android/src/com/ebd/dictionary/MainActivity.java`
- `android/AndroidManifest.xml`
- `www/app.js`
- `www/index.html`
- `www/app.css`
- `scripts/build.sh`
- Runtime JSON assets under `www/`

## Verified
- App bar contains an `Online` / `Offline` status label.
- Status check tests `navigator.onLine` and probes an internet endpoint; it repeats periodically and listens for online/offline events.
- Search functions query bundled local dictionary data first.
- Existing MyMemory translation remains a separate online feature.
- Gemini results are cached in localStorage for later offline lookup.
- Existing API key storage uses Android Keystore AES-GCM; PIN hash uses salted PBKDF2.
- JavaScript syntax check passed (`node --check www/app.js`).
- 88 top-level JSON assets in `www/` parsed successfully.

## Gaps found — must fix before APK delivery
1. PIN creation currently has no separately configured recovery password.
2. PIN change checks the old PIN, but does not ask for the separate password requested by the user.
3. There is no PIN reset flow protected by a recovery password.
4. API key is never displayed in Settings; add an explicit reveal action that asks for PIN again, shows the key only temporarily, and clears it from the UI after a short period.
5. API-key operations and recovery flows need validation and repeated-failure throttling.
6. Manifest currently allows Android backup. Review backup behavior so encrypted key material and security credentials are not transferred in app backups; preserve ordinary user data where possible.

## Build/test blockers
- No Android SDK, `android.jar`, `aapt`, `apksigner`, or `dalvik-exchange` was found in this execution environment.
- Therefore no APK compile, signing, install, or Samsung Galaxy M12 test has been completed.
- The public GitHub repository still contains documentation only; this audit is not a claim that the full source tree has been uploaded.

## Required next work
- Implement recovery-password creation, PIN change/reset verification, and temporary API-key reveal in the working source.
- Ensure offline search and cached results remain available without network.
- Re-run JS/JSON/static checks and review the Android bridge.
- Add safe source to GitHub without the keystore, API keys, PINs, recovery password, or credential-bearing PDF.
- Build and test with the original private signing key before delivering an APK.
