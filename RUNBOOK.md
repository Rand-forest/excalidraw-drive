# Excalidraw on GitHub Pages with Google Drive

**Personal setup runbook · Version 1.0 · 28 December 2026 (Singapore)**

This guide sets up a browser drawing app at `https://YOUR_USERNAME.github.io/excalidraw-drive/`, with editable drawings saved in your existing Google Drive. A starter project accompanies it, including the custom Drive integration. You supply your Google OAuth client ID and your GitHub account.

**Use the published Excalidraw editor package in a small app.** The main Excalidraw repository is a multi-package codebase. Downloading one source folder does not produce a working standalone website. The package gives you a built release of the editor from that project; your app supplies the Drive controls. This is an integration around the open-source editor, not a complete copy of excalidraw.com or Excalidraw+.

## 1. What you will have

| Capability | Included in this starter |
|---|---|
| Excalidraw canvas and drawing tools | Yes, through the official editor package |
| Cloud storage | Editable `.excalidraw` JSON files, including embedded images |
| Save to Drive | Explicit Save to Drive button |
| Save another document | Save a copy button |
| Reopen a drawing on another device | Connect the same Google account and use Open from Drive |
| Local draft | One recent canvas saved to IndexedDB in the current browser |
| Local backup and import | Download backup and Import local file buttons |
| Google Drive folder | App creates `Excalidraw Drawings` in your existing My Drive on first save |
| Read arbitrary pre-existing Drive folders | Not included; see Section 11 |
| Automatic continuous saving to Drive | Not included; click Save to Drive |
| Simultaneous collaboration | Not included; edit a document on one device at a time |
| Large drawings | Starter limits cloud saves and imports to 4 MiB per file |

The 4 MiB limit is this starter's deliberate limit, not an Excalidraw or Drive storage limit. It keeps the complete drawing and embedded images within the small-upload workflow. For image-heavy work, extend the integration with resumable uploads before increasing it.

**Completion means:** you create a drawing on device A, save it, open the published site on device B, connect the same account, and reopen the drawing with its images intact. Publishing the website alone does not prove Drive saving works.

## 2. Accounts, software and configuration

Use your personal Google account for this initial setup. If you use a company Google Workspace account, the administrator may control whether you can authorise the app.

