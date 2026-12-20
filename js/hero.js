const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initHero() {
  initHeroMesh();
  initHeroTilt();
  initHeroRotator();
  initMagneticButtons();
  initHeroChipsFloat();
}

function initHeroMesh() {
  const canvas = document.getElementById("hero-mesh");
  const stage = document.getElementById("hero-stage");
  if (!canvas || !stage) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let particles = [];
  const mouse = { x: -9999, y: -9999, active: false };
  let raf = 0;

  const count = () => (width < 420 ? 28 : 52);

  function makeParticles() {
    const n = count();
    particles = Array.from({ length: n }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1.2 + Math.random() * 1.8,
    }));
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeParticles();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    const linkDist = width < 420 ? 95 : 120;
    const mouseDist = 150;

    for (const p of particles) {
      if (!prefersReducedMotion) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      }

      if (mouse.active) {
        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < mouseDist && dist > 0) {
          const force = (mouseDist - dist) / mouseDist;
          p.x -= (dx / dist) * force * 2.2;
          p.y -= (dy / dist) * force * 2.2;
        }
      }
    }

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < linkDist) {
          const alpha = 1 - dist / linkDist;
          ctx.strokeStyle = `rgba(62, 205, 38, ${alpha * 0.22})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    if (mouse.active) {
      for (const p of particles) {
        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < mouseDist) {
          const alpha = 1 - dist / mouseDist;
          ctx.strokeStyle = `rgba(13, 148, 136, ${alpha * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    for (const p of particles) {
      ctx.fillStyle = "rgba(244, 247, 251, 0.55)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    raf = requestAnimationFrame(draw);
  }

  function setMouse(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = clientX - rect.left;
    mouse.y = clientY - rect.top;
    mouse.active = true;
  }

  stage.addEventListener(
    "mousemove",
    (e) => setMouse(e.clientX, e.clientY),
    { passive: true }
  );
  stage.addEventListener(
    "mouseleave",
    () => {
      mouse.active = false;
    },
    { passive: true }
  );

  stage.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (t) setMouse(t.clientX, t.clientY);
    },
    { passive: true }
  );
  stage.addEventListener("touchend", () => {
    mouse.active = false;
  });

  resize();
  draw();

  const ro = new ResizeObserver(() => resize());
  ro.observe(stage);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}

function initHeroTilt() {
  const preview = document.getElementById("hero-preview");
  const stage = document.getElementById("hero-stage");
  if (!preview || !stage || prefersReducedMotion) return;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let raf = 0;

  const startTilt = () => {
    if (raf) return;
    tick();
  };

  if (typeof gsap !== "undefined") {
    gsap.delayedCall(1.35, startTilt);
  } else {
    setTimeout(startTilt, 1400);
  }

  function onMove(e) {
    const rect = preview.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    targetX = y * -10;
    targetY = x * 12;
  }

  function onLeave() {
    targetX = 0;
    targetY = 0;
  }

  function tick() {
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;
    preview.style.transform = `perspective(900px) rotateX(${currentX}deg) rotateY(${currentY}deg)`;
    raf = requestAnimationFrame(tick);
  }

  stage.addEventListener("mousemove", onMove, { passive: true });
  stage.addEventListener("mouseleave", onLeave, { passive: true });
}

function initHeroRotator() {
  const rotator = document.querySelector(".hero-rotator");
  if (!rotator) return;

  const words = [...rotator.querySelectorAll(".hero-rotator__word")];
  if (words.length < 2) return;

  let index = words.findIndex((w) => w.classList.contains("is-active"));
  if (index < 0) index = 0;

  function setActiveWord(el, active) {
    el.classList.toggle("is-active", active);
    if (active) {
      el.removeAttribute("aria-hidden");
    } else {
      el.setAttribute("aria-hidden", "true");
    }
  }

  words.forEach((word, i) => {
    const active = i === index;
    setActiveWord(word, active);
    if (typeof gsap !== "undefined" && !prefersReducedMotion) {
      gsap.set(word, {
        yPercent: active ? 0 : 105,
        opacity: active ? 1 : 0,
        visibility: active ? "visible" : "hidden",
      });
    }
  });

  function showNext() {
    const current = words[index];
    index = (index + 1) % words.length;
    const next = words[index];

    if (prefersReducedMotion || typeof gsap === "undefined") {
      setActiveWord(current, false);
      setActiveWord(next, true);
      return;
    }

    gsap.set(next, { visibility: "visible", position: "absolute", left: 0, top: 0 });

    const tl = gsap.timeline({
      onComplete: () => {
        setActiveWord(current, false);
        setActiveWord(next, true);
        gsap.set(current, { clearProps: "all", visibility: "hidden", opacity: 0 });
        gsap.set(next, { clearProps: "transform,opacity", position: "relative" });
      },
    });

    tl.to(current, {
      yPercent: -105,
      opacity: 0,
      duration: 0.5,
      ease: "power3.in",
    }).fromTo(
      next,
      { yPercent: 105, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.6, ease: "expo.out" },
      "-=0.3"
    );
  }

  if (prefersReducedMotion) return;
  setInterval(showNext, 3200);
}

function initMagneticButtons() {
  if (prefersReducedMotion) return;

  document.querySelectorAll("[data-magnetic]").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      if (typeof gsap !== "undefined") {
        gsap.to(btn, {
          x: x * 0.22,
          y: y * 0.35,
          duration: 0.45,
          ease: "power3.out",
        });
      } else {
        btn.style.transform = `translate(${x * 0.15}px, ${y * 0.25}px)`;
      }
    });

    btn.addEventListener("mouseleave", () => {
      if (typeof gsap !== "undefined") {
        gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.55)" });
      } else {
        btn.style.transform = "";
      }
    });
  });
}

function initHeroChipsFloat() {
  const chips = document.querySelectorAll("[data-chip]");
  if (!chips.length || prefersReducedMotion || typeof gsap === "undefined") return;

  chips.forEach((chip, i) => {
    gsap.to(chip, {
      y: "+=10",
      duration: 2.2 + i * 0.25,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: i * 0.15,
    });

    chip.addEventListener("mouseenter", () => {
      gsap.to(chip, { scale: 1.08, duration: 0.35, ease: "back.out(1.6)" });
    });
    chip.addEventListener("mouseleave", () => {
      gsap.to(chip, { scale: 1, duration: 0.45, ease: "power3.out" });
    });
  });
}