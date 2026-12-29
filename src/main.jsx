import React from 'react';
import { createRoot } from 'react-dom/client';
import { loadFromBlob } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import './style.css';
import App from './App.jsx';
import { readDraft } from './storage.js';

async function boot() {
  let startup = { scene: null, name: 'Untitled', restored: false };
  try {
    const draft = await readDraft();
    if (draft?.json) startup = {
      scene: await loadFromBlob(new Blob([draft.json]), null, null),
      name: draft.name || 'Recovered draft', restored: true,
    };
  } catch {
    startup.warning = 'The local draft could not be restored. Open a saved Drive file or import your backup.';
  }
  createRoot(document.getElementById('root')).render(<App startup={startup} />);
}
boot().catch(() => { document.getElementById('root').textContent = 'Unable to start the editor. Refresh the page; see the runbook for troubleshooting.'; });
