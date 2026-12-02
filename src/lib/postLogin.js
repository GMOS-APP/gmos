// Where to send someone after they sign in (e.g. back to the page they were on,
// or straight to checkout for the plan they picked). Google sign-in returns to
// the site root, so the target is kept in sessionStorage across the redirect.
const KEY = 'gmos_next';

/** Only same-site paths: "/x", never "//host" or "https://…". */
export function safeNext(path) {
  return typeof path === 'string' && /^\/(?![/\\])/.test(path) && path.length <= 300 ? path : null;
}

export function rememberNext(path) {
  const p = safeNext(path);
  try {
    if (p && p !== '/' && !p.startsWith('/login')) sessionStorage.setItem(KEY, p);
  } catch { /* storage blocked: just land on the home page */ }
}

/** Returns and clears the saved target. */
export function consumeNext() {
  try {
    const p = safeNext(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    return p;
  } catch {
    return null;
  }
}

/** The /login link that brings the user back to `path` afterwards. */
export function loginHref(path) {
  const p = safeNext(path);
  return p && p !== '/' ? `/login?next=${encodeURIComponent(p)}` : '/login';
}
