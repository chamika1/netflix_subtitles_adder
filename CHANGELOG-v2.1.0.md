# v2.1.0

## Added
- Popup subtitle upload, hide/show, remove, timing adjustment and persistent appearance controls.
- Tests for subtitle parsing and simulated player lifecycle, plus an optional Chromium smoke fixture.

## Fixed
- Re-detect replaced video elements and remove obsolete listeners.
- Update subtitles immediately after upload, seeking, timing changes or visibility toggles.
- Support short WebVTT timestamps, overlapping cues, CRLF/BOM files and invalid-file rejection.
- Reattach overlay to the fullscreen container and back to the document body.
- Render subtitle markup as plain text and improve Sinhala font fallbacks.

## Changed
- Subtitle parser is shared by the popup and content script.
- Removed redundant host permissions and the public web-accessible parser declaration.
- Appearance settings only are persisted. Subtitle files remain in the current page memory.

## Verification
- Node parser and simulated player tests.
- Live service playback, native fullscreen behavior and Chromium browser variants require manual testing.
