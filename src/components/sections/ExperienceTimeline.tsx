"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { experience } from "../../data/portfolioData";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import styles from "../../app/styles/Home.module.css";

export default function ExperienceTimeline() {
  const sectionRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
    const isMobile = window.innerWidth <= 768;

    let ctx: gsap.Context | null = null;
    let inited = false;

    const cleanupListeners = () => {
      window.removeEventListener("scroll", onInteract);
      window.removeEventListener("pointerdown", onInteract);
      window.removeEventListener("touchstart", onInteract);
    };

    const init = () => {
      if (inited) return;
      inited = true;
      cleanupListeners();

      const cards = gsap.utils.toArray<HTMLElement>(`.${styles.timelineCard}`);
      const spine = lineRef.current;

      ctx = gsap.context(() => {
        if (spine && !isMobile) {
          gsap.fromTo(
            spine,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top 75%",
                end: "bottom 75%",
                scrub: true,
              },
            }
          );
        }

        cards.forEach((card, i) => {
          gsap.from(card, {
            scrollTrigger: { trigger: card, start: "top 86%" },
            y: 36,
            opacity: 0,
            duration: 0.65,
            ease: "power3.out",
          });

          if (!isMobile) {
            const depthShift = (i % 2 === 0 ? -1 : 1) * 14;
            gsap.to(card, {
              y: depthShift,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            });
          }
        });
      }, sectionRef);

      ScrollTrigger.refresh();
    };

    function onInteract() {
      init();
    }

    window.addEventListener("scroll", onInteract, { passive: true, once: true });
    window.addEventListener("pointerdown", onInteract, { passive: true, once: true });
    window.addEventListener("touchstart", onInteract, { passive: true, once: true });

    return () => {
      cleanupListeners();
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      id="experience"
      ref={sectionRef}
      className={styles.experienceSection}
    >
      <div className={styles.sectionHeader}>
        <span>CAREER HISTORY</span>
      </div>

      <div className={styles.timelineContainer}>
        <div className={styles.timelineTrack}>
          <div ref={lineRef} className={styles.timelineLineFill} />
        </div>

        <div className={styles.timelineItems}>
          {experience.map((exp, i) => (
            <article key={i} className={styles.timelineCard}>
              <div className={styles.timelineNode} aria-hidden="true" />
              <div className={styles.expDate}>{exp.year}</div>
              <div className={styles.expContent}>
                <h3 className={styles.expRole}>{exp.role}</h3>
                <span className={styles.expCompany}>{exp.company}</span>
                <ul className={styles.expDesc}>
                  {exp.desc.map((d, j) => (
                    <li key={j}>{d}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
