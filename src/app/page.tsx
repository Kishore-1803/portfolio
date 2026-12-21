"use client";

import { useEffect, useRef, useLayoutEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import Lenis from "@studio-freight/lenis";
import { FiSun, FiMoon, FiGithub, FiExternalLink } from "react-icons/fi";
import {
  aiProjects,
  systemsProjects,
  allProjects,
  mobileCardGradients,
  mobileCardAccents,
  lightBookColors,
  darkBookColors,
  experience,
  achievements,
} from "../data/portfolioData";
import HeroSceneWrapper from "../components/three/HeroSceneWrapper";
import { checkWebGLAvailable, isLowEndDevice } from "../hooks/useReducedMotion";
import styles from "./styles/Home.module.css";

const FeaturedWork = dynamic(() => import("../components/sections/FeaturedWork"));
const SkillsParallax = dynamic(() => import("../components/sections/SkillsParallax"));
const ExperienceTimeline = dynamic(() => import("../components/sections/ExperienceTimeline"));
const AILabView = dynamic(() => import("../components/lab/AILabView"), { ssr: false });

export default function Home() {
  const [theme, setTheme] = useState("dark");
  const [openBook, setOpenBook] = useState<number | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [mobileCardIndex, setMobileCardIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<'left' | 'right' | null>(null);
  const [tappedAchieve, setTappedAchieve] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"lab" | "classic">("classic");
  const [labSupported, setLabSupported] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const preloaderRef = useRef<HTMLDivElement>(null);
  const heroOrbitRef = useRef<HTMLDivElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorOutlineRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLHeadingElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);
  const bookshelfRef = useRef<HTMLDivElement>(null);
  const wipeLineRef = useRef<HTMLDivElement>(null);
  const qrCardRef = useRef<HTMLDivElement>(null);
  const qrCodeRef = useRef<HTMLDivElement>(null);
  const scanLineRef = useRef<HTMLDivElement>(null);
  const nameRevealRef = useRef<HTMLDivElement>(null);
  const preloaderTlRef = useRef<gsap.core.Timeline | null>(null);
  const lastFocusedBookRef = useRef<HTMLElement | null>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  // --- Mouse tilt handler ---
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const book = e.currentTarget;
    const rect = book.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = -(y - centerY) / 12;
    const rotateY = (x - centerX) / 10;
    book.style.transform = `translateY(-8px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  }, []);

  const resetTilt = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = `rotateX(0deg) rotateY(0deg)`;
  }, []);

  // --- Toggle book open/close ---
  const openBookModal = useCallback((idx: number, triggerEl?: HTMLElement | null) => {
    lastFocusedBookRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
    setOpenBook(idx);
    setIsClosing(false);
  }, []);

  const closeBookModal = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsClosing(true);
    setTimeout(() => {
      setOpenBook(null);
      setIsClosing(false);
      requestAnimationFrame(() => {
        lastFocusedBookRef.current?.focus();
      });
    }, 600); // 600ms match cover flip animation duration
  }, []);

  const skipPreloader = useCallback(() => {
    try {
      sessionStorage.setItem('portfolio_intro_seen', '1');
    } catch {
      // Ignore storage access errors
    }
    const tl = preloaderTlRef.current;
    if (tl) {
      tl.seek('heroEntrance');
      tl.play();
    } else if (preloaderRef.current) {
      preloaderRef.current.style.display = 'none';
    }
  }, []);

  // --- Smooth scroll with screen wipe line ---
  const handleNavClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (!target) return;

    const wipeLine = wipeLineRef.current;
    const offset = target.getBoundingClientRect().top + window.scrollY - 80;
    const scrollingDown = offset > window.scrollY;

    // Wipe line animation: sweeps across viewport during scroll
    if (wipeLine) {
      const startY = scrollingDown ? '-2px' : 'calc(100vh + 2px)';
      const endY = scrollingDown ? 'calc(100vh + 2px)' : '-2px';

      gsap.set(wipeLine, { top: startY, opacity: 1, scaleX: 0 });
      gsap.timeline()
        .to(wipeLine, {
          scaleX: 1,
          duration: 0.15,
          ease: 'power2.out',
        })
        .to(wipeLine, {
          top: endY,
          duration: 1.0,
          ease: 'power3.inOut',
        }, 0.05)
        .to(wipeLine, {
          opacity: 0,
          scaleX: 0,
          duration: 0.3,
          ease: 'power2.in',
        }, '-=0.3');
    }

    // Smooth scroll
    gsap.to(window, {
      scrollTo: { y: offset, autoKill: false },
      duration: 1.2,
      ease: "power3.inOut",
    });
  }, []);

  const bookColors = theme === "light" ? lightBookColors : darkBookColors;

  // Default to Isometric 3D AI Lab on capable desktop browsers; Classic on mobile/weak/reduced-motion
  useLayoutEffect(() => {
    const mobile = window.innerWidth <= 768;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const supported = !mobile && !reduced && !isLowEndDevice() && checkWebGLAvailable();
    setLabSupported(supported);
    if (supported) {
      setViewMode("lab");
      setTheme("light");
    }
  }, []);

  // THEME EFFECT
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // MODAL ESCAPE & FOCUS MANAGEMENT
  useEffect(() => {
    if (openBook === null) return;
    modalCloseBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeBookModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openBook, closeBookModal]);

  useLayoutEffect(() => {
    if (viewMode !== "classic") return;
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
    const isMobileViewport = window.innerWidth <= 768;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lenis: Lenis | null = null;
    let updateLenis: ((time: number) => void) | null = null;
    if (!isMobileViewport && !prefersReduced) {
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
      });

      // Single rAF loop: GSAP ticker drives Lenis and ScrollTrigger together
      lenis.on('scroll', ScrollTrigger.update);
      updateLenis = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(updateLenis);
      gsap.ticker.lagSmoothing(0);
    }

    let belowFoldInited = false;
    let belowFoldCtx: gsap.Context | null = null;
    let removeTriggerListeners: (() => void) | undefined;

    const ctx = gsap.context(() => {
      let introSeen = false;
      try {
        introSeen = sessionStorage.getItem('portfolio_intro_seen') === '1';
      } catch {
        // Ignore storage access errors
      }

      if (!introSeen && preloaderRef.current) {
        gsap.set(preloaderRef.current, { display: "flex" });
      }

      // --- Preloader: QR Business Card Intro ---
      const qrCard = qrCardRef.current;
      const qrCode = qrCodeRef.current;
      const scanLine = scanLineRef.current;
      const nameReveal = nameRevealRef.current;
      const qrRings = gsap.utils.toArray(`.${styles.qrRing}`);
      const nameLetters = gsap.utils.toArray(`.${styles.nameLetter}`);

      // Initial states
      gsap.set(qrCard, { opacity: 0, scale: 0.7, rotateX: 15, rotateY: -5 });
      gsap.set(scanLine, { top: '0%', opacity: 0 });
      gsap.set(qrCode, { xPercent: -50, yPercent: -50, transformPerspective: 1200 });
      gsap.set(nameReveal, { opacity: 0 });
      gsap.set(nameLetters, { opacity: 0, y: 30, scale: 0.5 });
      gsap.set(qrRings, { opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          try {
            sessionStorage.setItem('portfolio_intro_seen', '1');
          } catch {
            // Ignore storage access errors
          }
        },
      });
      preloaderTlRef.current = tl;

      // Step 1: Card materializes — slides in with 3D rotation (max ~2s total preloader)
      tl.to(qrCard, {
        opacity: 1,
        scale: 1,
        rotateX: 0,
        rotateY: 0,
        duration: 0.35,
        ease: "power3.out",
      }, 0)

      // Step 2: QR code concentric rings populate in a wave pattern
      .to(qrRings, {
        opacity: 1,
        duration: 0.08,
        stagger: 0.025,
        ease: "none",
      }, 0.1)

      // Step 3: Scan line sweeps down the QR code
      .to(scanLine, {
        opacity: 1,
        duration: 0.08,
        ease: "power2.out",
      }, 0.25)
      .to(scanLine, {
        top: '100%',
        duration: 0.35,
        ease: "power2.inOut",
      })
      .to(scanLine, {
        opacity: 0,
        duration: 0.1,
      })

      // Step 4: Card & QR edges glow on "scan complete"
      .to(qrCard, {
        boxShadow: '0 0 40px rgba(0, 243, 255, 0.5), 0 0 80px rgba(0, 243, 255, 0.2), inset 0 0 30px rgba(0, 243, 255, 0.05)',
        borderColor: 'rgba(0, 243, 255, 0.6)',
        duration: 0.15,
        ease: "power2.out",
      }, 0.55)
      .to(qrCode, {
        boxShadow: '0 0 30px rgba(0, 243, 255, 0.4), 0 0 60px rgba(0, 243, 255, 0.15)',
        borderColor: 'rgba(0, 243, 255, 0.5)',
        duration: 0.15,
        ease: "power2.out",
      }, "<")

      // Step 5: Card fades out and QR zooms in
      .to(qrCard, {
        opacity: 0,
        scale: 0.85,
        duration: 0.25,
        ease: "power2.in",
      }, 0.72)
      .to(qrCode, {
        scale: 15,
        z: 800,
        rotateX: -5,
        opacity: 0,
        duration: 0.45,
        ease: "power2.in",
      }, 0.75)

      // Step 6: Name reveal
      .to(nameReveal, {
        opacity: 1,
        duration: 0.01,
      }, 1.05)
      .to(nameLetters, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.25,
        stagger: {
          each: 0.018,
          from: "center",
        },
        ease: "back.out(1.7)",
      }, 1.06)
      .to(nameReveal, {
        textShadow: '0 0 30px rgba(0, 243, 255, 0.6), 0 0 60px rgba(0, 243, 255, 0.3)',
        duration: 0.18,
        ease: "power2.out",
      }, 1.32)
      .to(nameReveal, {
        scale: 2.5,
        opacity: 0,
        ...(isMobileViewport ? {} : { filter: 'blur(16px)' }),
        duration: 0.32,
        ease: "power3.in",
      }, 1.55)

      // Step 7: Hide preloader overlay & mark session seen
      .set(preloaderRef.current, { display: "none" }, 1.87)
      .addLabel('heroEntrance', 1.87)

      // ── Step 10: Grand Hero Entrance ──
      // Nav slides down
      .from(`.${styles.navContainer}`, {
        y: -40,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
      }, "-=0.5")

      // "I'M KISHORE BALAJI" intro text rises up
      .from(`.${styles.heroIntro}`, {
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
      }, "-=0.6")

      // "PRODUCTION AI & WEB SYSTEMS." wrapper — skip blur filter on mobile
      .from(`.${styles.heroTextWrapper}`, {
        scale: 0.3,
        opacity: 0,
        y: 60,
        ...(isMobileViewport ? {} : { filter: 'blur(20px)', clearProps: "filter" }),
        duration: 1.4,
        ease: "expo.out",
      }, "-=0.5")

      // Corner marks expand outward from center
      .from(`.${styles.cornerMark}`, {
        scale: 0,
        opacity: 0,
        duration: 0.8,
        ease: "back.out(2)",
        stagger: 0.08,
      }, "-=1.0")

      // Orbit ring spins in
      .from(heroOrbitRef.current, {
        scale: 0,
        opacity: 0,
        rotation: -180,
        duration: 1.4,
        ease: "power3.out",
      }, "-=1.2")

      // Scroll indicator bounces in
      .from(`.${styles.scrollIndicator}`, {
        y: 20,
        opacity: 0,
        duration: 0.8,
        ease: "back.out(1.7)",
      }, "-=0.6");

      if (introSeen) {
        tl.seek('heroEntrance');
        tl.play();
      }

      // ── Scroll-based parallax (desktop only; skip scrub parallax on mobile) ──
      if (!isMobileViewport) {
        gsap.to(heroTextRef.current, {
          scrollTrigger: { trigger: document.body, start: "top top", end: "100vh top", scrub: 1 },
          y: -150, opacity: 0, scale: 1.1
        });
      }

      // Lazily register below-the-fold ScrollTriggers on first scroll/pointerdown
      const initBelowFoldTriggers = () => {
        if (belowFoldInited || prefersReduced) return;
        belowFoldInited = true;
        removeTriggerListeners?.();

        // Batch DOM queries before GSAP writes to avoid layout thrash
        const revealEls = !isMobileViewport ? gsap.utils.toArray<HTMLElement>(`.${styles.revealText}`) : [];
        const bioEl = document.querySelector<HTMLElement>(`.${styles.bioText}`);
        const statsGridEl = document.querySelector<HTMLElement>(`.${styles.statsGrid}`);
        const statEls = gsap.utils.toArray<HTMLElement>(`.${styles.statItem}`);
        const shelfEls = gsap.utils.toArray<HTMLElement>(`.${styles.shelf}`);
        const bookEls = gsap.utils.toArray<HTMLElement>(`.${styles.bookContainer}`).map((el) => ({
          el,
          shelf: el.closest(`.${styles.shelf}`),
        }));

        belowFoldCtx = gsap.context(() => {
          revealEls.forEach((el) => {
            gsap.from(el, {
              scrollTrigger: { trigger: el, start: "top 85%", end: "top 60%", scrub: true },
              opacity: 0.1, y: 20
            });
          });

          if (bioEl) {
            gsap.from(bioEl, {
              scrollTrigger: { trigger: bioEl, start: "top 85%" },
              y: 40, opacity: 0, duration: 0.8, ease: "power3.out"
            });
          }

          if (statsGridEl) {
            statEls.forEach((el, i) => {
              gsap.from(el, {
                scrollTrigger: { trigger: statsGridEl, start: "top 85%" },
                y: 30, opacity: 0, duration: 0.6, delay: i * 0.08, ease: "back.out(1.7)"
              });
            });
          }

          bookEls.forEach(({ el, shelf }, i) => {
            gsap.from(el, {
              scrollTrigger: { trigger: shelf, start: "top 85%" },
              y: 45, opacity: 0, duration: 0.6, delay: (i % 7) * 0.06, ease: "back.out(1.2)"
            });
          });

          shelfEls.forEach((el) => {
            gsap.from(el, {
              scrollTrigger: { trigger: el, start: "top 90%" },
              opacity: 0, y: 30, duration: 0.7, ease: "power3.out"
            });
          });
        }, containerRef);

        ScrollTrigger.refresh();
      };

      if (!prefersReduced) {
        const onInteract = () => initBelowFoldTriggers();
        window.addEventListener("scroll", onInteract, { passive: true, once: true });
        window.addEventListener("pointerdown", onInteract, { passive: true, once: true });
        window.addEventListener("touchstart", onInteract, { passive: true, once: true });
        removeTriggerListeners = () => {
          window.removeEventListener("scroll", onInteract);
          window.removeEventListener("pointerdown", onInteract);
          window.removeEventListener("touchstart", onInteract);
        };
      }

    }, containerRef);

    const moveCursor = (e: MouseEvent) => {
      gsap.to(cursorDotRef.current, { x: e.clientX, y: e.clientY, duration: 0 });
    };
    window.addEventListener("mousemove", moveCursor);

    const onHover = () => document.body.classList.add("hovering");
    const onLeave = () => document.body.classList.remove("hovering");
    const links = document.querySelectorAll("a, button, .projectLink");
    links.forEach(link => {
      link.addEventListener("mouseenter", onHover);
      link.addEventListener("mouseleave", onLeave);
    });

    return () => {
      if (updateLenis) gsap.ticker.remove(updateLenis);
      lenis?.destroy();
      removeTriggerListeners?.();
      belowFoldCtx?.revert();
      ctx.revert();
      window.removeEventListener("mousemove", moveCursor);
      links.forEach(link => {
        link.removeEventListener("mouseenter", onHover);
        link.removeEventListener("mouseleave", onLeave);
      });
    };
  }, [viewMode]);

  // Render a single book on the shelf
  const renderBook = (proj: typeof aiProjects[0], globalIdx: number) => {
    return (
      <div
        key={globalIdx}
        className={styles.bookContainer}
        style={{ '--book-color': bookColors[globalIdx % bookColors.length] } as React.CSSProperties}
      >
        {/* The 3D shelf book */}
        <div
          className={styles.book}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          onClick={(e) => openBookModal(globalIdx, e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openBookModal(globalIdx, e.currentTarget);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={`Open ${proj.title}`}
        >
          {/* Tooltip on hover */}
          <div className={styles.bookTooltip}>
            <div className={styles.tooltipTitle}>{proj.title}</div>
            <div className={styles.tooltipDesc}>{proj.category}</div>
            <div className={styles.tooltipTech}>
              {proj.tech.slice(0, 3).map((t, ti) => (
                <span key={ti} className={styles.tooltipTechItem}>{t}</span>
              ))}
            </div>
          </div>

          <div className={styles.bookSpine}>
            <span className={styles.bookSpineTitle}>{proj.title}</span>
            <span className={styles.bookSpineCategory}>{proj.category}</span>
          </div>
          <div className={styles.bookFront}></div>
        </div>
      </div>
    );
  };

  // Render shelf
  const renderShelf = (projects: typeof aiProjects, label: string, startIndex: number) => (
    <div className={styles.shelf}>
      <div className={styles.shelfLabel}>{label}</div>
      <div className={styles.shelfBooks}>
        {projects.map((proj, i) => renderBook(proj, startIndex + i))}
      </div>
      <div className={styles.shelfBoard}></div>
    </div>
  );

  // Active project for modal
  const combinedProjects = [...aiProjects, ...systemsProjects];
  const activeProject = openBook !== null ? combinedProjects[openBook] : null;

  const switchToClassic = useCallback((targetSection?: string) => {
    setViewMode("classic");
    setTheme("dark");
    if (targetSection) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(targetSection);
          if (el) {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }, 80);
      });
    }
  }, []);

  if (viewMode === "lab") {
    return (
      <AILabView
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        onSwitchToClassic={switchToClassic}
      />
    );
  }

  return (
    <div ref={containerRef} className={styles.main}>
      {/* Preloader — QR Business Card Intro */}
      <div ref={preloaderRef} className={styles.preloader}>
        {/* The Business Card (text + border only, no QR inside) */}
        <div ref={qrCardRef} className={styles.qrCard}>
          {/* Card top: Name */}
          <div className={styles.qrCardName}>KISHORE BALAJI</div>

          {/* Spacer where QR sits visually */}
          <div className={styles.qrPlaceholder}></div>

          {/* Card bottom tagline */}
          <div className={styles.qrCardTagline}>PORTFOLIO</div>
        </div>

        {/* QR Code — positioned as sibling, overlapping the card center */}
        <div ref={qrCodeRef} className={styles.qrCodeWrapper}>
          {/* Scan line overlay */}
          <div ref={scanLineRef} className={styles.qrScanLine}></div>

          {/* QR code pattern — single SVG grouped into 6 concentric rings */}
          <svg viewBox="0 0 25 25" className={styles.qrGridSvg} aria-hidden="true">
            {(() => {
              const size = 25;
              const grid: boolean[][] = Array.from({ length: size }, () =>
                Array.from({ length: size }, () => false)
              );

              const fillFinder = (r: number, c: number) => {
                for (let i = 0; i < 7; i++) {
                  for (let j = 0; j < 7; j++) {
                    if (i === 0 || i === 6 || j === 0 || j === 6) grid[r + i][c + j] = true;
                    else if (i >= 2 && i <= 4 && j >= 2 && j <= 4) grid[r + i][c + j] = true;
                  }
                }
              };

              fillFinder(0, 0);
              fillFinder(0, size - 7);
              fillFinder(size - 7, 0);

              for (let i = 8; i < size - 8; i++) {
                grid[6][i] = i % 2 === 0;
                grid[i][6] = i % 2 === 0;
              }

              const isFinderArea = (r: number, c: number) =>
                (r < 9 && c < 9) || (r < 9 && c >= size - 8) || (r >= size - 8 && c < 9);

              let seed = 42;
              const rand = () => { seed = (seed * 16807 + 0) % 2147483647; return seed / 2147483647; };

              for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                  if (!isFinderArea(r, c) && !(r === 6 || c === 6)) {
                    grid[r][c] = rand() > 0.5;
                  }
                }
              }

              const ar = size - 9; const ac = size - 9;
              for (let i = -2; i <= 2; i++) {
                for (let j = -2; j <= 2; j++) {
                  const rr = ar + i; const cc = ac + j;
                  if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
                    grid[rr][cc] = Math.abs(i) === 2 || Math.abs(j) === 2 || (i === 0 && j === 0);
                  }
                }
              }

              const rings: string[] = ["", "", "", "", "", ""];
              const center = 12;
              for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                  if (!grid[r][c]) continue;
                  const dist = Math.max(Math.abs(r - center), Math.abs(c - center));
                  const ringIdx = Math.min(5, Math.floor(dist / 2.2));
                  rings[ringIdx] += `M${c + 0.08} ${r + 0.08}h0.84v0.84h-0.84z`;
                }
              }

              return rings.map((d, idx) => (
                <g key={idx} className={styles.qrRing}>
                  {d && <path d={d} fill="#c8aa64" />}
                </g>
              ));
            })()}
          </svg>
        </div>

        {/* Name reveal — appears after QR zoom */}
        <div ref={nameRevealRef} className={styles.nameRevealContainer}>
          {'KISHORE BALAJI'.split('').map((letter, i) => (
            <span
              key={i}
              className={styles.nameLetter}
              style={letter === ' ' ? { width: '0.3em' } : {}}
            >
              {letter === ' ' ? '\u00A0' : letter}
            </span>
          ))}
        </div>

        <button
          type="button"
          className={styles.skipPreloaderBtn}
          onClick={skipPreloader}
          aria-label="Skip intro animation"
        >
          Skip →
        </button>
      </div>

      <div className={styles.bgGlow}></div>
      <div className={styles.bgGrain}></div>
      <div ref={wipeLineRef} className={styles.navWipeLine}></div>
      <div ref={cursorDotRef} className="cursor-dot"></div>
      <div ref={cursorOutlineRef} className="cursor-outline"></div>

      <nav className={styles.navContainer}>
        <div className={styles.navLogo}>
          <h2 className={styles.headerName}>KISHORE</h2>
          <span className={styles.headerRole}>AI & FULL-STACK</span>
        </div>

        {/* Desktop nav links */}
        <div className={styles.navLinks}>
          <a href="#" className={styles.navLink} onClick={(e) => { e.preventDefault(); gsap.to(window, { scrollTo: { y: 0, autoKill: false }, duration: 1.2, ease: 'power3.inOut' }); const wl = wipeLineRef.current; if (wl) { gsap.set(wl, { top: '-2px', opacity: 1, scaleX: 0 }); gsap.timeline().to(wl,{ scaleX:1,duration:0.15,ease:'power2.out'}).to(wl,{ top:'calc(100vh + 2px)',duration:1,ease:'power3.inOut' },0.05).to(wl,{ opacity:0, scaleX:0, duration:0.3,ease:'power2.in'},'-=0.3'); } }}>Home</a>
          <a href="#about" className={styles.navLink} onClick={(e) => handleNavClick(e, 'about')}>About</a>
          <a href="#skills" className={styles.navLink} onClick={(e) => handleNavClick(e, 'skills')}>Stack</a>
          <a href="#experience" className={styles.navLink} onClick={(e) => handleNavClick(e, 'experience')}>Exp</a>
          <a href="#work" className={styles.navLink} onClick={(e) => handleNavClick(e, 'work')}>Work</a>
          <a href="#contact" className={styles.navLink} onClick={(e) => handleNavClick(e, 'contact')}>Contact</a>
          <a href="/Resume.pdf" target="_blank" className={styles.navLink}>Resume</a>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={() => setTheme(prev => prev === "dark" ? "light" : "dark")}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            aria-pressed={theme === "light"}
          >
            <div className={styles.toggleKnob} style={{ transform: `translateX(${theme === 'dark' ? 0 : 30}px)` }}>
              {theme === "dark" ? <FiMoon className={styles.toggleIcon} /> : <FiSun className={styles.toggleIcon} />}
            </div>
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          className={`${styles.hamburger} ${mobileMenuOpen ? styles.hamburgerOpen : ''}`}
          onClick={() => setMobileMenuOpen(prev => !prev)}
          aria-label="Toggle menu"
        >
          <span /><span /><span />
        </button>
      </nav>

      {/* Mobile fullscreen overlay menu */}
      <div className={`${styles.mobileOverlay} ${mobileMenuOpen ? styles.mobileOverlayOpen : ''}`}>
        <div className={styles.overlayContent}>
          {['Home', 'About', 'Stack', 'Exp', 'Work', 'Contact', 'Resume'].map((item, i) => {
            const isHome = item === 'Home';
            const href = item === 'Resume' ? '/Resume.pdf' : isHome ? '#' : `#${item === 'Stack' ? 'skills' : item === 'Exp' ? 'experience' : item.toLowerCase()}`;
            const isExternal = item === 'Resume';
            return (
              <a
                key={item}
                href={href}
                target={isExternal ? '_blank' : undefined}
                className={styles.overlayLink}
                style={{ animationDelay: `${i * 0.08}s` }}
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  if (isHome) {
                    e.preventDefault();
                    gsap.to(window, { scrollTo: { y: 0, autoKill: false }, duration: 1.2, ease: 'power3.inOut' });
                  } else if (!isExternal) {
                    const targetId = item === 'Stack' ? 'skills' : item === 'Exp' ? 'experience' : item.toLowerCase();
                    handleNavClick(e as any, targetId);
                  }
                }}
              >
                <span className={styles.overlayLinkIndex}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.overlayLinkText}>{item}</span>
              </a>
            );
          })}
          <div className={styles.overlayTheme}>
            <button
              type="button"
              className={styles.themeToggle}
              onClick={() => setTheme(prev => prev === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              aria-pressed={theme === "light"}
            >
              <div className={styles.toggleKnob} style={{ transform: `translateX(${theme === 'dark' ? 0 : 30}px)` }}>
                {theme === "dark" ? <FiMoon className={styles.toggleIcon} /> : <FiSun className={styles.toggleIcon} />}
              </div>
            </button>
          </div>
        </div>
      </div>

      <header className={styles.heroSection}>
        <HeroSceneWrapper theme={theme} />
        <div className={styles.heroContent}>
          <p className={styles.heroIntro}>KISHORE BALAJI • AI &amp; FULL-STACK ENGINEER</p>
          <div className={styles.heroTextWrapper}>
            {/* Orbit ring behind the text */}
            <div ref={heroOrbitRef} className={styles.heroOrbit}>
              <div className={styles.orbitDot} style={{ '--orbit-angle': '0deg' } as React.CSSProperties}></div>
              <div className={styles.orbitDot} style={{ '--orbit-angle': '90deg' } as React.CSSProperties}></div>
              <div className={styles.orbitDot} style={{ '--orbit-angle': '180deg' } as React.CSSProperties}></div>
              <div className={styles.orbitDot} style={{ '--orbit-angle': '270deg' } as React.CSSProperties}></div>
            </div>
            {/* Decorative corner marks */}
            <div className={`${styles.cornerMark} ${styles.cornerTL}`}></div>
            <div className={`${styles.cornerMark} ${styles.cornerTR}`}></div>
            <div className={`${styles.cornerMark} ${styles.cornerBL}`}></div>
            <div className={`${styles.cornerMark} ${styles.cornerBR}`}></div>
            <h1 ref={heroTextRef} className={styles.hugeText}>
              PRODUCTION AI<br />&amp; WEB SYSTEMS.
            </h1>
          </div>
          <p className={styles.heroSub}>
            Architecting hybrid LLM gateways, event-driven Kafka pipelines, and high-throughput Next.js / FastAPI products.
          </p>
          <div className={styles.heroCtas}>
            <a
              href="#work"
              className={styles.primaryCta}
              onClick={(e) => handleNavClick(e, 'work')}
            >
              Explore Projects →
            </a>
            <a
              href="/Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.secondaryCta}
            >
              View Resume ↗
            </a>
          </div>
          <div className={styles.scrollIndicator}>SCROLL TO EXPLORE</div>
        </div>
      </header>

      <section id="about" className={styles.aboutSection}>
        <div className={styles.aboutLeft}>
          <div className={styles.bigStatement}>
            <p className={styles.revealText}>I BUILD SYSTEMS THAT THINK.</p>
            <p className={styles.revealText}>TURNING BLANK EDITORS INTO</p>
            <p className={styles.revealText}>INTELLIGENT ECOSYSTEMS.</p>
          </div>
          <p className={styles.bioText}>
            I am a B.Tech AI student at Amrita Vishwa Vidyapeetham, architecting the future of synthetic intelligence.
            Specializing in Generative AI, Computer Vision, and high-performance Web Systems, I bridge the gap between
            raw correlation and true causation.
          </p>
        </div>
        <div className={styles.statsGrid}>
          <div className={styles.statItem}><span className={styles.statNum}>4th</span><span className={styles.statLabel}>Year Student</span></div>
          <div className={styles.statItem}><span className={styles.statNum}>{allProjects.length}</span><span className={styles.statLabel}>Projects</span></div>
          <div className={styles.statItem}><span className={styles.statNum}>{experience.length}</span><span className={styles.statLabel}>Internships</span></div>
          <div className={styles.statItem}><span className={styles.statNum}>8.31</span><span className={styles.statLabel}>CGPA</span></div>
        </div>
      </section>

      <SkillsParallax />

      <ExperienceTimeline />

      {/* FEATURED WORK */}
      <FeaturedWork />

      {/* PROJECTS */}
      <section id="work" className={styles.bookshelfSection} ref={bookshelfRef}>
        <div className={styles.sectionHeader}>
          <span>PROJECTS</span>
          <span>(2023 — Present)</span>
        </div>

        <div className={styles.desktopProjects}>
          <div className={styles.exploreHint}>
            <span>Click any book to explore</span>
            <span className={styles.exploreArrow}>→</span>
          </div>

          <div className={styles.bookshelfWrapper}>
            {renderShelf(aiProjects, "AI / ML PROJECTS", 0)}
            {renderShelf(systemsProjects, "SYSTEMS / WEB / TOOLS", aiProjects.length)}
          </div>
        </div>

        <div className={styles.mobileProjects}>
          {/* Swipe hint */}
          <div className={styles.carouselHint}>
            <span>← SWIPE TO EXPLORE →</span>
          </div>

          {/* 3D Stacked Card Carousel */}
          <div
            className={styles.carouselViewport}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
              touchStartY.current = e.touches[0].clientY;
            }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touchStartX.current;
              const dy = e.changedTouches[0].clientY - touchStartY.current;
              if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
                if (dx < 0 && mobileCardIndex < allProjects.length - 1) {
                  setSwipeDir('left');
                  setTimeout(() => { setMobileCardIndex(prev => prev + 1); setSwipeDir(null); }, 50);
                } else if (dx > 0 && mobileCardIndex > 0) {
                  setSwipeDir('right');
                  setTimeout(() => { setMobileCardIndex(prev => prev - 1); setSwipeDir(null); }, 50);
                }
              }
            }}
          >
            <div className={styles.carouselStack}>
              {allProjects.map((proj, idx) => {
                const offset = idx - mobileCardIndex;
                if (offset < -1 || offset > 3) return null;
                const isActive = offset === 0;
                const gradient = mobileCardGradients[idx % mobileCardGradients.length];
                const accent = mobileCardAccents[idx % mobileCardAccents.length];
                return (
                  <div
                    key={idx}
                    className={`${styles.carouselCard} ${isActive ? styles.carouselCardActive : ''} ${offset < 0 ? styles.carouselCardExiting : ''}`}
                    style={{
                      '--card-offset': offset,
                      '--card-accent': accent,
                      zIndex: allProjects.length - offset,
                      background: `linear-gradient(145deg, ${gradient[0]}, ${gradient[1]})`,
                      transform: offset < 0
                        ? `translateX(-120%) scale(0.9) rotateY(10deg)`
                        : `translateY(${offset * 14}px) scale(${1 - offset * 0.06})`,
                      opacity: offset < 0 ? 0 : offset > 2 ? 0 : 1 - offset * 0.2,
                      pointerEvents: isActive ? 'auto' : 'none',
                      filter: isActive ? 'none' : `brightness(${1 - offset * 0.15})`,
                    } as React.CSSProperties}
                  >
                    {/* Gradient accent bar */}
                    <div className={styles.cardAccentBar} style={{ background: `linear-gradient(90deg, ${accent}, ${accent}44)` }} />

                    <div className={styles.cardInner}>
                      <div className={styles.cardTopRow}>
                        <span className={styles.cardNumber} style={{ color: accent }}>{String(idx + 1).padStart(2, '0')}</span>
                        <span className={styles.cardCategoryBadge} style={{ borderColor: `${accent}44`, color: accent }}>{proj.category}</span>
                      </div>

                      <h3 className={styles.cardTitle}>{proj.fullName}</h3>
                      <p className={styles.cardDesc}>{proj.desc}</p>

                      <div className={styles.cardFeatures}>
                        {proj.features.slice(0, 3).map((feat, fi) => (
                          <div key={fi} className={styles.cardFeatureItem}>
                            <span className={styles.featureArrow} style={{ color: accent }}>→</span>
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>

                      <div className={styles.cardTechRow}>
                        {proj.tech.map((t, ti) => (
                          <span key={ti} className={styles.cardTechPill} style={{ borderColor: `${accent}33` }}>{t}</span>
                        ))}
                      </div>

                      <a
                        href={proj.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.cardGithubBtn}
                        style={{ background: accent, color: '#000' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FiGithub /> VIEW ON GITHUB <FiExternalLink />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Counter & dots */}
          <div className={styles.carouselNav}>
            <button
              className={styles.carouselNavBtn}
              onClick={() => { if (mobileCardIndex > 0) { setSwipeDir('right'); setTimeout(() => { setMobileCardIndex(prev => prev - 1); setSwipeDir(null); }, 50); } }}
              disabled={mobileCardIndex === 0}
              aria-label="Previous"
            >
              ←
            </button>
            <div className={styles.carouselCounter}>
              <span className={styles.counterCurrent}>{String(mobileCardIndex + 1).padStart(2, '0')}</span>
              <span className={styles.counterSep}>/</span>
              <span className={styles.counterTotal}>{String(allProjects.length).padStart(2, '0')}</span>
            </div>
            <button
              className={styles.carouselNavBtn}
              onClick={() => { if (mobileCardIndex < allProjects.length - 1) { setSwipeDir('left'); setTimeout(() => { setMobileCardIndex(prev => prev + 1); setSwipeDir(null); }, 50); } }}
              disabled={mobileCardIndex === allProjects.length - 1}
              aria-label="Next"
            >
              →
            </button>
          </div>

          {/* Progress bar */}
          <div className={styles.carouselProgress}>
            <div
              className={styles.carouselProgressFill}
              style={{ width: `${((mobileCardIndex + 1) / allProjects.length) * 100}%` }}
            />
          </div>
        </div>
      </section>

      <section className={styles.awardsSection}>
        <div className={styles.sectionHeader} style={{ paddingLeft: '5vw' }}><span>HACKATHONS</span></div>
        
        {/* Desktop: Marquee with animated border cards */}
        <div className={styles.desktopAwards}>
          <div className={styles.marqueeContainer}>
            <div className={styles.marqueeTrack}>
              {[1, 2, 3, 4].map((group) => (
                <div key={group} className={styles.awardGroup}>
                  {achievements.map((award, i) => (
                    <div key={i} className={styles.achieveCard} style={{ '--achieve-accent': award.accent } as React.CSSProperties}>
                      <div className={styles.achieveBorderGlow} />
                      <div className={styles.achieveShimmer} />
                      <div className={styles.achieveInner} data-year={award.year}>
                        <div className={styles.achieveLeft}>
                          <div className={styles.achieveUnlocked}>ACHIEVEMENT UNLOCKED</div>
                          <h3 className={styles.achieveName}>{award.name}</h3>
                          <div className={styles.achieveMeta}>
                            <span className={styles.achieveYear}>{award.year}</span>
                            <span className={styles.achieveDot}>•</span>
                            <span className={styles.achieveResult} style={{ color: award.accent }}>{award.desc}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile: Achievement Unlocked Cards */}
        <div className={styles.mobileAwards}>
          <div className={styles.achieveGrid}>
            {achievements.map((award, i) => (
              <div
                key={i}
                className={`${styles.achieveCard} ${tappedAchieve === i ? styles.achieveTapped : ''}`}
                style={{ '--achieve-accent': award.accent, animationDelay: `${i * 0.15}s` } as React.CSSProperties}
                onClick={() => {
                  setTappedAchieve(i);
                  setTimeout(() => setTappedAchieve(null), 600);
                }}
              >
                <div className={styles.achieveBorderGlow} />
                <div className={styles.achieveShimmer} />
                <div className={styles.achieveInner} data-year={award.year}>
                  <div className={styles.achieveLeft}>
                    <div className={styles.achieveUnlocked}>ACHIEVEMENT UNLOCKED</div>
                    <h4 className={styles.achieveName}>{award.name}</h4>
                    <div className={styles.achieveMeta}>
                      <span className={styles.achieveYear}>{award.year}</span>
                      <span className={styles.achieveDot}>•</span>
                      <span className={styles.achieveResult} style={{ color: award.accent }}>{award.desc}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer id="contact" className={styles.contactSection}>
        <h2 className={styles.contactTitle}>GET IN TOUCH</h2>
        <p className={styles.bioText} style={{ margin: '0', textAlign: 'center' }}>
          Have an idea? I'm always open to exciting opportunities or just a friendly chat.
        </p>
        <form action="https://formspree.io/f/xgvzpbpz" method="POST" className={styles.contactForm}>
          <input type="text" name="name" placeholder="YOUR NAME" className={styles.formInput} required />
          <input type="email" name="email" placeholder="YOUR EMAIL" className={styles.formInput} required />
          <textarea name="message" rows={4} placeholder="TELL ME ABOUT YOUR PROJECT" className={styles.formText} required></textarea>
          <button type="submit" className={styles.submitBtn}>SEND MESSAGE</button>
        </form>
        <div className={styles.socialRow}>
          <a href="https://github.com/Kishore-1803" target="_blank" className={styles.socialBtn}>GITHUB</a>
          <a href="https://www.linkedin.com/in/kishore-balaji-081168292/" target="_blank" className={styles.socialBtn}>LINKEDIN</a>
          <a href="https://leetcode.com/u/kishore_balaji_03/" target="_blank" className={styles.socialBtn}>LEETCODE</a>
          <a href="mailto:contact@kishore.dev" className={styles.socialBtn}>EMAIL</a>
        </div>
        <div style={{ marginTop: '4rem', opacity: 0.3, fontSize: '0.8rem' }}>
          © 2026 KISHORE BALAJI. SYSTEM OPERATIONAL.
        </div>
      </footer>

      {/* 3D BOOK MODAL */}
      {activeProject && (
        <div className={`${styles.bookModal} ${isClosing ? styles.bookModalClosing : ''}`} onClick={closeBookModal}>
          <div
            className={`${styles.largeBookContainer} ${isClosing ? styles.closing : styles.opening}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* The right page (static detailed content) */}
            <div className={styles.largeBookPage}>
              <button ref={modalCloseBtnRef} type="button" className={styles.largeBookCloseBtn} onClick={closeBookModal} aria-label="Close">✕</button>

              <div className={styles.largeBookTechSection} style={{ marginBottom: '15px' }}>
                <span className={styles.largeBookTechLabel}>KEY FEATURES</span>
                <ul className={styles.largeBookFeaturesList}>
                  {activeProject.features && activeProject.features.map((feat: string, i: number) => (
                    <li key={i} className={styles.largeBookFeatureItem}>{feat}</li>
                  ))}
                </ul>
              </div>

              <div className={styles.largeBookSection}>
                <span className={styles.largeBookTechLabel}>ABOUT PROJECT</span>
                <p className={styles.largeBookDescText}>{activeProject.desc}</p>
              </div>

              <div className={styles.largeBookTechSection}>
                <span className={styles.largeBookTechLabel}>TECH STACK / TOOLS</span>
                <div className={styles.largeBookTechList}>
                  {activeProject.tech.map((t, i) => (
                    <span key={i} className={styles.largeBookTechItem}>{t}</span>
                  ))}
                </div>
              </div>

              <a href={activeProject.link} target="_blank" rel="noopener noreferrer" className={styles.largeBookLinkBtn}>
                <FiGithub /> VIEW ON GITHUB <FiExternalLink />
              </a>
            </div>

            {/* The 3D front cover (rotates open) */}
            <div className={styles.largeBookCoverGroup}>
              {/* Outside of the cover */}
              <div className={styles.largeBookCoverOutside} style={{ '--book-color': bookColors[(openBook as number) % bookColors.length] } as React.CSSProperties}>
                <div className={styles.largeBookCoverContent}>
                  <span className={styles.bookCoverDeco}></span>
                  <span className={styles.bookCoverTitle}>{activeProject.title}</span>
                  <span className={styles.bookCoverCategory}>{activeProject.category}</span>
                  <span className={styles.bookCoverDeco}></span>
                </div>
              </div>
              {/* Inside of the cover (textured) - NOW HAS TITLE */}
              <div className={styles.largeBookCoverInside}>
                <div className={styles.insideCoverContent}>
                  <h3 className={styles.insideCoverTitle}>{activeProject.fullName}</h3>
                  <div className={styles.insideCoverCategoryBadge}>{activeProject.category}</div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
      {labSupported && (
        <button
          type="button"
          className={styles.enterLabFab}
          onClick={() => {
            setViewMode("lab");
            setTheme("light");
          }}
          aria-label="Enter 3D AI Lab"
        >
          3D AI Lab ↗
        </button>
      )}
    </div>
  );
}
