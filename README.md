# Sam's Drawing Board

A personal Excalidraw editor hosted on GitHub Pages, with explicit Google Drive save/open and one browser-local draft.

Start with **RUNBOOK.md**. It covers downloading the upstream reference code, installing the official editor package, creating Google OAuth credentials, testing locally and deploying the supplied GitHub Actions workflow.

## Quick start

```powershell
npm ci
Copy-Item .env.example .env.local
```

Edit `.env.local` with your public Google web client ID, then:

```powershell
npm run dev
```

Open http://localhost:5173/excalidraw-drive/ . Authorise only after configuring the matching OAuth origin.

This is a custom integration starter. It does not include Excalidraw+ cloud workspaces, real-time collaboration, background cloud autosave, Google Picker, arbitrary existing-folder selection or unattended refresh tokens. Drawings over 4 MiB need an extended upload implementation. Use one active editor per drawing.

See **VALIDATION.md** for checks performed and remaining live-account tests. No account credentials are bundled.

## Licensing

Excalidraw is MIT licensed; its notice is retained in THIRD_PARTY_NOTICES.md and copied into the published assets at build time. Original integration code in this starter is provided under the accompanying MIT LICENSE. Dependencies retain their own licences.
