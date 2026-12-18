/* ===================================================================
   Proposal 2: filters publications by research line and marks the
   section in view in the top bar. Language switching stays in
   ../../js/main.js.
   =================================================================== */
(() => {
  "use strict";

  const STATUS = {
    en: (n, total) => `Showing ${n} of ${total} publications.`,
    pt: (n, total) => `Mostrando ${n} de ${total} publicações.`,
    es: (n, total) => `Mostrando ${n} de ${total} publicaciones.`,
  };

  const pubs = [...document.querySelectorAll("#publications .pub[data-line]")];
  const buttons = [...document.querySelectorAll(".filter__btn")];
  const status = document.querySelector(".filter__status");

  const applyFilter = (line) => {
    let shown = 0;
    pubs.forEach((pub) => {
      const match = line === "all" || pub.dataset.line === line;
      pub.hidden = !match;
      shown += match ? 1 : 0;
    });
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === line)));
    if (status) {
      const say = STATUS[document.documentElement.lang] ?? STATUS.en;
      status.textContent = line === "all" ? "" : say(shown, pubs.length);
    }
  };

  const initFilter = () => {
    const group = document.querySelector(".filter");
    if (!group) {
      return;
    }
    group.hidden = false;
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter__btn");
      if (btn) {
        applyFilter(btn.dataset.filter);
      }
    });
    document.querySelectorAll(".line__more[data-filter]").forEach((link) => {
      link.addEventListener("click", () => applyFilter(link.dataset.filter));
    });
    // main.js swaps the language on the button itself; by the time the
    // click bubbles here, <html lang> is already the new one.
    document.addEventListener("click", (e) => {
      if (e.target.closest(".lang__btn")) {
        const active = buttons.find((b) => b.getAttribute("aria-pressed") === "true");
        applyFilter(active ? active.dataset.filter : "all");
      }
    });
  };

  const initCurrent = () => {
    const links = [...document.querySelectorAll('.bar__nav a[href^="#"]')];
    if (!("IntersectionObserver" in window) || links.length === 0) {
      return;
    }
    const mark = (id) =>
      links.forEach((a) => {
        if (a.getAttribute("href") === `#${id}`) {
          a.setAttribute("aria-current", "true");
        } else {
          a.removeAttribute("aria-current");
        }
      });
    const observer = new IntersectionObserver(
      (entries) => entries.filter((e) => e.isIntersecting).forEach((e) => mark(e.target.id)),
      { rootMargin: "-30% 0px -65% 0px" }
    );
    document.querySelectorAll("main section[id]").forEach((s) => observer.observe(s));
  };

  initFilter();
  initCurrent();
})();
