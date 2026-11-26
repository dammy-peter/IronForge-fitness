/* ==========================================================================
   NAVIGATION — desktop dropdowns, compact mobile menu, sticky header shadow,
   active link highlighting
   ========================================================================== */

(function () {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.querySelector(".mobile-menu");
  const desktopQuery = window.matchMedia("(min-width: 960px)");

  /* ------------------------------------------------------------------
     Mobile menu (compact panel under the header)
     ------------------------------------------------------------------ */
  let backdrop = null;

  function positionMenu() {
    // Panel starts exactly where the header ends (works with the
    // announcement bar visible or scrolled away).
    if (!header) return;
    const top = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
    document.documentElement.style.setProperty("--menu-top", top + "px");
  }

  function closeGroups() {
    if (!menu) return;
    menu.querySelectorAll(".mobile-menu__group").forEach((g) => {
      g.classList.remove("is-open");
      const t = g.querySelector(".mobile-menu__toggle");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  }

  function openMenu(fromKeyboard) {
    if (!menu || !toggle) return;
    positionMenu();
    menu.classList.add("is-open");
    backdrop && backdrop.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    document.body.classList.add("menu-open");
    if (fromKeyboard) {
      const first = menu.querySelector(".mobile-menu__link");
      if (first) first.focus();
    }
  }

  function closeMenu() {
    if (!menu || !toggle) return;
    menu.classList.remove("is-open");
    backdrop && backdrop.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("menu-open");
    closeGroups();
  }

  if (toggle && menu) {
    backdrop = document.createElement("div");
    backdrop.className = "mobile-menu-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    document.body.appendChild(backdrop);

    toggle.addEventListener("click", (e) => {
      menu.classList.contains("is-open") ? closeMenu() : openMenu(e.detail === 0);
    });

    // Tap outside the panel closes it
    backdrop.addEventListener("click", closeMenu);

    // Accordion groups (Training, About)
    menu.querySelectorAll(".mobile-menu__toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.closest(".mobile-menu__group");
        const willOpen = !group.classList.contains("is-open");
        closeGroups();
        if (willOpen) {
          group.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });

    // Any real page link closes the menu
    menu
      .querySelectorAll("a.mobile-menu__link, a.mobile-menu__sublink, .mobile-menu__actions a")
      .forEach((link) => link.addEventListener("click", closeMenu));

    // Keep the panel glued to the header if the viewport changes
    window.addEventListener("resize", () => {
      if (desktopQuery.matches) closeMenu();
      else if (menu.classList.contains("is-open")) positionMenu();
    });
  }

  /* ------------------------------------------------------------------
     Desktop dropdowns
     ------------------------------------------------------------------ */
  const items = Array.from(document.querySelectorAll(".main-nav .has-dropdown"));
  let closeTimer = null;

  function setItem(item, open) {
    item.classList.toggle("is-open", open);
    const trigger = item.querySelector(".main-nav__trigger");
    if (trigger) trigger.setAttribute("aria-expanded", String(open));
  }

  function closeAllItems(except) {
    items.forEach((i) => {
      if (i !== except) setItem(i, false);
    });
  }

  items.forEach((item) => {
    const trigger = item.querySelector(".main-nav__trigger");
    let lastPointer = "mouse";

    trigger.addEventListener("pointerdown", (e) => {
      lastPointer = e.pointerType || "mouse";
    });

    // Hover opens for mouse only (touch uses tap)
    item.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(closeTimer);
      closeAllItems(item);
      setItem(item, true);
    });
    item.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => setItem(item, false), 140);
    });

    trigger.addEventListener("click", (e) => {
      const byKeyboard = e.detail === 0;
      const byMouse = !byKeyboard && lastPointer === "mouse";
      const isOpen = item.classList.contains("is-open");
      closeAllItems(item);
      // A mouse click keeps the hover-opened menu open instead of flipping it shut
      setItem(item, byMouse ? true : !isOpen);
      if (byKeyboard && !isOpen) {
        const first = item.querySelector(".dropdown__link");
        if (first) first.focus();
      }
    });

    // Close when focus tabs out of the dropdown
    item.addEventListener("focusout", (e) => {
      if (!item.contains(e.relatedTarget)) setItem(item, false);
    });
  });

  // Click/tap anywhere else closes dropdowns
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".main-nav .has-dropdown")) closeAllItems();
  });

  // Escape closes dropdowns and the mobile menu
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openItem = items.find((i) => i.classList.contains("is-open"));
    if (openItem) {
      setItem(openItem, false);
      const t = openItem.querySelector(".main-nav__trigger");
      t && t.focus();
    }
    if (menu && menu.classList.contains("is-open")) {
      closeMenu();
      toggle && toggle.focus();
    }
  });

  /* ------------------------------------------------------------------
     Sticky header shadow on scroll
     ------------------------------------------------------------------ */
  if (header) {
    const onScroll = () => {
      header.style.boxShadow =
        window.scrollY > 10 ? "0 8px 24px rgba(0,0,0,0.35)" : "none";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------------
     Active link highlighting
     Detail pages highlight their parent section.
     ------------------------------------------------------------------ */
  const normalise = (path) => {
    let p = (path || "").split("/").pop().split("?")[0].split("#")[0];
    if (!p) p = "index.html";
    if (!/\.html$/i.test(p)) p += ".html";
    return p.toLowerCase();
  };

  const parentPage = {
    "class-detail.html": "classes.html",
    "trainer-detail.html": "trainers.html",
    "blog-detail.html": "blog.html",
  };

  let currentPage = normalise(location.pathname);
  currentPage = parentPage[currentPage] || currentPage;

  document
    .querySelectorAll(
      ".main-nav__link[href], .dropdown__link, .mobile-menu__link[href], .mobile-menu__sublink"
    )
    .forEach((link) => {
      if (normalise(link.getAttribute("href")) !== currentPage) return;
      link.setAttribute("aria-current", "page");

      // Highlight the dropdown parent too
      const item = link.closest(".has-dropdown");
      if (item) {
        const t = item.querySelector(".main-nav__trigger");
        t && t.classList.add("is-current");
      }
      const group = link.closest(".mobile-menu__group");
      if (group) {
        const t = group.querySelector(".mobile-menu__toggle");
        t && t.classList.add("is-current");
      }
    });
})();