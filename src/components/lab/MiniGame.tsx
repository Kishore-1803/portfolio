"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "../../app/styles/Home.module.css";

type GameId = "snake" | "pong" | "memory";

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

/* ═════════ 1. NEURAL SNAKE ═════════ */
function SnakeGame() {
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
    }, 125);
    return () => clearInterval(id);
  }, [started, gameOver, food]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
      <div
        style={{
          display: "flex",
          width: GRID * CELL,
          justifyContent: "space-between",
          fontFamily: "var(--font-mono), monospace",
          fontSize: "0.8rem",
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
              background: "rgba(7, 10, 20, 0.8)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.6rem",
              textAlign: "center",
              padding: "1rem",
            }}
          >
            <div style={{ fontFamily: "var(--font-display), sans-serif", fontWeight: 700, fontSize: "1.05rem", color: "#f8fafc" }}>
              {gameOver ? "RUN COMPLETE" : "NEURAL SNAKE"}
            </div>
            <div style={{ fontSize: "0.76rem", color: "#94a3b8" }}>
              Collect purple tokens with WASD or Arrow keys.
            </div>
            <button type="button" onClick={reset} className={styles.labDrawerCta} style={{ width: "auto", padding: "0.5rem 1.2rem", marginTop: 0 }}>
              {gameOver ? "Play Again" : "Start Game"}
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 40px)", gap: "5px" }}>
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

