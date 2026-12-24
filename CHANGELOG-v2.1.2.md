# v2.1.2 — Review fixes

- Include popup.css in the Windows ZIP packaging inputs.
- Generate the ZIP filename from manifest.json and fail explicitly on packaging errors.
- Derive the player indicator from videoFound, independently of subtitle visibility.
- Read the popup's displayed version from the manifest.
- Extend popup and packaging regression tests.

The Windows batch script needs verification on a Windows host; the automated packaging contract checks the exact archive inputs.
