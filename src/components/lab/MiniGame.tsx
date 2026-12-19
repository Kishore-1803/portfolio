"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "../../app/styles/Home.module.css";

const GRID = 14;
const CELL = 20;

type Dir = "UP" | "DOWN" | "LEFT" | "RIGHT";
type Point = { x: number; y: number };

function randomFood(snake: Point[]): Point {
  while (true) {
    const p = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID),
    };
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
  }
}

export default function MiniGame() {
  const [snake, setSnake] = useState<Point[]>([
    { x: 6, y: 7 },
    { x: 5, y: 7 },
    { x: 4, y: 7 },
  ]);
  const [food, setFood] = useState<Point>({ x: 10, y: 7 });
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const dirRef = useRef<Dir>("RIGHT");
  const nextDirRef = useRef<Dir>("RIGHT");

  const reset = useCallback(() => {
    const initial: Point[] = [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
    ];
    dirRef.current = "RIGHT";
    nextDirRef.current = "RIGHT";
    setSnake(initial);
    setFood(randomFood(initial));
    setScore(0);
    setGameOver(false);
    setStarted(true);
  }, []);

  const changeDir = useCallback((d: Dir) => {
    const cur = dirRef.current;
    if (
      (cur === "UP" && d === "DOWN") ||
      (cur === "DOWN" && d === "UP") ||
      (cur === "LEFT" && d === "RIGHT") ||
      (cur === "RIGHT" && d === "LEFT")
    ) {
      return;
    }
    nextDirRef.current = d;
    setStarted(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") {
        e.preventDefault();
        changeDir("UP");
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        changeDir("DOWN");
      } else if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        changeDir("LEFT");
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        changeDir("RIGHT");
      } else if (k === "enter" && gameOver) {
        reset();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [changeDir, gameOver, reset]);

  useEffect(() => {
    if (!started || gameOver) return;
    const id = setInterval(() => {
      dirRef.current = nextDirRef.current;
      setSnake((prev) => {
        const head = prev[0];
        const next: Point = {
          x: head.x + (dirRef.current === "RIGHT" ? 1 : dirRef.current === "LEFT" ? -1 : 0),
          y: head.y + (dirRef.current === "DOWN" ? 1 : dirRef.current === "UP" ? -1 : 0),
        };

        if (
          next.x < 0 ||
          next.x >= GRID ||
          next.y < 0 ||
          next.y >= GRID ||
          prev.some((s) => s.x === next.x && s.y === next.y)
        ) {
          setGameOver(true);
          return prev;
        }

        const grown = [next, ...prev];
        if (next.x === food.x && next.y === food.y) {
          setScore((s) => {
            const ns = s + 1;
            setBest((b) => Math.max(b, ns));
            return ns;
          });
          setFood(randomFood(grown));
          return grown;
        }
        grown.pop();
        return grown;
      });
    }, 130);
    return () => clearInterval(id);
  }, [started, gameOver, food]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.9rem" }}>
      <div
        style={{
          display: "flex",
          width: "100%",
          justifyContent: "space-between",
          fontFamily: "var(--font-mono), monospace",
          fontSize: "0.82rem",
          color: "var(--accent-cyan)",
        }}
      >
        <span>TOKENS: {score}</span>
        <span>BEST: {best}</span>
      </div>

      <div
        style={{
          position: "relative",
          width: GRID * CELL,
          height: GRID * CELL,
          background: "#0b1120",
          border: "2px solid rgba(127, 231, 255, 0.45)",
          borderRadius: 10,
          overflow: "hidden",
          boxShadow: "0 0 24px rgba(0, 243, 255, 0.14)",
        }}
      >
        {/* Food token */}
        <div
          style={{
            position: "absolute",
            left: food.x * CELL + 3,
            top: food.y * CELL + 3,
            width: CELL - 6,
            height: CELL - 6,
            borderRadius: "50%",
            background: "#bd00ff",
            boxShadow: "0 0 10px #bd00ff",
          }}
        />
        {/* Snake body */}
        {snake.map((seg, i) => (
          <div
            key={`${seg.x}-${seg.y}-${i}`}
            style={{
              position: "absolute",
              left: seg.x * CELL + 1,
              top: seg.y * CELL + 1,
              width: CELL - 2,
              height: CELL - 2,
              borderRadius: i === 0 ? 5 : 3,
              background: i === 0 ? "#7fe7ff" : "#00b8d4",
              boxShadow: i === 0 ? "0 0 10px #7fe7ff" : "none",
            }}
          />
        ))}

        {(!started || gameOver) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(7, 10, 20, 0.78)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.65rem",
              textAlign: "center",
              padding: "1rem",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-display), sans-serif",
                fontWeight: 700,
                fontSize: "1.1rem",
                color: "#f8fafc",
              }}
            >
              {gameOver ? "RUN COMPLETE" : "NEURAL SNAKE"}
            </div>
            <div style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
              Collect purple data tokens with WASD or Arrow keys.
            </div>
            <button
              type="button"
              onClick={reset}
              className={styles.labDrawerCta}
              style={{ width: "auto", padding: "0.55rem 1.25rem", marginTop: 0 }}
            >
              {gameOver ? "Play Again" : "Start Game"}
            </button>
          </div>
        )}
      </div>

      {/* Compact on-screen controls */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 42px)", gap: "6px" }}>
        <div />
        <button type="button" className={styles.labDrawerClose} onClick={() => changeDir("UP")} aria-label="Up">↑</button>
        <div />
        <button type="button" className={styles.labDrawerClose} onClick={() => changeDir("LEFT")} aria-label="Left">←</button>
        <button type="button" className={styles.labDrawerClose} onClick={() => changeDir("DOWN")} aria-label="Down">↓</button>
        <button type="button" className={styles.labDrawerClose} onClick={() => changeDir("RIGHT")} aria-label="Right">→</button>
      </div>
    </div>
  );
}
