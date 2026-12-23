import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { anchorTop, setSmoothScroll, settleAt } from "./scroll.js";

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

let media;
let disposed = false;

const refresh = () => {
  if (!disposed) ScrollTrigger.refresh();
};

// The arrow from the handwritten note to the real portrait draws itself once.
function drawArrow(scrollTrigger) {
  for (const path of document.querySelectorAll(".life-teaser-arrow path")) {
    const head = path.classList.contains("arrow-head");
    const length = path.getTotalLength();
    gsap.fromTo(
      path,
      { strokeDasharray: length, strokeDashoffset: length, opacity: 0 },
      {
        strokeDashoffset: 0,
        opacity: 1,
        duration: head ? 0.35 : 0.9,
        delay: head ? 0.85 : 0.1,
        ease: "power2.inOut",
        scrollTrigger: { ...scrollTrigger, once: true },
        clearProps: "strokeDasharray,strokeDashoffset,opacity",
      },
    );
  }
}

function initializeMotion() {
  media?.revert();
  media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const cleanups = [];
    // While the curtain covers the page, the hero waits and enters as it opens.
    const covered = document.documentElement.classList.contains("curtain-in");
    const heroIntro = gsap.timeline({ paused: covered, delay: 0.15 });
    if (covered) {
      const play = () => heroIntro.play();
      document.addEventListener("portfolio:curtain-open", play, { once: true });
      cleanups.push(() =>
        document.removeEventListener("portfolio:curtain-open", play),
      );
    }
    const heroTitle = document.querySelector("#hero-title");
    if (heroTitle) {
      // The name rises out of a line mask, one character at a time.
      SplitText.create(heroTitle, {
        type: "lines,chars",
        mask: "lines",
        linesClass: "split-line",
        onSplit: (self) =>
          heroIntro.from(
            self.chars,
            {
              yPercent: 118,
              rotate: 7,
              duration: 1.1,
              stagger: 0.035,
              ease: "expo.out",
            },
            covered ? 0.35 : 0,
          ),
      });
    }
    heroIntro.from(
      ".hero-intro > :not(h1)",
      {
        y: 24,
        opacity: 0,
        stagger: 0.08,
        duration: 0.8,
        ease: "power3.out",
        clearProps: "all",
      },
      covered ? 0.5 : 0,
    );
    heroIntro.from(
      ".avatar-float",
      {
        y: covered ? 60 : 16,
        scale: covered ? 0.94 : 1,
        opacity: 0,
        duration: covered ? 1.2 : 0.8,
        ease: "expo.out",
        clearProps: "all",
      },
      covered ? 0.25 : 0,
    );

    heroIntro.from(
      ".pixel-arch",
      {
        clipPath: "inset(100% 0 0)",
        duration: 0.85,
        ease: "steps(12)",
        clearProps: "clipPath",
      },
      covered ? 0.18 : 0,
    );
    heroIntro.from(
      ".portrait-halo i",
      {
        scale: 0,
        stagger: 0.14,
        duration: 0.48,
        ease: "back.out(1.7)",
      },
      covered ? 0.7 : 0.45,
    );
    // The page may have opened before this script arrived: the hero is already
    // being read, so it doesn't enter again.
    if (document.documentElement.classList.contains("curtain-out"))
      heroIntro.progress(1);

    const rail = document.querySelector(".timeline-rail");
    if (rail) {
      const progress = rail.querySelector(".timeline-progress");
      const milestones = document.querySelectorAll(
        ".timeline .experience, .timeline .previous-experience summary",
      );
      // The marker sizes come from CSS and only change with the layout, so they
      // are read on refresh. Each scroll frame reads every position first and
      // writes afterwards, so the browser never recalculates styles midway.
      let markers = new Map();
      const measureMarkers = () => {
        markers = new Map(
          [...milestones].map((milestone) => {
            const marker = getComputedStyle(milestone, "::before");
            return [
              milestone,
              parseFloat(marker.top) + parseFloat(marker.height) / 2,
            ];
          }),
        );
      };
      const drawTimeline = () => {
        // The line follows a fixed viewport position, including as details grow.
        if (!markers.size) measureMarkers();
        const railTop = rail.getBoundingClientRect().top;
        const position = gsap.utils.clamp(
          0,
          rail.offsetHeight,
          innerHeight * 0.58 - railTop,
        );
        const reached = [...milestones].map((milestone) => {
          if (!milestone.getClientRects().length) return false;
          const markerCenter =
            milestone.getBoundingClientRect().top -
            railTop +
            (markers.get(milestone) || 0);
          return position >= markerCenter;
        });
        gsap.set(progress, { height: position });
        milestones.forEach((milestone, i) =>
          milestone.classList.toggle("is-reached", reached[i]),
        );
      };
      ScrollTrigger.create({
        trigger: ".timeline",
        start: "top 58%",
        end: "bottom 58%",
        onUpdate: drawTimeline,
        onRefresh: () => {
          measureMarkers();
          drawTimeline();
        },
        onEnter: drawTimeline,
        onEnterBack: drawTimeline,
        onLeave: drawTimeline,
        onLeaveBack: drawTimeline,
      });
      drawTimeline();
    }

    // Entrances finish on their own and replay when the reader scrolls back up.
    const replay = "play none none reverse";
    for (const row of document.querySelectorAll(".timeline > .experience")) {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 86%",
            toggleActions: replay,
          },
        })
        .from(row.querySelector(".experience-company"), {
          x: -70,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
        })
        .from(
          row.querySelector(".experience-date"),
          {
            y: 50,
            scale: 0.8,
            opacity: 0,
            duration: 0.85,
            ease: "back.out(1.7)",
          },
          "<0.08",
        )
        .from(
          row.querySelectorAll(
            ".experience-description > p, .experience-points li",
          ),
          {
            x: 70,
            opacity: 0,
            duration: 0.75,
            stagger: 0.08,
            ease: "power3.out",
          },
          "<0.08",
        );
    }
    // On wide screens the text of "about" waits for the portrait to cross its column.
    const about = document.querySelector(".about-section");
    const enterAt = (element, start) =>
      about?.contains(element) && innerWidth >= 1000
        ? about.offsetTop * 0.52
        : start;
    for (const title of document.querySelectorAll(
      ".about-section h2, .experience-section h2, .projects-section h2, .tech-section h2, .education-section h2",
    )) {
      SplitText.create(title, {
        type: "lines",
        mask: "lines",
        linesClass: "split-line",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 112,
            duration: 1.05,
            stagger: 0.12,
            ease: "expo.out",
            scrollTrigger: {
              trigger: title,
              start: () => enterAt(title, "top 88%"),
              toggleActions: replay,
            },
          }),
      });
    }
    const contactTitle = document.querySelector("#contact-title");
    if (contactTitle) {
      const linkName = contactTitle
        .querySelector("a")
        ?.firstChild.textContent.trim();
      SplitText.create(contactTitle, {
        type: "lines,chars",
        mask: "lines",
        linesClass: "split-line",
        autoSplit: true,
        onSplit: (self) => {
          // The split leaves an empty copy of the link on the previous line and
          // hides the real one from screen readers: keep one link, with a name.
          for (const link of contactTitle.querySelectorAll("a")) {
            if (!link.textContent) {
              link.remove();
              continue;
            }
            link.setAttribute("aria-label", linkName);
            link.closest(".split-line-mask").removeAttribute("aria-hidden");
            link.closest(".split-line").removeAttribute("aria-hidden");
          }
          return gsap.from(self.chars, {
            yPercent: 120,
            duration: 1.1,
            stagger: 0.028,
            ease: "expo.out",
            scrollTrigger: {
              trigger: contactTitle,
              start: "top 90%",
              once: true,
            },
          });
        },
      });
    }
    for (const grid of document.querySelectorAll(".services-grid")) {
      gsap.from(grid.children, {
        y: 16,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: { trigger: grid, start: "top 90%", once: true },
        clearProps: "all",
      });
    }
    for (const grid of document.querySelectorAll(".tech-list")) {
      gsap.from(grid.children, {
        y: 22,
        scale: 0.82,
        opacity: 0,
        duration: 0.7,
        stagger: 0.06,
        ease: "back.out(1.8)",
        scrollTrigger: {
          trigger: grid,
          start: "top 90%",
          toggleActions: replay,
        },
      });
    }

    // Magnetic controls (x/y driven by the pointer) are revealed through their parents.
    const blockSelector = [
      ".about-copy > :not(h2)",
      ".ai-heading > :not(h2):not(.text-link)",
      ".tech-group > h3",
      ".education-heading > :not(h2)",
      ".education-cards > article",
      ".previous-experience > summary",
      ".contact-intro",
      ".contact-bottom > *",
    ].join(",");
    const blocks = gsap.utils.toArray(blockSelector);
    // Opacity alone keeps the links reachable by keyboard and screen readers.
    gsap.set(blocks, { opacity: 0, y: 64 });
    // Tab may land on a block before the scroll reveals it.
    const revealFocused = (event) => {
      const block = event.target.closest(blockSelector);
      if (block) gsap.set(block, { opacity: 1, y: 0, overwrite: true });
    };
    document.addEventListener("focusin", revealFocused);
    cleanups.push(() => document.removeEventListener("focusin", revealFocused));
    ScrollTrigger.batch(blocks, {
      start: (self) => enterAt(self.trigger, "top 92%"),
      onEnter: (batch) => {
        // A jump (menu link, "back to top") fires every block it skipped at once:
        // those already off screen appear immediately so the stagger only
        // queues what the reader can actually see.
        const onScreen = batch.filter((block) => {
          const box = block.getBoundingClientRect();
          return box.top < innerHeight && box.bottom > 0;
        });
        const skipped = batch.filter((block) => !onScreen.includes(block));
        if (skipped.length) {
          gsap.set(skipped, { opacity: 1, y: 0, overwrite: true });
        }
        if (!onScreen.length) return;
        gsap.to(onScreen, {
          opacity: 1,
          y: 0,
          duration: 0.95,
          stagger: 0.1,
          ease: "back.out(1.5)",
          overwrite: true,
        });
      },
      onLeaveBack: (batch) =>
        gsap.to(batch, {
          opacity: 0,
          y: 64,
          duration: 0.4,
          stagger: 0.04,
          ease: "power2.in",
          overwrite: true,
        }),
    });
    // Reveal the group without overriding individual slide visibility.
    gsap.from(".project-grid", {
      y: 28,
      opacity: 0,
      duration: 0.65,
      ease: "power3.out",
      scrollTrigger: { trigger: ".project-grid", start: "top 95%", once: true },
      clearProps: "opacity,transform",
    });

    // Metrics count up once; the markup always holds the real value.
    for (const counter of document.querySelectorAll("[data-count]")) {
      const target = Number(counter.dataset.count);
      if (!Number.isFinite(target)) continue;
      const state = { value: 0 };
      gsap.to(state, {
        value: target,
        duration: 1.6,
        ease: "power2.out",
        scrollTrigger: { trigger: counter, start: "top 92%", once: true },
        onUpdate: () => {
          counter.textContent = Math.round(state.value);
        },
      });
      cleanups.push(() => {
        counter.textContent = counter.dataset.count;
      });
    }

    gsap.to(".scroll-progress span", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { start: 0, end: "max", scrub: 0.2 },
    });

    // The stack band drifts on its own and speeds up with the scroll.
    const track = document.querySelector(".marquee-track");
    if (track) {
      const loop = gsap.to(track, {
        xPercent: -50,
        duration: 40,
        ease: "none",
        repeat: -1,
      });
      const skew = gsap.quickTo(track, "skewX", {
        duration: 0.5,
        ease: "power3",
      });
      let boost = 0;
      let direction = 1;
      const band = ScrollTrigger.create({
        trigger: ".stack-marquee",
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
        onUpdate: (self) => {
          boost = Math.min(Math.abs(self.getVelocity()) / 250, 7);
          direction = self.direction;
        },
      });
      if (!band.isActive) loop.pause();
      let skewed = 0;
      const drift = () => {
        // Off screen and settled, the band costs nothing: no write per frame.
        if (boost < 0.001 && !skewed) return;
        boost = boost < 0.001 ? 0 : boost * 0.93;
        loop.timeScale(1 + boost);
        skewed = -direction * Math.min(boost * 1.3, 8);
        skew(skewed);
      };
      gsap.ticker.add(drift);
      cleanups.push(() => gsap.ticker.remove(drift));
    }

    return () => cleanups.forEach((cleanup) => cleanup());
  });

  media.add(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    () => {
      const listeners = [];
      const on = (target, type, handler) => {
        target.addEventListener(type, handler);
        listeners.push(() => target.removeEventListener(type, handler));
      };

      // Controls lean toward the pointer and settle back when it leaves.
      for (const element of document.querySelectorAll(
        ".resume-link, .project-prev, .project-next, .contact-section h2 a, .contact-social a, .text-link, .copy-email",
      )) {
        const strength = element.closest("h2") ? 0.18 : 0.32;
        const x = gsap.quickTo(element, "x", { duration: 0.5, ease: "power3" });
        const y = gsap.quickTo(element, "y", { duration: 0.5, ease: "power3" });
        on(element, "pointermove", (event) => {
          const box = element.getBoundingClientRect();
          x((event.clientX - box.left - box.width / 2) * strength);
          y((event.clientY - box.top - box.height / 2) * strength);
        });
        on(element, "pointerleave", () => {
          gsap.to(element, {
            x: 0,
            y: 0,
            duration: 0.9,
            ease: "elastic.out(1, 0.45)",
            overwrite: true,
          });
        });
      }

      // Project cards: a light follows the pointer and the card tilts slightly.
      for (const card of document.querySelectorAll(".project-card")) {
        gsap.set(card, { transformPerspective: 1100 });
        const rotateX = gsap.quickTo(card, "rotationX", {
          duration: 0.6,
          ease: "power3",
        });
        const rotateY = gsap.quickTo(card, "rotationY", {
          duration: 0.6,
          ease: "power3",
        });
        on(card, "pointermove", (event) => {
          const box = card.getBoundingClientRect();
          const px = (event.clientX - box.left) / box.width;
          const py = (event.clientY - box.top) / box.height;
          card.style.setProperty("--mx", `${px * 100}%`);
          card.style.setProperty("--my", `${py * 100}%`);
          rotateX((0.5 - py) * 5);
          rotateY((px - 0.5) * 6);
        });
        on(card, "pointerleave", () => {
          rotateX(0);
          rotateY(0);
        });
      }

      // The portrait follows the pointer with a little depth.
      const hero = document.querySelector(".intro-journey");
      const portrait = document.querySelector(".avatar-float img");
      const halo = document.querySelector(".portrait-halo");
      if (hero && portrait) {
        const px = gsap.quickTo(portrait, "x", { duration: 1, ease: "power3" });
        const py = gsap.quickTo(portrait, "y", { duration: 1, ease: "power3" });
        const hx =
          halo && gsap.quickTo(halo, "x", { duration: 1.4, ease: "power3" });
        const hy =
          halo && gsap.quickTo(halo, "y", { duration: 1.4, ease: "power3" });
        on(hero, "pointermove", (event) => {
          const nx = event.clientX / innerWidth - 0.5;
          const ny = event.clientY / innerHeight - 0.5;
          px(nx * 18);
          py(ny * 12);
          hx?.(nx * -34);
          hy?.(ny * -22);
        });
      }

      // A soft ring trails the pointer and says what a click will do.
      const cursor = document.querySelector(".cursor");
      const ring = cursor?.querySelector(".cursor-ring");
      if (cursor && ring) {
        const english = document.documentElement.lang === "en";
        const label = cursor.querySelector(".cursor-label");
        const ringX = gsap.quickTo(ring, "x", {
          duration: 0.45,
          ease: "power3",
        });
        const ringY = gsap.quickTo(ring, "y", {
          duration: 0.45,
          ease: "power3",
        });
        document.documentElement.classList.add("has-cursor");
        on(window, "pointermove", (event) => {
          if (event.pointerType !== "mouse") return;
          ringX(event.clientX);
          ringY(event.clientY);
          cursor.classList.add("is-visible");
        });
        on(document.documentElement, "pointerleave", () =>
          cursor.classList.remove("is-visible"),
        );
        on(document, "pointerover", (event) => {
          const view = event.target.closest(".project-image, .life-teaser");
          const link = event.target.closest("a, button, summary, [tabindex]");
          cursor.classList.toggle("is-view", Boolean(view));
          cursor.classList.toggle("is-link", Boolean(link) && !view);
          if (view)
            label.textContent = view.classList.contains("life-teaser")
              ? english
                ? "open"
                : "abrir"
              : english
                ? "view"
                : "ver";
        });
        listeners.push(() =>
          document.documentElement.classList.remove("has-cursor"),
        );
      }

      return () => listeners.forEach((remove) => remove());
    },
  );

  media.add(
    "(min-width: 1000px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    () => {
      const lenis = new Lenis({
        duration: 0.9,
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false,
        autoToggle: true,
        prevent: (node) => Boolean(node.closest(".pswp, .life-drawer")),
      });
      setSmoothScroll(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      // Gentle snap: when the reader stops close to the start of a section,
      // the page settles with its title just under the header. Stopping
      // anywhere else (mid timeline, mid project) leaves the page alone.
      // Decided only once the smooth scroll has really come to rest.
      const SNAP_RANGE = 140;
      let readerScrolled = false;
      let settleTimer;
      // Measured at decision time: pins and late layout shifts move them.
      const snapPoints = () => [
        0,
        ...[...document.querySelectorAll("main section[id]")]
          .filter((section) => section.id !== "inicio")
          .map((section) =>
            Math.min(Math.round(anchorTop(section)), lenis.limit),
          ),
      ];
      const settle = () => {
        if (!readerScrolled || lenis.isStopped) return;
        readerScrolled = false;
        const y = lenis.scroll;
        const nearest = snapPoints().reduce(
          (best, point) =>
            Math.abs(point - y) < Math.abs(best - y) ? point : best,
          Infinity,
        );
        const distance = Math.abs(nearest - y);
        if (distance > 2 && distance <= SNAP_RANGE)
          lenis.scrollTo(nearest, {
            duration: 0.85,
            easing: (t) => 1 - Math.pow(1 - t, 4),
          });
      };
      lenis.on("virtual-scroll", () => {
        readerScrolled = true;
      });
      lenis.on("scroll", () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(settle, 160);
      });
      return () => {
        clearTimeout(settleTimer);
        gsap.ticker.remove(tick);
        lenis.destroy();
        setSmoothScroll(null);
      };
    },
  );

  media.add(
    "(min-width: 1000px) and (prefers-reduced-motion: no-preference)",
    () => {
      if (!document.querySelector(".hero-portrait")) return;
      gsap.set(".hero-portrait", { xPercent: -50, yPercent: 0, x: 0, y: 0 });
      // The portrait follows the introduction into the about section, where the
      // illustration gives way to the real photo.
      const journey = document.querySelector(".intro-journey");
      const about = document.querySelector(".about-section");
      const photo = about.querySelector(".life-teaser-photo");
      const photoCenter = () =>
        photo.offsetParent.offsetLeft +
        photo.offsetLeft +
        photo.offsetWidth / 2;
      gsap
        .timeline({
          scrollTrigger: {
            trigger: journey,
            start: "top top",
            endTrigger: about,
            end: "top top",
            scrub: 0.3,
            invalidateOnRefresh: true,
          },
        })
        .to(
          ".hero-portrait",
          {
            // It starts centred at 72% of the width (see .hero-portrait).
            x: () => photoCenter() - innerWidth * 0.72,
            y: () => -innerHeight * 0.04,
            scale: 0.66,
            rotation: 0,
            ease: "power1.inOut",
            duration: 0.8,
          },
          0,
        )
        .to(
          ".hero-intro",
          { x: -80, opacity: 0, ease: "power1.in", duration: 0.45 },
          0,
        )
        .to(".pixel-arch, .portrait-halo", { opacity: 0, duration: 0.38 }, 0)
        // The photo holds still on screen while its section finishes arriving.
        .fromTo(
          ".life-teaser",
          { y: () => -0.42 * about.offsetTop },
          { y: 0, ease: "none", duration: 0.42 },
          0.58,
        );
      // The swap runs on its own clock: tied to the scroll, a reader who stopped
      // halfway would see both faces at once. The portrait ends hidden, so it
      // never covers the photo's click.
      const swap = gsap
        .timeline({ paused: true })
        .to(".hero-portrait", { autoAlpha: 0, duration: 0.2, ease: "none" }, 0)
        .fromTo(
          ".life-teaser",
          { opacity: 0, scale: 0.84, rotation: 8 },
          {
            opacity: 1,
            scale: 1,
            rotation: 0,
            ease: "back.out(1.6)",
            duration: 0.5,
          },
          0.12,
        );
      ScrollTrigger.create({
        start: () => about.offsetTop * 0.68,
        end: "max",
        onEnter: () => swap.play(),
        onLeaveBack: () => swap.reverse(),
      });
      drawArrow({ trigger: about, start: "top 12%" });
    },
  );

  media.add(
    "(max-width: 999px) and (prefers-reduced-motion: no-preference)",
    () => {
      const scrollTrigger = { trigger: ".life-teaser", start: "top 92%" };
      drawArrow(scrollTrigger);
      gsap.from(".life-teaser-photo", {
        rotate: 14,
        scale: 0.7,
        opacity: 0,
        duration: 0.9,
        delay: 0.7,
        ease: "back.out(1.6)",
        scrollTrigger: { ...scrollTrigger, once: true },
        clearProps: "all",
      });
    },
  );

  // The notebook comes up from below and turns to face the reader while the
  // page scrolls. Projects change only with the arrows, keys or a swipe.
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const laptop = document.querySelector(".project-laptop");
    const body = laptop?.querySelector(".laptop-body");
    const lid = laptop?.querySelector(".laptop-lid");
    if (!body || !lid) return;
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: laptop,
        start: "top bottom",
        // Straight as soon as all of it is in view, so it never rests half turned.
        end: () =>
          settleAt(laptop, 0.9 - laptop.offsetHeight / 2 / innerHeight),
        scrub: 0.6,
      },
    });
    timeline
      .fromTo(
        body,
        {
          yPercent: 38,
          scale: 0.68,
          rotationX: 24,
          rotationY: -26,
          rotationZ: 5,
        },
        { yPercent: 0, scale: 1, rotationX: 0, rotationY: 0, rotationZ: 0 },
        0,
      )
      .fromTo(lid, { rotationX: 62 }, { rotationX: 0, ease: "power1.out" }, 0)
      .fromTo(
        laptop.querySelector(".laptop-shadow"),
        { opacity: 0, scaleX: 0.5 },
        { opacity: 1, scaleX: 1 },
        0,
      );
  });
}
await document.fonts?.ready;
initializeMotion();

const previousExperience = document.querySelector(".previous-experience");
previousExperience?.addEventListener("toggle", refresh);

window.addEventListener("load", refresh, { once: true });

// Lazy images and late layout shifts change the page height after start-up;
// re-measure so entrances below them still fire where the reader actually is.
let measuredHeight = document.body.offsetHeight;
let heightTimer;
const heightWatcher = new ResizeObserver(() => {
  clearTimeout(heightTimer);
  heightTimer = setTimeout(() => {
    const height = document.body.offsetHeight;
    if (Math.abs(height - measuredHeight) < 2) return;
    measuredHeight = height;
    refresh();
    measuredHeight = document.body.offsetHeight;
  }, 120);
});
heightWatcher.observe(document.body);

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    disposed = true;

    previousExperience?.removeEventListener("toggle", refresh);
    window.removeEventListener("load", refresh);
    heightWatcher.disconnect();
    media.revert();
  });
