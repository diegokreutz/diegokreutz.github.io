/* ===================================================================
   Proposal "Horizonte do Pampa": builds the career horizon from the
   publications and awards already on the page, filters publications by
   research line and marks the section in view. Language switching
   stays in ../../js/main.js.
   =================================================================== */
(() => {
  "use strict";

  const STATUS = {
    en: (n, total) => `Showing ${n} of ${total} publications.`,
    pt: (n, total) => `Mostrando ${n} de ${total} publicações.`,
    es: (n, total) => `Mostrando ${n} de ${total} publicaciones.`,
  };

  const lang = () => document.documentElement.lang || "en";

  const yearOf = (text) => {
    const found = (text || "").match(/(19|20)\d{2}(?!.*(19|20)\d{2})/);
    return found ? Number(found[0]) : null;
  };

  const collect = () => {
    const pubs = [...document.querySelectorAll("#publications .pub[data-line]")].map((el) => ({
      el,
      line: el.dataset.line,
      year: yearOf(el.querySelector(".pub__venue")?.textContent),
      label: () => el.querySelector(".pub__title")?.textContent.trim() ?? "",
    }));
    const awards = [...document.querySelectorAll("#awards .award")].map((el) => ({
      el,
      line: "award",
      year: Number(el.querySelector(".award__year")?.textContent),
      label: () => el.querySelector(".award__text")?.textContent.trim() ?? "",
    }));
    return { pubs: pubs.filter((p) => p.year), awards: awards.filter((a) => a.year) };
  };

  /* ---------------- Tooltip ---------------- */
  const tip = document.querySelector(".tip");

  const showTip = (item, x, y) => {
    if (!tip) {
      return;
    }
    tip.replaceChildren();
    const year = document.createElement("strong");
    year.textContent = String(item.year);
    tip.append(year, item.label());
    tip.hidden = false;
    const box = tip.getBoundingClientRect();
    const left = Math.min(Math.max(8, x - box.width / 2), window.innerWidth - box.width - 8);
    const top = y - box.height - 14 < 8 ? y + 18 : y - box.height - 14;
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  };

  const hideTip = () => {
    if (tip) {
      tip.hidden = true;
    }
  };

  const light = (el) => {
    el.classList.add("is-lit");
    window.setTimeout(() => el.classList.remove("is-lit"), 2200);
  };

  /* ---------------- Horizon ---------------- */
  const buildColumns = (host, years) =>
    years.map((year) => {
      const col = document.createElement("div");
      col.className = "horizon__col";
      col.dataset.year = String(year);
      host.append(col);
      return col;
    });

  const addMarks = (cols, items, first) => {
    items.forEach((item) => {
      const mark = document.createElement("span");
      mark.className = "mark";
      mark.dataset.line = item.line;
      mark.style.setProperty("--i", String(item.year - first));
      mark.addEventListener("mouseenter", (e) => showTip(item, e.clientX, e.clientY));
      mark.addEventListener("mousemove", (e) => showTip(item, e.clientX, e.clientY));
      mark.addEventListener("mouseleave", hideTip);
      mark.addEventListener("click", () => {
        hideTip();
        if (item.el.hidden) {
          applyFilter("all");
        }
        item.el.scrollIntoView({ block: "center" });
        light(item.el);
      });
      item.mark = mark;
      cols[item.year - first].append(mark);
    });
  };

  const buildHorizon = ({ pubs, awards }) => {
    const hero = document.querySelector(".hero");
    const up = document.querySelector('[data-horizon="up"]');
    const down = document.querySelector('[data-horizon="down"]');
    const labels = document.querySelector('[data-horizon="years"]');
    const all = [...pubs, ...awards];
    if (!hero || !up || !down || !labels || all.length === 0) {
      return;
    }
    const first = Math.min(...all.map((i) => i.year));
    const last = Math.max(...all.map((i) => i.year));
    const years = Array.from({ length: last - first + 1 }, (_, k) => first + k);
    hero.style.setProperty("--years", String(years.length));

    // Oldest first inside each year, so the newest sits at the top.
    addMarks(buildColumns(up, years), [...pubs].reverse(), first);
    addMarks(buildColumns(down, years), awards, first);

    years.forEach((year) => {
      const span = document.createElement("span");
      span.textContent = String(year);
      // Round years plus both ends, skipping a round year too close to the
      // last one so the labels never collide on small screens.
      const round = year % 5 === 0 && last - year >= 3;
      if (round || year === first || year === last) {
        span.className = "is-key";
      }
      labels.append(span);
    });
    hero.classList.add("is-growing");
  };

  /* ---------------- Filter ---------------- */
  let pubItems = [];
  const status = document.querySelector(".filter__status");
  const buttons = [...document.querySelectorAll(".filter__btn")];

  function applyFilter(line) {
    let shown = 0;
    pubItems.forEach((p) => {
      const match = line === "all" || p.line === line;
      p.el.hidden = !match;
      if (p.mark) {
        p.mark.style.opacity = match ? "" : "0.2";
      }
      shown += match ? 1 : 0;
    });
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === line)));
    if (status) {
      status.textContent = line === "all" ? "" : (STATUS[lang()] ?? STATUS.en)(shown, pubItems.length);
    }
  }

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

  /* ---------------- Section in view ---------------- */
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
    document.querySelectorAll("main .section[id]").forEach((s) => observer.observe(s));
  };

  const data = collect();
  pubItems = data.pubs;
  buildHorizon(data);
  initFilter();
  initCurrent();
})();
