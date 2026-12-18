"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  checkWebGLAvailable,
  isLowEndDevice,
  useIsMobile,
  useReducedMotion,
} from "../../hooks/useReducedMotion";
import styles from "../../app/styles/Home.module.css";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
});

interface HeroSceneWrapperProps {
  theme: string;
}

function StaticNeuralFallback({ theme }: { theme: string }) {
  const primary = theme === "light" ? "#0070F3" : "#00f3ff";
  const secondary = theme === "light" ? "#7928CA" : "#bd00ff";

  return (
    <svg
      viewBox="0 0 800 500"
      className={styles.heroStaticFallback}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="heroNodeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={primary} stopOpacity="0.22" />
          <stop offset="60%" stopColor={secondary} stopOpacity="0.08" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="400" cy="250" r="220" fill="url(#heroNodeGlow)" />
      <g stroke={primary} strokeOpacity="0.22" strokeWidth="1">
        <line x1="210" y1="140" x2="360" y2="190" />
        <line x1="360" y1="190" x2="540" y2="150" />
        <line x1="360" y1="190" x2="420" y2="310" />
        <line x1="420" y1="310" x2="590" y2="290" />
        <line x1="210" y1="140" x2="250" y2="330" />
        <line x1="250" y1="330" x2="420" y2="310" />
        <line x1="540" y1="150" x2="590" y2="290" />
      </g>
      <g>
        <circle cx="210" cy="140" r="4" fill={primary} opacity="0.6" />
        <circle cx="360" cy="190" r="5" fill={secondary} opacity="0.7" />
        <circle cx="540" cy="150" r="4" fill={primary} opacity="0.6" />
        <circle cx="420" cy="310" r="5" fill={primary} opacity="0.7" />
        <circle cx="590" cy="290" r="4" fill={secondary} opacity="0.6" />
        <circle cx="250" cy="330" r="4" fill={secondary} opacity="0.5" />
      </g>
    </svg>
  );
}

export default function HeroSceneWrapper({ theme }: HeroSceneWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [lowEnd, setLowEnd] = useState(false);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const isLow = isLowEndDevice();
    setLowEnd(isLow);
    const mobileViewport = window.innerWidth <= 768;
    const available = !isLow && !mobileViewport && checkWebGLAvailable();
    setWebglReady(available);
    if (!available) return;

    let cancelled = false;
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const triggerLoad = () => {
      if (!cancelled) setShouldLoad3D(true);
    };

    const rafId = requestAnimationFrame(() => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(triggerLoad, { timeout: 600 });
      } else {
        timerId = setTimeout(triggerLoad, 150);
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () =>
      setIsTabVisible(document.visibilityState !== "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const showFallback = reducedMotion || lowEnd || isMobile || webglReady === false;

  return (
    <div ref={containerRef} className={styles.heroCanvasLayer} aria-hidden="true">
      {showFallback ? (
        <StaticNeuralFallback theme={theme} />
      ) : webglReady && shouldLoad3D ? (
        <HeroScene
          theme={theme}
          isActive={isInView && isTabVisible}
          isMobile={isMobile}
        />
      ) : null}
    </div>
  );
}