Install [Node.js](https://nodejs.org/en/download) 24 LTS with npm and [Git for Windows](https://git-scm.com/downloads/win). A text editor such as [VS Code](https://code.visualstudio.com/) helps. Use Chrome or Edge initially. You need a GitHub account and sufficient free space in your existing Drive.

The commands below are suitable for Windows PowerShell. Open a new terminal after installation:

```powershell
node --version
npm --version
git --version
```

Use these values consistently:

| Item | Value for this runbook |
|---|---|
| New GitHub repository | `excalidraw-drive` |
| Default branch | `main` |
| Website | `https://YOUR_USERNAME.github.io/excalidraw-drive/` |
| Google authorised production origin | `https://YOUR_USERNAME.github.io` |
| Local development origin | `http://localhost:5173` |
| Local production-preview origin | `http://localhost:4173` |
| Vite base path | `/excalidraw-drive/` |
| OAuth permission | `https://www.googleapis.com/auth/drive.file` |
| Generated Drive folder | `Excalidraw Drawings` |

Replace `YOUR_USERNAME` with your real GitHub username. Keep the repository name above unless you also change the base path and site URLs. An OAuth origin contains scheme, hostname and optional port; it does not contain `/excalidraw-drive/`.

The starter pins Excalidraw `0.18.1`, React/React DOM `18.3.1`, idb-keyval `6.3.0` and Vite `8.4.6`. The supplied lockfile records the full installed dependency tree. These versions were selected when this guide was prepared; do not replace them with `latest` during the initial setup.

## 3. Start at the main Excalidraw repository

### 3.1 Download the source for reference

1. Open [github.com/excalidraw/excalidraw](https://github.com/excalidraw/excalidraw).
2. Select **Code → Download ZIP**.
3. In Windows Explorer, right-click the download and choose **Extract All**.
4. Put the extracted folder somewhere such as `C:\Projects\excalidraw-source`.

Alternatively, use Git in your chosen working directory:

```powershell
git clone --depth 1 https://github.com/excalidraw/excalidraw.git excalidraw-source
```

This reference download is optional for running the starter. You do not need to install or build the whole repository. Keep the source-reference directory separate from your deployable app directory.

### 3.2 Understand which code is relevant

| Repository area | Purpose | How this setup uses it |
|---|---|---|
| `packages/excalidraw/` | The embeddable React editor | Installed as the published `@excalidraw/excalidraw` package |
| Other directories under `packages/` | Shared editor internals and workspace packages | Resolved by the published release and npm dependencies |
| `excalidraw-app/` | Application around the editor used for the public website | Reference only; not copied into this starter |
| `examples/` | Integration examples | Optional reading |
| `firebase-project/` | Backend-related project code | Not required for this Drive-only setup |
| Root package manifest and workspace configuration | Build the complete upstream workspace | Not used as your new app's manifest |
| `LICENSE` | Upstream usage conditions | Preserve the Excalidraw notice when distributing its code |

The workspace layout and package manifest show why extracting only `packages/excalidraw/` is insufficient: it references sibling workspace packages. [S1, S2]

### 3.3 Extract the usable editor through npm

The supported way to obtain the editor for this app is the published package. Its installation downloads the compiled editor and its declared dependencies. [S3]

The supplied starter already declares the dependency. Running `npm ci` in it performs the extraction for you. In a separate app you would use:

```powershell
npm install --save-exact @excalidraw/excalidraw@0.18.1 react@18.3.1 react-dom@18.3.1
```

**Do not run this command in the upstream reference directory for this runbook.** Work in the starter directory below. Do not copy `node_modules` from the upstream source download or upload it to GitHub.

If you need to modify Excalidraw's internal drawing engine later, retain a complete fork and follow the upstream contributor/build instructions for the chosen commit. That is a separate workflow. The Drive integration here does not require those internal changes.

## 4. Extract the starter project

1. Download and extract the accompanying setup ZIP.
2. Open its `excalidraw-drive-starter` directory in your editor. This is the directory containing `package.json`.
3. Open a terminal in that directory.
4. Run:

```powershell
npm ci
```

The first install can take several minutes. Keep `package-lock.json`. Do not use `--force` or `--legacy-peer-deps` to bypass a failed install; first confirm your Node version and that you are in the right directory.

| Included file | Purpose |
|---|---|
| `package.json` and `package-lock.json` | Pinned dependencies and build commands |
| `index.html` | Website entry point and Google's browser authorisation library |
| `src/App.jsx` | Canvas, buttons, file list, local backup and account controls |
| `src/drive.js` | Authorised Drive requests, folder creation, file listing, download and upload |
| `src/storage.js` | Browser draft persistence |
| `src/main.jsx` | Restores the local draft and starts the app |
| `src/style.css` | Layout around the editor |
| `scripts/copy-assets.mjs` | Copies editor fonts and upstream licence for local hosting |
| `vite.config.js` | Correct asset paths for a GitHub Pages project site |
| `.github/workflows/deploy.yml` | Builds and deploys the site |
| `.env.example` | Configuration template |
| `.gitignore` | Excludes installed modules, build output and local configuration |

Files whose names start with a dot are important. Windows Explorer or browser uploads may make them less obvious. Publishing via Git, as described later, includes the workflow file reliably.

## 5. Configure Google authorisation

A Google Cloud **project** is needed to register your app and enable the Drive API. This does not mean you must provision a cloud server or purchase Excalidraw+.

### 5.1 Choose the audience

For an app used only by you, Google's documented **Personal mode** is suitable: only the Google account that creates it can authorise access. The mode cannot later be converted into an External or Internal audience. If you will need other users, use the External route instead. [S4]

| Audience | Use when | Operational consequence |
|---|---|---|
| Personal | Only your own Google account | Other accounts cannot authorise, including your partner's account |
| External, Testing | You are testing with explicitly listed Google accounts | Add each account as a test user; Drive authorisation needs renewing after seven days |
| Internal | An organisation-owned app for members of that Workspace organisation | Requires an eligible organisation and may need administrator configuration |

Personal mode avoids the External Testing seven-day authorisation expiry; the browser access token is still short lived and may need reconnecting during use. [S4, S5, S6]

### 5.2 Personal route

1. Open Google's [Personal mode onboarding](https://console.cloud.google.com/auth/overview/personal), while signed into the Google account whose Drive you intend to use. If this link changes, use the onboarding link in Google's [Personal mode help](https://support.google.com/cloud/answer/15544987?hl=en).
2. Create/select the Personal mode project offered by that flow; choose **Web application**.
3. Complete the required project/client fields. Name your app, for example, `Sam Drawing Board`.
4. After creation, open **Google Auth platform → Clients** and select the web client to add the exact JavaScript origins in Section 5.4.

If Personal mode is not offered for your account or console, use the External Testing route. Do not assume changing an existing project's audience will enable Personal mode. [S4]

### 5.3 External Testing fallback

1. At [Google Cloud Console](https://console.cloud.google.com/), create a project such as `sam-drawing-board`.
2. Open **Google Auth platform**. Configure the app's branding/contact email; choose **External** audience and leave the publishing status at **Testing** for initial use.
3. Under **Audience → Test users**, add the Google account you will use.
4. Under **Clients**, create an **OAuth 2.0 Client ID → Web application**.
5. Add the JavaScript origins below and create the client. [S5, S7]

Do not publish the OAuth app to a general audience just to complete this personal pilot. If you later make it available to others, review Google's then-current publication and verification requirements first.

### 5.4 Add the JavaScript origins

In your web client's **Authorised JavaScript origins**, add:

```text
http://localhost:5173
http://localhost:4173
https://YOUR_USERNAME.github.io
```

Use your actual GitHub username. No trailing repository path belongs here. If you later use a custom domain, add that domain's HTTPS origin as well. This starter uses the browser token popup flow; it does not provide a server redirect endpoint. Leave redirect URIs empty for this implementation. [S6, S7]

### 5.5 Enable Drive and the narrow file permission

1. With the correct project selected, go to **APIs & Services → Library**.
2. Search **Google Drive API**, open it and select **Enable**.
3. In **Google Auth platform → Data Access**, configure this permission if the console provides a scope-selection screen:

```text
https://www.googleapis.com/auth/drive.file
```

4. Copy the web client **Client ID**, ending in `.apps.googleusercontent.com`.

The code requests that same scope. It permits the app to create files and access files granted to it; it is not general read/write access to every file in your Drive. The starter creates and reopens its own drawings without Google Picker. [S8]

**Only the Client ID goes into this browser app.** Do not put a client secret, service-account key or access token into the source, GitHub variables or a `VITE_` setting. Vite embeds its `VITE_` settings into the public JavaScript. This token-model implementation keeps the short-lived access token only in memory. [S6, S7]

No API key is needed by the supplied implementation because it calls the authorised Drive REST API directly and does not use Google Picker or the `gapi` discovery client.

## 6. Configure and run locally

In the starter directory, create your local settings file:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` and set:

```dotenv
VITE_GOOGLE_CLIENT_ID=YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com
VITE_BASE_PATH=/excalidraw-drive/
```

Then run:

```powershell
npm run dev
```

Open **http://localhost:5173/excalidraw-drive/**. Keep the terminal running. The font-copy step is automatic. Fonts are served from your own website, with the asset base configured before loading Excalidraw. [S3]

Perform this local trial:

1. Draw a rectangle, add text and insert a small image using the editor's image tool.
2. Set the drawing name to `Local setup test`.
3. Click **Connect Google Drive**. Allow the popup, choose the configured Google account and grant the requested permission.
4. Check the account email shown in the app.
5. Click **Save to Drive** and wait for the saved filename and time.
6. Open [Google Drive](https://drive.google.com/) separately. Find `Excalidraw Drawings` and confirm `Local setup test.excalidraw` exists.
7. Use **New**, then **Open from Drive** and reopen that file. Confirm its shapes, text and image appear.
8. Change the text, click **Save to Drive**, then reopen it again to check the update.

**Stop here if Drive saving fails.** A successful editor load is not a successful Drive integration. Use the troubleshooting table before deploying.

## 7. Create your GitHub repository

1. On GitHub, create a new repository named **`excalidraw-drive`** under your account.
2. Choose **Public** for the GitHub Free Pages route. Public source code does not upload the drawings stored in your Google Drive. [S9]
3. Leave the new repository empty: do not initialise it with a README, licence or gitignore because the starter already contains files.
4. In your starter directory, run:

```powershell
git init
git branch -M main
git add .
git status
```

Review the staged files. Include the source, lockfile, workflow, notices and guide. `node_modules`, `dist` and `.env.local` should not be staged. Do not copy your drawing backups or Google credential JSON downloads into this folder.

Then connect the remote, replacing `YOUR_USERNAME`:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/excalidraw-drive.git
```

Leave the initial commit/push until after the settings in Section 8. Git will include `.github/workflows/deploy.yml`, including the leading dot directory.

## 8. Configure GitHub Pages and deployment variables

In your new repository:

1. Open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**. The included workflow publishes only the built `dist` directory. [S10]
3. Open **Settings → Secrets and variables → Actions → Variables**.
4. Add these **repository variables**: [S11]

| Variable name | Value |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Your public web OAuth client ID |
| `VITE_BASE_PATH` | `/excalidraw-drive/` |

Use the Variables tab, not a secret, for these public configuration values. Do not add a client secret. Changing a variable later requires a new workflow run because the values are built into the site.

If you choose another repository name, set the base to `/<repository-name>/`. For a user site at `https://YOUR_USERNAME.github.io/` itself, or a custom domain served at its root, use `/`. The GitHub Pages path and OAuth origin serve different purposes. [S10]

Publish your prepared project:

```powershell
git commit -m "Set up drawing board with Google Drive storage"
git push -u origin main
```

Authenticate to GitHub when prompted. Use the supported Git credential/browser sign-in flow; do not paste a token into the remote URL. In GitHub **Actions**, open the deployment run. Its phases install dependencies with `npm ci`, copy assets, build, upload `dist`, and deploy Pages.

When green, open the deployment URL, normally:

```text
https://YOUR_USERNAME.github.io/excalidraw-drive/
```

If the deployment ran before Pages was enabled, or before the variables were saved, run it again from **Actions → Deploy drawing board to Pages → Run workflow**. No separate `gh-pages` branch is required.

## 9. Acceptance checks on the published site

Use disposable sample drawings for these checks.

| Check | Action | Pass result |
|---|---|---|
| Editor and assets | Open the published URL and use text tools | Canvas loads; fonts and controls display normally |
| Authorisation | Connect the intended account | Correct account email appears |
| Create | Save `Published test` with a small image | File appears in Drive; app reports successful save |
| Reopen | New → Open from Drive → select it | Shapes, text and image are restored |
| Update | Edit and Save to Drive | Same Drive file ID is updated, not a duplicate |
| Save another | Click Save a copy | A second file with its own ID appears |
| Cross-device | On device B, open the site and connect the same account | Drawing is listed and opens |
| Local draft recovery | Edit without cloud saving, wait a second, then reload | Browser draft returns with a message explaining it is not linked to a Drive file |
| Offline recovery | Disconnect network and click Download backup | Local `.excalidraw` backup downloads; cloud save cannot succeed |
| Wrong-account isolation | If using External testing, connect a different permitted account | App detaches the former Drive file; does not list the former account's private drawings |
| Conflicting edits | Open on A and B; save on B, then try saving A | Starter detects the changed Drive version and asks you to preserve A via Save a copy |

Do not deliberately clear browser data before saving an important drawing. The cross-device check proves cloud persistence without risking your local draft.

The version comparison reduces ordinary stale-file overwrites, but it is not an atomic lock. A second writer can still race between the check and the upload. This starter is for one active editor per drawing, not simultaneous collaboration.

## 10. Daily use

### Start a new drawing

Open your published site → New → enter a name → draw → Connect Google Drive if needed → Save to Drive. First save creates the application folder if it does not already exist. Save a copy always creates a different file; Drive allows duplicate filenames, so use descriptive names.

### Continue a drawing

Connect the same account → Open from Drive → select the drawing → edit → Save to Drive. Changing the name and saving updates that selected file's name. The filename is not used as the file's identity; its Drive ID is.

### Reconnect after expiry

Click Connect Google Drive again and retry the operation. If the same account remains connected within this tab, the selected file association is retained. After a full page reload, the local draft has no active Drive association: reopen the Drive document to update it, or save the recovered draft as a new file. Download a backup of the draft before replacing it if it contains newer work.

The browser token model requests access after your click. It is not unattended background synchronisation and has no stored refresh token. Personal mode and External Testing differ in consent expiry, but neither makes an access token permanent. [S6]

### Back up and import

Use Download backup to keep an editable local copy. Import local file replaces the canvas and starts an independent document. When moving between drawings, save or back up your edits first. For PNG or SVG presentation output, use the editor menu's image export functions.

Use the starter's Import local file button to switch documents. Avoid dragging a different `.excalidraw` document onto an already selected Drive canvas: the editor may treat that as a canvas edit rather than a change of document, so Save to Drive could replace the currently selected file. Inserting an image with the image tool is normal editing.

Disconnect clears this tab's cloud access state; it does not delete your Drive files, revoke Google consent or wipe the local browser draft. On a shared computer, back up/save first, then clear the site's browser data when finished.

## 11. Existing files and folders in your Drive

This starter uses your existing Google Drive account but creates a new application folder. It does **not** ask you to paste an arbitrary existing folder ID.

To bring in a pre-existing drawing:

1. Download its `.excalidraw` file from Drive.
2. In your drawing app, select Import local file.
3. Connect Drive and select Save to Drive. This creates an app-managed copy.

The starter's Open from Drive list finds files tagged by this app, including app-created drawings moved elsewhere in your My Drive. A file copied/uploaded outside the app might not have the tag. Do not change `APP` in `src/drive.js` or casually replace the Google Cloud project: doing so can change which app-managed files are discoverable. Your original files remain accessible through Drive itself.

For direct selection of arbitrary existing files/folders, extend the app with **Google Picker** and per-file permission grants. `drive.file` plus a pasted folder ID does not automatically authorise that folder or every file under it. Shared Drives and organisation-wide access are outside this personal starter. [S8]

Opening a drawing directly from Drive's Open with menu also requires a separate Drive UI integration; this starter expects you to enter through your published website.

## 12. Where data and access live

| Location | What is there |
|---|---|
| Public GitHub repository | App source, workflow and public configuration |
| GitHub Pages | Built browser application, fonts and licence notice |
| Your Drive | `.excalidraw` documents and the app-created folder |
| Current browser's IndexedDB | One recent local draft, including embedded images |
| Browser memory | Short-lived Google access token |
| Computer's download folder | Any explicit local backups |

The app does not publish your Drive files or create public sharing permissions. Access still requires Google authorisation. Its requests go from the browser to Google, without a custom application server. Existing Drive storage/sharing rules still apply. This design does not add a separate layer of client-side encryption over your Drive files.

The app's own draft save code is necessary because embedding the editor package does not copy the public website's application-level persistence. Scene JSON is generated with `serializeAsJSON(elements, appState, files, 'local')`, keeping referenced images in the document. `loadFromBlob` restores it. The actual installed package declarations were used to validate these calls; documentation signatures can lag the implementation. [S12]

## 13. Costs and limits

There is no Excalidraw subscription in this architecture. GitHub Free supports Pages from a public repository; Google's documented Drive API Standard Tier does not produce Cloud usage charges. Keep within your existing Drive storage entitlement and the API limits. [S9, S13]

For the no-additional-cost route, keep the Drive API project on the no-cost Standard Tier. Do not enable a paid Scaled Tier or add paid hosting services for this starter. If the console asks for billing for an unrelated product, return to enabling only the Google Drive API. API policy and allowances can change; review the official quota page before expanding usage.

Builds and maintenance still take time. A custom domain, extra Drive capacity or additional cloud services would be separate optional costs. This project has no automatic fee-based failover when a request exceeds a quota; it reports the failure and retains the canvas.

## 14. Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| `npm` or `git` not recognised | Installation/path not active | Reopen terminal after installing the tools |
| PowerShell says `npm.ps1` cannot run | Local script execution policy | Use `npm.cmd ci` / `npm.cmd run dev`, or a Command Prompt terminal; do not change company policy blindly |
| Git commit asks who you are | Git identity not configured | In this repository, set `git config user.name "Your Name"` and `git config user.email "your-email@example.com"`, using your own name/email or GitHub no-reply address, then commit again |
| `npm ci` reports a missing or inconsistent lockfile | Wrong folder or modified dependencies | Use supplied starter and lockfile together; after intentional package edits use `npm install` and commit the updated lockfile |
| Google button remains disabled | Missing Client ID or blocked Google script | Check configuration; allow `accounts.google.com`; rebuild/restart after edits |
| `origin_mismatch` / `invalid_client` | Wrong OAuth client type/ID or origin | Use Web application; register exact scheme, hostname and local port; remove the repository path from origins |
| `client_user_mismatch` | Different account from Personal mode creator | Authorise with the creator's account; create another appropriately scoped project if more users are needed |
| `access_denied` in Testing | Account not a test user, or admin restriction | Add your account under Audience; check Workspace administrator policy |
| Google popup blocked or closed | Browser blocking authorisation | Allow popup for your site, click Connect again |
| Google authorisation expired | Token expired or consent expired | Reconnect and retry; download a backup first if needed |
| Drive 403: API disabled | Wrong project or Drive not enabled | Enable Drive API in the project owning the Client ID |
| Drive 403 / 429 quota error | Rate or usage limit | Wait and retry; inspect quota metrics; do not automatically enrol in a paid tier |
| Drive storage full | Existing storage allowance exhausted | Free up Drive space or intentionally upgrade your storage |
| No files listed on device B | Wrong account, Cloud project, app tag, or no cloud save completed | Check account email and the Drive UI; use same app/client configuration |
| Existing Drive folder/file not found | File was not granted to this app or lacks its app tag | Use local download/import workflow; a folder ID alone is insufficient |
| File changed elsewhere | Another tab/device saved it | Save a copy first to preserve edits, then reopen the original |
| Duplicate application folders | Simultaneous initial saves or manual copies | Preserve drawings, identify the app folder to keep, remove the duplicate app-tagged folder after moving required files; do not delete blindly |
| Drawings exceed 4 MiB | Embedded images make JSON large | Download backup; reduce images, or implement resumable uploads before raising limit |
| Website 404 or blank screen | Pages not enabled, workflow failed, or wrong base path | Confirm Source=GitHub Actions, green deployment and `/excalidraw-drive/` setting |
| Fonts 404 / unexpected text rendering | Fonts not copied or wrong asset path | Check build's assets step and requests under `/excalidraw-drive/excalidraw-assets/` |
| Changes to GitHub variables have no effect | Already-built site still deployed | Run deployment again and refresh browser |
| Images missing after reopening | JSON/images not fully saved, or bad import | Keep original; test a small new drawing; verify backups include `files` data |
| Unexpected duplicate filename | Save a copy or recovered draft saved as new | Compare Drive file IDs; reopen intended original before updating |

## 15. Updates, rollback and recovery

Keep application updates separate from drawings. Save/backup an important drawing before upgrading dependencies.

To update the app after editing its source:

```powershell
npm run build
npm run preview
```

Open **http://localhost:4173/excalidraw-drive/**. Run the basic local save/open test, including an image. Stop the preview server with Ctrl+C. Then:

```powershell
git add .
git commit -m "Update drawing board"
git push
```

To change dependencies, update their pinned versions intentionally, run `npm install` to refresh the lockfile, build, then repeat the save/open and cross-device acceptance checks. The asset-copy script runs at every build.

To roll back an application change, use `git log --oneline`, identify the unwanted commit, then:

```powershell
git revert COMMIT_ID
git push
```

This republishes the preceding behaviour and does not roll back your Drive documents. Restore damaged drawings from a known local backup or available Drive file versions. Use Save a copy during recovery so the current cloud file is preserved for comparison.

Keep the same Google Cloud project/client where practical. If you replace the project, app-specific access and private app properties may not carry across. Download and import documents into the new app when necessary. Do not delete the old project until the new configuration and drawings have been verified.

## 16. Validation status of this package

See `VALIDATION.md` in the setup package for checks actually performed during preparation. Local build and mocked API checks cannot validate your real Google consent configuration, Drive permissions, GitHub account or published Pages URL. The acceptance checks in Section 9 remain required after you configure your accounts.

## 17. Official references

References were checked while preparing the guide on 28 December 2026. Console labels and repository layouts may change; use the linked primary documentation when a screen differs.

- **S1:** [Excalidraw repository and package manifest](https://github.com/excalidraw/excalidraw/blob/master/packages/excalidraw/package.json)
- **S2:** [Upstream workspace configuration](https://github.com/excalidraw/excalidraw/blob/master/pnpm-workspace.yaml)
- **S3:** [Excalidraw installation and self-hosting fonts](https://plus.excalidraw.com/docs/sdk/excalidraw/installation)
- **S4:** [Google Auth Platform and Personal mode](https://support.google.com/cloud/answer/15544987?hl=en)
- **S5:** [Google OAuth audiences and Testing status](https://support.google.com/cloud/answer/15549945?hl=en)
- **S6:** [Google Identity Services browser token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- **S7:** [Drive JavaScript quickstart and client configuration](https://developers.google.com/workspace/drive/api/quickstart/js)
- **S8:** [Drive scopes and per-file access](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- **S9:** [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- **S10:** [Vite deployment on GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)
- **S11:** [GitHub Actions repository variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables)
- **S12:** [Excalidraw scene JSON implementation](https://github.com/excalidraw/excalidraw/blob/master/packages/excalidraw/data/json.ts)
- **S13:** [Drive API quotas and pricing tiers](https://developers.google.com/workspace/drive/api/guides/limits)
- **S14:** [Drive uploads](https://developers.google.com/workspace/drive/api/guides/manage-uploads)
- **S15:** [Drive content download through files.get](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/get)
- **S16:** [Upstream MIT licence](https://github.com/excalidraw/excalidraw/blob/master/LICENSE)
