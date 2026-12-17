const KEY = "gazalbide.auth-destination";
const ALLOWED = /^\/(?:fantasy(?:\/[^?#]*)?|porra|notificaciones|live\/[^?#]+)(?:\?[^#]*)?$/;

// Only known app destinations, never another origin or an authentication route.
export function safeAuthDestination(value) {
  return typeof value === "string" && !value.includes("\\") && !Array.from(value).some(char => char.charCodeAt(0) <= 32) && ALLOWED.test(value) ? value : "/";
}

export function loginPath(destination) {
  return "/login?returnTo=" + encodeURIComponent(safeAuthDestination(destination));
}

export function rememberAuthDestination(destination, storage) {
  try { (storage || window.sessionStorage).setItem(KEY, safeAuthDestination(destination)); } catch { /* Optional storage. */ }
}

export function consumeAuthDestination(storage) {
  try {
    const target = storage || window.sessionStorage;
    const value = target.getItem(KEY);
    target.removeItem(KEY);
    return safeAuthDestination(value);
  } catch { return "/"; }
}
