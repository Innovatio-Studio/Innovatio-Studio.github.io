const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initServices() {
  const cards = [...document.querySelectorAll(".service-card")];
  if (!cards.length) return;

  const grid = document.querySelector(".services__grid");

  function setActive(card) {
    const on = !card.classList.contains("is-active");
    cards.forEach((c) => c.classList.remove("is-active"));
    if (on) card.classList.add("is-active");
    card.setAttribute("aria-pressed", on ? "true" : "false");
    cards.forEach((c) => {
      if (c !== card) c.setAttribute("aria-pressed", "false");
    });
  }

  cards.forEach((card) => {
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");

    card.addEventListener("click", () => setActive(card));

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActive(card);
      }
      if (e.key === "Escape") {
        card.classList.remove("is-active");
        card.setAttribute("aria-pressed", "false");
      }
    });

    if (prefersReducedMotion) return;

    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--tilt-x", `${y * -10}deg`);
      card.style.setProperty("--tilt-y", `${x * 10}deg`);
    });

    card.addEventListener("mouseleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });

  if (grid && !prefersReducedMotion) {
    grid.addEventListener("click", (e) => {
      if (e.target === grid) {
        cards.forEach((c) => {
          c.classList.remove("is-active");
          c.setAttribute("aria-pressed", "false");
        });
      }
    });
  }
}