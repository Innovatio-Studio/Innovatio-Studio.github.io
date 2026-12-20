/**
 * Cloudflare Turnstile site key for the contact form.
 * 1) Create a widget at https://dash.cloudflare.com → Turnstile (add innovatio.studio + localhost).
 * 2) Set your key on <html data-turnstile-site-key="..."> in index.html (recommended).
 * 3) In FormSubmit, enable Turnstile for this address and paste the matching secret key.
 */
export function getTurnstileSiteKey() {
  const fromHtml = document.documentElement.dataset.turnstileSiteKey?.trim();
  if (fromHtml) return fromHtml;
  // Cloudflare test key (always passes) — replace via data-turnstile-site-key for production.
  return "0x4AAAAAAG5S4_ATjnqkQhVn2Cve0mQ102A";
}

export const MIN_SUBMIT_MS = 2500;