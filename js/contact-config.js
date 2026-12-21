/**
 * Cloudflare Turnstile — contact form (action: contact).
 *
 * Site key: set on <html data-turnstile-site-key> in index.html (source of truth for deploys).
 *
 * Server-side siteverify (required for real protection):
 * This static site posts to FormSubmit (existing handler). Paste the Turnstile **secret**
 * for this widget in the FormSubmit dashboard → Settings → Captcha → Cloudflare Turnstile
 * (site key + secret must match this widget). FormSubmit calls siteverify before email delivery.
 * Do not commit the secret to this repo.
 *
 * Widget domains should include innovatio.studio and localhost (for local testing).
 */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAG5S4-41UVq9EhBJ";
export const TURNSTILE_ACTION = "contact";

/** Documented for operators; FormSubmit/siteverify should only accept production hostnames in prod. */
export const TURNSTILE_ALLOWED_HOSTNAMES = [
  "innovatio.studio",
  "www.innovatio.studio",
  "localhost",
  "127.0.0.1",
];

export function getTurnstileSiteKey() {
  const fromHtml = document.documentElement.dataset.turnstileSiteKey?.trim();
  return fromHtml || TURNSTILE_SITE_KEY;
}

export const MIN_SUBMIT_MS = 2500;

export const CONTACT_EMAIL = "hi@innovatio.studio";