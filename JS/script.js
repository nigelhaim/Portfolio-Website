(() => {
  document.documentElement.classList.add("js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Project filter
  // Stable hover box: tilt the inner card, keep the outer box still so hover never flickers
  document.querySelectorAll(".card.proj").forEach((c) => {
    const host = document.createElement("div");
    host.className = "tilt";
    c.before(host);
    host.appendChild(c);
  });
  const hostOf = (c) => (c.parentElement.classList.contains("tilt") ? c.parentElement : c);
  // Upcoming drafts stay folded until asked for
  (function () {
    const t = document.getElementById("upcoming"), g = document.getElementById("up-grid");
    if (!t || !g) return;
    t.addEventListener("click", () => {
      const open = g.hidden;
      g.hidden = !open;
      t.setAttribute("aria-expanded", String(open));
      t.querySelector("span").textContent = open ? "[hide]" : "[2 hidden]";
    });
  })();
  const buttons = document.querySelectorAll(".f");
  const cards = [...document.querySelectorAll(".proj")].filter((c) => !c.dataset.tags.includes("upcoming"));
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.dataset.filter;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      cards.forEach((c) => {
        const tags = c.dataset.tags.split(" ");
        hostOf(c).hidden = !(tag === "all" || tags.includes(tag));
      });
    });
  });

  // Copy buttons
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const label = btn.textContent;
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = "copied";
      } catch {
        btn.textContent = "select + copy";
      }
      setTimeout(() => (btn.textContent = label), 1400);
    });
  });

  // Active nav link
  const links = [...document.querySelectorAll(".nav a.l")];
  const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting || document.documentElement.classList.contains("desk-on")) return;
        links.forEach((a) => a.classList.remove("on"));
        byId.get(e.target.id)?.classList.add("on");
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  byId.forEach((_, id) => {
    const s = document.getElementById(id);
    if (s) io.observe(s);
  });

  // Animated bar charts, rendered from data
  const charts = {
    "chart-ai": {
      max: 100,
      fmt: (v) => (v === 0 ? "0%" : "~" + Math.round(v) + "%"),
      hl: (d) => d.value >= 80,
      data: [
        { label: "Sidekick frontend", value: 16 },
        { label: "Sidekick backend", value: 24 },
        { label: "HR SPA", value: 81 },
        { label: "Frontliner frontend", value: 83 },
        { label: "Frontliner backend", value: 84 },
      ],
    },
    "chart-dice": {
      max: 1,
      fmt: (v) => v.toFixed(3),
      hl: (d) => d.ours,
      data: [
        { label: "Perfect regions + IsM-ViT", value: 0.773, ours: true },
        { label: "PLbKD", value: 0.612 },
        { label: "nnU-Net", value: 0.531 },
        { label: "UNet++", value: 0.486 },
        { label: "TransUNet", value: 0.429 },
        { label: "Perfect regions + SSM-ViT", value: 0.333, ours: true },
        { label: "Our proposer + IsM-ViT", value: 0.001, ours: true },
      ],
    },
  };

  const easeOut = (p) => 1 - Math.pow(1 - p, 3);

  function buildChart(id, cfg) {
    const root = document.getElementById(id);
    if (!root) return;
    const rows = cfg.data.map((d, i) => {
      const row = document.createElement("div");
      row.className = "bar" + (cfg.hl(d) ? " hl" : "");
      row.innerHTML = '<span></span><div class="tr"><div class="fl"></div></div><span class="v"></span>';
      row.children[0].textContent = d.label;
      const fill = row.querySelector(".fl");
      if (cfg.hl(d)) fill.classList.add("hl");
      const val = row.querySelector(".v");
      const set = (p) => {
        const v = d.value * p;
        fill.style.width = Math.max((v / cfg.max) * 100, d.value > 0 ? 0.6 * p : 0) + "%";
        val.textContent = cfg.fmt(v);
      };
      set(reduce ? 1 : 0);
      root.appendChild(row);
      return { set, delay: i * 90 };
    });
    if (reduce) return;
    const play = () => {
      const t0 = performance.now();
      const step = (now) => {
        let done = true;
        rows.forEach((r) => {
          const p = Math.min(Math.max((now - t0 - r.delay) / 900, 0), 1);
          r.set(easeOut(p));
          if (p < 1) done = false;
        });
        if (!done) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver((entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) {
        obs.disconnect();
        play();
      }
    }, { threshold: 0.3 });
    seen.observe(root);
  }

  Object.entries(charts).forEach(([id, cfg]) => buildChart(id, cfg));

  // Architecture diagram: SVG built from data, with a request trace that loops
  (function arch() {
    const root = document.getElementById("arch");
    if (!root) return;
    const NS = "http://www.w3.org/2000/svg";
    const nodes = [
      { id: "browser", x: 20, y: 170, w: 180, t: "Browser", s: "Vue 3 SPA", key: true },
      { id: "keycloak", x: 20, y: 340, w: 180, t: "Keycloak", s: "SSO", key: true },
      { id: "ingress", x: 300, y: 170, w: 150, t: "Ingress", s: "TLS", key: true },
      { id: "fe", x: 500, y: 90, w: 180, t: "frontliner-fe", s: "route /" },
      { id: "be", x: 500, y: 250, w: 180, t: "frontliner-be", s: "route /api/v1", key: true },
      { id: "db", x: 760, y: 130, w: 214, t: "PostgreSQL", s: "Alembic" },
      { id: "blob", x: 760, y: 190, w: 214, t: "Azure Blob", s: "file storage" },
      { id: "ai", x: 760, y: 250, w: 214, t: "AI Foundry", s: "Claude + fallbacks" },
      { id: "hr", x: 760, y: 310, w: 214, t: "Sprout HR APIs", s: "employee + attendance" },
      { id: "cron", x: 760, y: 370, w: 214, t: "CronJob", s: "scheduled publishing" },
    ];
    const svcY = [154, 214, 274, 334, 394];
    const edges = [
      { id: "login", d: "M110,218 V338", lbl: "Sign-in", lx: 122, ly: 285 },
      { id: "calls", d: "M200,194 H298", lbl: "Requests", lx: 250, ly: 184, mid: true },
      { id: "fe", d: "M450,194 H475 V114 H498" },
      { id: "be", d: "M450,194 H475 V274 H498" },
      { id: "authchk", d: "M590,298 V364 H202", lbl: "Auth check", lx: 395, ly: 354, mid: true },
      ...["db", "blob", "ai", "hr", "cron"].map((id, i) => ({
        id: "s-" + id,
        d: `M680,274 H720 V${svcY[i]} H758`,
      })),
    ];
    const steps = [
      { n: ["browser", "keycloak"], e: ["login"] },
      { n: ["browser", "ingress"], e: ["calls"] },
      { n: ["ingress", "fe"], e: ["fe"] },
      { n: ["ingress", "be"], e: ["be"] },
      { n: ["be", "keycloak"], e: ["authchk"] },
      ...["db", "blob", "ai", "hr", "cron"].map((id) => ({ n: ["be", id], e: ["s-" + id] })),
    ];

    const el = (name, attrs, parent) => {
      const n = document.createElementNS(NS, name);
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      parent && parent.appendChild(n);
      return n;
    };
    const svg = el("svg", { viewBox: "0 70 1000 370", "aria-hidden": "true" });
    const defs = el("defs", {}, svg);
    const mk = el("marker", { id: "arr", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: "#ff7a1a" }, mk);

    const edgeEls = {};
    edges.forEach((e) => {
      edgeEls[e.id] = el("path", { class: "edge", d: e.d, "marker-end": "url(#arr)" }, svg);
      if (e.lbl) {
        const t = el("text", { class: "lbl", x: e.lx, y: e.ly }, svg);
        if (e.mid) t.setAttribute("text-anchor", "middle");
        t.textContent = e.lbl;
      }
    });
    const nodeEls = {};
    nodes.forEach((n) => {
      const g = el("g", { class: "node" + (n.key ? " key" : "") }, svg);
      el("rect", { x: n.x, y: n.y, width: n.w, height: 48 }, g);
      const t = el("text", { class: "t", x: n.x + 12, y: n.y + 21 }, g);
      t.textContent = n.t;
      const s = el("text", { class: "s", x: n.x + 12, y: n.y + 39 }, g);
      s.textContent = n.s;
      nodeEls[n.id] = g;
    });
    root.replaceChildren(svg);

    const clear = () => {
      Object.values(nodeEls).forEach((g) => g.classList.remove("on"));
      Object.values(edgeEls).forEach((p) => p.classList.remove("on"));
    };
    let i = 0, timer = null;
    const show = (idx) => {
      clear();
      const st = steps[idx];
      st.n.forEach((id) => nodeEls[id].classList.add("on"));
      st.e.forEach((id) => edgeEls[id].classList.add("on"));
    };
    const tick = () => {
      if (i >= steps.length) { clear(); i = -2; }          // brief rest between loops
      else if (i >= 0) show(i);
      i++;
    };
    const toggle = document.getElementById("arch-toggle");
    const start = () => { if (!timer) timer = setInterval(tick, 700); };
    const stop = () => { clearInterval(timer); timer = null; clear(); };
    if (reduce) { if (toggle) toggle.hidden = true; return; }
    start();
    toggle?.addEventListener("click", () => {
      const running = toggle.getAttribute("aria-pressed") === "true";
      toggle.setAttribute("aria-pressed", String(!running));
      toggle.textContent = running ? "Play" : "Pause";
      running ? stop() : start();
    });
  })();

  // Timeline graph: bars on a month axis, click or focus to read details
  (function timeline() {
    const root = document.getElementById("timeline");
    if (!root) return;
    const SPAN = 21; // 2024 collapsed to 2 units, then Jun 2025 .. Dec 2026
    const mi = (y, m) => (y === 2024 ? 0 : (y - 2025) * 12 + (m - 6) + 2);
    const TODAY = mi(2026, 12) + 17 / 31;
    const MONTHS = "··JJASONDJFMAMJJASOND".split("");
    const items = [
      { id: "joined", type: "ms", at: mi(2025, 6), label: "Joined Sprout", title: "Graduated, joined Sprout Solutions", when: "Jun 2025", role: "BS CS (Data Science), UST. Full-time engineer", line: "Straight from the classroom into production payroll. Everything after builds on this.", tags: [], link: ["#projects", "See projects"] },
      { id: "ai", type: "ms", at: mi(2026, 3) + 0.5, label: "AI commits", side: "left", title: "First AI-assisted commits", when: "Mar 2026", role: "Late POP", line: "Claude Code enters the workflow. Before this, every commit was written by hand.", tags: ["Claude Code", "pop-aidlc"], link: ["#process", "See agents"] },
      { id: "rebuild", type: "ms", at: mi(2026, 6), label: "Rebuild", title: "Frontliner rebuild starts", when: "Jun 2026", role: "Sole developer", line: "Next.js + raw SQL + Flutter monorepo becomes Vue 3 and FastAPI in two repos.", tags: ["Vue 3", "FastAPI"], link: ["#frontliner", "See Frontliner"] },
      { id: "ust", type: "bar", row: 0, s: 0, e: mi(2025, 6) + 1, name: "UST", title: "University of Santo Tomas", when: "2021 → Jun 2025", role: "BS Computer Science, Data Science, graduate", line: "Thesis: CeMDISC-ViT, microbleed detection with inter-slice Vision Transformers.", stat: "Senior High: Palawan State University, 2018 to 2021", tags: ["Data Science", "ViT", "PyTorch"], link: ["#research", "See research"],
        more: [{ title: "TigreTech IMS", when: "Jan → Apr 2024", role: "Contributor, backend and API", line: "Inventory system for a shop. Django REST backend, React and TypeScript frontend. Auth, OTP, analytics, scheduled jobs.", stat: "211 commits on main", tags: ["Django", "DRF", "React", "TypeScript"], link: ["#projects", "See projects"] }] },
      { id: "pop", type: "bar", row: 1, s: mi(2025, 6), e: mi(2026, 6) + 1, name: "13 mo", title: "POP, Payroll Outsourcing Platform", when: "Jun 2025 → Jun 2026", role: "Full-stack engineer", line: "First job project. Payroll, RPA, shared library. Written by hand.", stat: "~870 commits · ~130 merged PRs", tags: ["Vue 3", "Python", "Lambda", "Playwright"], link: ["#projects", "See projects"] },
      { id: "sail", type: "bar", row: 2, s: mi(2025, 7), e: mi(2026, 2) + 1, name: "8 mo", title: "Sail Analytics", when: "Jul 2025 → Feb 2026", role: "Backend engineer + frontend contributor", line: "POP and RPA analytics on AWS CDK and FastAPI, with a Vue dashboard. Built by hand.", stat: "17 endpoints · ~3,100 lines in the RPA backend", tags: ["CDK", "FastAPI", "Lambda", "Chart.js"], link: ["#projects", "See projects"] },
      { id: "front", type: "bar", row: 3, s: mi(2026, 6), e: TODAY, live: true, name: "7 mo", title: "Frontliner", when: "Jun 2026 → now", role: "Sole developer + architect", line: "Production multi-tenant platform on AKS, about 21 domains. Tenancy, SSO, HR sync, AI.", stat: "~590 merged PRs · ~270 routes · ~2,500 tests", tags: ["Vue 3", "FastAPI", "PostgreSQL", "Azure AKS", "Keycloak"], link: ["#frontliner", "See Frontliner"] },
      { id: "hr", type: "bar", row: 4, s: mi(2026, 11), e: TODAY, live: true, name: "2 mo", title: "Sprout HR SPA migration", when: "Nov 2026 → now", role: "Full-stack + AIDLC", line: ".NET + Vue, flag-gated, no big-bang cutover.", stat: "34 commits · 4 merged PRs", tags: ["ASP.NET Core", "Vue 3", "NUnit"], link: ["#projects", "See projects"] },
    ];
    const lanes = ["Milestones", "Education", "POP", "Sail Analytics", "Frontliner", "HR SPA"];
    const pct = (v) => (Math.max(v, 0) / SPAN) * 100 + "%";

    const mk = (tag, cls, parent, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      parent && parent.appendChild(n);
      return n;
    };

    const wrap = mk("div", "tl-scroll");
    const inner = mk("div", "tl-inner", wrap);

    // header: years + months
    const head = mk("div", "tl-row tl-head", inner);
    mk("div", "tl-label", head);
    const hd = mk("div", "tl-track", head);
    hd.style.display = "block";
    const yr = mk("div", "tl-yr", hd);
    const y25 = mk("span", "", yr, "2025"); y25.style.flex = "7";
    const y26 = mk("span", "", yr, "2026"); y26.style.flex = "12";
    const y24 = mk("span", "", yr, "2024"); y24.style.flex = "2"; yr.insertBefore(y24, y25);
    const mo = mk("div", "tl-mo", hd);
    MONTHS.forEach((m) => mk("span", "", mo, m));

    const tracks = lanes.map((name) => {
      const row = mk("div", "tl-row", inner);
      mk("div", "tl-label", row, name);
      const track = mk("div", "tl-track", row);
      const today = mk("div", "tl-today", track);
      today.style.left = pct(TODAY);
      return track;
    });
    const lbl = mk("span", "tl-today-lbl", tracks[0].querySelector(".tl-today"), "Today");
    lbl.style.top = "-2px";

    const detail = mk("div", "tl-details");
    detail.setAttribute("aria-live", "polite");
    const buttons = {};

    function show(id) {
      const it = items.find((x) => x.id === id);
      Object.entries(buttons).forEach(([k, b]) => b.setAttribute("aria-pressed", String(k === id)));
      detail.replaceChildren();
      [it].concat(it.more || []).forEach((p) => {
        const box = mk("div", "tl-detail", detail);
        mk("div", "dt", box, p.when + " · " + p.role);
        mk("h3", "", box, p.title);
        mk("p", "ln", box, p.line);
        if (p.stat) mk("p", "st", box, p.stat);
        if (p.tags.length) {
          const tg = mk("div", "tags", box);
          p.tags.forEach((t) => mk("span", "t", tg, t));
        }
        const a = mk("a", "btn go", box, p.link[1]);
        a.href = p.link[0];
      });
    }

    items.forEach((it, i) => {
      if (it.type === "ms") {
        const track = tracks[0];
        const b = mk("button", "ms", track);
        b.type = "button";
        b.style.left = pct(it.at);
        b.setAttribute("aria-label", it.title + ", " + it.when);
        b.setAttribute("aria-pressed", "false");
        const l = mk("span", "ms-lbl", track, it.label);
        if (it.side === "left") { l.style.right = `calc(${100 - (it.at / SPAN) * 100}% + 14px)`; }
        else { l.style.left = `calc(${pct(it.at)} + 14px)`; }
        buttons[it.id] = b;
        b.addEventListener("click", () => show(it.id));
        b.addEventListener("focus", () => show(it.id));
      } else {
        const track = tracks[it.row + 1];
        const b = mk("button", "tl-bar" + (it.cut ? " cut" : "") + (it.live ? " live" : ""), track, it.name);
        b.type = "button";
        b.style.left = pct(it.s);
        b.style.width = ((it.e - Math.max(it.s, 0)) / SPAN) * 100 + "%";
        b.style.animationDelay = i * 0.07 + "s";
        b.setAttribute("aria-label", it.title + ", " + it.when);
        b.setAttribute("aria-pressed", "false");
        buttons[it.id] = b;
        b.addEventListener("click", () => show(it.id));
        b.addEventListener("focus", () => show(it.id));
      }
    });

    root.replaceChildren(wrap, detail);
    show("front");
  })();

  // Cards: hover shows a preview, click opens a modal
  const pop = document.createElement("div");
  pop.className = "pop";
  pop.setAttribute("role", "tooltip");
  document.body.appendChild(pop);

  const modal = document.createElement("dialog");
  modal.className = "modal";
  document.body.appendChild(modal);
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });

  const canHover = matchMedia("(hover: hover)").matches;

  // Typewriter title for modals (skipped with reduced motion)
  const typeTitle = (h) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const full = h.textContent;
    h.textContent = "";
    let i = 0;
    const t = setInterval(() => {
      h.textContent = full.slice(0, ++i);
      if (i >= full.length) clearInterval(t);
    }, 24);
  };

  const showPop = (card) => {
    pop.replaceChildren();
    const t = document.createElement("div");
    t.className = "pt";
    t.textContent = card.querySelector("h4").textContent.replace(/\s*\+$/, "");
    pop.appendChild(t);
    card.querySelectorAll(":scope > p.more, :scope > ul.more").forEach((n) => {
      if (n.querySelector("a") || n.classList.contains("modal-only")) return;
      pop.appendChild(n.cloneNode(true));
    });
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = "Click to open";
    pop.appendChild(hint);
    pop.querySelectorAll(".more").forEach((n) => n.classList.remove("more"));
    const r = card.getBoundingClientRect();
    const w = Math.min(320, innerWidth - 24);
    pop.style.width = w + "px";
    pop.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + "px";
    pop.classList.add("on");
    const h = pop.offsetHeight;
    const below = r.bottom + 8 + h < innerHeight;
    pop.style.top = (below ? r.bottom + 8 : Math.max(8, r.top - h - 8)) + "px";
  };
  const hidePop = () => pop.classList.remove("on");

  const openModal = (card) => {
    hidePop();
    modal.classList.remove("wide", "min", "full");
    modal.classList.toggle("xl", !!card.querySelector(".cs-body"));
    modal.replaceChildren();
    const x = document.createElement("button");
    x.type = "button";
    x.className = "btn x";
    x.textContent = "Close";
    x.addEventListener("click", () => modal.close());
    modal.appendChild(x);
    const h3 = document.createElement("h3");
    h3.textContent = card.querySelector("h4").textContent.replace(/\s*\+$/, "");
    modal.appendChild(h3);
    typeTitle(h3);
    [...card.children].forEach((n) => {
      if (n.tagName === "H4") return;
      const copy = n.cloneNode(true);
      copy.classList.remove("more");
      modal.appendChild(copy);
    });
    // Case files: a small desktop window with a file list, a text pane and a status bar
    const body = modal.querySelector(".cs-body");
    if (body) {
      const panes = [...body.querySelectorAll(".cs-pane")];
      const desk = document.createElement("div");
      desk.className = "cs-desk";
      const term = document.createElement("div");
      term.className = "win-bar cs-term";
      term.innerHTML = '<button type="button" class="wb wb-x" aria-label="Close window" title="Close"></button><button type="button" class="wb wb-n" aria-label="Minimize" title="Minimize"></button><button type="button" class="wb wb-m" aria-label="Maximize" title="Maximize"></button><span></span>';
      const toggle = (cls, on) => {
        const set = on === undefined ? !modal.classList.contains(cls) : on;
        modal.classList.toggle(cls, set);
        return set;
      };
      term.querySelector(".wb-x").addEventListener("click", () => modal.close());
      term.querySelector(".wb-n").addEventListener("click", () => { toggle("min"); if (modal.classList.contains("min")) modal.classList.remove("full"); });
      term.querySelector(".wb-m").addEventListener("click", () => { toggle("full"); modal.classList.remove("min"); });
      term.addEventListener("dblclick", (e) => { if (!e.target.closest(".wb")) { toggle("full"); modal.classList.remove("min"); } });
      term.querySelector("span").textContent = "nigel@dev:~/drafts/" + (card.id || "idea") + "  ·  " + "ls";
      const bar = document.createElement("div");
      bar.className = "cs-tabs";
      bar.setAttribute("role", "tablist");
      const status = document.createElement("div");
      status.className = "cs-status";
      const show = (i) => {
        panes.forEach((p, k) => (p.hidden = k !== i));
        [...bar.children].forEach((b, k) => b.setAttribute("aria-selected", String(k === i)));
        status.textContent = "-- " + panes[i].dataset.tab.toLowerCase() + ".md  |  " + (i + 1) + "/" + panes.length + "  |  arrows to move";
      };
      panes.forEach((p, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.textContent = p.dataset.tab.toLowerCase() + ".md";
        b.addEventListener("click", () => show(i));
        bar.appendChild(b);
      });
      const body2 = document.createElement("div");
      body2.className = "cs-main";
      body2.append(...body.childNodes);
      body.replaceChildren(bar, body2);
      body.before(term);
      desk.append(bar, body2);
      body.replaceChildren(desk, status);
      const current = () => panes.findIndex((p) => !p.hidden);
      modal.addEventListener("keydown", (e) => {
        if (!body.contains(e.target) && e.target !== modal) return;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); show(Math.min(panes.length - 1, current() + 1)); }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); show(Math.max(0, current() - 1)); }
      });
      show(0);
    }
    modal.showModal();
  };

  document.querySelectorAll("#projects .card, #process .grid .card, #frontliner .grid .card").forEach((card) => {
    const more = card.querySelectorAll(":scope > p, :scope > ul");
    if (!more.length) return;
    more.forEach((m) => m.classList.add("more"));
    card.classList.add("fold");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-haspopup", "dialog");
    if (card.closest("#process")) {
      // Agents: text opens in place on hover, focus or tap
      card.classList.add("inline");
      card.setAttribute("aria-expanded", "false");
      card.removeAttribute("aria-haspopup");
      const set = (open) => card.setAttribute("aria-expanded", String(open));
      if (canHover) {
        card.addEventListener("mouseenter", () => set(true));
        card.addEventListener("mouseleave", () => set(false));
      }
      card.addEventListener("focus", () => set(true));
      card.addEventListener("blur", () => set(false));
      card.addEventListener("click", () => { if (!canHover) set(card.getAttribute("aria-expanded") !== "true"); });
      return;
    }
    const hov = hostOf(card);
    if (canHover) hov.addEventListener("mouseenter", () => showPop(card));
    hov.addEventListener("mouseleave", hidePop);
    card.addEventListener("focus", () => showPop(card));
    card.addEventListener("blur", hidePop);
    hostOf(card).addEventListener("click", (e) => { if (!e.target.closest("a")) openModal(card); });
    card.addEventListener("keydown", (e) => {
      if (e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openModal(card); }
    });
  });
  addEventListener("scroll", hidePop, { passive: true });

  // Frontliner product context opens as a modal
  (function () {
    const src = document.getElementById("ctx-src");
    const open = document.getElementById("ctx-open");
    if (!src || !open) return;
    open.addEventListener("click", () => {
      hidePop();
      modal.classList.remove("xl", "min", "full");
      modal.replaceChildren();
      const x = document.createElement("button");
      x.type = "button";
      x.className = "btn x";
      x.textContent = "Close";
      x.addEventListener("click", () => modal.close());
      modal.appendChild(x);
      const h3 = document.createElement("h3");
      h3.textContent = "Frontliner, product context";
      modal.appendChild(h3);
    typeTitle(h3);
      [...src.children].forEach((n) => {
        if (n.tagName === "H3") return;
        modal.appendChild(n.cloneNode(true));
      });
      modal.showModal();
    });
  })();

  // Research summary opens on demand
  (function () {
    const body = document.getElementById("res-more");
    const note = document.getElementById("res-note");
    if (!body) return;
    body.hidden = true;
    if (note) note.hidden = true;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "f fold-btn";
    btn.textContent = "+ Summary";
    btn.setAttribute("aria-expanded", "false");
    body.before(btn);
    btn.addEventListener("click", () => {
      const open = body.hidden;
      body.hidden = !open;
      if (note) note.hidden = !open;
      btn.textContent = open ? "− Summary" : "+ Summary";
      btn.setAttribute("aria-expanded", String(open));
    });
  })();

  // Touch screens: swap hover wording
  if (!matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".hh").forEach((n) => (n.textContent = n.textContent.startsWith("(") ? "Tap a card" : "Tap a card"));
    document.querySelectorAll(".hh2").forEach((n) => (n.textContent = "Tap a card"));
  }

  // 3D: wireframe solid in the hero (canvas, no libs)
  (function solid() {
    const cv = document.getElementById("solid");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    const t = (1 + Math.sqrt(5)) / 2;
    const raw = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
    const edges = [];
    for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) {
      const d = Math.hypot(raw[a][0]-raw[b][0], raw[a][1]-raw[b][1], raw[a][2]-raw[b][2]);
      if (Math.abs(d - 2) < 0.01) edges.push([a, b]);
    }
    const outer = raw.map((v) => v.map((n) => n * 1.0));
    const cube = [];
    for (let x = -1; x <= 1; x += 2) for (let y = -1; y <= 1; y += 2) for (let z = -1; z <= 1; z += 2) cube.push([x*.9, y*.9, z*.9]);
    const cubeEdges = [];
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
      const d = Math.hypot(cube[a][0]-cube[b][0], cube[a][1]-cube[b][1], cube[a][2]-cube[b][2]);
      if (Math.abs(d - 1.8) < 0.01) cubeEdges.push([a, b]);
    }
    let mx = 0, my = 0, ax = 0.4, ay = 0, last = 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    addEventListener("pointermove", (e) => {
      mx = (e.clientX / innerWidth - 0.5) * 2;
      my = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
    const proj = (v, rx, ry, s) => {
      let [x, y, z] = v;
      let c = Math.cos(ry), sn = Math.sin(ry);
      [x, z] = [x * c + z * sn, -x * sn + z * c];
      c = Math.cos(rx); sn = Math.sin(rx);
      [y, z] = [y * c - z * sn, y * sn + z * c];
      const f = 4 / (4 + z);
      return [W / 2 + x * s * f, H / 2 + y * s * f, z];
    };
    function draw(now) {
      const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now;
      if (!still) { ay += dt * 0.5; ax += dt * 0.2; }
      const rx = ax + my * 0.5, ry = ay + mx * 0.6;
      ctx.clearRect(0, 0, W, H);
      const drawSet = (pts, ed, s, col, w) => {
        const p = pts.map((v) => proj(v, rx, ry, s));
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ed.forEach(([a, b]) => { ctx.globalAlpha = 0.45 + 0.35 * ((p[a][2] + p[b][2]) / -2 + 1.5) / 3; ctx.beginPath(); ctx.moveTo(p[a][0], p[a][1]); ctx.lineTo(p[b][0], p[b][1]); ctx.stroke(); });
        ctx.globalAlpha = 1; ctx.fillStyle = col;
        p.forEach((q) => { ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 6.3); ctx.fill(); });
      };
      drawSet(outer, edges, 62, "#ff7a1a", 1.5);
      drawSet(cube, cubeEdges, 36, "#ffffff", 1);
      if (!still) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  // 3D: tilt project cards toward the pointer
  (function tilt() {
    if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll(".card.proj").forEach((c) => {
      const h = hostOf(c);
      h.addEventListener("pointermove", (e) => {
        const r = h.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(700px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg) translateZ(0)`;
      });
      h.addEventListener("pointerleave", () => { c.style.transform = ""; });
    });
  })();

  // experience counter: years and months since the start date, refreshed hourly
  function experience(since, now) {
    now = now || new Date();
    const s = new Date(since);
    let m = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth());
    if (now.getDate() < s.getDate()) m--;
    if (m < 0) m = 0;
    const y = Math.floor(m / 12), r = m % 12, p = (n, w) => n + " " + w + (w === "yr" && n !== 1 ? "s" : "");
    if (!y && !r) return "< 1 month";
    return [y && p(y, "yr"), r && p(r, "mo")].filter(Boolean).join(" ");
  }
  (function xp() {
    const el = document.getElementById("xp");
    if (!el) return;
    const since = el.dataset.since || "2025-06-01";
    const d = new Date(since);
    const label = d.toLocaleString("en", { month: "short", year: "numeric" });
    const tick = () => { el.textContent = "// " + experience(since) + " in industry · since " + label; };
    tick();
    setInterval(tick, 3600000);
  })();

  // scroll fades: top fade after leaving the top, bottom fade until the end
  (function fades() {
    const nav = document.querySelector(".nav"), bot = document.querySelector(".fade.bot");
    const upd = () => {
      nav && nav.classList.toggle("scrolled", scrollY > 24);
      bot && bot.classList.toggle("end", scrollY + innerHeight >= document.documentElement.scrollHeight - 24);
    };
    addEventListener("scroll", upd, { passive: true });
    upd();
  })();


  // Home is a desktop: icons open each section as a window, with a taskbar
  (function desktop() {
    const secs = [...document.querySelectorAll("section.b, #contact")];
    const home = document.getElementById("top");
    const nav = document.querySelector(".nav");
    if (!secs.length || !home || !nav) return;
    const root = document.documentElement;
    const labels = { log: "Timeline", frontliner: "Frontliner", projects: "Projects", process: "Agents", research: "Research", stack: "Stack", contact: "Contact" };
    const ICONS = {
      log: '<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M6 8.2v7.6M8 6h4a4 4 0 0 1 4 4v0"/>',
      frontliner: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5M3 17.5l9 5 9-5" opacity=".6"/>',
      projects: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      process: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16.5h6"/><circle cx="12" cy="3.5" r="1"/>',
      research: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>',
      stack: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
      contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    };
    const svg = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[k] + "</svg>";
    const small = () => matchMedia("(max-width: 700px)").matches;

    // wallpaper area, window layer, hidden shelf, taskbar
    const apps = document.createElement("div"); apps.id = "apps"; document.body.appendChild(apps);
    const layer = document.createElement("div"); layer.id = "wins"; document.body.appendChild(layer);
    const bar = document.createElement("div"); bar.id = "taskbar";
    bar.innerHTML = '<button type="button" class="tb-desk" aria-label="Show desktop" title="Show desktop">~/ desktop</button><button type="button" class="tb-start" aria-label="Window overview" title="Window overview: drag or arrow keys to spin 360. Esc to leave" aria-pressed="false">&lt;/&gt;</button><div class="tb-tasks"></div><span class="tb-clock"></span>';
    document.body.appendChild(bar);
    const tasks = bar.querySelector(".tb-tasks"), clock = bar.querySelector(".tb-clock");
    secs.forEach((s) => apps.appendChild(s));
    const foot = document.querySelector("footer");
    root.classList.add("desk-on");

    // desktop icons
    const icons = document.createElement("nav");
    icons.className = "dicons"; icons.setAttribute("aria-label", "Applications");
    secs.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "dicon"; b.dataset.id = s.id;
      b.innerHTML = svg(s.id) + "<span>" + labels[s.id] + "</span>";
      b.addEventListener("click", () => openWin(s.id));
      icons.appendChild(b);
    });
    home.querySelector(".wrap").insertBefore(icons, home.querySelector(".hero-grid"));

    const wins = new Map();
    let z = 10, topId = null;
    const area = () => { const r = layer.getBoundingClientRect(); return { w: r.width, h: r.height }; };
    const layerFit = () => {
      const nh = nav.getBoundingClientRect().height;
      layer.style.top = nh + 18 + "px"; home.style.top = nh + "px";
    };

    function focusWin(id) {
      const w = wins.get(id); if (!w) return;
      if (w.min) { w.min = false; w.el.hidden = false; w.el.classList.add("opening"); setTimeout(() => w.el.classList.remove("opening"), 400); }
      w.el.style.zIndex = ++z; topId = id;
      if (z > 900) { let n = 10; [...wins.values()].sort((a, b) => a.el.style.zIndex - b.el.style.zIndex).forEach((x) => (x.el.style.zIndex = ++n)); z = n; }
      sync();
    }
    function sync() {
      wins.forEach((w, id) => {
        w.el.classList.toggle("front", id === topId && !w.min);
        w.task.classList.toggle("on", id === topId && !w.min);
        w.task.classList.toggle("min", w.min);
      });
      const frontId = topId && wins.get(topId) && !wins.get(topId).min ? topId : null;
      document.querySelectorAll(".nav a.l").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + frontId));
      icons.querySelectorAll(".dicon").forEach((b) => b.classList.toggle("open", wins.has(b.dataset.id)));
      root.classList.toggle("has-win", [...wins.values()].some((w) => !w.min));
    }
    function setMax(w, on) {
      w.max = on;
      w.el.classList.toggle("max", on);
      if (!on && w.rect) Object.assign(w.el.style, w.rect);
      dispatchEvent(new Event("resize"));
    }
    function openWin(id, target) {
      const s = document.getElementById(id) || secs.find((x) => x.contains(document.getElementById(id)));
      const sec = secs.find((x) => x === s || x.contains(s));
      if (!sec) return;
      id = sec.id;
      if (wins.has(id)) { focusWin(id); scrollTo2(id, target); return; }
      const n = wins.size, { w: W, h: H } = area();
      const ww = Math.min(980, W - 24), hh = Math.min(H - 20, 760);
      const el = document.createElement("div");
      el.className = "dwin opening"; el.setAttribute("role", "group"); el.setAttribute("aria-label", labels[id]);
      const tb = document.createElement("div"); tb.className = "dtitle";
      tb.innerHTML = '<button type="button" class="wb wb-x" aria-label="Close window" title="Close"></button><button type="button" class="wb wb-n" aria-label="Minimize" title="Minimize"></button><button type="button" class="wb wb-m" aria-label="Maximize" title="Maximize"></button><span class="tt">nigel@dev:~/portfolio/' + labels[id].toLowerCase() + ' <b>$</b> cat ' + id + '.md</span>';
      const body = document.createElement("div"); body.className = "dbody";
      body.appendChild(sec);
      if (id === "contact" && foot) body.appendChild(foot);
      el.append(tb, body); layer.appendChild(el);
      el.style.width = ww + "px"; el.style.height = hh + "px";
      el.style.left = Math.max(6, (W - ww) / 2 + ((n % 6) - 2) * 26) + "px";
      el.style.top = Math.max(6, 8 + (n % 6) * 22) + "px";
      const task = document.createElement("button");
      task.type = "button"; task.className = "task"; task.textContent = labels[id].toLowerCase();
      tasks.appendChild(task);
      const w = { el, task, min: false, max: true, rect: null, body };
      wins.set(id, w);
      el.classList.add("max");
      const toggleMax = () => { return; if (!w.max) w.rect = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height }; setMax(w, !w.max); focusWin(id); };
      tb.querySelector(".wb-x").addEventListener("click", () => closeWin(id));
      tb.querySelector(".wb-n").addEventListener("click", () => minWin(id));
      tb.querySelector(".wb-m").addEventListener("click", toggleMax);
      tb.addEventListener("dblclick", (e) => { if (!e.target.closest(".wb")) toggleMax(); });
      el.addEventListener("pointerdown", () => { if (topId !== id) focusWin(id); }, true);
      task.addEventListener("click", () => { if (topId === id && !w.min) minWin(id); else focusWin(id); });
      focusWin(id);
      setTimeout(() => { el.classList.remove("opening"); dispatchEvent(new Event("resize")); scrollTo2(id, target); }, 380);
      try { history.replaceState(null, "", "#" + id); } catch (err) { /* sandboxed preview frames block history changes */ }
    }
    function scrollTo2(id, target) {
      const w = wins.get(id); if (!w) return;
      if (target && w.body.contains(target)) {
        const top = target.getBoundingClientRect().top - w.body.getBoundingClientRect().top + w.body.scrollTop - 8;
        w.body.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      } else w.body.scrollTop = 0;
    }
    function minWin(id) {
      const w = wins.get(id); if (!w) return;
      w.min = true; w.el.hidden = true;
      if (topId === id) { topId = null; const next = [...wins].filter(([k, x]) => !x.min).sort((a, b) => b[1].el.style.zIndex - a[1].el.style.zIndex)[0]; if (next) topId = next[0]; }
      sync();
    }
    function closeWin(id) {
      const w = wins.get(id); if (!w) return;
      const sec = w.body.querySelector("section.b, section.contact");
      if (sec) apps.appendChild(sec);
      if (foot && w.body.contains(foot)) apps.appendChild(foot);
      w.el.remove(); w.task.remove(); wins.delete(id); if (typeof arrange === "function" && typeof ov !== "undefined" && ov) arrange();
      if (topId === id) { topId = null; const next = [...wins].filter(([k, x]) => !x.min).sort((a, b) => b[1].el.style.zIndex - a[1].el.style.zIndex)[0]; if (next) topId = next[0]; }
      sync();
    }
    function showDesktop() {
      const anyOpen = [...wins.values()].some((w) => !w.min);
      if (anyOpen) { [...wins.keys()].forEach((id) => minWin(id)); }
      else { const last = [...wins.keys()].pop(); if (last) { [...wins.values()].forEach((w) => { w.min = false; w.el.hidden = false; }); focusWin(last); } }
      try { history.replaceState(null, "", "#top"); } catch (err) { /* noop */ }
    }
    // </> overview: every window zooms out into a tilted 3D grid, click one to bring it forward
    const startBtn = bar.querySelector(".tb-start");
    const msg = document.createElement("div"); msg.id = "ovmsg"; msg.textContent = "No windows open. Pick an icon on the desktop."; msg.hidden = true; layer.appendChild(msg);
    let ov = false, wasMin = new Map();
    // windows sit on a ring you can spin a full 360 degrees: drag, arrow keys or wheel
    let spin = 0, drag = null, suppress = false;
    const step = () => 360 / Math.max(1, wins.size);
    function arrange() {
      const list = [...wins.values()];
      msg.hidden = list.length > 0;
      if (!list.length) return;
      const a = area(), n = list.length, st = 360 / n;
      list.forEach((w, i) => {
        const ww = w.el.offsetWidth, hh = w.el.offsetHeight;
        const s = Math.min(0.62, (a.w * 0.52) / ww, (a.h * 0.62) / hh);
        const R = n === 1 ? 0 : Math.min(900, Math.max(260, (s * ww * 0.78) / Math.sin(Math.min(Math.PI / 2, Math.PI / n))));
        const dx = a.w / 2 - (w.el.offsetLeft + ww / 2), dy = a.h * 0.5 - (w.el.offsetTop + hh / 2);
        const ang = spin + i * st, rad = ang * Math.PI / 180;
        const norm = ((ang % 360) + 540) % 360 - 180;
        const side = Math.abs(norm) / 180;
        w.el.style.transform = "translate3d(" + (dx + R * Math.sin(rad)).toFixed(1) + "px," + dy.toFixed(1) + "px," + (R * Math.cos(rad) - R).toFixed(0) + "px) rotateY(" + (-norm * 0.5).toFixed(1) + "deg) scale(" + s.toFixed(3) + ")";
        w.el.style.opacity = (1 - side * 0.65).toFixed(2);
        w.el.classList.toggle("ring-front", Math.abs(norm) < st / 2);
      });
    }
    function snap() { const st = step(); spin = Math.round(spin / st) * st; arrange(); }
    function rotate(dir) { spin += dir * step(); arrange(); }
    layer.addEventListener("pointerdown", (e) => {
      if (!ov || e.button !== 0) return;
      drag = { x: e.clientX, s: spin, moved: false };
    });
    addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true; layer.classList.add("spinning");
      spin = drag.s + dx * 0.4; arrange();
    });
    addEventListener("pointerup", () => {
      if (!drag) return;
      const moved = drag.moved; drag = null; layer.classList.remove("spinning");
      if (moved) { suppress = true; setTimeout(() => (suppress = false), 60); snap(); }
    });
    layer.addEventListener("wheel", (e) => { if (!ov) return; e.preventDefault(); rotate(e.deltaY > 0 || e.deltaX > 0 ? 1 : -1); }, { passive: false });
    addEventListener("keydown", (e) => {
      if (!ov || document.querySelector("dialog[open]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); rotate(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); rotate(-1); }
      else if (e.key === "Enter") { const f = [...wins].find(([k, w]) => w.el.classList.contains("ring-front")); if (f) { f[1].min = false; setOv(false); focusWin(f[0]); } }
    });
    function setOv(on) {
      if (on === ov) return;
      ov = on;
      root.classList.toggle("ov-on", on);
      startBtn.setAttribute("aria-pressed", String(on));
      if (on) {
        spin = 0; wasMin = new Map([...wins].map(([k, w]) => [k, w.min]));
        wins.forEach((w) => { w.el.hidden = false; });
        requestAnimationFrame(arrange);
      } else {
        wins.forEach((w, k) => { w.el.style.transform = ""; w.el.style.opacity = ""; if (wasMin.get(k) && k !== topId) w.el.hidden = true; });
        msg.hidden = true;
      }
    }
    startBtn.addEventListener("click", () => setOv(!ov));
    bar.querySelector(".tb-desk").addEventListener("click", () => { if (ov) setOv(false); showDesktop(); });
    layer.addEventListener("click", (e) => {
      if (!ov || suppress) return;
      const el = e.target.closest(".dwin");
      if (el) { const id = [...wins].find(([k, w]) => w.el === el)[0]; wins.get(id).min = false; setOv(false); focusWin(id); }
      else setOv(false);
    });
    addEventListener("resize", () => { if (ov) arrange(); });


    // any #anchor (nav, hero buttons, in-page links) opens its window
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute("href") === "#") return;
      const hash = a.getAttribute("href").slice(1);
      if (hash === "top") { e.preventDefault(); showDesktop(); return; }
      const t = document.getElementById(hash);
      if (!t) return;
      const sec = secs.find((x) => x === t || x.contains(t));
      if (!sec) return;
      e.preventDefault();
      openWin(sec.id, sec === t ? null : t);
    });
    addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (e.target.closest && e.target.closest("input,textarea,select")) return;
      if (ov) { setOv(false); return; }
      if (topId) closeWin(topId);
    });

    const tick = () => { clock.textContent = new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false }); };
    tick(); setInterval(tick, 20000);
    addEventListener("resize", () => { layerFit();  });
    layerFit();
    const first = (location.hash || "").slice(1);
    const hit = first && document.getElementById(first) && secs.find((x) => x.contains(document.getElementById(first)));
    if (hit) setTimeout(() => openWin(hit.id, hit.id === first ? null : document.getElementById(first)), 150);
  })();

  // Research: animated CeMDISC-ViT pipeline (original schematic, redrawn in the site style)
  (function pipeline() {
    const root = document.getElementById("res-pipe");
    if (!root) return;
    const NS = "http://www.w3.org/2000/svg";
    const el = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p && p.appendChild(e); return e; };
    const row1 = [
      { l: ["3D MRI", "Scan"], g: "scan", d: "3D MRI scan: input volume of axial slices", io: 1 },
      { l: ["Skull", "Stripping"], d: "Skull stripping: keep brain tissue only" },
      { l: ["Normalize", ""], d: "Normalize: standardize intensities" },
      { l: ["Rescaling", ""], d: "Rescaling: match the model input size" },
      { l: ["Feature", "Extraction"], d: "Feature extraction: per-slice features" },
      { l: ["Positional", "Encoding"], d: "Positional encoding: slice and patch order" },
      { l: ["Transformer", "Encoder"], d: "Transformer encoder: context across neighboring slices" },
      { l: ["Fully", "Connected"], d: "Fully connected layers: predict region boxes" },
      { l: ["Region of", "Interest"], g: "roi", d: "Region of interest: candidate microbleed boxes", io: 1 },
    ];
    const row2 = [
      { l: ["Check", "Bounding Box"], d: "Check bounding box: validate proposals" },
      { l: ["Crop to", "Boxes"], d: "Crop to boxes: cut out candidate regions" },
      { l: ["Adjust", "Region"], d: "Adjust region: fit to a fixed size" },
      { l: ["Cropped", "Regions"], g: "crop", d: "Cropped regions: stacked for segmentation", io: 1 },
      { l: ["Patch", "Embedding"], d: "Patch embedding: tokens from cropped slices" },
      { l: ["Positional", "Encoding"], d: "Positional encoding: slice and patch order" },
      { l: ["Transformer", "Encoder"], d: "Transformer encoder: inter-slice context" },
      { l: ["Segmentation", "Head"], d: "Segmentation head: per-voxel microbleed mask" },
      { l: ["Microbleed", "Mask"], g: "mask", d: "Microbleed mask: final output", io: 1 },
    ];
    const groups = [
      { t: "Preprocessing", r: 0, a: 1, b: 3 }, { t: "Inter-slice region proposal ViT", r: 0, a: 4, b: 7 },
      { t: "Region processor", r: 1, a: 0, b: 2 }, { t: "Inter-slice microbleed ViT", r: 1, a: 4, b: 7 },
    ];
    const NW = 104, NH = 64, GAP = 10, X0 = 14, Y = [62, 252];
    const svg = el("svg", { viewBox: "0 0 1040 340" }, root);
    const cx = (i) => X0 + i * (NW + GAP) + NW / 2;
    const cy = (r) => Y[r] + NH / 2;
    // rail through all node centers, with the wrap between rows
    const pts = [];
    row1.forEach((_, i) => pts.push([cx(i), cy(0)]));
    pts.push([cx(8), 192], [cx(0), 192]);
    row2.forEach((_, i) => pts.push([cx(i), cy(1)]));
    el("polyline", { class: "rail", points: pts.map((p) => p.join(",")).join(" ") }, svg);
    const prog = el("polyline", { class: "prog", points: "", "stroke-linecap": "round" }, svg);
    const gEls = groups.map((g) => {
      const x = X0 + g.a * (NW + GAP) - 7, w = (g.b - g.a + 1) * (NW + GAP) - GAP + 14;
      const rect = el("rect", { class: "grp", x, y: Y[g.r] - 12, width: w, height: NH + 24, rx: 3 }, svg);
      const tx = el("text", { class: "gt", x: x + 2, y: Y[g.r] - 19 }, svg, g.t);
      return { rect, tx, g };
    });
    const nodes = [];
    [row1, row2].forEach((row, r) => row.forEach((n, i) => {
      const x = X0 + i * (NW + GAP), y = Y[r];
      const g = el("g", { class: "nd" + (n.io ? " io" : "") }, svg);
      el("rect", { class: "b", x, y, width: NW, height: NH, rx: 3 }, g);
      const hasGlyph = !!n.g;
      if (hasGlyph) {
        const gx = x + NW / 2, gy = y + 2;
        if (n.g === "scan" || n.g === "crop") { [0, 1, 2].forEach((k) => el("rect", { class: "g", x: gx - 15 + k * 4, y: gy + 12 - k * 3 - (n.g === "crop" ? 3 : 0), width: n.g === "crop" ? 14 : 22, height: n.g === "crop" ? 10 : 14 }, g)); }
        if (n.g === "roi") { el("ellipse", { class: "g", cx: gx, cy: gy + 12, rx: 13, ry: 10 }, g); el("rect", { class: "g", x: gx - 10, y: gy + 5, width: 18, height: 13, "stroke-dasharray": "3 2" }, g); }
        if (n.g === "mask") { el("rect", { class: "g", x: gx - 13, y: gy + 2, width: 26, height: 22 }, g); el("circle", { class: "gf", cx: gx + 3, cy: gy + 13, r: 2.4 }, g); }
      }
      const ty = hasGlyph ? y + 43 : y + 28;
      if (n.l[1]) { el("text", { x: x + NW / 2, y: hasGlyph ? ty : ty - 3, "text-anchor": "middle" }, g, n.l[0]); el("text", { x: x + NW / 2, y: (hasGlyph ? ty : ty - 3) + 15, "text-anchor": "middle" }, g, n.l[1]); }
      else el("text", { x: x + NW / 2, y: ty + 4, "text-anchor": "middle" }, g, n.l[0]);
      nodes.push({ g, d: n.d, r, i });
    }));
    // cumulative distance of each node centre along the rail
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const total = cum[cum.length - 1];
    const nodeAt = nodes.map((_, n) => (n < 9 ? cum[n] : cum[n + 2]));
    const dot = el("circle", { class: "dot", r: 5, cx: pts[0][0], cy: pts[0][1] }, svg);
    const cap = document.getElementById("pipe-cap"), btn = document.getElementById("pipe-toggle");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SPEED = 230, HOLD = 1.2;
    let d = 0, running = !reduce, visible = false, last = 0, hold = 0;

    function pointAt(dist) {
      let k = 1; while (k < cum.length - 1 && cum[k] < dist) k++;
      const t = (dist - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
      return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t, k];
    }
    function draw() {
      const [x, y, k] = pointAt(Math.min(d, total));
      dot.setAttribute("cx", x); dot.setAttribute("cy", y);
      const shown = pts.slice(0, k); shown.push([x, y]);
      prog.setAttribute("points", shown.map((p) => p.join(",")).join(" "));
      let act = 0; nodeAt.forEach((p, n) => { if (d >= p - 0.01) act = n; });
      nodes.forEach((n, i) => n.g.classList.toggle("on", i === act));
      gEls.forEach(({ rect, tx, g }) => {
        const base = g.r ? 9 : 0, on = act >= base + g.a && act <= base + g.b;
        rect.classList.toggle("on", on); tx.classList.toggle("on", on);
      });
      cap.textContent = String(act + 1).padStart(2, "0") + "/18  " + nodes[act].d;
    }
    function frame(now) {
      if (!running || !visible) { last = 0; return; }
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now;
      if (hold > 0) { hold -= dt; if (hold <= 0) d = 0; }
      else { d += SPEED * dt; if (d >= total) { d = total; hold = HOLD; } }
      draw(); requestAnimationFrame(frame);
    }
    const kick = () => { if (running && visible) { last = 0; requestAnimationFrame(frame); } };
    btn.addEventListener("click", () => { running = !running; btn.textContent = running ? "Pause" : "Play"; kick(); });
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }).observe(root);
    if (reduce) { btn.textContent = "Play"; d = total; }
    draw();
  })();

  // Contact: type the prompt and headline, pop in the links, print a connection log
  (function contactAnim() {
    const sec = document.getElementById("contact");
    if (!sec) return;
    const prompt = sec.querySelector("p.dim"), head = sec.querySelector("h2"), log = document.getElementById("ct-log");
    if (!prompt || !head || !log) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const full = { p: prompt.textContent, h: head.textContent, l: log.textContent.split("\n") };
    let token = 0;
    const cur = () => { const c = document.createElement("span"); c.className = "ct-cur"; return c; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function type(node, text, mine, speed) {
      node.textContent = "";
      const c = cur(); node.appendChild(c);
      for (let i = 1; i <= text.length; i++) {
        if (mine !== token) return false;
        c.before(text.slice(i - 1, i));
        await wait(speed);
      }
      c.remove();
      return true;
    }
    async function play() {
      const my = ++token;
      sec.classList.remove("go");
      prompt.textContent = ""; head.textContent = ""; log.textContent = "";
      if (!(await type(prompt, full.p, my, 45))) return;
      if (!(await type(head, full.h, my, 28))) return;
      sec.classList.add("go");
      await wait(500);
      for (let n = 0; n < full.l.length; n++) {
        if (my !== token) return;
        const line = full.l[n], last = n === full.l.length - 1;
        const row = document.createElement("div"); log.appendChild(row);
        const m = line.match(/^(.*?)(\.{3,}) ok$/);
        if (m) {
          row.textContent = m[1];
          for (let d = 0; d < m[2].length; d++) { if (my !== token) return; row.textContent += "."; await wait(60); }
          const ok = document.createElement("span"); ok.className = "ok"; ok.textContent = " ok"; row.appendChild(ok);
          await wait(120);
        } else {
          row.className = "ok";
          if (!(await type(row, line, my, 35))) return;
          if (last) row.appendChild(cur());
        }
      }
    }
    function showAll() {
      prompt.textContent = full.p; head.textContent = full.h; log.textContent = full.l.join("\n"); sec.classList.add("go");
    }
    if (reduce) { showAll(); return; }
    let shown = false;
    new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      if (e.isIntersecting && e.intersectionRatio > 0.35 && !shown) { shown = true; play(); }
      else if (!e.isIntersecting && shown) { shown = false; token++; showAll(); }
    }, { threshold: [0, 0.35] }).observe(sec);
  })();
})();
