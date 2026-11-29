# English & Bangla Dictionary

Android project: `com.ebd.dictionary`.

## Project rules
- Preserve the existing design, navigation, dictionary data and all current features.
- Keep the existing package name and sign updates with the original private keystore.
- Do not commit API keys, signing keystores, passwords or credential-bearing PDFs.
- Read `PROGRESS.md` before continuing work.

## Existing features to preserve
English ↔ Bangla search, offline dictionary, pronunciation, voice input, OCR, bookmarks, history, Grammar (13 topics), Phrasebook, four games, Word of the Day, themes, user-added words, backup/restore and existing menus/settings.

## Hybrid update plan
- Display `Online` or `Offline` based on connectivity checks.
- Search the local dictionary first.
- Use Gemini for terms missing from local data, with a six-digit PIN gate.
- Keep the existing MyMemory translation option.
- Cache Gemini results for later offline use.
- Encrypt the Gemini API key using Android Keystore AES-GCM; never store it in WebView localStorage or manual app backup JSON.\n- Require a six-digit PIN for API-key access, with a separate Recovery Password for PIN changes/resets. API-key reveal asks for PIN again and clears the display after 15 seconds. Android Auto Backup is disabled.

## Security
See `SECURITY_NOTES.md`. The public repository must not contain the signing keystore, API key, PIN, passwords or the original credential-bearing project PDF.

## Build
The update must use the original signing keystore, kept outside this public repository. Supply `KEYSTORE_PASS` and optionally `KEY_PASS`, `KEYSTORE`, and `KEY_ALIAS` as secure environment variables before running `scripts/build.sh`. Required tools include Android API 23 `android.jar`, `aapt`, `dalvik-exchange`, `zipalign`, and `apksigner`.

## Licensing
Review third-party dictionary and OCR licenses before redistribution. The project notes identify GPL-3.0 dictionary data; comply with applicable source-distribution obligations.

## Secure GitHub Actions build template
A workflow template is available at `.github/workflows/android-release.yml`. After the complete Android source tree is committed, it can build a signed APK using repository Actions secrets: `EBD_KEYSTORE_BASE64` (original keystore encoded as base64), `EBD_KEYSTORE_PASSWORD`, `EBD_KEY_ALIAS`, and `EBD_KEY_PASSWORD`. The workflow decodes the keystore only in the runner's temporary workspace and uploads the signed APK as a short-retention Actions artifact. It stops if the source tree or private signing secrets are missing. Never commit the keystore or passwords. A replacement key will not match an existing installation's signing certificate.
