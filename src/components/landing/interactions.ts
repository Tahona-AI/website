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
  const rail = find("#projects");
  all(".work .intro button").forEach(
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
  function reflect(button: HTMLElement, paused: boolean) {
    button.toggleAttribute("data-paused", paused);
    button.setAttribute(
      "aria-label",
      (paused ? button.dataset.play : button.dataset.pause)!,
    );
  }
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
  const phrase = find("[data-words]"),
    words = all(".word");
  let pending = false;
  function reveal() {
    pending = false;
    const { top, height } = phrase.getBoundingClientRect();
    const progress =
      (innerHeight * 0.9 - top - height / 2) / (innerHeight * 0.6);
    const lit = Math.round(progress * words.length);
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
  const path = find<SVGPathElement>("#orbit"),
    dot = find("#dot"),
    detail = find(".detail"),
    live = find(".phases");
  const phases = all(".phase"),
    nodes = all(".diagram g");
  const [prev, pause, next] = all(".detail button");
  // Where each node sits along the capsule, measured on the path itself so the
  // marker always stops on its circle.
  const total = path.getTotalLength();
  const centres = nodes.map((node) => {
    const circle = node.querySelector("circle")!;
    return [Number(circle.getAttribute("cx")), Number(circle.getAttribute("cy"))];
  });
  const stops = centres.map(() => 0),
    gaps = centres.map(() => Infinity);
  for (let length = 0; length < total; length += 0.5) {
    const point = path.getPointAtLength(length);
    centres.forEach(([x, y], i) => {
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance < gaps[i]) {
        gaps[i] = distance;
        stops[i] = length;
      }
    });
  }
  stops.push(total);
  const dwell = 7000,
    travel = 800;
  let index = 0,
    elapsed = 0,
    frame = 0,
    last = 0,
    visible = false,
    paused = false;
  function place(distance: number) {
    const point = path.getPointAtLength(distance);
    dot.setAttribute("cx", String(point.x));
    dot.setAttribute("cy", String(point.y));
  }
  function select(i: number) {
    index = (i + phases.length) % phases.length;
    elapsed = 0;
    place(stops[index]);
    phases.forEach((phase, j) => {
      phase.classList.toggle("current", j === index);
      if (j === index) phase.removeAttribute("aria-hidden");
      else phase.setAttribute("aria-hidden", "true");
      nodes[j].classList.toggle("current", j === index);
    });
    detail.style.setProperty("--progress", "1");
  }
  function advance(now: number) {
    elapsed += Math.min(now - last, 100);
    last = now;
    if (elapsed >= dwell + travel) select(index + 1);
    else if (elapsed >= dwell) {
      // Ease in and out between nodes, like anything that moves on screen.
      const t = (elapsed - dwell) / travel;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      place(stops[index] + (stops[index + 1] - stops[index]) * eased);
    }
    detail.style.setProperty(
      "--progress",
      String(Math.max(0, 1 - elapsed / dwell)),
    );
    frame = requestAnimationFrame(advance);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    reflect(pause, paused);
    // Announce phase changes only when the visitor drives them.
    live.setAttribute("aria-live", paused || reduced.matches ? "polite" : "off");
    last = performance.now();
    if (visible && !paused && !reduced.matches)
      frame = requestAnimationFrame(advance);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  observer.observe(find(".cycle"));
  // Choosing a capability stops the rotation so it stays on screen.
  function choose(i: number) {
    select(i);
    paused = true;
    schedule();
  }
  prev.onclick = () => choose(index - 1);
  next.onclick = () => choose(index + 1);
  pause.onclick = () => {
    paused = !paused;
    if (!paused) select(index);
    schedule();
  };
  all(".skill a").forEach(
    (a) => (a.onclick = () => choose(Number(a.dataset.index))),
  );
  function preference() {
    if (!reduced.matches && !connection?.saveData && !video.currentSrc) video.load();
    playback();
    select(index);
    schedule();
    reveal();
  }
  preference();
  reduced.addEventListener("change", preference, { signal });
  document.addEventListener(
    "astro:before-swap",
    () => {
      controller.abort();
      observer.disconnect();
      heroObserver.disconnect();
      cancelAnimationFrame(frame);
    },
    { once: true },
  );
}
document.addEventListener("astro:page-load", setup);
