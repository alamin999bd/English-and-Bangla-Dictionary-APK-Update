# Security notes

- This is a public repository: never add an API key, signing keystore, password, PIN or the original credential-bearing project PDF.
- Gemini API key storage: Android Keystore AES-GCM encryption; ciphertext and IV are stored in private app preferences.
- Six-digit PIN: salted PBKDF2 hash; five incorrect attempts trigger a one-minute temporary lockout.
- PIN is required before adding/replacing/removing the key or using it for a Gemini lookup.
- The key is sent to Google's Gemini API only when the user starts an online lookup.
- The key is not included in WebView localStorage or app backup JSON.
- The PIN is a convenience access control, not a guarantee against a rooted, compromised or reverse-engineered device.
- Keep the original APK signing keystore private; it is required to sign an update compatible with the installed APK.