/* ═════════ 2. CYBER PONG (VS AI) ═════════ */
function PongGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scores, setScores] = useState({ you: 0, ai: 0 });
  const [playing, setPlaying] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const stateRef = useRef({
    youY: 100,
    aiY: 100,
    bx: 150,
    by: 130,
    vx: 3.1,
    vy: 2.0,
    up: false,
    down: false,
    youScore: 0,
    aiScore: 0,
  });

  const W = 300;
  const H = 260;
  const PAD_H = 52;
  const PAD_W = 8;

  const startGame = () => {
    stateRef.current = {
      youY: H / 2 - PAD_H / 2,
      aiY: H / 2 - PAD_H / 2,
      bx: W / 2,
      by: H / 2,
      vx: 3.0 * (Math.random() > 0.5 ? 1 : -1),
      vy: (Math.random() * 2 - 1) * 2.2,
      up: false,
      down: false,
      youScore: 0,
      aiScore: 0,
    };
    setScores({ you: 0, ai: 0 });
    setWinner(null);
    setPlaying(true);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault();
        stateRef.current.up = true;
      }
      if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") {
        e.preventDefault();
        stateRef.current.down = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") stateRef.current.up = false;
      if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") stateRef.current.down = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;

    const tick = () => {
      const s = stateRef.current;
      if (playing && !winner) {
        if (s.up) s.youY = Math.max(4, s.youY - 4.8);
        if (s.down) s.youY = Math.min(H - PAD_H - 4, s.youY + 4.8);

        // AI tracks ball with slight human reaction cap
        const aiCenter = s.aiY + PAD_H / 2;
        if (aiCenter < s.by - 8) s.aiY = Math.min(H - PAD_H - 4, s.aiY + 2.85);
        else if (aiCenter > s.by + 8) s.aiY = Math.max(4, s.aiY - 2.85);

        s.bx += s.vx;
        s.by += s.vy;
        if (s.by < 7 || s.by > H - 7) s.vy *= -1;

        // Player paddle bounce
        if (s.bx <= 18 && s.bx >= 8 && s.by >= s.youY && s.by <= s.youY + PAD_H && s.vx < 0) {
          s.vx = Math.min(5.6, -s.vx * 1.07);
          s.vy += ((s.by - (s.youY + PAD_H / 2)) / (PAD_H / 2)) * 1.4;
        }
        // AI paddle bounce
        if (s.bx >= W - 18 && s.bx <= W - 8 && s.by >= s.aiY && s.by <= s.aiY + PAD_H && s.vx > 0) {
          s.vx = -Math.min(5.6, s.vx * 1.07);
          s.vy += ((s.by - (s.aiY + PAD_H / 2)) / (PAD_H / 2)) * 1.1;
        }

        if (s.bx < 0) {
          s.aiScore += 1;
          setScores({ you: s.youScore, ai: s.aiScore });
          if (s.aiScore >= 5) {
            setWinner("AI WINS");
            setPlaying(false);
          } else {
            s.bx = W / 2;
            s.by = H / 2;
            s.vx = 3.0;
            s.vy = (Math.random() * 2 - 1) * 2;
          }
        } else if (s.bx > W) {
          s.youScore += 1;
          setScores({ you: s.youScore, ai: s.aiScore });
          if (s.youScore >= 5) {
            setWinner("YOU WIN!");
            setPlaying(false);
          } else {
            s.bx = W / 2;
            s.by = H / 2;
            s.vx = -3.0;
            s.vy = (Math.random() * 2 - 1) * 2;
          }
        }
      }

      // Draw frame
      ctx.fillStyle = "#0b1120";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(148,163,184,0.22)";
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#7fe7ff";
      ctx.fillRect(10, s.youY, PAD_W, PAD_H);
      ctx.fillStyle = "#b9a6ff";
      ctx.fillRect(W - 18, s.aiY, PAD_W, PAD_H);

      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(s.bx, s.by, 6, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, winner]);

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top - PAD_H / 2;
    stateRef.current.youY = Math.max(4, Math.min(H - PAD_H - 4, y));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
      <div style={{ display: "flex", width: W, justifyContent: "space-between", fontFamily: "var(--font-mono), monospace", fontSize: "0.8rem" }}>
        <span style={{ color: "#7fe7ff" }}>YOU: {scores.you}</span>
        <span style={{ color: "#94a3b8" }}>FIRST TO 5</span>
        <span style={{ color: "#b9a6ff" }}>AI: {scores.ai}</span>
      </div>
      <div style={{ position: "relative", width: W, height: H, borderRadius: 10, overflow: "hidden", border: "2px solid rgba(185,166,255,0.45)" }}>
        <canvas ref={canvasRef} width={W} height={H} onPointerMove={onPointerMove} style={{ display: "block", touchAction: "none" }} />
        {!playing && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(7,10,20,0.78)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.6rem", textAlign: "center", padding: "1rem" }}>
            <div style={{ fontFamily: "var(--font-display), sans-serif", fontWeight: 700, fontSize: "1.05rem", color: "#f8fafc" }}>
              {winner ?? "CYBER PONG"}
            </div>
            <div style={{ fontSize: "0.76rem", color: "#94a3b8" }}>
              Move mouse or use W/S / Arrow keys.
            </div>
            <button type="button" onClick={startGame} className={styles.labDrawerCta} style={{ width: "auto", padding: "0.5rem 1.2rem", marginTop: 0 }}>
              {winner ? "Rematch" : "Start Match"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═════════ 3. MEMORY MATRIX (NEURAL SEQUENCE) ═════════ */
const PAD_COLORS = ["#7fe7ff", "#b9a6ff", "#f472b6", "#34d399", "#fbbf24", "#60a5fa", "#c084fc", "#22d3ee", "#fb7185"];

function MemoryGame() {
  const [seq, setSeq] = useState<number[]>([]);
  const [inputIdx, setInputIdx] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);
  const [level, setLevel] = useState(0);
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState<"idle" | "watch" | "go" | "lost">("idle");

  const playSequence = useCallback((nextSeq: number[]) => {
    setShowing(true);
    setStatus("watch");
    setInputIdx(0);
    nextSeq.forEach((pad, idx) => {
      setTimeout(() => setActivePad(pad), idx * 520 + 260);
      setTimeout(() => setActivePad(null), idx * 520 + 600);
    });
    setTimeout(() => {
      setShowing(false);
      setStatus("go");
    }, nextSeq.length * 520 + 360);
  }, []);

  const start = () => {
    const first = [Math.floor(Math.random() * 9)];
    setSeq(first);
    setLevel(1);
    playSequence(first);
  };

  const handleTap = (idx: number) => {
    if (showing || status !== "go") return;
    setActivePad(idx);
    setTimeout(() => setActivePad(null), 180);
    if (idx !== seq[inputIdx]) {
      setStatus("lost");
      return;
    }
    if (inputIdx + 1 === seq.length) {
      setBest((b) => Math.max(b, seq.length));
      const nextSeq = [...seq, Math.floor(Math.random() * 9)];
      setSeq(nextSeq);
      setLevel(nextSeq.length);
      setTimeout(() => playSequence(nextSeq), 420);
    } else {
      setInputIdx((i) => i + 1);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
      <div style={{ display: "flex", width: 264, justifyContent: "space-between", fontFamily: "var(--font-mono), monospace", fontSize: "0.8rem", color: "#b9a6ff" }}>
        <span>LVL: {level}</span>
        <span>{status === "watch" ? "WATCH…" : status === "go" ? "YOUR TURN" : status === "lost" ? "MISSED!" : "READY"}</span>
        <span>BEST: {best}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 82px)", gap: "9px" }}>
        {PAD_COLORS.map((col, idx) => {
          const lit = activePad === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTap(idx)}
              style={{
                width: 82,
                height: 82,
                borderRadius: 12,
                border: `2px solid ${lit ? "#ffffff" : col}`,
                background: lit ? col : "rgba(15, 23, 42, 0.85)",
                boxShadow: lit ? `0 0 22px ${col}` : "none",
                cursor: status === "go" ? "pointer" : "default",
                transition: "all 0.12s ease",
              }}
              aria-label={`Pad ${idx + 1}`}
            />
          );
        })}
      </div>

      {(status === "idle" || status === "lost") && (
        <button type="button" onClick={start} className={styles.labDrawerCta} style={{ width: "auto", padding: "0.5rem 1.25rem", marginTop: "0.2rem" }}>
          {status === "lost" ? "Retry Sequence" : "Start Memory Test"}
        </button>
      )}
    </div>
  );
}

/* ═════════ MULTI-GAME ARCADE HUB ═════════ */
const TABS: { id: GameId; label: string }[] = [
  { id: "snake", label: "Snake" },
  { id: "pong", label: "Pong" },
  { id: "memory", label: "Memory" },
];

export default function MiniGame() {
  const [tab, setTab] = useState<GameId>("snake");

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.95rem" }}>
      <div style={{ display: "flex", gap: "6px", padding: "4px", borderRadius: 10, background: "rgba(15, 23, 42, 0.65)", border: "1px solid rgba(127, 231, 255, 0.25)" }}>
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: "0.38rem 0.9rem",
                borderRadius: 7,
                border: "none",
                fontFamily: "var(--font-mono), monospace",
                fontSize: "0.78rem",
                cursor: "pointer",
                fontWeight: active ? 700 : 500,
                background: active ? "linear-gradient(135deg, #22d3ee, #818cf8)" : "transparent",
                color: active ? "#070a14" : "#cbd5e1",
                transition: "all 0.15s ease",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "snake" && <SnakeGame />}
      {tab === "pong" && <PongGame />}
      {tab === "memory" && <MemoryGame />}
    </div>
  );
}
