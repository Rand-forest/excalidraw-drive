const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
export const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const APP = 'sam-excalidraw-pages-v1';
const FILE_FIELDS = 'id,name,modifiedTime,version,webViewLink';
export const MAX_BYTES = 4 * 1024 * 1024;

export class DriveClient {
  token = null;
  expiresAt = 0;

  setToken(response) {
    this.token = response.access_token;
    this.expiresAt = Date.now() + Number(response.expires_in || 3600) * 1000 - 60000;
  }

  clear() { this.token = null; this.expiresAt = 0; }

  async request(url, options = {}) {
    if (!this.token || Date.now() >= this.expiresAt) {
      throw new Error('Google authorisation expired. Click Connect Google Drive, then retry. Your canvas is still here.');
    }
    const response = await fetch(url, {
      cache: 'no-store',
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${this.token}` },
    });
    if (!response.ok) {
      if (response.status === 401) {
        this.clear();
        throw new Error('Google authorisation expired. Click Connect Google Drive, then retry.');
      }
      const error = await response.json().catch(() => ({}));
      throw new Error(`Drive ${response.status}: ${error.error?.message || response.statusText}`);
    }
    return response;
  }

  async user() {
    return (await (await this.request(`${API}/about?fields=user(displayName,emailAddress,permissionId)`)).json()).user;
  }

  async list(q, fields = FILE_FIELDS) {
    const all = [];
    let pageToken = '';
    do {
      const params = new URLSearchParams({ q, fields: `nextPageToken,files(${fields})`, pageSize: '100', spaces: 'drive', orderBy: 'modifiedTime desc' });
      if (pageToken) params.set('pageToken', pageToken);
      const data = await (await this.request(`${API}/files?${params}`)).json();
      all.push(...(data.files || []));
      pageToken = data.nextPageToken;
    } while (pageToken);
    return all;
  }

  async folder() {
    const folders = await this.list(`trashed = false and mimeType = 'application/vnd.google-apps.folder' and appProperties has { key='app' and value='${APP}' }`, 'id,name');
    if (folders.length > 1) throw new Error('More than one app folder found. Resolve duplicate Excalidraw Drawings folders in Drive before saving.');
    if (folders.length) return folders[0].id;
    const folder = await (await this.request(`${API}/files?fields=id`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Excalidraw Drawings', mimeType: 'application/vnd.google-apps.folder', appProperties: { app: APP } }),
    })).json();
    return folder.id;
  }

  async drawings() {
    return this.list(`trashed = false and mimeType != 'application/vnd.google-apps.folder' and appProperties has { key='app' and value='${APP}' }`);
  }

  async metadata(id) {
    return (await this.request(`${API}/files/${encodeURIComponent(id)}?fields=${FILE_FIELDS}`)).json();
  }

  async read(id) {
    const blob = await (await this.request(`${API}/files/${encodeURIComponent(id)}?alt=media`)).blob();
    if (blob.size > MAX_BYTES) throw new Error('This starter supports drawings up to 4 MiB. Download the file from Drive and use local import/export for larger files.');
    const savedContent = await blob.text();
    const metadata = await this.metadata(id);
    // Drive versions include server-side metadata changes. Preserve the exact
    // loaded document as the baseline instead of treating every version change
    // as a different drawing. This baseline stays in memory, not in Drive metadata.
    return { metadata: { ...metadata, _savedContent: savedContent }, blob };
  }

  async save(name, json, current = null) {
    const content = new Blob([json], { type: 'application/json' });
    if (content.size > MAX_BYTES) throw new Error('Drawing exceeds this starter’s 4 MiB cloud limit. Download a local copy, or reduce embedded images.');
    let metadata = { name: `${name.replace(/\.excalidraw$/i, '').trim() || 'Untitled'}.excalidraw` };
    if (current) {
      if (typeof current._savedContent !== 'string') {
        throw new Error('Open the file from Drive again before updating it. Download a backup first to preserve your current edits.');
      }
      const { metadata: latest } = await this.read(current.id);
      if (latest._savedContent !== current._savedContent || latest.name !== current.name) {
        throw new Error('The drawing or filename changed elsewhere. Use Save a copy to preserve your edits, then reopen the original.');
      }
    } else {
      metadata = { ...metadata, parents: [await this.folder()], appProperties: { app: APP } };
    }
    const boundary = `excalidraw_${crypto.randomUUID()}`;
    const body = new Blob([
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
      JSON.stringify(metadata),
      `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n`,
      content, `\r\n--${boundary}--\r\n`,
    ]);
    const path = current ? `/files/${encodeURIComponent(current.id)}` : '/files';
    const saved = await (await this.request(`${UPLOAD}${path}?uploadType=multipart&fields=${FILE_FIELDS}`, {
      method: current ? 'PATCH' : 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body,
    })).json();
    return { ...saved, _savedContent: json };
  }
}
