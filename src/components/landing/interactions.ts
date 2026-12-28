function setup() {
  const page = document.querySelector<HTMLElement>(".landing");
  if (!page) return;
  const find = <T extends Element = HTMLElement>(selector: string) =>
    page.querySelector<T>(selector)!;
  const all = (selector: string) =>
    Array.from(page.querySelectorAll<HTMLElement>(selector));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const { signal } = controller;
  const burger = find(".burger"),
    links = find(".links");
  function menu(open: boolean) {
    links.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
  }
  burger.onclick = (event) => {
    const open = !links.classList.contains("open");
    menu(open);
    if (open && event.detail === 0) find(".links a").focus();
  };
  links.onclick = () => menu(false);
  // Keep native fragment links for sharing and new tabs, but scroll in place
  // on ordinary activation without creating a history entry.
  page.addEventListener(
    "click",
    (event) => {
      if (
        event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey ||
        !(event.target instanceof Element)
      ) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || link.target || link.hasAttribute("download")) return;
      const section = document.getElementById(link.hash.slice(1));
      if (!section || !page.contains(section)) return;
      event.preventDefault();
      if (!section.hasAttribute("tabindex")) {
        section.tabIndex = -1;
        section.addEventListener("blur", () => section.removeAttribute("tabindex"), {
          once: true,
        });
      }
      section.focus({ preventScroll: true });
      section.scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth" });
    },
    { signal },
  );
  document.addEventListener(
    "click",
    (event) => {
      if (event.target instanceof Node && !find(".bar").contains(event.target))
        menu(false);
    },
    { signal },
  );
  document.addEventListener(
    "keydown",
    (ev) => {
      if (ev.key === "Escape" && links.classList.contains("open")) {
        menu(false);
        burger.focus();
      }
    },
    { signal },
  );
  const dialog = document.querySelector<HTMLDialogElement>("#contact-form")!;
  all("[aria-haspopup=dialog]:not([aria-controls])").forEach(
    (b) => (b.onclick = () => dialog.showModal()),
  );
  const rail = find("#rail");
  all(".arrows button").forEach(
    (b, i) =>
      (b.onclick = () => {
        const distance =
          rail.children[1].getBoundingClientRect().left -
          rail.children[0].getBoundingClientRect().left;
        const max = rail.scrollWidth - rail.clientWidth;
        const left = i
          ? rail.scrollLeft >= max - 2
            ? 0
            : rail.scrollLeft + distance
          : rail.scrollLeft < 2
            ? max
            : rail.scrollLeft - distance;
        rail.scrollTo({
          left,
          behavior: reduced.matches ? "instant" : "smooth",
        });
      }),
  );
  const video = find<HTMLVideoElement>("video");
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean };
  }).connection;
  let heroVisible = false;
  function playback() {
    const allowMotion = !reduced.matches && !connection?.saveData;
    video.autoplay = allowMotion;
    if (!heroVisible || document.hidden || !allowMotion) {
      video.pause();
      return;
    }
    // Keep the poster visible if the browser blocks automatic playback.
    if (video.paused) void video.play().catch(() => {});
  }
  video.onplaying = () => video.setAttribute("data-playing", "");
  const heroObserver = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    playback();
  });
  heroObserver.observe(video);
  document.addEventListener("visibilitychange", playback, { signal });
  const phrase = find(".phrase"),
    words = all(".word");
  let pending = false,
    lit = 0;
  function reveal() {
    pending = false;
    const { top, height } = phrase.getBoundingClientRect();
    // From the moment the sentence rises until it sits in the middle. Words
    // that light up stay lit when the reader scrolls back.
    const progress = (innerHeight * 0.95 - top - height / 2) / (innerHeight * 0.45);
    lit = Math.max(lit, Math.round(progress * words.length));
    words.forEach((word, i) =>
      word.classList.toggle("dim", !reduced.matches && i >= lit),
    );
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(reveal);
      }
    },
    { passive: true, signal },
  );
  window.addEventListener("resize", reveal, { signal });
  const system = find(".sistema");
  system.toggleAttribute("data-wait", true);
  const systemObserver = new IntersectionObserver(
    ([entry]) => system.toggleAttribute("data-wait", !entry.isIntersecting),
    { threshold: 0.25 },
  );
  systemObserver.observe(find(".escena"));
  // The two panels take turns every five seconds; the pointer
  // decides while it rests on one of them.
  const panels = all(".paso");
  let turn = 0,
    timer = 0,
    panelsVisible = false;
  function widen(i: number) {
    turn = i;
    panels.forEach((panel, j) => panel.classList.toggle("wide", j === i));
  }
  function rotate(on: boolean) {
    clearInterval(timer);
    if (on && panelsVisible && !reduced.matches)
      timer = window.setInterval(() => widen((turn + 1) % panels.length), 5000);
  }
  panels.forEach((panel, i) => {
    panel.onpointerenter = (event) => {
      if (event.pointerType !== "mouse") return;
      rotate(false);
      widen(i);
    };
    panel.onpointerleave = () => rotate(true);
  });
  const panelObserver = new IntersectionObserver(([entry]) => {
    panelsVisible = entry.isIntersecting;
    rotate(true);
  });
  panelObserver.observe(find(".paneles"));
  widen(0);
  function preference() {
    if (!reduced.matches && !connection?.saveData && !video.currentSrc) video.load();
    playback();
    rotate(true);
    reveal();
  }
  preference();
  reduced.addEventListener("change", preference, { signal });
  document.addEventListener(
    "astro:before-swap",
    () => {
      controller.abort();
      systemObserver.disconnect();
      panelObserver.disconnect();
      heroObserver.disconnect();
      clearInterval(timer);
    },
    { once: true },
  );
}
document.addEventListener("astro:page-load", setup);
