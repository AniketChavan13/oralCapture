// Offline queue: captures are AES-GCM encrypted in IndexedDB. The key is non-extractable and
// stored next to the data, so it cannot be read back by JS. Items are deleted only after the server confirms.
import { api } from './api.js';

const idb = new Promise((res, rej) => {
  const r = indexedDB.open('capture', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('q'); r.result.createObjectStore('k'); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});

const tx = async (store, mode, fn) => {
  const d = await idb;
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out.result);
    t.onerror = () => rej(t.error);
  });
};

async function getKey() {
  let k = await tx('k', 'readonly', (s) => s.get('main'));
  if (!k) {
    k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await tx('k', 'readwrite', (s) => s.put(k, 'main'));
  }
  return k;
}

export async function enqueue(item) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await getKey(), new TextEncoder().encode(JSON.stringify(item)));
  await tx('q', 'readwrite', (s) => s.put({ iv, data }, item.code));
}

export const queueSize = () => tx('q', 'readonly', (s) => s.count());

let syncing = false;
let lastError = '';
export const getLastError = () => lastError; // why the last sync attempt failed, for the UI

// Uploads everything queued. Returns how many items are still waiting.
export async function syncQueue() {
  if (syncing) return queueSize();
  syncing = true; lastError = '';
  try {
    const keys = await tx('q', 'readonly', (s) => s.getAllKeys());
    for (const k of keys) {
      const rec = await tx('q', 'readonly', (s) => s.get(k));
      const item = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, await getKey(), rec.data)));
      try {
        await api('/captures', { method: 'POST', body: item });
        await tx('q', 'readwrite', (s) => s.delete(k));
      } catch (e) {
        lastError = e.status ? `${e.status}: ${e.message}` : 'Cannot reach the server';
        const rejected = e.status && e.status !== 401 && e.status < 500; // server said no for good: drop it
        if (rejected) await tx('q', 'readwrite', (s) => s.delete(k));
        else break; // offline, 5xx or signed out: keep and retry later
      }
    }
  } finally { syncing = false; }
  return queueSize();
}
