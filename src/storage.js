import { createStore, get, set } from 'idb-keyval';
const store = createStore('sam-excalidraw-personal', 'drafts');
const key = `canvas:${import.meta.env.BASE_URL}`;
export const readDraft = () => get(key, store);
export const saveDraft = (draft) => set(key, draft, store);
