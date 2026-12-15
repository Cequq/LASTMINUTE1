import { useSyncExternalStore } from 'react';
import toast from 'react-hot-toast';
import { getMyLocation } from './geo';

// Хэрэглэгчийн байршлыг бүх картад хуваалцах жижиг store.
// Нэг удаа зөвшөөрөл авсны дараа sessionStorage-д хадгалж, хуудас бүрт дахин асуухгүй.
const KEY = 'lm.location';
let state = { pos: read(), loading: false };
const listeners = new Set();

function read() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) ?? null; } catch { return null; }
}
function set(next) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export async function requestLocation() {
  if (state.loading) return state.pos;
  set({ loading: true });
  try {
    const pos = await getMyLocation();
    try { sessionStorage.setItem(KEY, JSON.stringify(pos)); } catch { /* хадгалах боломжгүй */ }
    set({ pos, loading: false });
    return pos;
  } catch (e) {
    set({ loading: false });
    toast.error(e.message);
    return null;
  }
}

export function useMyLocation() {
  const snap = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
  );
  return { ...snap, request: requestLocation };
}
