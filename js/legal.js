const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

const navToggle = document.querySelector(".nav__toggle");
const navPanel = document.querySelector(".nav__panel");

function closeNav() {
  if (!navToggle || !navPanel) return;
  navToggle.setAttribute("aria-expanded", "false");
  navPanel.classList.remove("is-open");
}

if (navToggle && navPanel) {
  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", open ? "false" : "true");
    navPanel.classList.toggle("is-open", !open);
  });

  navPanel.querySelectorAll("[data-nav]").forEach((link) => {
    link.addEventListener("click", closeNav);
  });
}

const header = document.querySelector(".site-header");
let headerTicking = false;

function updateHeader() {
  headerTicking = false;
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 40);
}

window.addEventListener(
  "scroll",
  () => {
    if (headerTicking) return;
    headerTicking = true;
    requestAnimationFrame(updateHeader);
  },
  { passive: true }
);
updateHeader();