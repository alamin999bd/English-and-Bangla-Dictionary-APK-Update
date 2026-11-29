# Static source audit — 2026-11-29

## Files inspected
- `android/src/com/ebd/dictionary/MainActivity.java`
- `android/AndroidManifest.xml`
- `www/app.js`
- `www/index.html`
- `www/app.css`
- `scripts/build.sh`
- Runtime JSON assets under `www/`

## Verified in the original working copy
- App bar contains an `Online` / `Offline` status label.
- Status check tests `navigator.onLine` and probes an internet endpoint; it repeats periodically and listens for online/offline events.
- Search functions query bundled local dictionary data first.
- Existing MyMemory translation remains a separate online feature.
- Gemini results are cached locally for later offline lookup.
- API key storage uses Android Keystore AES-GCM; PIN hash uses salted PBKDF2.

## Fixes made in the local working copy
1. Added a separate user-created Recovery Password (minimum 8 characters), stored only as a salted PBKDF2 hash.
2. PIN change now requires the current PIN and Recovery Password.
3. Added PIN reset using the Recovery Password; repeated incorrect recovery attempts are temporarily locked.
4. Added a View API Key action that asks for PIN again and clears the displayed key after 15 seconds.
5. Disabled Android Auto Backup to prevent secure preferences and encrypted key material from being copied by system backup.

## Checks completed on the updated working copy
- JavaScript syntax check passed (`node --check www/app.js`).
- All 88 top-level runtime JSON files in `www/` parsed successfully.
- Static checks passed for recovery-password creation, PIN reset/change, PIN-gated key reveal, temporary reveal clearing, retained offline cache, retained MyMemory translation, and disabled Android Auto Backup.

## Build/test blockers
- No Android SDK, `android.jar`, `aapt`, `apksigner`, or `dalvik-exchange` was found in this execution environment.
- Therefore no APK compile, signing, install, or Samsung Galaxy M12 test has been completed.
- The public GitHub repository still contains documentation only; the updated full source archive is separate and has not yet been committed here.

## Required next work
- Finish Java/Android bridge compile-level review and test the PIN/recovery/key flows.
- Upload safe source files to GitHub without the keystore, API keys, PINs, recovery password, or credential-bearing PDF.
- Build and test with the original private signing key before delivering an APK.
