# English & Bangla Dictionary

Android app project: `com.ebd.dictionary`.

## Project rules
- Preserve the existing design, navigation, dictionary data and all current features.
- Keep the existing package name and sign updates with the original private keystore.
- Never commit API keys, signing keystores, passwords, PINs, recovery credentials or credential-bearing documents.
- Read the entire `PROGRESS.md` before every work session and update that same journal after meaningful work.

## Existing features to preserve
English ↔ Bangla search, offline dictionary, pronunciation, voice input, OCR, bookmarks, history, Grammar (13 topics), Phrasebook, four games, Word of the Day, themes, user-added words, backup/restore and existing menus/settings.

## Hybrid update requirements
- Display `Online` or `Offline` based on a validated internet connectivity check.
- Search the bundled local dictionary first.
- Use Gemini only for terms missing from local data and only when internet is available.
- Keep the existing MyMemory online translation option.
- Cache Gemini results for later offline access; do not claim live AI requests work offline.
- Encrypt the Gemini API key using Android Keystore AES-GCM.
- Require a six-digit PIN before viewing, replacing or removing the API key.
- Require a separate Recovery Password for PIN changes/resets.
- Clear a revealed API key from the display after 15 seconds.
- Keep Android Auto Backup disabled for secure preferences.

## Security
See `SECURITY_NOTES.md`. The public repository must never contain the signing keystore, API key, PIN, Recovery Password, passwords or credential-bearing project PDF. The original signing identity is required for an in-place app update; do not generate a replacement key.

## Build requirements
The maintained build script is `scripts/build.sh`. It uses:
- JDK 17 (`javac` and `jar`)
- Android SDK platform `android-35` (or a compatible installed platform)
- Android build-tools `35.0.0` (`aapt`, `d8`, `zipalign`, `apksigner`)

Set `ANDROID_SDK_ROOT` (or `ANDROID_HOME`), `KEYSTORE`, `KEYSTORE_PASS`, `KEY_ALIAS`, and optionally `KEY_PASS` as secure environment variables. The script requires the original private keystore and will not generate a new one.

Example:

```bash
bash scripts/build.sh /path/to/EBD_project
```

## GitHub Actions release workflow
`.github/workflows/android-release.yml` is a manual-only workflow. Once the complete safe source tree is committed, it can build a signed APK using repository Actions secrets:
- `EBD_KEYSTORE_BASE64`: base64-encoded original keystore
- `EBD_KEYSTORE_PASSWORD`
- `EBD_KEY_ALIAS`
- `EBD_KEY_PASSWORD`

The workflow writes the decoded keystore to the runner's temporary directory, outside the checked-out repository, and uploads the signed APK as a short-retention artifact. It must not be run until the complete source tree is present and the correct original signing credentials are configured.

## Current repository completeness
The repository is being populated from the user's supplied source archive. Check `PROGRESS.md` for the exact committed paths, missing source/assets, build status and next action. Do not assume the source archive has been fully uploaded until the journal records a verified commit.

## Licensing
Review third-party dictionary and OCR licenses before redistribution. The source notes identify GPL-3.0 dictionary data; comply with applicable source-distribution obligations.
