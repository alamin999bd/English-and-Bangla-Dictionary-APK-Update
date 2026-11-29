# Static source audit — 2026-11-29

## Files inspected
- `android/src/com/ebd/dictionary/MainActivity.java`
- `android/AndroidManifest.xml`
- `www/app.js`
- `www/index.html`
- `www/app.css`
- `scripts/build.sh`
- Runtime JSON assets under `www/`

## Verified in the working source
- App bar displays `Online` / `Offline`; status checks browser network state and probes an internet endpoint, with periodic and online/offline event refresh.
- Search checks bundled local dictionary data first.
- Existing MyMemory translation remains available as an online option.
- Gemini results are cached locally for later offline access.
- API key encryption uses Android Keystore AES-GCM; PIN and Recovery Password use salted PBKDF2 hashes.
- Android Auto Backup is disabled to avoid backing up secure preferences.

## Latest fixes in working source archive (v3)
1. Added a visible `Forgot PIN? Reset PIN` action on the PIN unlock screen so recovery remains possible even when the current PIN is forgotten.
2. Added a `View API Key` action in unlocked API settings; it requests PIN verification again and clears the displayed key after 15 seconds.
3. Added direct access to Recovery Password-based PIN reset from unlocked settings.
4. Kept PIN change protected by both the current PIN and Recovery Password.
5. Clear the temporary PBEKeySpec password copy after PBKDF2 derivation.
6. Ensure the internet-check timeout is cleared on both success and failure.

## Checks completed
- `node --check www/app.js` passed after latest edits.
- All 88 top-level runtime JSON assets parsed successfully.
- Static checks confirmed reachable PIN reset and API-key reveal actions, PIN-gated key reveal, 15-second display clearing, Recovery Password-protected PIN change/reset, local result cache, local-first lookup, and retained MyMemory action.
- Source archive `English-Bangla-Dictionary-Hybrid-Source-v3.zip` passes ZIP integrity check.
- Archive scan found no keystore, APK, PDF, or nested ZIP.

## Not yet completed
- The public GitHub repository still contains documentation only; the complete Android source tree/assets are supplied separately in the source ZIP.
- No Android SDK/build tools are installed in this environment (`android.jar`, `aapt`, `apksigner`, `dalvik-exchange` missing).
- Therefore no APK compile, signature verification, install, or Samsung Galaxy M12 test has happened.
- Java Android bridge still needs compile-level verification in an Android build environment.

## Next steps
1. Commit the complete safe source tree to GitHub or provide a verified source archive for the build environment.
2. Build with the original private signing keystore, kept outside the public repository.
3. Verify package identity and APK signature.
4. Test online/offline, local dictionary, MyMemory, Gemini cache, PIN, Recovery Password and key reveal on Samsung Galaxy M12.
5. Deliver APK only after successful checks.
