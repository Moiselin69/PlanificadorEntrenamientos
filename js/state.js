/**
 * Estado global reactivo de la aplicación.
 */

const STORAGE_KEYS = {
  TOKEN: "planificador_token",
  USER: "planificador_user",
  API_BASE: "planificador_api_base",
  DEMO_MODE: "planificador_demo_mode"
};

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Modo privado restrictivo
  }
}

function parseJsonSafe(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const state = {
  user: parseJsonSafe(safeGet(STORAGE_KEYS.USER)),
  token: safeGet(STORAGE_KEYS.TOKEN),
  pendingRequestsCount: 0,
  disciplines: null,
  exercises: null,
  demoMode: safeGet(STORAGE_KEYS.DEMO_MODE) === "true",
  flashMessage: null, // Mensaje puntual tras redirección (ej. cambio contraseña o registro OK)
  mobileNavOpen: false
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify(event = "change") {
  for (const fn of listeners) {
    try {
      fn(event, state);
    } catch (err) {
      console.error("State listener error:", err);
    }
  }
}

export function getApiBaseUrl() {
  const override = safeGet(STORAGE_KEYS.API_BASE);
  if (override !== null && override.trim() !== "") {
    return override.trim().replace(/\/+$/, "");
  }
  const cfg = (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL) || "/api";
  return String(cfg).replace(/\/+$/, "");
}

export function setApiBaseUrl(url) {
  const clean = String(url || "").trim().replace(/\/+$/, "");
  if (!clean) {
    safeSet(STORAGE_KEYS.API_BASE, null);
  } else {
    safeSet(STORAGE_KEYS.API_BASE, clean);
  }
}

export function setDemoMode(enabled) {
  state.demoMode = Boolean(enabled);
  safeSet(STORAGE_KEYS.DEMO_MODE, state.demoMode ? "true" : null);
  notify("demo");
}

export function setSession({ token, user }) {
  if (token !== undefined) {
    state.token = token || null;
    safeSet(STORAGE_KEYS.TOKEN, state.token);
  }
  if (user !== undefined) {
    state.user = user || null;
    safeSet(STORAGE_KEYS.USER, user ? JSON.stringify(user) : null);
  }
  notify("session");
}

export function clearSession() {
  state.user = null;
  state.token = null;
  state.pendingRequestsCount = 0;
  state.disciplines = null;
  state.exercises = null;
  safeSet(STORAGE_KEYS.TOKEN, null);
  safeSet(STORAGE_KEYS.USER, null);
  notify("session");
}

export function setPendingRequestsCount(count) {
  const n = Math.max(0, Number(count) || 0);
  if (state.pendingRequestsCount !== n) {
    state.pendingRequestsCount = n;
    notify("badges");
  }
}

export function setFlashMessage(type, text) {
  state.flashMessage = { type, text };
}

export function consumeFlashMessage() {
  const msg = state.flashMessage;
  state.flashMessage = null;
  return msg;
}
