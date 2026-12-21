import {
  CONTACT_EMAIL,
  getTurnstileSiteKey,
  MIN_SUBMIT_MS,
  TURNSTILE_ACTION,
} from "./contact-config.js";

const FORMSUBMIT_URL = `https://formsubmit.co/ajax/${encodeURIComponent(CONTACT_EMAIL)}`;

function whenTurnstileReady() {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 20_000;

    const tick = () => {
      // With `defer` on api.js, call render directly — do not use turnstile.ready().
      if (window.turnstile?.render) {
        resolve(window.turnstile);
        return;
      }
      if (Date.now() > deadline) {
        reject(new Error("Turnstile load timeout"));
        return;
      }
      requestAnimationFrame(tick);
    };

    const script = document.querySelector('script[src*="turnstile/v0/api.js"]');
    script?.addEventListener("error", () => reject(new Error("Turnstile script error")), {
      once: true,
    });

    tick();
  });
}

export function initContact() {
  const form = document.getElementById("contact-form");
  const statusEl = document.getElementById("contact-status");
  const submitBtn = form?.querySelector('[type="submit"]');
  const captchaMount = document.getElementById("contact-captcha");
  const chips = form ? [...form.querySelectorAll("[data-service]")] : [];
  const serviceInput = form?.querySelector('input[name="service"]');

  if (!form || !statusEl) return;

  const formRenderedAt = Date.now();
  let turnstileWidgetId = null;
  let captchaReady = false;

  function setSubmitEnabled(on) {
    if (submitBtn) submitBtn.disabled = !on;
  }

  function resetCaptcha() {
    if (turnstileWidgetId !== null && window.turnstile) {
      window.turnstile.reset(turnstileWidgetId);
      captchaReady = false;
      setSubmitEnabled(false);
    }
  }

  async function initTurnstile() {
    if (!captchaMount) return;

    const siteKey = getTurnstileSiteKey();
    if (!siteKey) {
      showStatus(statusEl, "Contact form security is not configured. Please email us directly.", "error");
      return;
    }

    try {
      const turnstile = await whenTurnstileReady();
      statusEl.hidden = true;
      statusEl.textContent = "";
      turnstileWidgetId = turnstile.render(captchaMount, {
        sitekey: siteKey,
        action: TURNSTILE_ACTION,
        theme: "dark",
        callback: () => {
          captchaReady = true;
          setSubmitEnabled(true);
        },
        "expired-callback": () => {
          captchaReady = false;
          setSubmitEnabled(false);
        },
        "error-callback": () => {
          captchaReady = false;
          setSubmitEnabled(false);
        },
      });
    } catch {
      showStatus(
        statusEl,
        "Security check could not load. Refresh the page or email us directly.",
        "error"
      );
    }
  }

  initTurnstile();

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const value = chip.dataset.service ?? "";
      const isActive = chip.classList.contains("is-selected");

      chips.forEach((c) => c.classList.remove("is-selected"));
      if (serviceInput) serviceInput.value = isActive ? "" : value;

      if (!isActive) chip.classList.add("is-selected");
    });
  });

  form.querySelectorAll(".contact__field").forEach((wrap) => {
    const input = wrap.querySelector("input, textarea, select");
    if (!input) return;

    const sync = () => wrap.classList.toggle("is-filled", String(input.value).trim().length > 0);
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
    sync();
  });

  const message = form.querySelector("#contact-message");
  const countEl = form.querySelector("[data-char-count]");
  if (message && countEl) {
    const max = 1200;
    message.addEventListener("input", () => {
      if (message.value.length > max) message.value = message.value.slice(0, max);
      countEl.textContent = `${message.value.length} / ${max}`;
    });
  }

  if (new URLSearchParams(window.location.search).get("sent") === "1") {
    showStatus(
      statusEl,
      "Thanks — your message is on its way. We'll get back to you soon.",
      "success"
    );
    window.history.replaceState({}, "", window.location.pathname + window.location.hash);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const honey = form.querySelector('input[name="_honey"]');
    if (honey && honey.value) return;

    if (!form.reportValidity()) return;

    const elapsed = Date.now() - formRenderedAt;
    if (elapsed < MIN_SUBMIT_MS) {
      showStatus(statusEl, "Please wait a moment before sending.", "error");
      return;
    }

    const token =
      form.querySelector('[name="cf-turnstile-response"]')?.value ||
      window.turnstile?.getResponse?.(turnstileWidgetId) ||
      "";

    if (!captchaReady || !token) {
      showStatus(statusEl, "Please complete the security check.", "error");
      return;
    }

    const raw = Object.fromEntries(new FormData(form).entries());

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.dataset.loading = "true";
    }
    showStatus(statusEl, "Sending your message…", "pending");

    try {
      const res = await fetch(FORMSUBMIT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: raw.name,
          email: raw.email,
          company: raw.company || "—",
          service: raw.service || "Not specified",
          budget: raw.budget || "Not specified",
          message: raw.message,
          _subject: `Innovatio Studio inquiry — ${raw.name}`,
          _template: "table",
          _captcha: "false",
          _ts: String(formRenderedAt),
          "cf-turnstile-response": token,
        }),
      });

      const data = await res.json().catch(() => ({}));

      const failed =
        !res.ok ||
        data.success === false ||
        data.ok === false ||
        data.error?.code === "captcha_failed";

      if (failed) {
        const msg =
          data.error?.code === "captcha_failed" || data.message?.toLowerCase?.().includes("captcha")
            ? "Security check failed. Please try again."
            : data.message || data.error?.message || "Send failed";
        throw new Error(msg);
      }

      showStatus(
        statusEl,
        "Message sent. We'll reply to your email with next steps.",
        "success"
      );
      form.reset();
      chips.forEach((c) => c.classList.remove("is-selected"));
      if (serviceInput) serviceInput.value = "";
      form.querySelectorAll(".contact__field").forEach((w) => w.classList.remove("is-filled"));
      if (countEl) countEl.textContent = "0 / 1200";
      resetCaptcha();

      if (typeof gsap !== "undefined") {
        gsap.from(statusEl, { y: 12, opacity: 0, duration: 0.6, ease: "power3.out" });
      }
    } catch (err) {
      resetCaptcha();
      showStatus(
        statusEl,
        err instanceof Error && err.message
          ? err.message
          : `Something went wrong. Please email us directly at ${CONTACT_EMAIL}.`,
        "error"
      );
    } finally {
      if (submitBtn) {
        delete submitBtn.dataset.loading;
        setSubmitEnabled(captchaReady);
      }
    }
  });
}

function showStatus(el, message, variant) {
  el.hidden = false;
  el.textContent = message;
  el.className = `contact__status contact__status--${variant}`;
}