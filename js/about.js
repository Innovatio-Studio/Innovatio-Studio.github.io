const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const NODE_ANGLES = [-90, 30, 150];
const HUD_LABELS = ["Multisector", "End-to-end", "Global"];

export function initAbout() {
  const stage = document.getElementById("about-stage");
  const field = document.getElementById("about-field");
  const tilt = document.getElementById("about-tilt");
  const nodesEl = document.getElementById("about-nodes");
  const beam = document.getElementById("about-beam");
  const hud = document.getElementById("about-hud");
  const progress = document.getElementById("about-progress");
  const autoplayBtn = document.getElementById("about-autoplay");
  const badge = document.getElementById("about-badge");

  if (!stage || !field || !nodesEl) return;

  const nodes = [...document.querySelectorAll(".about__node")];
  const pills = [...document.querySelectorAll(".about__pill")];
  const panels = [...document.querySelectorAll(".about__panel")];
  if (!nodes.length || !panels.length) return;

  let active = nodes.findIndex((n) => n.classList.contains("is-active"));
  if (active < 0) active = 0;

  let autoOn = !prefersReducedMotion;
  let autoTimer = null;
  let orbitRotateDeg = 0;
  let dragRotateDeg = 0;
  let dragging = false;
  let dragStartAngle = 0;
  let dragStartRotate = 0;

  function orbitForIndex(index) {
    const base = NODE_ANGLES[index] ?? 0;
    return -90 - base;
  }

  function normalizeDeg(deg) {
    let d = deg % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  }

  function nearestIndexFromRotate(rotateDeg) {
    let best = 0;
    let bestDist = Infinity;
    NODE_ANGLES.forEach((base, i) => {
      const target = orbitForIndex(i);
      const dist = Math.abs(normalizeDeg(rotateDeg - target));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    return best;
  }

  function setOrbitRotate(deg, { instant = false } = {}) {
    orbitRotateDeg = deg;
    nodesEl.style.setProperty("--orbit-rotate", `${deg}deg`);
    if (instant) {
      field.classList.add("is-dragging");
      requestAnimationFrame(() => field.classList.remove("is-dragging"));
    }
    drawBeam(active);
  }

  function setActive(index, { animate = true, fromUser = false } = {}) {
    if (index < 0 || index >= nodes.length) return;
    active = index;

    field.classList.add("is-switching");
    window.setTimeout(() => field.classList.remove("is-switching"), 320);

    nodes.forEach((node, i) => {
      const on = i === index;
      node.classList.toggle("is-active", on);
      node.setAttribute("aria-selected", on ? "true" : "false");
    });

    pills.forEach((pill, i) => {
      const on = i === index;
      pill.classList.toggle("is-active", on);
      pill.setAttribute("aria-selected", on ? "true" : "false");
    });

    panels.forEach((panel, i) => {
      const on = i === index;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });

    if (hud) hud.textContent = HUD_LABELS[index] ?? "";
    if (progress) {
      const pct = ((index + 1) / nodes.length) * 100;
      progress.style.width = `${pct}%`;
    }

    setOrbitRotate(orbitForIndex(index), { instant: !animate });

    if (fromUser && autoOn) {
      stopAuto();
      startAuto();
    }

    animatePanelItems(index);
  }

  function animatePanelItems(index) {
    const panel = panels[index];
    if (!panel || typeof gsap === "undefined" || prefersReducedMotion) return;
    const items = panel.querySelectorAll(".about__list li, .about__tags li");
    gsap.fromTo(
      items,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.55, stagger: 0.05, ease: "power3.out", overwrite: "auto" }
    );
  }

  function stopAuto() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  function startAuto() {
    if (!autoOn || prefersReducedMotion || nodes.length < 2) return;
    stopAuto();
    autoTimer = window.setInterval(() => {
      setActive((active + 1) % nodes.length);
    }, 6200);
  }

  function toggleAutoplay() {
    autoOn = !autoOn;
    if (autoplayBtn) {
      autoplayBtn.setAttribute("aria-pressed", autoOn ? "true" : "false");
      autoplayBtn.setAttribute("aria-label", autoOn ? "Pause automatic tour" : "Resume automatic tour");
      const label = autoplayBtn.querySelector(".about__autoplay-label");
      if (label) label.textContent = autoOn ? "Auto tour on" : "Auto tour off";
    }
    if (autoOn) startAuto();
    else stopAuto();
  }

  nodes.forEach((node) => {
    node.addEventListener("click", (e) => {
      e.stopPropagation();
      setActive(Number(node.dataset.index), { fromUser: true });
    });
  });

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      setActive(Number(pill.dataset.aboutIndex), { fromUser: true });
    });
  });

  panels.forEach((panel) => {
    panel.addEventListener("mouseenter", () => {
      if (dragging) return;
      stopAuto();
      setActive(Number(panel.dataset.index));
    });
  });

  if (badge) {
    badge.addEventListener("click", (e) => {
      e.stopPropagation();
      setActive((active + 1) % nodes.length, { fromUser: true });
    });
  }

  if (autoplayBtn) {
    autoplayBtn.addEventListener("click", toggleAutoplay);
  }

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      setActive((active + 1) % nodes.length, { fromUser: true });
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((active - 1 + nodes.length) % nodes.length, { fromUser: true });
    }
  });

  function pointerAngle(clientX, clientY) {
    const rect = field.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  }

  function onPointerDown(e) {
    if (e.target.closest(".about__node")) return;
    dragging = true;
    dragRotateDeg = orbitRotateDeg;
    dragStartAngle = pointerAngle(e.clientX, e.clientY);
    dragStartRotate = orbitRotateDeg;
    field.classList.add("is-dragging");
    stopAuto();
    field.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const a = pointerAngle(e.clientX, e.clientY);
    const delta = a - dragStartAngle;
    dragRotateDeg = dragStartRotate + delta;
    nodesEl.style.setProperty("--orbit-rotate", `${dragRotateDeg}deg`);
    drawBeam(nearestIndexFromRotate(dragRotateDeg));
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    field.classList.remove("is-dragging");
    try {
      field.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    const snap = nearestIndexFromRotate(dragRotateDeg);
    setActive(snap, { fromUser: true });
    if (autoOn) startAuto();
  }

  if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
    field.addEventListener("pointerdown", onPointerDown);
    field.addEventListener("pointermove", onPointerMove);
    field.addEventListener("pointerup", onPointerUp);
    field.addEventListener("pointercancel", onPointerUp);
  }

  function drawBeam(index) {
    if (!beam || !field) return;
    const ctx = beam.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = field.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    beam.width = Math.floor(w * dpr);
    beam.height = Math.floor(h * dpr);
    beam.style.width = `${w}px`;
    beam.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r =
      parseFloat(getComputedStyle(field).getPropertyValue("--orbit-r")) ||
      Math.min(w, h) * 0.38;

    const rotate =
      dragging && dragRotateDeg !== orbitRotateDeg
        ? dragRotateDeg
        : orbitRotateDeg;
    const base = NODE_ANGLES[index] ?? -90;
    const deg = base + rotate;
    const rad = (deg * Math.PI) / 180;
    const x = cx + r * Math.sin(rad);
    const y = cy - r * Math.cos(rad);

    const grad = ctx.createLinearGradient(cx, cy, x, y);
    grad.addColorStop(0, "rgba(62, 205, 38, 0.05)");
    grad.addColorStop(0.55, "rgba(62, 205, 38, 0.35)");
    grad.addColorStop(1, "rgba(62, 205, 38, 0.85)");

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.fillStyle = "rgba(62, 205, 38, 0.9)";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function onResize() {
    drawBeam(active);
  }

  window.addEventListener("resize", onResize, { passive: true });

  setActive(active, { animate: false });
  if (autoOn) startAuto();

  if (prefersReducedMotion || !tilt) return;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  function onMove(e) {
    const rect = stage.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    targetX = x * 12;
    targetY = y * -10;
  }

  function onLeave() {
    targetX = 0;
    targetY = 0;
  }

  function tick() {
    currentX += (targetX - currentX) * 0.07;
    currentY += (targetY - currentY) * 0.07;
    tilt.style.transform = `perspective(900px) rotateX(${currentY}deg) rotateY(${currentX}deg)`;
    requestAnimationFrame(tick);
  }

  stage.addEventListener("mousemove", onMove, { passive: true });
  stage.addEventListener("mouseleave", onLeave, { passive: true });
  tick();
}