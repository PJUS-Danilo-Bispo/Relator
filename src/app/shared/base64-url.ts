/** Codifica string UTF-8 em base64-url (sem +, /, =). */
export function encodeBase64Url(s: string): string {
  const utf8 = unescape(encodeURIComponent(s));
  return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decodifica base64-url para string UTF-8. */
export function decodeBase64Url(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  return decodeURIComponent(escape(atob(b64 + pad)));
}

