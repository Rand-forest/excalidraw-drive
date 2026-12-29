# Validation record

Prepared 28 December 2026. This is a local starter, not an already deployed website.

## Passed

- Installed pinned npm dependencies and generated the included npm lockfile.
- Production build completed using Node 24 and Vite 8.4.6.
- Checked JavaScript syntax for the standalone integration/configuration scripts.
- Parsed the GitHub Actions workflow and checked its Pages permissions and build/deployment structure. Action references are pinned to the revisions shown in Vite's current official deployment example.
- Confirmed the built HTML uses the `/excalidraw-drive/` project base.
- Confirmed the assets step copies the Excalidraw fonts and upstream licence into the build.
- Ran Chromium against the production build with Google Identity Services and Drive API requests mocked. No real account data was used. The smoke run made 27 simulated API requests and verified:
  - canvas rendering at the project subpath;
  - local scene import/export with a shape and an embedded PNG;
  - app-folder creation and multipart cloud-file creation;
  - update by existing file ID using PATCH;
  - saved-file listing and reopening with embedded image data;
  - reopening from a fresh browser context with no prior local storage;
  - a changed Drive version blocking a stale save, followed by Save a copy;
  - expired-authorisation response preserving the canvas and allowing reconnect/retry;
  - surfaced rate-limit errors while local backup remained available;
  - account switching detaching the selected cloud file and isolating the listing;
  - IndexedDB draft restoration after reload without a stale Drive-file association.
- No browser page errors or failed same-site asset responses occurred in that run.
- Visually reviewed the editor and standalone HTML guide.
- Checked the final ZIP contains source, dotfiles, workflow, lockfile, notices and runbook, while excluding installed dependencies, generated assets, build output and credentials.

## Still required with your accounts

- Google OAuth client creation, actual consent flow and origin configuration.
- Enabling the actual Drive API in your project.
- Real Drive permission, quota, storage, file creation and image round-trip checks.
- GitHub repository configuration, Actions execution and Pages deployment.
- Actual cross-device acceptance with your Google account.

The mocked checks prove the integration's tested request/response behaviour, not Google's approval of your configuration. Follow the runbook's acceptance section before using important drawings.

## Practical limits

The starter uses manual cloud saves, one local browser draft, My Drive and files up to 4 MiB. It has no real-time merge/lock, unattended refresh token, Google Picker or general Drive folder browser. Its version comparison is a pre-save check, not an atomic write lock. Save on one device at a time. On a lost network response after a create, inspect Drive before repeating to avoid creating another copy.
