"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FiGithub, FiExternalLink } from "react-icons/fi";
import { featuredProjects } from "../../data/portfolioData";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import styles from "../../app/styles/Home.module.css";

export default function FeaturedWork() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
    const isMobile = window.innerWidth <= 768;

    let ctx: gsap.Context | null = null;
    const init = () => {
      ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>(`.${styles.featuredCard}`).forEach((card, i) => {
          gsap.from(card, {
            scrollTrigger: {
              trigger: card,
              start: "top 88%",
            },
            y: 36,
            opacity: 0,
            duration: 0.65,
            delay: (i % 4) * 0.08,
            ease: "power3.out",
          });

          if (!isMobile) {
            const img = card.querySelector(`.${styles.featuredImage}`);
            if (img) {
              gsap.fromTo(
                img,
                { yPercent: -6 },
                {
                  yPercent: 6,
                  ease: "none",
                  scrollTrigger: {
                    trigger: card,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true,
                  },
                }
              );
            }
          }
        });
      }, sectionRef);
    };

    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(init, { timeout: 600 });
    } else {
      timerId = setTimeout(init, 200);
    }

    return () => {
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) clearTimeout(timerId);
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      id="featured-work"
      ref={sectionRef}
      className={styles.featuredSection}
    >
      <div className={styles.sectionHeader}>
        <span>FEATURED WORK</span>
        <span>SELECTED CASE STUDIES</span>
      </div>

      <div className={styles.featuredGrid}>
        {featuredProjects.map((project) => (
          <article key={project.id} className={styles.featuredCard}>
            <div className={styles.featuredImageWrap}>
              <Image
                src={project.image}
                alt={project.imageAlt}
                fill
                sizes="(max-width: 768px) 92vw, (max-width: 1100px) 46vw, 23vw"
                className={styles.featuredImage}
              />
              <div className={styles.featuredImageOverlay} />
              <span className={styles.featuredBadge}>{project.category}</span>
            </div>

            <div className={styles.featuredBody}>
              <h3 className={styles.featuredTitle}>{project.title}</h3>
              <p className={styles.featuredHighlight}>{project.highlight}</p>
              <p className={styles.featuredDesc}>{project.summary}</p>

              <div className={styles.featuredTechRow}>
                {project.tech.slice(0, 3).map((t) => (
                  <span key={t} className={styles.featuredTechPill}>
                    {t}
                  </span>
                ))}
              </div>

              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.featuredLink}
              >
                <FiGithub /> View Source <FiExternalLink />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
