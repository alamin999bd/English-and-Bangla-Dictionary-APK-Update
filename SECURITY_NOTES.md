# Security notes

- This is a public repository: never add an API key, signing keystore, password, PIN, Recovery Password or the original credential-bearing project PDF.
- Gemini API key storage: Android Keystore AES-GCM encryption; ciphertext and IV are stored in private app preferences.
- Six-digit PIN: salted PBKDF2 hash; five incorrect attempts trigger a one-minute temporary lockout.
- Recovery Password: user-created password (minimum 8 characters), stored only as a separate salted PBKDF2 hash; five incorrect attempts trigger a one-minute lockout. It is required for PIN reset and PIN change.
- PIN is required before adding/replacing/removing the key, revealing the key, or using it for a Gemini lookup.
- API-key reveal asks for the PIN again and clears the displayed key after 15 seconds.
- The key is sent to Google's Gemini API only when the user starts an online lookup.
- The key is not included in WebView localStorage or app backup JSON.
- Android Auto Backup is disabled so secure preferences are not copied by system backup. The app's manual backup still covers ordinary user data, not API credentials.
- A six-digit PIN and Recovery Password are access controls, not guarantees against a rooted, compromised or reverse-engineered device.
- Keep the original APK signing keystore private; it is required to sign an update compatible with the installed APK.
- Gemini quota and billing limits may apply.
