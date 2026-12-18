/* ===================================================================
   Navigation: highlights the section in view and drives the mobile
   drawer. Language switching stays in ../js/main.js.
   =================================================================== */
(() => {
  "use strict";

  const nav = document.getElementById("sidenav");
  const toggle = document.querySelector(".side__toggle");
  if (!nav || !toggle) {
    return;
  }

  const links = [...nav.querySelectorAll('a[href^="#"]')];

  const setOpen = (open) => {
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener("click", (event) => {
    const outside = !nav.contains(event.target) && !toggle.contains(event.target);
    if (outside && document.body.classList.contains("nav-open")) {
      setOpen(false);
    }
  });

  const markCurrent = (id) => {
    links.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  if (!("IntersectionObserver" in window)) {
    return;
  }

  // A section counts as current once it crosses the upper third of the
  // viewport, so short sections near the end are still reachable.
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => markCurrent(entry.target.id));
    },
    { rootMargin: "-30% 0px -65% 0px" }
  );

  links
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter(Boolean)
    .forEach((section) => observer.observe(section));
})();
