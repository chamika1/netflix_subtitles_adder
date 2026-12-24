# Netflix & Prime Video Subtitles

A Chromium extension for loading local Sinhala and other Unicode subtitle files on Netflix and Amazon Prime Video. Not affiliated with either streaming service.

## What's new in v2.1.2

- Fix ZIP packaging to include the popup stylesheet and use the manifest version in the filename.
- Fix the player connection indicator so hiding subtitles does not look like a lost connection.
- Read the popup version directly from the extension manifest.

On Windows, run `package-extension.bat` to create the versioned extension ZIP. Extract it and select the extracted folder containing `manifest.json` when loading unpacked.

## What's new in v2.1.1

- Refreshed compact dark popup, clearer player connection status and timing controls.
- Collapsible appearance controls with a live Sinhala/English subtitle preview.
- Matching player-side upload button and improved keyboard focus indicators.

## What's new in v2.1.0

- Load SRT and WebVTT files from the toolbar popup or the player-side **CC · Load subtitles** button.
- Shift timing in either direction by 0.5 seconds; positive values display subtitles later.
- Hide, show or remove custom subtitles without reloading the page.
- Adjust font size, vertical position, colour and background opacity. Appearance preferences stay on the device.
- Improved video re-detection, seeking, overlapping cues, WebVTT short timestamps and Unicode support (UTF-8 or BOM-marked UTF-16).
- Subtitle files are parsed locally; no external services, telemetry or account access.

## Install / update

1. Clone or download this repository and extract the ZIP if needed.
2. In Chrome or another Chromium browser, open `chrome://extensions/`.
3. Enable **Developer mode**, click **Load unpacked**, and select the `extension/` folder.
4. For an existing unpacked installation, replace the files in its folder and click **Reload** on the extension card.
5. Refresh any open Netflix or Prime Video tabs.

## Use

1. Start a movie or episode on Netflix or Prime Video.
2. Click the extension icon or the CC button on the player and select a matching `.srt` or `.vtt` file (up to 5 MB). Use subtitles you have permission to use.
3. If the timing is off, use the popup's **−0.5s** / **+0.5s** controls.
4. Adjust the appearance if needed. Disable the streaming site's built-in captions manually if you do not want both sets of subtitles visible.

Subtitles are retained only in the current page session; a pathname change clears the file to avoid showing the previous episode's subtitles. If a player changes episodes without changing the pathname, remove the old file manually.

## Compatibility and limitations

- Designed for Chrome, Edge and Brave with Manifest V3; live streaming playback and browser variants need manual verification.
- Supports ordinary in-page players and fullscreen containers that hold the video. Native video-element fullscreen and picture-in-picture cannot render a separate HTML overlay.
- Players that render solely inside inaccessible frames or closed shadow DOM are not supported. Streaming sites may change their player implementation.
- Styling within subtitle markup is flattened to plain text. Legacy encodings without Unicode BOM are not supported; convert to UTF-8 first.
- No DRM changes, streaming media access, account access or remote subtitle downloads.

## Tests

Requires Node.js 18+:

```sh
node --test tests/*.test.js
```

Optional browser smoke fixture (requires a working Chromium executable on PATH):

```sh
node tests/browser-smoke.cjs
```

Unit tests use synthetic cues and a mocked video/DOM, not Netflix or Prime Video accounts. The optional browser fixture uses a synthetic video element.

## Privacy

Only appearance settings are written to browser local storage. Subtitle contents and the timing offset remain in memory. Content scripts run on supported Netflix, Prime Video and regional Amazon domains; the extension does not upload subtitle files or collect viewing data.

## License

MIT — see [LICENSE](LICENSE).

