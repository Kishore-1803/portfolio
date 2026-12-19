"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FiSun, FiMoon, FiGithub, FiExternalLink, FiX, FiFileText, FiLayers } from "react-icons/fi";
import { featuredProjects, experience, allProjects } from "../../data/portfolioData";
import type { LabStation } from "./AILabScene";
import MiniGame from "./MiniGame";
import styles from "../../app/styles/Home.module.css";

const AILabScene = dynamic(() => import("./AILabScene"), {
  ssr: false,
});

interface AILabViewProps {
  theme: string;
  onToggleTheme: () => void;
  onSwitchToClassic: (targetSection?: string) => void;
}

export default function AILabView({
  theme,
  onToggleTheme,
  onSwitchToClassic,
}: AILabViewProps) {
  const [activeStation, setActiveStation] = useState<LabStation | null>(null);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const closeDrawerBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onVisibility = () =>
      setIsTabVisible(document.visibilityState !== "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!activeStation) return;
    closeDrawerBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveStation(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeStation]);

  return (
    <div className={styles.labShell}>
      {/* Fullscreen 3D Canvas */}
      <div className={styles.labCanvasWrap}>
        <AILabScene
          theme={theme}
          activeStation={activeStation}
          onSelectStation={setActiveStation}
          onToggleTheme={onToggleTheme}
          isActive={isTabVisible}
        />
      </div>

      {/* Top HUD */}
      <header className={styles.labHudTop}>
        <div className={styles.labIdentity}>
          <span className={styles.labName}>KISHORE BALAJI</span>
          <span className={styles.labRole}>AI &amp; FULL-STACK ENGINEER • 3D LAB</span>
        </div>

        <div className={styles.labHudActions}>
          <a
            href="/Resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.labHudBtn}
          >
            <FiFileText /> Resume
          </a>

          <button
            type="button"
            className={`${styles.labHudBtn} ${styles.labHudBtnPrimary}`}
            onClick={() => onSwitchToClassic()}
          >
            <FiLayers /> Classic View / Resume
          </button>

          <button
            type="button"
            className={styles.themeToggle}
            style={{ marginLeft: 0 }}
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            aria-pressed={theme === "light"}
          >
            <div
              className={styles.toggleKnob}
              style={{ transform: `translateX(${theme === "dark" ? 0 : 30}px)` }}
            >
              {theme === "dark" ? (
                <FiMoon className={styles.toggleIcon} />
              ) : (
                <FiSun className={styles.toggleIcon} />
              )}
            </div>
          </button>
        </div>
      </header>

      {/* Bottom Station Dock (accessible keyboard + click controls) */}
      <nav className={styles.labDock} aria-label="AI Lab Stations">
        <button
          type="button"
          className={`${styles.labDockBtn} ${activeStation === "projects" ? styles.labDockBtnActive : ""}`}
          onClick={() =>
            setActiveStation((prev) => (prev === "projects" ? null : "projects"))
          }
        >
          <span className={styles.labDockIndex}>01</span>
          <span>Desk • Projects ({allProjects.length})</span>
        </button>

        <button
          type="button"
          className={`${styles.labDockBtn} ${activeStation === "experience" ? styles.labDockBtnActive : ""}`}
          onClick={() =>
            setActiveStation((prev) => (prev === "experience" ? null : "experience"))
          }
        >
          <span className={styles.labDockIndex}>02</span>
          <span>GPU Stack • Experience ({experience.length})</span>
        </button>

        <button
          type="button"
          className={`${styles.labDockBtn} ${activeStation === "contact" ? styles.labDockBtnActive : ""}`}
          onClick={() =>
            setActiveStation((prev) => (prev === "contact" ? null : "contact"))
          }
        >
          <span className={styles.labDockIndex}>03</span>
          <span>Terminal • Contact</span>
        </button>

        <button
          type="button"
          className={`${styles.labDockBtn} ${activeStation === "arcade" ? styles.labDockBtnActive : ""}`}
          onClick={() =>
            setActiveStation((prev) => (prev === "arcade" ? null : "arcade"))
          }
        >
          <span className={styles.labDockIndex}>04</span>
          <span>Arcade • Play</span>
        </button>
      </nav>

      <div className={styles.labHint}>
        WASD / Arrows to walk • Drag to look • Scroll to step • Click a station
      </div>

      {/* Station Drawer */}
      {activeStation && (
        <aside
          className={styles.labDrawer}
          role="dialog"
          aria-modal="true"
          aria-label={`Lab station: ${activeStation}`}
        >
          <div className={styles.labDrawerHeader}>
            <div>
              <span className={styles.labDrawerKicker}>
                {activeStation === "projects"
                  ? "STATION 01 // AI WORKSTATION"
                  : activeStation === "experience"
                  ? "STATION 02 // GPU CLUSTER"
                  : activeStation === "arcade"
                  ? "STATION 04 // AI ARCADE"
                  : "STATION 03 // COMMS TERMINAL"}
              </span>
              <h2 className={styles.labDrawerTitle}>
                {activeStation === "projects"
                  ? "Featured AI & Systems Projects"
                  : activeStation === "experience"
                  ? "Engineering Experience"
                  : activeStation === "arcade"
                  ? "Neural Snake Mini-Game"
                  : "Contact & Credentials"}
              </h2>
            </div>

            <button
              ref={closeDrawerBtnRef}
              type="button"
              className={styles.labDrawerClose}
              onClick={() => setActiveStation(null)}
              aria-label="Close station panel"
            >
              <FiX />
            </button>
          </div>

          <div className={styles.labDrawerBody}>
            {activeStation === "projects" && (
              <>
                <div className={styles.labProjectList}>
                  {featuredProjects.map((proj) => (
                    <article key={proj.id} className={styles.labProjectCard}>
                      {proj.image && (
                        <div className={styles.labProjectImgWrap}>
                          <Image
                            src={proj.image}
                            alt={proj.imageAlt}
                            fill
                            sizes="360px"
                            className={styles.labProjectImg}
                          />
                        </div>
                      )}
                      <div className={styles.labProjectInfo}>
                        <span className={styles.labProjectCat}>{proj.category}</span>
                        <h3>{proj.title}</h3>
                        <p className={styles.labProjectHighlight}>{proj.highlight}</p>
                        <p className={styles.labProjectDesc}>{proj.summary}</p>
                        <a
                          href={proj.link}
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

                <button
                  type="button"
                  className={styles.labDrawerCta}
                  onClick={() => onSwitchToClassic("work")}
                >
                  Open All {allProjects.length} Projects in 3D Bookshelf →
                </button>
              </>
            )}

            {activeStation === "experience" && (
              <div className={styles.labExpList}>
                {experience.map((exp, idx) => (
                  <article key={idx} className={styles.labExpCard}>
                    <div className={styles.labExpMeta}>
                      <span className={styles.labExpYear}>{exp.year}</span>
                      <span className={styles.labExpCompany}>{exp.company}</span>
                    </div>
                    <h3 className={styles.labExpRole}>{exp.role}</h3>
                    <ul className={styles.labExpBullets}>
                      {exp.desc.map((bullet, bi) => (
                        <li key={bi}>{bullet}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}

            {activeStation === "arcade" && <MiniGame />}

            {activeStation === "contact" && (
              <div className={styles.labContactWrap}>
                <p className={styles.labContactLead}>
                  Open to AI Engineering &amp; Full-Stack roles. Grab my resume or send a message directly.
                </p>

                <div className={styles.labContactLinks}>
                  <a
                    href="/Resume.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.primaryCta}
                  >
                    View Resume (PDF) ↗
                  </a>
                  <a
                    href="https://github.com/Kishore-1803"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryCta}
                  >
                    GitHub
                  </a>
                  <a
                    href="https://www.linkedin.com/in/kishore-balaji-081168292/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryCta}
                  >
                    LinkedIn
                  </a>
                  <a
                    href="https://leetcode.com/u/kishore_balaji_03/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryCta}
                  >
                    LeetCode
                  </a>
                </div>

                <form
                  action="https://formspree.io/f/xgvzpbpz"
                  method="POST"
                  className={styles.labContactForm}
                >
                  <input
                    type="text"
                    name="name"
                    placeholder="YOUR NAME"
                    className={styles.formInput}
                    required
                  />
                  <input
                    type="email"
                    name="email"
                    placeholder="YOUR EMAIL"
                    className={styles.formInput}
                    required
                  />
                  <textarea
                    name="message"
                    rows={4}
                    placeholder="TELL ME ABOUT YOUR PROJECT OR ROLE"
                    className={styles.formText}
                    required
                  />
                  <button type="submit" className={styles.submitBtn}>
                    SEND MESSAGE
                  </button>
                </form>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
