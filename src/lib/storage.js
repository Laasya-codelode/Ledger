/**
 * Local persistence layer for The Ledger.
 *
 * This uses the browser's localStorage, so data lives only on the device
 * and browser it was entered on. All functions are async to keep the call
 * sites simple to swap for a real backend (e.g. Supabase, Firebase, or your
 * own API) later — just replace the bodies below.
 */

const NAMESPACE = "ledger";

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export async function getUsers() {
  return readJSON(`${NAMESPACE}:users`, {});
}

export async function saveUsers(users) {
  writeJSON(`${NAMESPACE}:users`, users);
}

export async function getEntries(username) {
  return readJSON(`${NAMESPACE}:entries:${username}`, []);
}

export async function saveEntries(username, entries) {
  writeJSON(`${NAMESPACE}:entries:${username}`, entries);
}
