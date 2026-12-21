import { initHero } from "./hero.js";
import { initAbout } from "./about.js";
import { initContact } from "./contact.js?v=20251221c";
import { initServices } from "./services.js";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

function whenGsapReady(fn) {
  const run = () => {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      document.documentElement.classList.remove("motion-ready");
      revealEls.forEach((el) => el.classList.add("is-visible"));
      document.querySelectorAll(".hero-rotator__word.is-active").forEach((el) => {
        el.style.opacity = "1";
        el.style.visibility = "visible";
      });
      return;
    }
    fn();
  };

  if (document.readyState === "complete") {
    run();
    return;
  }
  window.addEventListener("load", run, { once: true });
}

// Mobile nav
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

// Header on scroll (rAF-throttled)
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

// Scroll spy
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav__links a");

const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.getAttribute("id");
      navLinks.forEach((link) => {
        const href = link.getAttribute("href");
        link.classList.toggle("is-active", href === `#${id}`);
      });
    });
  },
  { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
);

sections.forEach((section) => spy.observe(section));

// Smooth in-page navigation
function initSmoothScroll() {
  if (prefersReducedMotion || typeof gsap === "undefined" || typeof ScrollToPlugin === "undefined") {
    return;
  }

  gsap.registerPlugin(ScrollToPlugin);
  document.documentElement.style.scrollBehavior = "auto";

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;

      const isTop = hash === "#top";
      const target = isTop ? 0 : document.querySelector(hash);
      if (!isTop && !target) return;

      e.preventDefault();
      gsap.to(window, {
        duration: 1.35,
        scrollTo: { y: isTop ? 0 : target, offsetY: isTop ? 0 : 88, autoKill: true },
        ease: "power3.inOut",
      });
    });
  });
}

// Scroll reveals
const revealEls = document.querySelectorAll(".reveal");

function initScrollReveals() {
  if (prefersReducedMotion) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
    document.documentElement.classList.add("motion-ready");
    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray(".reveal").forEach((el) => {
      if (el.closest(".hero")) return;

      const delay = el.dataset.delay ? Number(el.dataset.delay) * 0.16 : 0;

      gsap.fromTo(
        el,
        { y: 44, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.35,
          delay,
          ease: "expo.out",
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            once: true,
          },
        }
      );
    });
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -12% 0px" }
  );

  revealEls.forEach((el) => revealObserver.observe(el));
}

// Stat counters
function animateCount(el) {
  const target = Number(el.dataset.count);
  if (Number.isNaN(target)) return;
  const duration = prefersReducedMotion ? 0 : 2200;
  const start = performance.now();

  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function tick(now) {
    const t = duration === 0 ? 1 : Math.min((now - start) / duration, 1);
    el.textContent = String(Math.round(easeOutExpo(t) * target));
    if (t < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

const statsSection = document.querySelector(".hero__stats");
if (statsSection) {
  const statObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.querySelectorAll("[data-count]").forEach(animateCount);
        statObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.5 }
  );
  statObserver.observe(statsSection);
}

// Service card spotlight (smoothed)
document.querySelectorAll(".service-card").forEach((card) => {
  if (prefersReducedMotion) return;

  let mxTo;
  let myTo;

  whenGsapReady(() => {
    mxTo = gsap.quickTo(card, "--mx", { duration: 0.85, ease: "power3.out" });
    myTo = gsap.quickTo(card, "--my", { duration: 0.85, ease: "power3.out" });
  });

  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    if (mxTo && myTo) {
      mxTo(`${x}%`);
      myTo(`${y}%`);
    } else {
      card.style.setProperty("--mx", `${x}%`);
      card.style.setProperty("--my", `${y}%`);
    }
  });
});

// Background parallax orbs (smoothed)
const orbs = document.querySelectorAll(".orb");

whenGsapReady(() => {
  if (prefersReducedMotion || !orbs.length) return;

  const drivers = Array.from(orbs).map((orb, i) => {
    gsap.set(orb, { x: 0, y: 0, force3D: true });
    const strength = (i + 1) * 14;
    return {
      strength,
      toX: gsap.quickTo(orb, "x", { duration: 1.6, ease: "power3.out" }),
      toY: gsap.quickTo(orb, "y", { duration: 1.6, ease: "power3.out" }),
    };
  });

  window.addEventListener(
    "mousemove",
    (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      drivers.forEach(({ strength, toX, toY }) => {
        toX(x * strength);
        toY(y * strength);
      });
    },
    { passive: true }
  );
});

// Custom cursor + GSAP
const cursor = document.querySelector(".cursor");

whenGsapReady(() => {
  if (!isFinePointer || !cursor || typeof gsap === "undefined") {
    cursor?.remove();
    return;
  }

  document.body.classList.add("has-custom-cursor");
  cursor.classList.add("is-visible");

  gsap.set(cursor, { xPercent: -50, yPercent: -50, scale: 1 });

  const moveX = gsap.quickTo(cursor, "x", { duration: 0.75, ease: "power3.out" });
  const moveY = gsap.quickTo(cursor, "y", { duration: 0.75, ease: "power3.out" });

  window.addEventListener(
    "mousemove",
    (e) => {
      moveX(e.clientX);
      moveY(e.clientY);
    },
    { passive: true }
  );

  const hoverTargets = document.querySelectorAll(
    "a, button, .service-card, .work__card, .hero__preview, .hero__chip, .about__node, .about__stage, .contact__chip, .contact__submit"
  );
  hoverTargets.forEach((el) => {
    el.addEventListener("mouseenter", () => {
      gsap.to(cursor, {
        scale: 1.45,
        duration: 0.55,
        ease: "power3.out",
      });
      cursor.classList.add("is-hover");
    });
    el.addEventListener("mouseleave", () => {
      gsap.to(cursor, {
        scale: 1,
        duration: 0.65,
        ease: "power3.out",
      });
      cursor.classList.remove("is-hover");
    });
  });
});

// Hero entrance
function runHeroIntro() {
  if (prefersReducedMotion || typeof gsap === "undefined") return;

  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

  tl.from(".hero__title-text", {
    y: 40,
    opacity: 0,
    duration: 1.15,
  })
    .from(
      ".hero-rotator__word.is-active",
      { yPercent: 120, opacity: 0, duration: 0.9 },
      0.22
    )
    .from(
      ".hero__eyebrow",
      { y: 20, opacity: 0, duration: 1 },
      0.12
    )
    .from(
      ".hero__lede",
      { y: 28, opacity: 0, duration: 1.1 },
      0.28
    )
    .from(
      ".hero__actions > *",
      { y: 24, opacity: 0, duration: 1, stagger: 0.1 },
      0.42
    )
    .from(
      ".hero__hint",
      { opacity: 0, duration: 0.8 },
      0.55
    )
    .from(
      ".hero__preview",
      { y: 40, opacity: 0, duration: 1.15 },
      0.35
    )
    .from(
      ".hero__chip",
      { scale: 0.85, opacity: 0, duration: 0.7, stagger: 0.07 },
      0.5
    );

  gsap.fromTo(
    ".hero__stats",
    { y: 32, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 1.15,
      ease: "expo.out",
      delay: 0.75,
    }
  );
}

whenGsapReady(() => {
  initSmoothScroll();
  initScrollReveals();
  runHeroIntro();
});

initHero();
initAbout();
initContact();
initServices();