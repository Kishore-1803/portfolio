"use client";

import { useLayoutEffect, useRef } from "react";
import type { IconType } from "react-icons";
import {
  SiApachekafka,
  SiCplusplus,
  SiDocker,
  SiExpress,
  SiFastapi,
  SiFlask,
  SiGit,
  SiGithubactions,
  SiHuggingface,
  SiJavascript,
  SiLangchain,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNumpy,
  SiPandas,
  SiPostgresql,
  SiPython,
  SiPytorch,
  SiReact,
  SiSupabase,
  SiTensorflow,
} from "react-icons/si";
import { FaAws } from "react-icons/fa";
import {
  FiCloud,
  FiCpu,
  FiDatabase,
  FiEye,
  FiLayers,
  FiMessageSquare,
} from "react-icons/fi";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { skillsData } from "../../data/portfolioData";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import styles from "../../app/styles/Home.module.css";

const SKILL_ICON_MAP: Record<string, IconType> = {
  Python: SiPython,
  "C++": SiCplusplus,
  JavaScript: SiJavascript,
  PyTorch: SiPytorch,
  TensorFlow: SiTensorflow,
  "HuggingFace Transformers": SiHuggingface,
  RAG: FiLayers,
  "LLM Fine-tuning": FiCpu,
  NLP: FiMessageSquare,
  "Computer Vision": FiEye,
  Pandas: SiPandas,
  NumPy: SiNumpy,
  LangChain: SiLangchain,
  FastAPI: SiFastapi,
  Flask: SiFlask,
  "Express.js": SiExpress,
  "Next.js": SiNextdotjs,
  React: SiReact,
  PostgreSQL: SiPostgresql,
  MySQL: SiMysql,
  MongoDB: SiMongodb,
  Pinecone: FiDatabase,
  Supabase: SiSupabase,
  "Apache Kafka": SiApachekafka,
  Docker: SiDocker,
  AWS: FaAws,
  Azure: FiCloud,
  "CI/CD": SiGithubactions,
  Git: SiGit,
};

export default function SkillsParallax() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
    const isMobile = window.innerWidth <= 768;

    let ctx: gsap.Context | null = null;
    let inited = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const cleanupListeners = () => {
      window.removeEventListener("scroll", onInteract);
      window.removeEventListener("pointerdown", onInteract);
    };

    const init = () => {
      if (inited) return;
      inited = true;
      cleanupListeners();
      if (timerId !== undefined) clearTimeout(timerId);

      const categories = gsap.utils.toArray<HTMLElement>(`.${styles.skillCategory}`);

      ctx = gsap.context(() => {
        categories.forEach((el, idx) => {
          gsap.from(el, {
            scrollTrigger: { trigger: el, start: "top 86%" },
            y: 32,
            opacity: 0,
            duration: 0.65,
            ease: "power3.out",
          });

          if (!isMobile) {
            const depthOffset = (idx % 3 - 1) * 14;
            if (depthOffset !== 0) {
              gsap.to(el, {
                y: depthOffset,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              });
            }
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
    timerId = setTimeout(init, 3000);

    return () => {
      cleanupListeners();
      if (timerId !== undefined) clearTimeout(timerId);
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section id="skills" ref={sectionRef} className={styles.skillsSection}>
      <div className={styles.sectionHeader}>
        <span>TECHNICAL SKILLS</span>
      </div>
      {skillsData.map((cat, i) => (
        <div key={i} className={styles.skillCategory}>
          <h3 className={styles.skillCatTitle}>{cat.category}</h3>
          <div className={styles.skillList}>
            {cat.items.map((skill, j) => {
              const Icon = SKILL_ICON_MAP[skill] || FiCpu;
              return (
                <span
                  key={j}
                  className={styles.skillItem}
                  data-depth={j % 3}
                >
                  <Icon className={styles.skillIcon} aria-hidden="true" />
                  <span>{skill}</span>
                </span>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
