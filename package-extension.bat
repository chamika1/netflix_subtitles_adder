@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo Packaging Netflix and Prime Video Subtitles Extension...
REM Keep this list in sync with manifest and popup dependencies.
REM The explicit inputs place all files at the archive root.
powershell -NoProfile -Command "$ErrorActionPreference = 'Stop'; $version = (Get-Content -Raw 'extension\manifest.json' | ConvertFrom-Json).version; $zip = 'netflix-prime-subtitles-v' + $version + '.zip'; Compress-Archive -Path extension\manifest.json,extension\content.js,extension\popup.html,extension\popup.css,extension\popup.js,extension\styles.css,extension\subtitle-parser.js,extension\icon16.png,extension\icon48.png,extension\icon128.png,README.md -DestinationPath $zip -Force; Write-Host ('Package created: ' + $zip)"
if errorlevel 1 (
    echo [ERROR] Failed to create package.
    pause
    exit /b 1
)
echo [OK] Package created successfully.
pause
exit /b 0
