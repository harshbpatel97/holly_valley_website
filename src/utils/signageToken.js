/**
 * Check a signage token against the SHA-256 hash published with the site.
 * This only hides the page: the slide list in /api/signage-images.json is public.
 * Use a long random token, because a short one can be guessed from its hash.
 */
export const isValidSignageToken = async (token, expectedHash) => {
  if (!token || !expectedHash) return false;
  try {
    const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    return hash === expectedHash;
  } catch (error) {
    console.error('Could not check the signage token:', error);
    return false;
  }
};
