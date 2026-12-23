# Android release signing

TROC must never use Android's public debug keystore to sign a distributable release.

The Gradle release build reads these environment variables:

- `TROC_ANDROID_STORE_FILE`: path to the upload keystore available to the build runner.
- `TROC_ANDROID_STORE_PASSWORD`: keystore password.
- `TROC_ANDROID_KEY_ALIAS`: signing key alias.
- `TROC_ANDROID_KEY_PASSWORD`: signing key password.

Provide all four values through a trusted CI secret mechanism and make the keystore file available to the runner at the path specified by `TROC_ANDROID_STORE_FILE`. Do not commit the keystore, passwords, or private signing material to Git. Do not send them in chat.

If none of the variables are present, Gradle leaves the release build unsigned rather than silently using the debug key. If only some variables are present, the build fails with a configuration error.

The current CI pipeline intentionally builds a debug/offline demonstration APK only. A signed production APK must be enabled in a separate controlled release workflow after the permanent API URL, final Android application ID, and signing setup have been approved.
