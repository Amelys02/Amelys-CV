/* ==========================================================================
   Portfolio — Amelys Neveu
   Scroll choreography, chameleon theme switching, cursor preview & lightbox
   ========================================================================== */

(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

  // 1. Scroll reveals
  const revealEls = document.querySelectorAll("[data-reveal]");
  revealEls.forEach((el) => {
    const delay = el.getAttribute("data-delay");
    if (delay) {
      el.style.setProperty("--reveal-delay", `${delay}ms`);
    }
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  // 2. Chameleon theme switching + header section status
  const themeSections = Array.from(document.querySelectorAll("[data-theme][data-label]"));
  const statusEl = document.getElementById("section-status");

  function applySectionTheme(section) {
    if (!section) return;
    const theme = section.getAttribute("data-theme") || "light";
    const label = section.getAttribute("data-label") || "Portfolio";
    if (document.body.getAttribute("data-theme") !== theme) {
      document.body.setAttribute("data-theme", theme);
    }
    if (statusEl && statusEl.textContent !== label) {
      statusEl.textContent = label;
    }
  }

  function updateActiveThemeOnScroll() {
    const anchorY = window.innerHeight * 0.42;
    let current = themeSections[0];
    for (const sec of themeSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= anchorY) {
        current = sec;
      } else {
        break;
      }
    }
    applySectionTheme(current);
  }

  // 3. Scroll progress bar & subtle parallax via rAF
  const progressBar = document.getElementById("scroll-progress");
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  let ticking = false;

  function onScrollFrame() {
    ticking = false;

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    updateActiveThemeOnScroll();

    if (!prefersReducedMotion) {
      const vh = window.innerHeight;
      for (const el of parallaxEls) {
        const speed = parseFloat(el.getAttribute("data-parallax") || "0.04");
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-28, Math.min(28, centerOffset * -speed));
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      }
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScrollFrame);
      }
    },
    { passive: true }
  );
  onScrollFrame();

  // 4. Sommaire floating cursor preview (desktop fine pointer only)
  const previewBox = document.getElementById("cursor-preview");
  const previewImg = document.getElementById("cursor-preview-img");
  const previewLinks = document.querySelectorAll("[data-preview]");

  if (hasFinePointer && !prefersReducedMotion && previewBox && previewImg) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let isPreviewVisible = false;
    let rafId = null;

    function animatePreview() {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      previewBox.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0) rotate(-2deg)`;
      if (isPreviewVisible) {
        rafId = window.requestAnimationFrame(animatePreview);
      } else {
        rafId = null;
      }
    }

    previewLinks.forEach((link) => {
      link.addEventListener("mouseenter", (e) => {
        const src = link.getAttribute("data-preview");
        if (src && previewImg.getAttribute("src") !== src) {
          previewImg.setAttribute("src", src);
        }
        targetX = e.clientX + 24;
        targetY = e.clientY - 90;
        currentX = targetX;
        currentY = targetY;
        isPreviewVisible = true;
        previewBox.classList.add("is-active");
        if (!rafId) rafId = window.requestAnimationFrame(animatePreview);
      });

      link.addEventListener("mousemove", (e) => {
        targetX = Math.min(window.innerWidth - 280, e.clientX + 24);
        targetY = Math.max(80, Math.min(window.innerHeight - 210, e.clientY - 90));
      });

      link.addEventListener("mouseleave", () => {
        isPreviewVisible = false;
        previewBox.classList.remove("is-active");
      });
    });
  }

  // 5. Subtle 3D tilt on featured cards/posters (desktop fine pointer only)
  if (hasFinePointer && !prefersReducedMotion) {
    const tiltEls = document.querySelectorAll("[data-tilt]");
    tiltEls.forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = (x * 7).toFixed(2);
        const rotX = (-y * 7).toFixed(2);
        el.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.015)`;
      });

      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });
  }

  // 6. Accessible Lightbox modal
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");
  const triggers = Array.from(document.querySelectorAll("[data-lightbox]"));

  let activeIndex = -1;
  let lastTrigger = null;

  function renderLightbox(index) {
    if (!triggers.length) return;
    activeIndex = (index + triggers.length) % triggers.length;
    const item = triggers[activeIndex];
    const src = item.getAttribute("data-lightbox") || "";
    const caption = item.getAttribute("data-caption") || "";
    const imgEl = item.querySelector("img");

    lbImg.setAttribute("src", src);
    lbImg.setAttribute("alt", imgEl ? imgEl.getAttribute("alt") || caption : caption);
    lbCaption.textContent = caption;
    lbCounter.textContent = `${activeIndex + 1} / ${triggers.length}`;
  }

  function openLightbox(index, triggerEl) {
    lastTrigger = triggerEl;
    renderLightbox(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  triggers.forEach((btn, idx) => {
    btn.addEventListener("click", () => openLightbox(idx, btn));
  });

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => renderLightbox(activeIndex - 1));
  if (lbNext) lbNext.addEventListener("click", () => renderLightbox(activeIndex + 1));

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lightbox-stage")) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") renderLightbox(activeIndex - 1);
    if (e.key === "ArrowRight") renderLightbox(activeIndex + 1);
  });

  // 7. Copy email button
  const copyBtn = document.getElementById("copy-email-btn");
  if (copyBtn) {
    const defaultLabel = copyBtn.textContent.trim();
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-email") || "amelysnev@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = "Copié !";
        window.setTimeout(() => {
          copyBtn.textContent = defaultLabel;
        }, 2000);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  }
})();
