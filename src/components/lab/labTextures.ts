import * as THREE from "three";

export function createMarbleTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  const tiles = 4; // 4x4 per repeat -> ~1m tiles with repeat(2,2) on 8.4m floor
  const tileSize = canvas.width / tiles;

  let seed = 108;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let tx = 0; tx < tiles; tx++) {
    for (let ty = 0; ty < tiles; ty++) {
      const x0 = tx * tileSize;
      const y0 = ty * tileSize;
      const shade = 232 + Math.floor((rand() - 0.5) * 12);
      ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${Math.min(255, shade + 4)})`;
      ctx.fillRect(x0, y0, tileSize, tileSize);

      // Thinner, lighter, softer marble veining (no crack-like dark lines)
      for (let v = 0; v < 5; v++) {
        ctx.beginPath();
        let vx = x0 + rand() * tileSize;
        let vy = y0 + rand() * tileSize;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += (rand() - 0.35) * 95;
          vy += (rand() - 0.35) * 95;
          ctx.lineTo(
            Math.max(x0, Math.min(x0 + tileSize, vx)),
            Math.max(y0, Math.min(y0 + tileSize, vy))
          );
        }
        ctx.strokeStyle = `rgba(160, 165, 182, ${0.06 + rand() * 0.1})`;
        ctx.lineWidth = 0.8 + rand() * 1.4;
        ctx.stroke();
      }

      // Subtle grout lines
      ctx.strokeStyle = "rgba(170, 175, 190, 0.36)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 1, y0 + 1, tileSize - 2, tileSize - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShaggyRugTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = isLight ? "#f2f1f5" : "#cfd3e0";
  ctx.fillRect(0, 0, 512, 512);

  let seed = 314;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 4 + rand() * 9;
    const ang = (rand() - 0.5) * Math.PI;
    ctx.strokeStyle =
      rand() > 0.5
        ? `rgba(255, 255, 255, ${0.3 + rand() * 0.35})`
        : `rgba(175, 178, 195, ${0.15 + rand() * 0.25})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallNoiseTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.08)");
  grad.addColorStop(0.7, "rgba(255, 255, 255, 0)");
  grad.addColorStop(1, "rgba(110, 108, 145, 0.12)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 77;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 4000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const alpha = rand() * 0.032;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(80,80,110,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isLight) {
    grad.addColorStop(0, "#7dd3fc");
    grad.addColorStop(0.5, "#bae6fd");
    grad.addColorStop(1, "#f0f9ff");
  } else {
    grad.addColorStop(0, "#172038");
    grad.addColorStop(0.6, "#253152");
    grad.addColorStop(1, "#3b4970");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (!isLight) {
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 320, 1 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.beginPath();
    ctx.ellipse(160, 160, 90, 28, 0, 0, Math.PI * 2);
    ctx.ellipse(360, 220, 110, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWavePosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;

  // Cream scroll paper
  ctx.fillStyle = "#efe8d8";
  ctx.fillRect(0, 0, 512, 768);

  // Red top border & title block
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(28, 28, 456, 16);
  ctx.fillRect(28, 724, 456, 16);

  // Deep indigo sky/ocean circle
  ctx.fillStyle = "#1e3a5f";
  ctx.beginPath();
  ctx.arc(256, 360, 190, 0, Math.PI * 2);
  ctx.fill();

  // Soft pale moon/sun behind wave
  ctx.fillStyle = "#f5f0e1";
  ctx.beginPath();
  ctx.arc(330, 260, 52, 0, Math.PI * 2);
  ctx.fill();

  // Stylized great wave silhouette
  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath();
  ctx.moveTo(40, 540);
  ctx.bezierCurveTo(100, 320, 210, 210, 285, 290);
  ctx.bezierCurveTo(320, 328, 270, 380, 240, 355);
  ctx.bezierCurveTo(220, 340, 200, 380, 260, 440);
  ctx.bezierCurveTo(340, 490, 420, 470, 472, 540);
  ctx.lineTo(472, 650);
  ctx.lineTo(40, 650);
  ctx.closePath();
  ctx.fill();

  // White foam crest
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(140, 370);
  ctx.bezierCurveTo(210, 245, 275, 265, 298, 308);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCornerAoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, "rgba(70, 68, 105, 0.22)");
  grad.addColorStop(1, "rgba(70, 68, 105, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createTabletScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#182033";
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = "#25304a";
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillStyle = "#7fe7ff";
  ctx.font = "bold 20px monospace";
  ctx.fillText("COMMS TERMINAL • ONLINE", 22, 31);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("Kishore Balaji", 24, 102);

  ctx.fillStyle = "#b9a6ff";
  ctx.font = "19px monospace";
  ctx.fillText("AI & Full-Stack Engineer", 24, 138);

  ctx.fillStyle = "#0284c7";
  ctx.fillRect(24, 174, 210, 44);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 18px monospace";
  ctx.fillText("RESUME PDF", 58, 202);

  ctx.fillStyle = "#3b455e";
  ctx.fillRect(252, 174, 232, 44);
  ctx.fillStyle = "#f1f5f9";
  ctx.fillText("SEND MESSAGE", 288, 202);

  ctx.fillStyle = "#7fe7ff";
  ctx.font = "17px monospace";
  ctx.fillText("GitHub • LinkedIn • LeetCode", 24, 268);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawCodeScreen(ctx: CanvasRenderingContext2D, offset: number) {
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = "#7fe7ff";
  ctx.font = "bold 18px monospace";
  ctx.fillText("agent_router.py", 20, 27);

  const lines = [
    ["def route_inference(query, conf):", "#7fe7ff"],
    ["  emb = embedder.encode(query)", "#f1f5f9"],
    ["  if conf >= 0.78:", "#b9a6ff"],
    ["    return slm_fast.run(emb)", "#6ee7b7"],
    ["  ctx = faiss_index.search(emb, k=5)", "#f1f5f9"],
    ["  return llm_frontier.stream(ctx)", "#7fe7ff"],
    ["", "#f1f5f9"],
    ["async def kafka_audit(event):", "#7fe7ff"],
    ["  await producer.send('telemetry', event)", "#fde68a"],
    ["  metrics.observe(event.latency_ms)", "#6ee7b7"],
  ];

  ctx.font = "18px monospace";
  for (let i = 0; i < 14; i++) {
    const line = lines[(i + offset) % lines.length];
    const y = 78 + i * 30;
    ctx.fillStyle = "#64748b";
    ctx.fillText(String(i + 1 + offset).padStart(2, "0"), 14, y);
    ctx.fillStyle = line[1];
    ctx.fillText(line[0], 54, y);
  }
}

export function drawLossScreen(ctx: CanvasRenderingContext2D, tick: number) {
  ctx.fillStyle = "#101726";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#1c263b";
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = "#b9a6ff";
  ctx.font = "bold 18px monospace";
  ctx.fillText("training_loss • epoch 48/50", 20, 27);

  ctx.strokeStyle = "rgba(185, 166, 255, 0.2)";
  ctx.lineWidth = 1;
  for (let y = 80; y <= 280; y += 50) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(476, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#7fe7ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const x = 36 + i * 22;
    const wave = Math.sin((i + tick) * 0.4) * 5;
    const y = 95 + (1 - Math.exp(-i * 0.16)) * 165 + wave;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = "#6ee7b7";
  ctx.font = "17px monospace";
  ctx.fillText("[OK] val_roc_auc: 0.892  loss: 0.184", 30, 345);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText("[INFO] checkpoint saved -> weights.pt", 30, 380);
  ctx.fillStyle = "#7fe7ff";
  ctx.fillText("[STREAM] tokens/s: 142 • healthy", 30, 415);
}

export function drawDashboardScreen(ctx: CanvasRenderingContext2D, tick: number) {
  ctx.fillStyle = "#11192c";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#1e2940";
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = "#7fe7ff";
  ctx.font = "bold 18px monospace";
  ctx.fillText("gpu_cluster • monitor", 20, 27);

  const bars = [0.68, 0.84, 0.72, 0.91, 0.56, 0.79];
  bars.forEach((val, idx) => {
    const h = (val + Math.sin(tick * 0.5 + idx) * 0.06) * 210;
    const x = 44 + idx * 72;
    ctx.fillStyle = idx % 2 === 0 ? "#7fe7ff" : "#b9a6ff";
    ctx.fillRect(x, 300 - h, 46, h);
  });

  ctx.fillStyle = "#f1f5f9";
  ctx.font = "bold 20px monospace";
  ctx.fillText("4x GPU • TEMP 61C • OK", 36, 365);
  ctx.fillStyle = "#b9a6ff";
  ctx.font = "18px monospace";
  ctx.fillText("VRAM: 78.4 / 96 GB", 36, 405);
}

export function createQuiltedDuvetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f8f7fb";
  ctx.fillRect(0, 0, 512, 512);

  const step = 64;
  for (let x = 0; x < 512; x += step) {
    for (let y = 0; y < 512; y += step) {
      const grad = ctx.createRadialGradient(
        x + step / 2,
        y + step / 2,
        6,
        x + step / 2,
        y + step / 2,
        step * 0.72
      );
      grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      grad.addColorStop(1, "rgba(186, 186, 206, 0.25)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, step, step);

      ctx.strokeStyle = "rgba(165, 166, 188, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, step, step);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGpuRackFrontTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  // Matte charcoal cabinet interior
  ctx.fillStyle = "#161a22";
  ctx.fillRect(0, 0, 512, 1024);

  // Top dark louver/exhaust grille panel
  ctx.fillStyle = "#1f2430";
  ctx.fillRect(48, 28, 416, 175);
  ctx.strokeStyle = "#11141b";
  ctx.lineWidth = 3;
  for (let y = 40; y < 196; y += 10) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(456, y);
    ctx.stroke();
  }

  // Dense horizontal GPU compute blades (8 rows)
  for (let i = 0; i < 8; i++) {
    const by = 225 + i * 76;
    // Brushed silver faceplate
    ctx.fillStyle = "#aeb6c4";
    ctx.fillRect(62, by, 388, 24);
    ctx.fillStyle = "#2b3240";
    ctx.fillRect(62, by + 26, 388, 40);

    // Port grid / vents on faceplate
    ctx.fillStyle = "#181d26";
    for (let px = 86; px < 420; px += 22) {
      ctx.fillRect(px, by + 6, 14, 12);
    }

    // Status LEDs (tiny cyan/green dots)
    ctx.fillStyle = i % 2 === 0 ? "#22d3ee" : "#4ade80";
    ctx.fillRect(72, by + 8, 6, 6);
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(432, by + 8, 6, 6);

    // Red/blue quick-disconnect fitting dots on left/right sides
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(42, by + 8, 12, 12);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(42, by + 34, 12, 12);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(458, by + 8, 12, 12);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(458, by + 34, 12, 12);

    // Subtle looping black interconnect cables across bay
    ctx.strokeStyle = "#0f131a";
    ctx.lineWidth = 5;
    for (let c = 0; c < 4; c++) {
      const cx = 110 + c * 82;
      ctx.beginPath();
      ctx.moveTo(cx, by + 22);
      ctx.quadraticCurveTo(cx + 28, by + 56, cx + 62, by + 24);
      ctx.stroke();
    }
  }

  // Bottom silver power/control shelf with bright blue LCD status screen
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(54, 862, 404, 118);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(108, 882, 142, 76);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(116, 890, 126, 60);
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 14px monospace";
  ctx.fillText("8x GPU OK", 128, 916);
  ctx.fillText("TEMP 54C", 128, 938);

  // Small breakers / vents on right of bottom shelf
  ctx.fillStyle = "#334155";
  for (let bx = 276; bx < 430; bx += 26) {
    ctx.fillRect(bx, 888, 18, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
