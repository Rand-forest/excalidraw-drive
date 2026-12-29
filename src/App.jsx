import React, { useEffect, useRef, useState } from 'react';
import { Excalidraw, MainMenu, loadFromBlob, serializeAsJSON } from '@excalidraw/excalidraw';
import { DriveClient, MAX_BYTES, SCOPE } from './drive.js';
import { saveDraft } from './storage.js';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const configured = clientId.endsWith('.apps.googleusercontent.com') && !clientId.includes('REPLACE_');
const drive = new DriveClient();

export default function App({ startup }) {
  const [api, setApi] = useState(null);
  const [initial, setInitial] = useState(startup.scene);
  const [editorKey, setEditorKey] = useState(0);
  const [name, setName] = useState(startup.name);
  const [active, setActive] = useState(null);
  const [user, setUser] = useState(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(startup.restored);
  const [status, setStatus] = useState(startup.restored ? 'Recovered browser draft. Open a Drive file to update it, or save this as a new file.' : 'Draw here, then click Save to Drive.');
  const [localStatus, setLocalStatus] = useState('Local draft ready');
  const [files, setFiles] = useState([]);
  const snapshot = useRef('');
  const baseline = useRef(startup.restored ? '' : null);
  const timer = useRef(null);
  const nameRef = useRef(name);
  const userRef = useRef(null);
  const auth = useRef(null);
  const fileInput = useRef(null);
  const dialog = useRef(null);
  nameRef.current = name;

  useEffect(() => {
    const initialise = () => {
      if (!window.google?.accounts?.oauth2 || !configured) return false;
      auth.current = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId, scope: SCOPE, include_granted_scopes: false,
        callback: async (response) => {
          try {
            if (response.error) throw new Error(`Google: ${response.error}. Authorisation was not completed.`);
            if (!window.google.accounts.oauth2.hasGrantedAllScopes(response, SCOPE)) throw new Error('Drive permission was not granted. Connect again and allow file access.');
            drive.setToken(response);
            const account = await drive.user();
            if (userRef.current?.permissionId !== account.permissionId) setActive(null);
            userRef.current = account;
            setUser(account);
            setStatus(`Connected to ${account.emailAddress}. Use Save to Drive or Open from Drive.`);
          } catch (error) { drive.clear(); setUser(null); setStatus(error.message); }
          finally { setBusy(false); }
        },
        error_callback: (error) => { setBusy(false); setStatus(`Google window: ${error.type}. Allow pop-ups and click Connect Google Drive again.`); },
      });
      setGoogleReady(true);
      return true;
    };
    if (initialise()) return;
    const interval = setInterval(() => { if (initialise()) clearInterval(interval); }, 500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const warn = (event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function onChange(elements, appState, images) {
    const json = serializeAsJSON(elements, appState, images, 'local');
    if (baseline.current === null) baseline.current = json;
    if (snapshot.current === json) return;
    snapshot.current = json;
    setDirty(json !== baseline.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try { await saveDraft({ json, name: nameRef.current }); setLocalStatus('Local draft saved in this browser'); }
      catch { setLocalStatus('Local draft failed — download a backup'); }
    }, 750);
  }

  async function run(action) {
    if (busy) return;
    setBusy(true);
    try { await action(); }
    catch (error) { setStatus(error.message); }
    finally { setBusy(false); }
  }

  function connect() {
    if (!auth.current || busy) return;
    setBusy(true);
    setStatus('Complete Google authorisation in the pop-up window.');
    auth.current.requestAccessToken({ prompt: 'select_account' });
  }

  function disconnect() {
    drive.clear(); userRef.current = null; setUser(null); setActive(null); setFiles([]);
    setStatus('Disconnected in this tab. Canvas retained as a local draft. To revoke consent, use your Google Account connections page.');
  }

  const canReplace = () => !dirty || window.confirm('Replace the current canvas? Download a backup or save to Drive first if you need these edits.');

  function replaceScene(scene, title, metadata = null) {
    clearTimeout(timer.current);
    snapshot.current = '';
    baseline.current = null;
    setDirty(false); setApi(null); setName(title); setActive(metadata);
    setInitial(scene); setEditorKey((value) => value + 1);
  }

  function save(copy = false) {
    run(async () => {
      const json = snapshot.current;
      if (!json) throw new Error('The editor is still starting.');
      const document = await drive.save(name, json, copy ? null : active);
      setActive(document);
      baseline.current = json;
      setDirty(snapshot.current !== json);
      setStatus(`Saved ${document.name} to Google Drive at ${new Date().toLocaleTimeString()}.`);
    });
  }

  function showFiles() {
    run(async () => {
      setFiles(await drive.drawings());
      dialog.current.showModal();
    });
  }

  function open(document) {
    if (!canReplace()) return;
    run(async () => {
      const { metadata, blob } = await drive.read(document.id);
      const scene = await loadFromBlob(blob, null, null);
      replaceScene(scene, metadata.name.replace(/\.excalidraw$/i, ''), metadata);
      dialog.current.close();
      setStatus(`Opened ${metadata.name}. Changes need Save to Drive.`);
    });
  }

  function download() {
    if (!snapshot.current) return;
    const url = URL.createObjectURL(new Blob([snapshot.current], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = `${name.replace(/\.excalidraw$/i, '').trim() || 'Untitled'}.excalidraw`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importLocal(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !canReplace()) return;
    run(async () => {
      if (file.size > MAX_BYTES) throw new Error('This starter supports imports up to 4 MiB.');
      replaceScene(await loadFromBlob(file, null, null), file.name.replace(/\.excalidraw$/i, ''));
      // An import is independent of any existing Drive document.
      baseline.current = '';
      setDirty(true);
      setStatus('Imported local drawing. Save to Drive creates a new cloud file.');
    });
  }

  return <div className="app">
    <header>
      <div className="toolbar">
        <h1>Sam’s Drawing Board</h1>
        <input className="title" aria-label="Drawing name" value={name} onChange={(event) => setName(event.target.value)} disabled={busy} />
        <button onClick={() => { if (canReplace()) { replaceScene(null, 'Untitled'); setStatus('New canvas.'); } }} disabled={busy}>New</button>
        <button className="primary" onClick={connect} disabled={!googleReady || busy}>Connect Google Drive</button>
        {user && <button onClick={disconnect} disabled={busy}>Disconnect</button>}
        <button onClick={() => save()} disabled={!user || busy || !api}>Save to Drive</button>
        <button onClick={() => save(true)} disabled={!user || busy || !api}>Save a copy</button>
        <button onClick={showFiles} disabled={!user || busy}>Open from Drive</button>
        <button onClick={download} disabled={!api || busy}>Download backup</button>
        <button onClick={() => fileInput.current.click()} disabled={busy}>Import local file</button>
        <input type="file" hidden ref={fileInput} accept=".excalidraw,.json" onChange={importLocal} />
      </div>
      <div className="status" role="status">{busy ? 'Working… ' : ''}{status}<br />
        {dirty ? 'Changes not saved to Drive' : 'Canvas unchanged since opening/saving'} · {active ? `Drive file: ${active.name}` : 'No Drive file selected'} · {localStatus}
        {user && <span className="account">{user.emailAddress}</span>}
      </div>
    </header>
    {(!configured || startup.warning) && <div className="notice">{startup.warning || 'Google Drive is not configured. Add your public web client ID in .env.local or the GitHub repository variable, then rebuild. Local drawing and backups still work.'}</div>}
    <main className="canvas">
      <Excalidraw key={editorKey} excalidrawAPI={setApi} initialData={initial} onChange={onChange} UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false } }}>
        <MainMenu>
          <MainMenu.DefaultItems.Export />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.DefaultItems.ToggleTheme />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
        </MainMenu>
      </Excalidraw>
    </main>
    <dialog ref={dialog} aria-label="Saved Drive drawings">
      <h2>Saved Drive drawings</h2>
      <p>This list contains files created by this app with this Google Cloud project. To bring in another drawing, download it from Drive and use Import local file.</p>
      {!files.length && <p>No saved drawings found. Save your first drawing to Drive.</p>}
      <ul className="files">{files.map((file) => <li key={file.id}>
        <button onClick={() => open(file)} disabled={busy}>{file.name}<small>{new Date(file.modifiedTime).toLocaleString()}</small></button>
      </li>)}</ul>
      <button onClick={() => dialog.current.close()} disabled={busy}>Close</button>
    </dialog>
  </div>;
}
