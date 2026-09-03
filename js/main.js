(() => {
  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const siteNav = document.querySelector("#site-nav");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const allowAutoplay = !reducedMotion.matches && !saveData;

  const updateHeader = () => {
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 40);
    }
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const closeMenu = () => {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    siteNav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  };

  if (menuToggle && siteNav) {
    menuToggle.addEventListener("click", () => {
      const willOpen = menuToggle.getAttribute("aria-expanded") !== "true";
      menuToggle.setAttribute("aria-expanded", String(willOpen));
      menuToggle.setAttribute("aria-label", willOpen ? "Close navigation" : "Open navigation");
      siteNav.classList.toggle("is-open", willOpen);
      document.body.classList.toggle("nav-open", willOpen);
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
  }

  const revealElements = [...document.querySelectorAll("[data-reveal]")];
  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -5% 0px" }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
  }

  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const navSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && navSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${visible.target.id}`);
        });
      },
      { threshold: [0.05, 0.25], rootMargin: "-25% 0px -60% 0px" }
    );

    navSections.forEach((section) => sectionObserver.observe(section));
  }

  const hydrateVideo = (video) => {
    if (video.dataset.loaded === "true") return;
    const startTime = Number.parseFloat(video.dataset.startTime);
    if (Number.isFinite(startTime)) {
      const applyStartTime = () => {
        if (video.dataset.startApplied === "true") return;
        video.currentTime = startTime;
        video.dataset.startApplied = "true";
      };
      if (video.readyState >= 1) {
        applyStartTime();
      } else {
        video.addEventListener("loadedmetadata", applyStartTime, { once: true });
      }
    }
    const sources = video.querySelectorAll("source[data-src]");
    sources.forEach((source) => {
      source.src = source.dataset.src;
      source.removeAttribute("data-src");
    });
    video.dataset.loaded = "true";
    video.load();
  };

  const safePlay = (video) => {
    hydrateVideo(video);
    const playback = video.play();
    if (playback && typeof playback.catch === "function") {
      playback.catch(() => {
        video.pause();
      });
    }
  };

  const lazyVideos = [...document.querySelectorAll("[data-lazy-video]")];
  if ("IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            hydrateVideo(video);
          }

          const shouldPlay =
            entry.intersectionRatio >= 0.35 &&
            allowAutoplay &&
            video.hasAttribute("data-autoplay") &&
            video.dataset.userPaused !== "true";

          if (shouldPlay) {
            safePlay(video);
          } else if (!entry.isIntersecting || entry.intersectionRatio < 0.15) {
            video.pause();
          }
        });
      },
      { threshold: [0, 0.15, 0.35, 0.7], rootMargin: "280px 0px" }
    );

    lazyVideos.forEach((video) => videoObserver.observe(video));
  }

  const videosForControl = (button) => {
    const target = button.dataset.videoToggle;
    if (target === "self") {
      return [...button.closest("[data-scene-card]").querySelectorAll("video")];
    }
    const region = document.querySelector(target);
    return region ? [...region.querySelectorAll("video")] : [];
  };

  const setControlLabel = (button, playing) => {
    const label = button.querySelector("[data-control-label]");
    if (!label) return;
    label.textContent = playing
      ? button.dataset.labelPause || "Pause pair"
      : button.dataset.labelPlay || "Play pair";
  };

  document.querySelectorAll("[data-video-toggle]").forEach((button) => {
    setControlLabel(button, allowAutoplay);
    button.addEventListener("click", () => {
      const videos = videosForControl(button);
      if (!videos.length) return;
      const shouldPlay = videos.some((video) => video.paused);

      videos.forEach((video) => {
        if (shouldPlay) {
          delete video.dataset.userPaused;
          safePlay(video);
        } else {
          video.dataset.userPaused = "true";
          video.pause();
        }
      });

      setControlLabel(button, shouldPlay);
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      lazyVideos.forEach((video) => video.pause());
    }
  });

  const dialog = document.querySelector("[data-figure-dialog]");
  const dialogImage = document.querySelector("[data-dialog-image]");
  if (dialog && dialogImage) {
    document.querySelectorAll("[data-zoom-src]").forEach((button) => {
      button.addEventListener("click", () => {
        dialogImage.src = button.dataset.zoomSrc;
        dialogImage.alt = button.dataset.zoomAlt || "";
        if (!dialog.open) dialog.showModal();
      });
    });

    const closeButton = dialog.querySelector("[data-close-dialog]");
    if (closeButton) closeButton.addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => {
      dialogImage.removeAttribute("src");
      dialogImage.alt = "";
    });
  }

  const copyButton = document.querySelector("[data-copy-citation]");
  const bibtex = document.querySelector("#bibtex");
  if (copyButton && bibtex) {
    copyButton.addEventListener("click", async () => {
      const text = bibtex.innerText.trim();
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        const range = document.createRange();
        range.selectNodeContents(bibtex);
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
          selection.addRange(range);
          try {
            copied = document.execCommand("copy");
          } catch {
            copied = false;
          }
          selection.removeAllRanges();
        }
      }

      const label = copyButton.querySelector("[data-copy-label]");
      if (label) {
        label.textContent = copied ? "Copied" : "Select and copy";
        window.setTimeout(() => {
          label.textContent = "Copy BibTeX";
        }, 1800);
      }
    });
  }
})();
