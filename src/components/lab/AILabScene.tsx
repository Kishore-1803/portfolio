"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  createAboutWhiteboardTexture,
  createArcadeScreenTexture,
  createCornerAoTexture,
  createGpuRackFrontTexture,
  createKeyboardTexture,
  createMarbleTileTexture,
  createPcFrontRgbTexture,
  createQuiltedDuvetTexture,
  createRgbFanTexture,
  createShaggyRugTexture,
  createSkyTexture,
  createTabletScreenTexture,
  createWallNoiseTexture,
  createWavePosterTexture,
  drawCodeScreen,
  drawDashboardScreen,
  drawLossScreen,
} from "./labTextures";
import styles from "../../app/styles/Home.module.css";

const LabPostprocessing = lazy(() => import("./LabPostprocessing"));

// Single flag to toggle postprocessing quickly for testing
const ENABLE_POSTPROCESSING = false;

export type LabStation = "projects" | "experience" | "contact" | "arcade";

interface AILabSceneProps {
  theme: string;
  activeStation: LabStation | null;
  onSelectStation: (station: LabStation) => void;
  onToggleTheme: () => void;
  isActive: boolean;
}

const STATION_CAMERAS: Record<
  LabStation,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  projects: { pos: [-1.45, 1.75, -0.85], target: [-1.85, 1.15, -3.18] },
  experience: { pos: [-0.35, 1.65, -0.95], target: [0.82, 1.05, -3.18] },
  contact: { pos: [1.35, 1.65, 1.35], target: [3.25, 1.05, 3.25] },
  arcade: { pos: [1.05, 1.55, 1.45], target: [1.05, 1.3, 3.65] },
};

const OVERVIEW_TARGET = new THREE.Vector3(0.25, 1.35, -1.65);

// Hard interior bounds so the camera can never exit the room walls, floor, or ceiling
const ROOM_CAM_BOUNDS = {
  minX: -4.1,
  maxX: 3.85,
  minY: 0.7,
  maxY: 3.65,
  minZ: -3.4,
  maxZ: 3.75,
};

function clampInsideRoom(v: THREE.Vector3) {
  v.x = THREE.MathUtils.clamp(v.x, ROOM_CAM_BOUNDS.minX, ROOM_CAM_BOUNDS.maxX);
  v.y = THREE.MathUtils.clamp(v.y, ROOM_CAM_BOUNDS.minY, ROOM_CAM_BOUNDS.maxY);
  v.z = THREE.MathUtils.clamp(v.z, ROOM_CAM_BOUNDS.minZ, ROOM_CAM_BOUNDS.maxZ);
}

function BlenderModel({
  url,
  castShadow = true,
  receiveShadow = true,
}: {
  url: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const { scene } = useGLTF(url);
  useEffect(() => {
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
      }
    });
  }, [scene, castShadow, receiveShadow]);
  return <primitive object={scene} />;
}

useGLTF.preload("/models/chair.glb");
useGLTF.preload("/models/plant.glb");
useGLTF.preload("/models/arcade.glb");
useGLTF.preload("/models/bed.glb");
useGLTF.preload("/models/desk_setup.glb");
useGLTF.preload("/models/gpu_stack.glb");
useGLTF.preload("/models/contact_console.glb");
useGLTF.preload("/models/ceiling_fan_blades.glb");
useGLTF.preload("/models/pc_tower.glb");
useGLTF.preload("/models/peripherals.glb");
useGLTF.preload("/models/door.glb");
useGLTF.preload("/models/ac_housing.glb");
useGLTF.preload("/models/room_fill.glb");
useGLTF.preload("/models/window_frame.glb");
useGLTF.preload("/models/door_wall_decor.glb");
useGLTF.preload("/models/ceiling_design.glb");

function FloatingStationLabel({
  title,
  visible,
  hovered,
}: {
  title: string;
  visible: boolean;
  hovered: boolean;
}) {
  if (!visible) return null;
  return (
    <Html center distanceFactor={9.5} zIndexRange={[20, 0]}>
      <div
        className={`${styles.labFloatingLabel} ${hovered ? styles.labFloatingLabelActive : ""}`}
      >
        <span className={styles.labPulseDot} />
        <span>{title}</span>
      </div>
    </Html>
  );
}

function LedStrip({
  position,
  args,
  color,
  intensity,
  isLight,
}: {
  position: [number, number, number];
  args: [number, number, number];
  color: string;
  intensity: number;
  isLight: boolean;
}) {
  const glowArgs: [number, number, number] = [
    args[0] + 0.06,
    args[1] + 0.06,
    Math.max(0.015, args[2] - 0.01),
  ];
  return (
    <group position={position}>
      {/* Subtle outer wall-wash glow so strips read as lit even in daylight */}
      <mesh position={[0, 0, -0.008]}>
        <boxGeometry args={glowArgs} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isLight ? 0.24 : 0.36}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <boxGeometry args={args} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive={color}
          emissiveIntensity={intensity}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function TrianglePanel({
  position,
  color,
  intensity,
}: {
  position: [number, number, number];
  color: string;
  intensity: number;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0, -0.006]}>
        <circleGeometry args={[0.34, 3]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.29, 3]} />
        <meshStandardMaterial
          color="#f5f8ff"
          emissive={color}
          emissiveIntensity={intensity}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function CircularFan({
  fanRef,
  radius = 0.072,
}: {
  fanRef: (el: THREE.Group | null) => void;
  radius?: number;
}) {
  return (
    <group>
      <mesh>
        <torusGeometry args={[radius, radius * 0.12, 8, 20]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.28} />
      </mesh>
      <group ref={fanRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.28, radius * 0.28, 0.015, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((b) => {
          const angle = (b / 6) * Math.PI * 2;
          return (
            <mesh
              key={b}
              position={[Math.cos(angle) * radius * 0.56, Math.sin(angle) * radius * 0.56, 0]}
              rotation={[0.28, 0, angle + 0.35]}
            >
              <boxGeometry args={[radius * 0.58, radius * 0.25, 0.006]} />
              <meshStandardMaterial color="#64748b" metalness={0.45} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function BedroomLabWorld({
  theme,
  activeStation,
  onSelectStation,
  onToggleTheme,
}: {
  theme: string;
  activeStation: LabStation | null;
  onSelectStation: (station: LabStation) => void;
  onToggleTheme: () => void;
}) {
  const { camera, gl } = useThree();
  const [hovered, setHovered] = useState<LabStation | null>(null);
  const isLight = theme === "light";

  // First-person walkthrough state (starts inside the room at eye level)
  const playerPosRef = useRef(new THREE.Vector3(-2.4, 1.75, 2.3));
  const yawRef = useRef(-0.62); // facing toward Desk, GPU Rack & Bed
  const pitchRef = useRef(-0.08);
  const dragRef = useRef({ dragging: false, x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const desiredPosRef = useRef(new THREE.Vector3(-2.4, 1.75, 2.3));
  const desiredLookRef = useRef(OVERVIEW_TARGET.clone());
  const lookTargetRef = useRef(OVERVIEW_TARGET.clone());
  const forwardRef = useRef(new THREE.Vector3());
  const rightRef = useRef(new THREE.Vector3());
  const moveVecRef = useRef(new THREE.Vector3());
  const upVecRef = useRef(new THREE.Vector3(0, 1, 0));

  // Animated refs
  const ceilingFanRef = useRef<THREE.Group>(null);
  const gpuFanRefs = useRef<(THREE.Group | null)[]>([]);
  const pcFanRefs = useRef<(THREE.Group | null)[]>([]);
  const gpuLedRef = useRef<THREE.Mesh>(null);
  const holoEnvRef = useRef<THREE.Group>(null);
  const blindsRef = useRef<THREE.InstancedMesh>(null);
  const [acOn, setAcOn] = useState(false);
  const [acTemp, setAcTemp] = useState(22);
  const acFlapRef = useRef<THREE.Mesh>(null);
  const acAirRefs = useRef<(THREE.Mesh | null)[]>([]);
  const [acDisplayTex, setAcDisplayTex] = useState<THREE.CanvasTexture | null>(null);
  const [remoteDisplayTex, setRemoteDisplayTex] = useState<THREE.CanvasTexture | null>(null);
  const [clockTex, setClockTex] = useState<THREE.CanvasTexture | null>(null);
  const [paintMountainTex, setPaintMountainTex] = useState<THREE.CanvasTexture | null>(null);
  const [paintCosmosTex, setPaintCosmosTex] = useState<THREE.CanvasTexture | null>(null);

  const acCanvasRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null>(null);
  const remCanvasRef = useRef<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } | null>(null);

  useEffect(() => {
    const acCanvas = document.createElement("canvas");
    acCanvas.width = 512;
    acCanvas.height = 160;
    const acCtx = acCanvas.getContext("2d")!;
    const at = new THREE.CanvasTexture(acCanvas);
    at.colorSpace = THREE.SRGBColorSpace;
    acCanvasRef.current = { canvas: acCanvas, ctx: acCtx, tex: at };
    setAcDisplayTex(at);

    const remCanvas = document.createElement("canvas");
    remCanvas.width = 256;
    remCanvas.height = 148;
    const remCtx = remCanvas.getContext("2d")!;
    const rt = new THREE.CanvasTexture(remCanvas);
    rt.colorSpace = THREE.SRGBColorSpace;
    remCanvasRef.current = { canvas: remCanvas, ctx: remCtx, tex: rt };
    setRemoteDisplayTex(rt);

    // ─── Live Real-Time Wall Clock CanvasTexture ───
    const clkCanvas = document.createElement("canvas");
    clkCanvas.width = 512;
    clkCanvas.height = 512;
    const clkCtx = clkCanvas.getContext("2d")!;
    const drawClock = () => {
      const now = new Date();
      const cx = 256;
      const cy = 256;
      clkCtx.clearRect(0, 0, 512, 512);
      // Warm matte off-white dial
      const grad = clkCtx.createRadialGradient(cx, cy - 40, 20, cx, cy, 250);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(1, "#e6e9f0");
      clkCtx.fillStyle = grad;
      clkCtx.beginPath();
      clkCtx.arc(cx, cy, 248, 0, Math.PI * 2);
      clkCtx.fill();

      // Subtle inner ring
      clkCtx.strokeStyle = "#cbd5e1";
      clkCtx.lineWidth = 4;
      clkCtx.beginPath();
      clkCtx.arc(cx, cy, 224, 0, Math.PI * 2);
      clkCtx.stroke();

      // 60 minute ticks + 12 hour ticks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isHour = i % 5 === 0;
        const rIn = isHour ? 196 : 210;
        const rOut = 224;
        clkCtx.strokeStyle = isHour ? "#1e293b" : "#94a3b8";
        clkCtx.lineWidth = isHour ? 7 : 3;
        clkCtx.beginPath();
        clkCtx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        clkCtx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        clkCtx.stroke();
      }

      // Crisp 12 / 3 / 6 / 9 numerals
      clkCtx.fillStyle = "#1e293b";
      clkCtx.font = "bold 40px sans-serif";
      clkCtx.textAlign = "center";
      clkCtx.textBaseline = "middle";
      clkCtx.fillText("12", cx, cy - 156);
      clkCtx.fillText("3", cx + 158, cy);
      clkCtx.fillText("6", cx, cy + 158);
      clkCtx.fillText("9", cx - 158, cy);

      const sec = now.getSeconds();
      const min = now.getMinutes() + sec / 60;
      const hr = (now.getHours() % 12) + min / 60;

      // Hour hand
      const hrA = (hr / 12) * Math.PI * 2 - Math.PI / 2;
      clkCtx.strokeStyle = "#0f172a";
      clkCtx.lineWidth = 14;
      clkCtx.lineCap = "round";
      clkCtx.beginPath();
      clkCtx.moveTo(cx - Math.cos(hrA) * 26, cy - Math.sin(hrA) * 26);
      clkCtx.lineTo(cx + Math.cos(hrA) * 112, cy + Math.sin(hrA) * 112);
      clkCtx.stroke();

      // Minute hand
      const minA = (min / 60) * Math.PI * 2 - Math.PI / 2;
      clkCtx.strokeStyle = "#1e293b";
      clkCtx.lineWidth = 10;
      clkCtx.beginPath();
      clkCtx.moveTo(cx - Math.cos(minA) * 32, cy - Math.sin(minA) * 32);
      clkCtx.lineTo(cx + Math.cos(minA) * 168, cy + Math.sin(minA) * 168);
      clkCtx.stroke();

      // Second hand (sleek cyan-teal accent)
      const secA = (sec / 60) * Math.PI * 2 - Math.PI / 2;
      clkCtx.strokeStyle = "#0284c7";
      clkCtx.lineWidth = 5;
      clkCtx.beginPath();
      clkCtx.moveTo(cx - Math.cos(secA) * 38, cy - Math.sin(secA) * 38);
      clkCtx.lineTo(cx + Math.cos(secA) * 188, cy + Math.sin(secA) * 188);
      clkCtx.stroke();

      // Center brass pin
      clkCtx.fillStyle = "#d4af37";
      clkCtx.beginPath();
      clkCtx.arc(cx, cy, 13, 0, Math.PI * 2);
      clkCtx.fill();
      clkCtx.fillStyle = "#0f172a";
      clkCtx.beginPath();
      clkCtx.arc(cx, cy, 5, 0, Math.PI * 2);
      clkCtx.fill();
    };
    drawClock();
    const ct = new THREE.CanvasTexture(clkCanvas);
    ct.colorSpace = THREE.SRGBColorSpace;
    setClockTex(ct);
    const clkTimer = setInterval(() => {
      drawClock();
      ct.needsUpdate = true;
    }, 1000);

    // ─── Painting 1: Twilight Alpine Horizon (left wall gallery frame 0) ───
    const mCanvas = document.createElement("canvas");
    mCanvas.width = 460;
    mCanvas.height = 700;
    const mc = mCanvas.getContext("2d")!;
    // Dusk sky gradient
    const skyG = mc.createLinearGradient(0, 0, 0, 440);
    skyG.addColorStop(0, "#171f3b");
    skyG.addColorStop(0.45, "#3b3a6e");
    skyG.addColorStop(0.78, "#c87d8a");
    skyG.addColorStop(1, "#f6c28b");
    mc.fillStyle = skyG;
    mc.fillRect(0, 0, 460, 440);
    // Stars
    for (let s = 0; s < 38; s++) {
      const sx = ((s * 97) % 440) + 10;
      const sy = ((s * 53) % 210) + 12;
      mc.fillStyle = `rgba(255,255,255,${0.35 + (s % 5) * 0.14})`;
      mc.beginPath();
      mc.arc(sx, sy, (s % 3) * 0.7 + 0.8, 0, Math.PI * 2);
      mc.fill();
    }
    // Glowing crescent moon
    mc.fillStyle = "#fff4d6";
    mc.beginPath();
    mc.arc(330, 128, 38, 0, Math.PI * 2);
    mc.fill();
    mc.fillStyle = "#22294d";
    mc.beginPath();
    mc.arc(344, 118, 34, 0, Math.PI * 2);
    mc.fill();
    // Distant misty mountain ridge
    mc.fillStyle = "#524678";
    mc.beginPath();
    mc.moveTo(0, 440);
    mc.lineTo(0, 320);
    mc.lineTo(95, 255);
    mc.lineTo(195, 315);
    mc.lineTo(310, 228);
    mc.lineTo(410, 298);
    mc.lineTo(460, 275);
    mc.lineTo(460, 440);
    mc.closePath();
    mc.fill();
    // Mid ridge
    mc.fillStyle = "#2f2c52";
    mc.beginPath();
    mc.moveTo(0, 440);
    mc.lineTo(0, 365);
    mc.lineTo(130, 290);
    mc.lineTo(255, 360);
    mc.lineTo(365, 305);
    mc.lineTo(460, 355);
    mc.lineTo(460, 440);
    mc.closePath();
    mc.fill();
    // Foreground dark ridge
    mc.fillStyle = "#181a30";
    mc.beginPath();
    mc.moveTo(0, 445);
    mc.lineTo(0, 395);
    mc.lineTo(85, 358);
    mc.lineTo(175, 408);
    mc.lineTo(320, 382);
    mc.lineTo(460, 350);
    mc.lineTo(460, 445);
    mc.closePath();
    mc.fill();
    // Tranquil lake reflection
    const lakeG = mc.createLinearGradient(0, 440, 0, 700);
    lakeG.addColorStop(0, "#e2a288");
    lakeG.addColorStop(0.28, "#474170");
    lakeG.addColorStop(1, "#12172a");
    mc.fillStyle = lakeG;
    mc.fillRect(0, 440, 460, 260);
    // Shimmering water lines
    for (let w = 0; w < 22; w++) {
      mc.fillStyle = `rgba(255,224,186,${0.18 - w * 0.006})`;
      mc.fillRect(190 + ((w * 29) % 140) - 70, 452 + w * 10, 65 - (w % 4) * 12, 2.5);
    }
    const mt = new THREE.CanvasTexture(mCanvas);
    mt.colorSpace = THREE.SRGBColorSpace;
    setPaintMountainTex(mt);

    // ─── Painting 2: Neural Cosmos (left wall gallery frame 1) ───
    const cCanvas = document.createElement("canvas");
    cCanvas.width = 460;
    cCanvas.height = 700;
    const cc = cCanvas.getContext("2d")!;
    const bgG = cc.createLinearGradient(0, 0, 460, 700);
    bgG.addColorStop(0, "#0b1426");
    bgG.addColorStop(0.5, "#152b47");
    bgG.addColorStop(1, "#2a1e47");
    cc.fillStyle = bgG;
    cc.fillRect(0, 0, 460, 700);
    // Soft glowing nebula washes
    const neb1 = cc.createRadialGradient(160, 250, 20, 160, 250, 220);
    neb1.addColorStop(0, "rgba(56,189,248,0.38)");
    neb1.addColorStop(1, "rgba(56,189,248,0)");
    cc.fillStyle = neb1;
    cc.fillRect(0, 0, 460, 700);
    const neb2 = cc.createRadialGradient(310, 460, 20, 310, 460, 210);
    neb2.addColorStop(0, "rgba(192,132,252,0.36)");
    neb2.addColorStop(1, "rgba(192,132,252,0)");
    cc.fillStyle = neb2;
    cc.fillRect(0, 0, 460, 700);
    // Fine gold orbital arcs
    cc.strokeStyle = "rgba(253,224,142,0.42)";
    cc.lineWidth = 2;
    cc.beginPath();
    cc.ellipse(230, 350, 155, 240, -0.35, 0, Math.PI * 2);
    cc.stroke();
    cc.strokeStyle = "rgba(125,211,252,0.35)";
    cc.beginPath();
    cc.ellipse(230, 350, 185, 115, 0.42, 0, Math.PI * 2);
    cc.stroke();
    // Constellation nodes & glowing connections
    const nodes: [number, number][] = [
      [110, 160], [210, 120], [320, 190], [160, 280],
      [270, 260], [350, 340], [120, 410], [230, 360],
      [300, 480], [180, 540], [340, 590], [100, 610],
    ];
    cc.strokeStyle = "rgba(186,230,253,0.48)";
    cc.lineWidth = 1.8;
    const edges: [number, number][] = [
      [0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[3,7],[4,7],[5,7],
      [6,7],[7,8],[6,9],[8,9],[8,10],[9,11],[5,8],[2,4]
    ];
    for (const [a, b] of edges) {
      cc.beginPath();
      cc.moveTo(nodes[a][0], nodes[a][1]);
      cc.lineTo(nodes[b][0], nodes[b][1]);
      cc.stroke();
    }
    for (let i = 0; i < nodes.length; i++) {
      const [nx, ny] = nodes[i];
      cc.fillStyle = i % 3 === 0 ? "#fde68a" : "#7fe7ff";
      cc.beginPath();
      cc.arc(nx, ny, i === 7 ? 11 : 6.5, 0, Math.PI * 2);
      cc.fill();
      cc.fillStyle = "#ffffff";
      cc.beginPath();
      cc.arc(nx, ny, i === 7 ? 5 : 2.8, 0, Math.PI * 2);
      cc.fill();
    }
    const cst = new THREE.CanvasTexture(cCanvas);
    cst.colorSpace = THREE.SRGBColorSpace;
    setPaintCosmosTex(cst);

    return () => {
      clearInterval(clkTimer);
      at.dispose();
      rt.dispose();
      ct.dispose();
      mt.dispose();
      cst.dispose();
      acCanvasRef.current = null;
      remCanvasRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (acCanvasRef.current) {
      const { ctx: acCtx, tex: at } = acCanvasRef.current;
      acCtx.fillStyle = "#f4f6fa";
      acCtx.fillRect(0, 0, 512, 160);

      // Subtle minimal left brand badge
      acCtx.fillStyle = "#0284c7";
      acCtx.fillRect(36, 40, 62, 18);
      acCtx.fillStyle = "#ffffff";
      acCtx.font = "bold 10px sans-serif";
      acCtx.textAlign = "center";
      acCtx.fillText("AI COOL", 67, 53);

      // Centered hidden-LED temperature digits when ON
      if (acOn) {
        acCtx.fillStyle = acTemp <= 20 ? "#0284c7" : acTemp <= 25 ? "#0ea5e9" : "#f59e0b";
        acCtx.font = "bold 52px monospace";
        acCtx.textAlign = "center";
        acCtx.fillText(`${acTemp}°C`, 256, 98);
      }
      at.needsUpdate = true;
    }

    if (remCanvasRef.current) {
      const { ctx: remCtx, tex: rt } = remCanvasRef.current;
      remCtx.fillStyle = acOn ? "#dce7e4" : "#cbd5e1";
      remCtx.fillRect(0, 0, 256, 148);
      remCtx.strokeStyle = "#64748b";
      remCtx.lineWidth = 4;
      remCtx.strokeRect(2, 2, 252, 144);

      remCtx.fillStyle = "#334155";
      remCtx.fillRect(10, 10, 236, 24);
      remCtx.fillStyle = "#f8fafc";
      remCtx.font = "bold 13px monospace";
      remCtx.textAlign = "left";
      remCtx.fillText("MODE  SPEED  SWING", 18, 27);
      remCtx.fillText("TEMP", 192, 27);

      remCtx.fillStyle = acOn ? "#0f172a" : "#64748b";
      remCtx.font = "bold 20px monospace";
      remCtx.fillText(acOn ? "COOL" : "OFF", 18, 76);
      remCtx.font = "15px monospace";
      remCtx.fillText(acOn ? "AUTO" : "---", 20, 104);

      remCtx.strokeStyle = "#334155";
      remCtx.lineWidth = 3;
      remCtx.strokeRect(142, 42, 98, 92);
      remCtx.fillStyle = acOn ? "#0f172a" : "#64748b";
      remCtx.font = "bold 54px monospace";
      remCtx.textAlign = "center";
      remCtx.fillText(acOn ? `${acTemp}` : "--", 186, 102);
      remCtx.font = "bold 16px monospace";
      remCtx.fillText("°C", 224, 122);
      rt.needsUpdate = true;
    }
  }, [acOn, acTemp, acDisplayTex, remoteDisplayTex]);

  const palette = isLight
    ? {
        bg: "#dfddd8",
        wall: "#eceae6",
        trim: "#ffffff",
        deskWood: "#c69f78",
        lavender: "#b9a6ff",
        cyan: "#7fe7ff",
      }
    : {
        bg: "#181d2b",
        wall: "#313950",
        trim: "#404a66",
        deskWood: "#a6825e",
        lavender: "#b9a6ff",
        cyan: "#7fe7ff",
      };

  // StrictMode-safe texture creation in useEffect
  type LabTextures = {
    marble: THREE.CanvasTexture;
    wallTex: THREE.CanvasTexture;
    rug: THREE.CanvasTexture;
    sky: THREE.CanvasTexture;
    wavePoster: THREE.CanvasTexture;
    cornerAo: THREE.CanvasTexture;
    duvet: THREE.CanvasTexture;
    tabletTex: THREE.CanvasTexture;
    gpuRackTex: THREE.CanvasTexture;
    aboutBoardTex: THREE.CanvasTexture;
    arcadeTex: THREE.CanvasTexture;
    pcFrontTex: THREE.CanvasTexture;
    rgbFanTex: THREE.CanvasTexture;
    keyboardTex: THREE.CanvasTexture;
    codeTex: THREE.CanvasTexture;
    lossTex: THREE.CanvasTexture;
    dashTex: THREE.CanvasTexture;
  };
  const [textures, setTextures] = useState<LabTextures | null>(null);

  useEffect(() => {
    const marble = createMarbleTileTexture();
    const wallTex = createWallNoiseTexture(palette.wall);
    const rug = createShaggyRugTexture(isLight);
    const sky = createSkyTexture(isLight);
    const wavePoster = createWavePosterTexture();
    const cornerAo = createCornerAoTexture();
    const duvet = createQuiltedDuvetTexture();
    const tabletTex = createTabletScreenTexture();
    const gpuRackTex = createGpuRackFrontTexture();
    const aboutBoardTex = createAboutWhiteboardTexture();
    const arcadeTex = createArcadeScreenTexture();
    const pcFrontTex = createPcFrontRgbTexture();
    const rgbFanTex = createRgbFanTexture();
    const keyboardTex = createKeyboardTexture();

    const codeCanvas = document.createElement("canvas");
    codeCanvas.width = 512;
    codeCanvas.height = 512;
    const codeCtx = codeCanvas.getContext("2d")!;
    drawCodeScreen(codeCtx, 0);
    const codeTex = new THREE.CanvasTexture(codeCanvas);
    codeTex.colorSpace = THREE.SRGBColorSpace;

    const lossCanvas = document.createElement("canvas");
    lossCanvas.width = 512;
    lossCanvas.height = 512;
    const lossCtx = lossCanvas.getContext("2d")!;
    drawLossScreen(lossCtx, 0);
    const lossTex = new THREE.CanvasTexture(lossCanvas);
    lossTex.colorSpace = THREE.SRGBColorSpace;

    const dashCanvas = document.createElement("canvas");
    dashCanvas.width = 512;
    dashCanvas.height = 512;
    const dashCtx = dashCanvas.getContext("2d")!;
    drawDashboardScreen(dashCtx, 0);
    const dashTex = new THREE.CanvasTexture(dashCanvas);
    dashTex.colorSpace = THREE.SRGBColorSpace;

    setTextures({
      marble,
      wallTex,
      rug,
      sky,
      wavePoster,
      cornerAo,
      duvet,
      tabletTex,
      gpuRackTex,
      aboutBoardTex,
      arcadeTex,
      pcFrontTex,
      rgbFanTex,
      keyboardTex,
      codeTex,
      lossTex,
      dashTex,
    });

    let step = 0;
    const id = setInterval(() => {
      step += 1;
      drawCodeScreen(codeCtx, step);
      codeTex.needsUpdate = true;
      drawLossScreen(lossCtx, step);
      lossTex.needsUpdate = true;
      drawDashboardScreen(dashCtx, step);
      dashTex.needsUpdate = true;
    }, 650);

    return () => {
      clearInterval(id);
      marble.dispose();
      wallTex.dispose();
      rug.dispose();
      sky.dispose();
      wavePoster.dispose();
      cornerAo.dispose();
      duvet.dispose();
      tabletTex.dispose();
      gpuRackTex.dispose();
      aboutBoardTex.dispose();
      arcadeTex.dispose();
      pcFrontTex.dispose();
      rgbFanTex.dispose();
      keyboardTex.dispose();
      codeTex.dispose();
      lossTex.dispose();
      dashTex.dispose();
    };
  }, [palette.wall, isLight]);

  // Neon wavy line geometry on right wall
  const [waveGeo, setWaveGeo] = useState<THREE.TubeGeometry | null>(null);
  useEffect(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, -0.95),
      new THREE.Vector3(0, 0.28, -0.58),
      new THREE.Vector3(0, -0.22, -0.18),
      new THREE.Vector3(0, 0.25, 0.24),
      new THREE.Vector3(0, -0.18, 0.65),
      new THREE.Vector3(0, 0.14, 0.98),
    ]);
    const g = new THREE.TubeGeometry(curve, 48, 0.028, 8, false);
    setWaveGeo(g);
    return () => g.dispose();
  }, []);

  // Envelope V-flap outline (2 pairs of points)
  const [flapGeo, setFlapGeo] = useState<THREE.BufferGeometry | null>(null);
  useEffect(() => {
    const pts = [
      new THREE.Vector3(-0.16, 0.095, 0.018),
      new THREE.Vector3(0, -0.015, 0.018),
      new THREE.Vector3(0, -0.015, 0.018),
      new THREE.Vector3(0.16, 0.095, 0.018),
    ];
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    setFlapGeo(g);
    return () => g.dispose();
  }, []);

  // Instanced horizontal blind slats
  const slatCount = 18;
  useEffect(() => {
    const mesh = blindsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const tilt = isLight ? 0.22 : 1.32;
    for (let i = 0; i < slatCount; i++) {
      dummy.position.set(0, -0.82 + i * 0.098, 0.02);
      dummy.rotation.set(tilt, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [isLight, textures]);

  // Cursor feedback
  useEffect(() => {
    gl.domElement.style.cursor = hovered ? "pointer" : "grab";
    return () => {
      gl.domElement.style.cursor = "auto";
    };
  }, [hovered, gl]);

  // Drag to look around + WASD / Arrow keys to walk + Scroll wheel to step forward/back
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      dragRef.current = { dragging: true, x: e.clientX, y: e.clientY };
      if (!hovered) dom.style.cursor = "grabbing";
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.dragging || activeStation) return;
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;

      yawRef.current -= dx * 0.0045;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current - dy * 0.004,
        -0.75,
        0.72
      );
    };
    const onPointerUp = () => {
      dragRef.current.dragging = false;
      if (!hovered) dom.style.cursor = "grab";
    };
    const onWheel = (e: WheelEvent) => {
      if (activeStation) return;
      e.preventDefault();
      // Step forward / backward along look direction (horizontal)
      const fwd = new THREE.Vector3(
        Math.sin(yawRef.current),
        0,
        -Math.cos(yawRef.current)
      );
      playerPosRef.current.addScaledVector(fwd, -e.deltaY * 0.0025);
      clampInsideRoom(playerPosRef.current);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeStation ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "shift",
        ].includes(key)
      ) {
        if (key.startsWith("arrow")) e.preventDefault();
        keysRef.current.add(key);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysRef.current.clear();

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [gl, activeStation, hovered]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const lerpFactor = 1 - Math.exp(-7.5 * dt);

    if (activeStation) {
      const targetCam = STATION_CAMERAS[activeStation];
      desiredPosRef.current.set(...targetCam.pos);
      desiredLookRef.current.set(...targetCam.target);
    } else {
      const keys = keysRef.current;
      const forwardInput =
        (keys.has("w") || keys.has("arrowup") ? 1 : 0) -
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      const strafeInput =
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("arrowleft") ? 1 : 0);

      const isMoving = forwardInput !== 0 || strafeInput !== 0;
      const speed = keys.has("shift") ? 4.2 : 2.6;

      // Compute horizontal forward & right vectors from yaw
      forwardRef.current
        .set(Math.sin(yawRef.current), 0, -Math.cos(yawRef.current))
        .normalize();
      rightRef.current
        .crossVectors(forwardRef.current, upVecRef.current)
        .normalize();

      if (isMoving) {
        moveVecRef.current
          .set(0, 0, 0)
          .addScaledVector(forwardRef.current, forwardInput)
          .addScaledVector(rightRef.current, strafeInput)
          .normalize()
          .multiplyScalar(speed * dt);
        playerPosRef.current.add(moveVecRef.current);
        clampInsideRoom(playerPosRef.current);
      }

      const bob = isMoving ? Math.sin(t * 9.5) * 0.025 : 0;
      desiredPosRef.current.set(
        playerPosRef.current.x,
        playerPosRef.current.y + bob,
        playerPosRef.current.z
      );

      const cosPitch = Math.cos(pitchRef.current);
      desiredLookRef.current.set(
        desiredPosRef.current.x + Math.sin(yawRef.current) * cosPitch * 3.0,
        desiredPosRef.current.y + Math.sin(pitchRef.current) * 3.0,
        desiredPosRef.current.z - Math.cos(yawRef.current) * cosPitch * 3.0
      );
    }

    // Never allow walking/zooming outside the room
    clampInsideRoom(desiredPosRef.current);
    camera.position.lerp(desiredPosRef.current, lerpFactor);
    clampInsideRoom(camera.position);
    lookTargetRef.current.lerp(desiredLookRef.current, lerpFactor);
    camera.lookAt(lookTargetRef.current);

    if (ceilingFanRef.current) ceilingFanRef.current.rotation.y += dt * 1.1;

    gpuFanRefs.current.forEach((fan, i) => {
      if (fan) fan.rotation.z -= dt * (7.5 + (i % 3) * 0.9);
    });
    pcFanRefs.current.forEach((fan) => {
      if (fan) fan.rotation.z -= dt * 8.5;
    });

    if (gpuLedRef.current) {
      const m = gpuLedRef.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = Math.sin(t * 4.5) > 0 ? 1.8 : 0.35;
    }

    if (holoEnvRef.current) {
      holoEnvRef.current.position.y = 1.32 + Math.sin(t * 2.1) * 0.05;
      holoEnvRef.current.quaternion.copy(camera.quaternion);
    }

    // AC vent flap open/close + cool air streams when ON
    if (acFlapRef.current) {
      const targetRot = acOn ? 0.65 : 0;
      acFlapRef.current.rotation.z += (targetRot - acFlapRef.current.rotation.z) * 0.1;
    }
    acAirRefs.current.forEach((stream, i) => {
      if (!stream) return;
      if (!acOn) {
        stream.visible = false;
        return;
      }
      stream.visible = true;
      const phase = (t * 0.9 + i * 0.33) % 1;
      stream.position.x = -0.26 - phase * 1.15;
      stream.position.y = -0.14 - phase * 0.72;
      (stream.material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.24;
    });
  });

  if (!textures) return null;

  return (
    <>
      <color attach="background" args={[palette.bg]} />

      {/* Bright hemisphere + soft window directional + fill */}
      <hemisphereLight args={[isLight ? "#fffdf9" : "#d8e4ff", isLight ? "#e8e3da" : "#3a3556", isLight ? 1.55 : 1.15]} />
      <ambientLight intensity={isLight ? 0.36 : 0.42} color={isLight ? "#fffcf7" : "#eef2ff"} />
      <directionalLight
        position={[-0.8, 5.6, -4.6]}
        intensity={isLight ? 1.15 : 0.65}
        color={isLight ? "#fffdf7" : "#b9a6ff"}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-4.8}
        shadow-camera-right={4.8}
        shadow-camera-top={4.6}
        shadow-camera-bottom={-4.6}
        shadow-bias={-0.0008}
      />
      <directionalLight
        position={[-5, 4, 6]}
        intensity={isLight ? 0.6 : 0.48}
        color="#eef2ff"
      />

      {/* Soft colored LED tint lights */}
      <pointLight
        position={[-2.9, 2.3, -3.2]}
        intensity={isLight ? 0.65 : 1.55}
        distance={4.5}
        color={palette.cyan}
      />
      <pointLight
        position={[3.6, 2.1, -1.6]}
        intensity={isLight ? 0.65 : 1.5}
        distance={4.8}
        color={palette.lavender}
      />
      {/* GPU Stack floor spill */}
      <pointLight
        position={[0.85, 0.55, -2.65]}
        intensity={isLight ? 0.7 : 1.6}
        distance={3.8}
        color={palette.cyan}
      />
      {/* Under-bed LED glow */}
      <pointLight
        position={[2.15, 0.25, -1.65]}
        intensity={isLight ? 0.6 : 1.45}
        distance={3.6}
        color={palette.lavender}
      />

      {/* ═════════ CUTAWAY ROOM SHELL ═════════ */}
      <group>
        {/* Glossy White Marble Tile Floor (9.6 x 8.6 for a more spacious room) */}
        <mesh position={[-0.1, -0.1, 0.15]} receiveShadow>
          <boxGeometry args={[9.6, 0.2, 8.6]} />
          <meshStandardMaterial
            map={textures.marble}
            color="#eceaf2"
            roughness={0.12}
            metalness={0.04}
          />
        </mesh>

        {/* Soft baked AO floor shadows under bed, desk, GPU stack */}
        <mesh position={[-1.85, 0.005, -3.18]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.3, 1.15]} />
          <meshBasicMaterial color="#1e1b2e" transparent opacity={isLight ? 0.07 : 0.18} depthWrite={false} />
        </mesh>
        <mesh position={[2.68, 0.005, -1.65]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.5, 2.7]} />
          <meshBasicMaterial color="#1e1b2e" transparent opacity={isLight ? 0.08 : 0.2} depthWrite={false} />
        </mesh>
        <mesh position={[0.82, 0.005, -3.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.25, 0.92]} />
          <meshBasicMaterial color="#1e1b2e" transparent opacity={isLight ? 0.09 : 0.22} depthWrite={false} />
        </mesh>

        {/* Back-Left Wall (z = -3.9) — inward FrontSide so orbiting behind doesn't block view */}
        <mesh position={[-0.1, 2.0, -3.9]} receiveShadow>
          <planeGeometry args={[9.6, 4.2]} />
          <meshStandardMaterial map={textures.wallTex} roughness={0.88} />
        </mesh>
        {/* Back-Right Wall (x = +4.4) — inward FrontSide */}
        <mesh position={[4.4, 2.0, 0.15]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[8.6, 4.2]} />
          <meshStandardMaterial map={textures.wallTex} roughness={0.88} />
        </mesh>

        {/* Left Wall OPPOSITE the Bed (x = -4.65, extra room clearance so desk never sinks into wall!) */}
        <group position={[-4.65, 0, 0.15]}>
          <mesh position={[0, 2.0, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[8.6, 4.2]} />
            <meshStandardMaterial map={textures.wallTex} roughness={0.88} />
          </mesh>
          {/* Baseboard */}
          <mesh position={[0.04, 0.09, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[8.5, 0.18]} />
            <meshStandardMaterial color={palette.trim} roughness={0.5} />
          </mesh>
          {/* Whiteboard with ABOUT ME info (facing +X into the room) */}
          <group position={[0.06, 2.15, 0.2]} rotation={[0, Math.PI / 2, 0]}>
            {/* Frame */}
            <mesh position={[0, 0, -0.02]}>
              <planeGeometry args={[3.35, 1.78]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.4} />
            </mesh>
            {/* Board surface */}
            <mesh position={[0, 0, 0]}>
              <planeGeometry args={[3.18, 1.62]} />
              <meshStandardMaterial map={textures.aboutBoardTex} roughness={0.38} />
            </mesh>
            {/* Marker tray */}
            <mesh position={[0, -0.86, 0.04]}>
              <boxGeometry args={[1.6, 0.05, 0.09]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.4} />
            </mesh>
          </group>
        </group>

        {/* Front Wall with Room DOOR (z = +4.3, inward-facing so isometric camera sees right through it!) */}
        <group position={[-0.1, 0, 4.3]}>
          <mesh position={[0, 2.0, 0]} rotation={[0, Math.PI, 0]} receiveShadow>
            <planeGeometry args={[9.6, 4.2]} />
            <meshStandardMaterial map={textures.wallTex} roughness={0.88} />
          </mesh>
          {/* Baseboard */}
          <mesh position={[0, 0.09, -0.04]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[9.5, 0.18]} />
            <meshStandardMaterial color={palette.trim} roughness={0.5} />
          </mesh>
          {/* Room Door (Blender GLB — 3D molded frame, beveled raised panels, hinges, chrome lever handle & deadbolt) */}
          <group position={[-1.4, 1.18, -0.05]} rotation={[0, Math.PI, 0]}>
            <Suspense fallback={null}>
              <BlenderModel url="/models/door.glb" />
            </Suspense>
            {/* Interactive 3D Light Switch (toggles Dark/Light mode!) */}
            <group
              position={[0.94, 0.08, 0.015]}
              onPointerOver={(e) => {
                e.stopPropagation();
                gl.domElement.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                gl.domElement.style.cursor = hovered ? "pointer" : "grab";
              }}
              onClick={(e) => {
                e.stopPropagation();
                onToggleTheme();
              }}
            >
              {/* Raised faceplate */}
              <RoundedBox args={[0.16, 0.24, 0.022]} radius={0.008}>
                <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
              </RoundedBox>
              {/* Inner bezel cutout */}
              <mesh position={[0, 0, 0.012]}>
                <boxGeometry args={[0.072, 0.13, 0.008]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.45} />
              </mesh>
              {/* Rocker toggle paddle (tilts up for Light ON, down for Dark OFF) */}
              <mesh position={[0, 0, 0.02]} rotation={[isLight ? -0.26 : 0.26, 0, 0]}>
                <boxGeometry args={[0.056, 0.11, 0.022]} />
                <meshStandardMaterial color="#ffffff" roughness={0.28} />
              </mesh>
              {/* Tiny glowing status LED */}
              <mesh position={[0, -0.09, 0.014]}>
                <sphereGeometry args={[0.009, 8, 8]} />
                <meshStandardMaterial
                  color={isLight ? "#22c55e" : "#7fe7ff"}
                  emissive={isLight ? "#22c55e" : "#7fe7ff"}
                  emissiveIntensity={1.6}
                  toneMapped={false}
                />
              </mesh>
              {/* Top & bottom screws */}
              <mesh position={[0, 0.088, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.007, 0.007, 0.006, 8]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.7} />
              </mesh>
              <mesh position={[0, -0.068, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.007, 0.007, 0.006, 8]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.7} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Ceiling / Roof (y = 4.1, downward-facing FrontSide) + Blender GLB Architectural Tray Ceiling */}
        <group position={[-0.1, 4.1, 0.15]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.6, 8.6]} />
            <meshStandardMaterial color={isLight ? "#f6f5fa" : "#2e354a"} roughness={0.9} />
          </mesh>
        </group>
        <Suspense fallback={null}>
          <BlenderModel url="/models/ceiling_design.glb" castShadow={false} />
        </Suspense>

        {/* Ceiling Edges */}
        <mesh position={[-0.1, 4.08, -3.86]}>
          <boxGeometry args={[9.6, 0.14, 0.24]} />
          <meshStandardMaterial color={palette.trim} roughness={0.6} />
        </mesh>
        <mesh position={[4.3, 4.08, 0.15]}>
          <boxGeometry args={[0.24, 0.14, 8.6]} />
          <meshStandardMaterial color={palette.trim} roughness={0.6} />
        </mesh>

        {/* White Baseboards */}
        <mesh position={[-0.1, 0.09, -3.84]}>
          <boxGeometry args={[9.4, 0.18, 0.05]} />
          <meshStandardMaterial color={palette.trim} roughness={0.5} />
        </mesh>
        <mesh position={[4.32, 0.09, 0.15]}>
          <boxGeometry args={[0.05, 0.18, 8.5]} />
          <meshStandardMaterial color={palette.trim} roughness={0.5} />
        </mesh>

        {/* Corner Indoor Potted Plant (Blender GLB — between Door & About Me whiteboard) */}
        <group position={[-3.95, 0, 3.65]}>
          <Suspense fallback={null}>
            <BlenderModel url="/models/plant.glb" />
          </Suspense>
        </group>

        {/* Blender GLB Room Fill (Bookshelf + Books + Robot + Vase, Floor Lamp, Round Pouf, Trash Bin, Gallery Art Posters) */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/room_fill.glb" />
        </Suspense>
        {/* Blender GLB Door Wall Decor (acoustic walnut slat panel behind Arcade, floating shelf + cube lamp + books + plant, clock rim, coat hook rack, cyan LED wall bar & crown molding) */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/door_wall_decor.glb" castShadow={false} />
        </Suspense>
        {/* Live Real-Time Wall Clock Dial (updates every second with system local time!) */}
        {clockTex && (
          <mesh position={[-3.12, 2.62, 4.212]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.285, 36]} />
            <meshStandardMaterial map={clockTex} roughness={0.35} />
          </mesh>
        )}
        {/* Two Real Illustrated Canvas Paintings inside the left-wall oak frames */}
        {paintMountainTex && (
          <mesh position={[-4.585, 2.22, 2.78]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.46, 0.70]} />
            <meshStandardMaterial map={paintMountainTex} roughness={0.55} />
          </mesh>
        )}
        {paintCosmosTex && (
          <mesh position={[-4.585, 2.22, 3.48]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.46, 0.70]} />
            <meshStandardMaterial map={paintCosmosTex} roughness={0.55} />
          </mesh>
        )}
        {/* Soft wash light on the door wall so the slats, clock, and door read richly in dark mode */}
        <pointLight position={[0.4, 3.1, 3.2]} intensity={isLight ? 0.3 : 0.95} distance={7.0} color="#c7d8ff" />

        {/* Warm glow from the floor lamp (matches new x=3.92, z=1.98 spot clear of LED strip) */}
        <pointLight position={[3.92, 1.66, 1.98]} intensity={isLight ? 0.45 : 1.1} distance={4.4} color="#fde68a" />

        {/* Corner AO */}
        <mesh position={[3.58, 2.0, -3.89]}>
          <planeGeometry args={[0.65, 3.9]} />
          <meshBasicMaterial map={textures.cornerAo} transparent opacity={0.55} depthWrite={false} />
        </mesh>
        <mesh position={[3.89, 2.0, -3.58]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.65, 3.9]} />
          <meshBasicMaterial map={textures.cornerAo} transparent opacity={0.55} depthWrite={false} />
        </mesh>
      </group>

      {/* ═════════ WINDOW + INSTANCED HORIZONTAL BLINDS + DAYLIGHT GLOW ═════════ */}
      <group position={[-0.75, 2.3, -3.86]}>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[2.95, 1.9]} />
          <meshBasicMaterial map={textures.sky} />
        </mesh>
        {/* Warm/bright glow behind slats */}
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[2.92, 1.88]} />
          <meshBasicMaterial
            color={isLight ? "#fffbeb" : "#60a5fa"}
            transparent
            opacity={isLight ? 0.36 : 0.14}
            depthWrite={false}
          />
        </mesh>
        {/* Blender GLB Window Casing + Sill + Mullions + Curtain Rod & Soft Pleated Side Curtains */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/window_frame.glb" castShadow={false} />
        </Suspense>
        <instancedMesh ref={blindsRef} args={[undefined, undefined, slatCount]}>
          <boxGeometry args={[2.92, 0.018, 0.075]} />
          <meshStandardMaterial color="#f8f9fc" roughness={0.38} />
        </instancedMesh>
      </group>

      {/* ═════════ SIGNATURE LED STRIPS & 5-TRIANGLE STACK ═════════ */}
      <group>
        <LedStrip position={[-3.55, 2.3, -3.87]} args={[0.055, 1.85, 0.04]} color={palette.cyan} intensity={1.35} isLight={isLight} />
        <LedStrip position={[-2.48, 2.3, -3.87]} args={[0.055, 1.85, 0.04]} color={palette.cyan} intensity={1.35} isLight={isLight} />

        <group position={[-3.02, 2.3, -3.87]}>
          <TrianglePanel position={[0, 0.68, 0]} color={palette.cyan} intensity={1.15} />
          <TrianglePanel position={[0.16, 0.34, 0]} color="#d8f4ff" intensity={1.25} />
          <TrianglePanel position={[0, 0, 0]} color={palette.lavender} intensity={1.15} />
          <TrianglePanel position={[0.16, -0.34, 0]} color="#d8f4ff" intensity={1.25} />
          <TrianglePanel position={[0, -0.68, 0]} color={palette.cyan} intensity={1.15} />
        </group>

        {/* Stepped outline around window & walls */}
        <LedStrip position={[-0.4, 3.42, -3.87]} args={[3.9, 0.05, 0.04]} color={palette.cyan} intensity={1.25} isLight={isLight} />
        <LedStrip position={[1.55, 2.48, -3.87]} args={[0.05, 1.9, 0.04]} color={palette.lavender} intensity={1.25} isLight={isLight} />
        <LedStrip position={[2.72, 1.54, -3.87]} args={[2.4, 0.05, 0.04]} color={palette.lavender} intensity={1.25} isLight={isLight} />
        {/* Right wall LED strip line (flush against x=4.4 wall, framing AC & wave!) */}
        <LedStrip position={[4.36, 3.55, -1.25]} args={[0.04, 0.05, 5.2]} color={palette.lavender} intensity={1.25} isLight={isLight} />
        <LedStrip position={[4.36, 2.05, 1.35]} args={[0.04, 3.0, 0.05]} color={palette.cyan} intensity={1.25} isLight={isLight} />
        <LedStrip position={[4.36, 0.56, 0.62]} args={[0.04, 0.05, 1.5]} color={palette.lavender} intensity={1.15} isLight={isLight} />

        {/* Subtle vertical architectural accent slats behind bed wall */}
        {[-2.8, -2.55, -2.3, -2.05, -1.8].map((sz, idx) => (
          <mesh key={idx} position={[4.37, 1.75, sz]}>
            <boxGeometry args={[0.03, 3.3, 0.07]} />
            <meshStandardMaterial color={isLight ? "#cbc6de" : "#3a425e"} roughness={0.75} />
          </mesh>
        ))}

        {waveGeo && (
          <mesh geometry={waveGeo} position={[4.34, 2.05, -2.05]}>
            <meshStandardMaterial color="#eef2ff" emissive={palette.lavender} emissiveIntensity={1.45} toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* ═════════ WALL DECOR (WAVE POSTER, SPLIT AC, CEILING FAN, FLOATING SHELVES) ═════════ */}
      <group>
        <group position={[2.25, 2.52, -3.86]}>
          <mesh>
            <planeGeometry args={[0.78, 1.16]} />
            <meshStandardMaterial map={textures.wavePoster} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.59, 0.015]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.84, 8]} />
            <meshStandardMaterial color="#8b5e3c" />
          </mesh>
          <mesh position={[0, -0.59, 0.015]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.84, 8]} />
            <meshStandardMaterial color="#8b5e3c" />
          </mesh>
        </group>

        {/* Floating Shelves + Figurines (aligned with wider left wall) */}
        {[1.65, 2.15].map((sy, idx) => (
          <group key={idx} position={[-4.34, sy, -3.68]}>
            <RoundedBox args={[0.55, 0.045, 0.28]} radius={0.012} castShadow>
              <meshStandardMaterial color="#f8fafc" roughness={0.5} />
            </RoundedBox>
            <mesh position={[-0.12, 0.09, 0]} castShadow>
              <boxGeometry args={[0.09, 0.14, 0.09]} />
              <meshStandardMaterial color={idx === 0 ? "#7fe7ff" : "#b9a6ff"} roughness={0.4} />
            </mesh>
            <mesh position={[0.12, 0.08, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.055, 0.12, 10]} />
              <meshStandardMaterial color={idx === 0 ? "#f472b6" : "#34d399"} roughness={0.45} />
            </mesh>
          </group>
        ))}

        {/* Interactive Sleek Split AC Unit (flush on right wall x=4.4, matches reference!) */}
        <group
          position={[4.2, 2.86, -0.35]}
          onPointerOver={(e) => {
            e.stopPropagation();
            gl.domElement.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            gl.domElement.style.cursor = hovered ? "pointer" : "grab";
          }}
          onClick={(e) => {
            e.stopPropagation();
            setAcOn((prev) => !prev);
          }}
        >
          {/* Sculpted Blender GLB Split AC housing */}
          <Suspense fallback={null}>
            <BlenderModel url="/models/ac_housing.glb" />
          </Suspense>
          {/* Full clean white front panel with centered hidden-LED temp digits */}
          {acDisplayTex && (
            <mesh key="ac-front-panel" position={[-0.182, 0.03, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[1.56, 0.34]} />
              <meshStandardMaterial
                key="ac-front-mat"
                map={acDisplayTex}
                color="#ffffff"
                emissive="#ffffff"
                emissiveMap={acDisplayTex}
                emissiveIntensity={0.12}
                roughness={0.25}
              />
            </mesh>
          )}
          {/* Bottom louver slot */}
          <mesh position={[-0.18, -0.155, 0]}>
            <boxGeometry args={[0.02, 0.06, 1.48]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          {/* Animated vent flap */}
          <mesh ref={acFlapRef} position={[-0.188, -0.165, 0]}>
            <boxGeometry args={[0.015, 0.062, 1.46]} />
            <meshStandardMaterial color="#eef2f6" roughness={0.28} />
          </mesh>
          {/* Cool airflow mist streams when ON */}
          {[-0.45, 0, 0.45].map((zOff, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                acAirRefs.current[idx] = el;
              }}
              position={[-0.35, -0.25, zOff]}
              rotation={[0, 0, -0.52]}
              visible={false}
            >
              <planeGeometry args={[0.85, 0.055]} />
              <meshBasicMaterial
                color={acTemp <= 20 ? "#7dd3fc" : acTemp <= 25 ? "#bae6fd" : "#fef3c7"}
                transparent
                opacity={0.2}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>

        {/* Square Wall-Mounted Thermostat Controller (flush on right wall, matches reference!) */}
        <group position={[4.36, 1.62, 0.62]} rotation={[0, -Math.PI / 2, 0]}>
          {/* Square white body */}
          <RoundedBox args={[0.42, 0.42, 0.045]} radius={0.02}>
            <meshStandardMaterial color="#f4f6fa" roughness={0.32} />
          </RoundedBox>
          {/* Pale sage/grey backlit LCD screen */}
          {remoteDisplayTex && (
            <mesh key="remote-lcd-mesh" position={[0, 0.088, 0.026]}>
              <planeGeometry args={[0.31, 0.175]} />
              <meshStandardMaterial
                key="remote-lcd-mat"
                map={remoteDisplayTex}
                color="#ffffff"
                emissive="#cfe3df"
                emissiveMap={remoteDisplayTex}
                emissiveIntensity={0.14}
                roughness={0.35}
              />
            </mesh>
          )}
          {/* Left On/Off button (click handler directly on RoundedBox!) */}
          <RoundedBox
            args={[0.085, 0.085, 0.026]}
            radius={0.01}
            position={[-0.125, -0.095, 0.032]}
            onPointerOver={(e) => {
              e.stopPropagation();
              gl.domElement.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              gl.domElement.style.cursor = hovered ? "pointer" : "grab";
            }}
            onClick={(e) => {
              e.stopPropagation();
              setAcOn((prev) => !prev);
            }}
          >
            <meshStandardMaterial
              color={acOn ? "#22d3ee" : "#e2e8f0"}
              emissive={acOn ? "#22d3ee" : "#000000"}
              emissiveIntensity={acOn ? 0.55 : 0}
              roughness={0.3}
            />
          </RoundedBox>
          {/* Center D-pad frame */}
          <RoundedBox args={[0.15, 0.155, 0.018]} radius={0.015} position={[0.01, -0.095, 0.024]}>
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
          </RoundedBox>
          {/* Generous clickable Temp UP (+) zone */}
          <mesh
            position={[0.01, -0.048, 0.038]}
            onPointerOver={(e) => {
              e.stopPropagation();
              gl.domElement.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              gl.domElement.style.cursor = hovered ? "pointer" : "grab";
            }}
            onClick={(e) => {
              e.stopPropagation();
              setAcOn(true);
              setAcTemp((t) => Math.min(30, t + 1));
            }}
          >
            <boxGeometry args={[0.12, 0.056, 0.02]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} transparent opacity={0.45} />
          </mesh>
          <mesh position={[0.01, -0.048, 0.049]}>
            <coneGeometry args={[0.02, 0.028, 3]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          {/* Generous clickable Temp DOWN (-) zone */}
          <mesh
            position={[0.01, -0.142, 0.038]}
            onPointerOver={(e) => {
              e.stopPropagation();
              gl.domElement.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              gl.domElement.style.cursor = hovered ? "pointer" : "grab";
            }}
            onClick={(e) => {
              e.stopPropagation();
              setAcOn(true);
              setAcTemp((t) => Math.max(16, t - 1));
            }}
          >
            <boxGeometry args={[0.12, 0.056, 0.02]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} transparent opacity={0.45} />
          </mesh>
          <mesh position={[0.01, -0.142, 0.049]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.02, 0.028, 3]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          {/* Center OK button */}
          <RoundedBox args={[0.052, 0.044, 0.018]} radius={0.008} position={[0.01, -0.095, 0.034]}>
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </RoundedBox>
          {/* Small Menu / Help decorative buttons on right */}
          <mesh position={[0.135, -0.07, 0.027]}>
            <boxGeometry args={[0.042, 0.032, 0.012]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh position={[0.135, -0.125, 0.027]}>
            <boxGeometry args={[0.042, 0.032, 0.012]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
        </group>

        {/* Ceiling Fan (no shadow casting, clear of LEDs and AC) */}
        <group position={[0.95, 3.78, -0.55]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.5, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.28} />
          </mesh>
          <group ref={ceilingFanRef}>
            <Suspense fallback={null}>
              <BlenderModel url="/models/ceiling_fan_blades.glb" castShadow={false} />
            </Suspense>
          </group>
          {[0, 1, 2].map((idx) => {
            const ang = (idx / 3) * Math.PI * 2;
            return (
              <mesh key={idx} position={[Math.cos(ang) * 0.18, -0.16, Math.sin(ang) * 0.18]}>
                <sphereGeometry args={[0.095, 12, 12]} />
                <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.45} toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* ═════════ STATION 1: LONG DESK + TRIPLE MONITORS + CPU -> PROJECTS (clear of walls!) ═════════ */}
      <group
        position={[-1.85, hovered === "projects" ? 0.04 : 0, -3.18]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered("projects");
        }}
        onPointerOut={() => setHovered(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation("projects");
        }}
      >
        <group position={[-0.1, 2.05, 0]}>
          <FloatingStationLabel
            title="Projects"
            visible={activeStation !== "projects"}
            hovered={hovered === "projects"}
          />
        </group>

        {/* Blender GLB Desk + steel legs + 3-drawer cabinet + triple monitor arms + boom mic + architect lamp + headphones + bottle + notebook */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/desk_setup.glb" />
        </Suspense>

        {/* Triple Monitors (center ultrawide + 2 side monitors) */}
        <group position={[-0.25, 1.18, -0.26]}>
          <RoundedBox args={[1.18, 0.5, 0.04]} radius={0.015} castShadow>
            <meshStandardMaterial color="#2b3344" />
          </RoundedBox>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[1.12, 0.44]} />
            <meshStandardMaterial map={textures.codeTex} emissive="#ffffff" emissiveMap={textures.codeTex} emissiveIntensity={hovered === "projects" ? 1.35 : 0.95} toneMapped={false} />
          </mesh>
        </group>
        <group position={[-1.16, 1.18, -0.14]} rotation={[0, 0.28, 0]}>
          <RoundedBox args={[0.66, 0.44, 0.04]} radius={0.015} castShadow>
            <meshStandardMaterial color="#2b3344" />
          </RoundedBox>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.6, 0.38]} />
            <meshStandardMaterial map={textures.lossTex} emissive="#ffffff" emissiveMap={textures.lossTex} emissiveIntensity={hovered === "projects" ? 1.35 : 0.95} toneMapped={false} />
          </mesh>
        </group>
        <group position={[0.66, 1.18, -0.14]} rotation={[0, -0.28, 0]}>
          <RoundedBox args={[0.66, 0.44, 0.04]} radius={0.015} castShadow>
            <meshStandardMaterial color="#2b3344" />
          </RoundedBox>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.6, 0.38]} />
            <meshStandardMaterial map={textures.dashTex} emissive="#ffffff" emissiveMap={textures.dashTex} emissiveIntensity={hovered === "projects" ? 1.35 : 0.95} toneMapped={false} />
          </mesh>
        </group>

        {/* Black RGB Gaming PC Tower / CPU (Blender GLB chassis + internal GPU/RAM/cooler + live rainbow front & spinning fans) */}
        <group position={[1.55, 1.12, -0.05]}>
          <Suspense fallback={null}>
            <BlenderModel url="/models/pc_tower.glb" />
          </Suspense>
          {/* Front panel with rainbow chevron slashes (facing +Z toward room) */}
          <mesh position={[0, 0, 0.292]}>
            <planeGeometry args={[0.31, 0.62]} />
            <meshStandardMaterial
              map={textures.pcFrontTex}
              emissive="#ffffff"
              emissiveMap={textures.pcFrontTex}
              emissiveIntensity={1.15}
              roughness={0.4}
              toneMapped={false}
            />
          </mesh>
          {/* Tempered glass side panel facing left (-X) */}
          <mesh position={[-0.164, 0.02, 0.0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.5, 0.52]} />
            <meshStandardMaterial color="#111622" transparent opacity={0.34} roughness={0.08} />
          </mesh>
          {/* Rainbow RGB rear exhaust fan (spinning) */}
          <group
            position={[-0.156, 0.08, -0.15]}
            rotation={[0, -Math.PI / 2, 0]}
            ref={(el) => {
              pcFanRefs.current[0] = el;
            }}
          >
            <mesh>
              <circleGeometry args={[0.095, 24]} />
              <meshStandardMaterial
                map={textures.rgbFanTex}
                emissive="#ffffff"
                emissiveMap={textures.rgbFanTex}
                emissiveIntensity={1.4}
                toneMapped={false}
              />
            </mesh>
          </group>
          {/* Black CPU air-cooler fan inside */}
          <group
            position={[-0.154, 0.05, 0.06]}
            rotation={[0, -Math.PI / 2, 0]}
            ref={(el) => {
              pcFanRefs.current[1] = el;
            }}
          >
            <CircularFan radius={0.068} fanRef={() => {}} />
          </group>
          {/* Lower PSU shroud bar */}
          <mesh position={[-0.155, -0.22, 0]}>
            <boxGeometry args={[0.016, 0.14, 0.54]} />
            <meshStandardMaterial color="#12151c" roughness={0.65} />
          </mesh>
        </group>

        {/* Mousepad + Blender GLB sculpted Keyboard & ergonomic RGB Gaming Mouse */}
        <RoundedBox args={[0.92, 0.01, 0.36]} radius={0.004} position={[-0.25, 0.818, 0.18]}>
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </RoundedBox>
        <group position={[0, 0.822, 0.18]}>
          <Suspense fallback={null}>
            <BlenderModel url="/models/peripherals.glb" />
          </Suspense>
          {/* Live backlit RGB keycap top surface on the Blender keyboard chassis */}
          <mesh position={[-0.32, 0.029, 0]} rotation={[-Math.PI / 2 - 0.04, 0, 0]}>
            <planeGeometry args={[0.48, 0.165]} />
            <meshStandardMaterial
              map={textures.keyboardTex}
              emissive="#ffffff"
              emissiveMap={textures.keyboardTex}
              emissiveIntensity={0.85}
              toneMapped={false}
            />
          </mesh>
        </group>
        {/* Warm practical glow from Blender architect desk lamp */}
        <pointLight position={[0.93, 1.15, -0.17]} intensity={isLight ? 0.35 : 0.7} distance={2.4} color="#fde68a" />

        {/* Ergonomic Mesh Office Chair (Blender GLB — rotated ~25 deg toward desk) */}
        <group position={[-0.25, 0, 1.08]} rotation={[0, 0.44, 0]}>
          <Suspense fallback={null}>
            <BlenderModel url="/models/chair.glb" />
          </Suspense>
        </group>
      </group>

      {/* ═════════ STATION 2: ENTERPRISE GPU RACK BAY (matches reference photo) -> EXPERIENCE ═════════ */}
      <group
        position={[0.82, hovered === "experience" ? 0.04 : 0, -3.18]}
        scale={1.12}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered("experience");
        }}
        onPointerOut={() => setHovered(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation("experience");
        }}
      >
        <group position={[0, 2.38, 0]}>
          <FloatingStationLabel
            title="Experience • GPU CLUSTER"
            visible={activeStation !== "experience"}
            hovered={hovered === "experience"}
          />
        </group>

        {/* Blender GLB Enterprise liquid-cooled GPU Cluster rack */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/gpu_stack.glb" />
        </Suspense>

        {/* Bottom glowing blue LCD status screen */}
        <mesh position={[-0.12, 0.21, 0.39]}>
          <planeGeometry args={[0.21, 0.12]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={hovered === "experience" ? 1.8 : 1.25}
            toneMapped={false}
          />
        </mesh>

        {/* Top blinking status LED */}
        <mesh ref={gpuLedRef} position={[0.38, 1.94, 0.385]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>

      {/* ═════════ BED (shifted slightly right so GPU stack has clean space) ═════════ */}
      <group position={[2.68, 0, -1.65]}>
        {/* Under-bed LED glow strip */}
        <LedStrip position={[-1.08, 0.14, 0]} args={[0.03, 0.04, 2.35]} color={palette.lavender} intensity={1.35} isLight={isLight} />
        <LedStrip position={[0, 0.14, 1.24]} args={[2.15, 0.04, 0.03]} color={palette.cyan} intensity={1.35} isLight={isLight} />

        {/* Blender GLB tufted upholstered platform bed + quilted duvet + draped throw + 3 plump pillows */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/bed.glb" />
        </Suspense>
      </group>

      {/* ═════════ STATION 3: CONTACT CONSOLE (moved to empty corner near door) -> CONTACT ═════════ */}
      <group
        position={[3.25, hovered === "contact" ? 0.04 : 0, 3.25]}
        rotation={[0, -Math.PI * 0.75, 0]}
        scale={1.3}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered("contact");
        }}
        onPointerOut={() => setHovered(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation("contact");
        }}
      >
        <group position={[0, 1.65, 0]}>
          <FloatingStationLabel
            title="Contact"
            visible={activeStation !== "contact"}
            hovered={hovered === "contact"}
          />
        </group>

        {/* Blender GLB Bedside console table + aluminum tablet dock */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/contact_console.glb" />
        </Suspense>

        {/* Tilted Tablet */}
        <group position={[0, 0.81, -0.02]} rotation={[-0.42, 0, 0]}>
          <RoundedBox args={[0.42, 0.28, 0.025]} radius={0.01} castShadow>
            <meshStandardMaterial color="#2b3344" />
          </RoundedBox>
          <mesh position={[0, 0, 0.015]}>
            <planeGeometry args={[0.36, 0.22]} />
            <meshStandardMaterial map={textures.tabletTex} emissive="#ffffff" emissiveMap={textures.tabletTex} emissiveIntensity={hovered === "contact" ? 1.35 : 0.95} toneMapped={false} />
          </mesh>
        </group>

        {/* Floating billboarded holographic envelope (raised & enlarged) */}
        <group ref={holoEnvRef} position={[0, 1.32, 0]} scale={1.5}>
          <mesh>
            <boxGeometry args={[0.34, 0.21, 0.022]} />
            <meshStandardMaterial color={palette.cyan} emissive={palette.cyan} emissiveIntensity={hovered === "contact" ? 1.65 : 1.15} transparent opacity={0.45} toneMapped={false} />
          </mesh>
          {flapGeo && (
            <lineSegments geometry={flapGeo}>
              <lineBasicMaterial color={isLight ? "#0369a1" : "#e0f2fe"} transparent opacity={0.95} />
            </lineSegments>
          )}
        </group>
      </group>

      {/* ═════════ STATION 4: PLAYABLE ARCADE CABINET (wall near door) -> NEURAL SNAKE ═════════ */}
      <group
        position={[1.05, hovered === "arcade" ? 0.03 : 0, 3.65]}
        rotation={[0, Math.PI, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered("arcade");
        }}
        onPointerOut={() => setHovered(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation("arcade");
        }}
      >
        <group position={[0, 2.38, 0]}>
          <FloatingStationLabel
            title="Play Game • Arcade"
            visible={activeStation !== "arcade"}
            hovered={hovered === "arcade"}
          />
        </group>

        {/* Blender GLB Arcade Cabinet shell (swept side panels, T-molding, coin door, bezel) */}
        <Suspense fallback={null}>
          <BlenderModel url="/models/arcade.glb" />
        </Suspense>
        {/* Glowing marquee banner */}
        <mesh position={[0, 1.83, 0.402]}>
          <planeGeometry args={[0.8, 0.19]} />
          <meshStandardMaterial color={palette.lavender} emissive={palette.lavender} emissiveIntensity={hovered === "arcade" ? 1.55 : 1.25} toneMapped={false} />
        </mesh>
        {/* CRT Game Preview Screen */}
        <mesh position={[0, 1.34, 0.362]}>
          <planeGeometry args={[0.72, 0.58]} />
          <meshStandardMaterial
            map={textures.arcadeTex}
            emissive="#ffffff"
            emissiveMap={textures.arcadeTex}
            emissiveIntensity={hovered === "arcade" ? 1.35 : 0.95}
            toneMapped={false}
          />
        </mesh>
        {/* Joystick */}
        <mesh position={[-0.22, 1.0, 0.47]}>
          <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
        </mesh>
        <mesh position={[-0.22, 1.06, 0.47]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
        {/* Buttons */}
        <mesh position={[0.12, 0.96, 0.47]}>
          <cylinderGeometry args={[0.028, 0.028, 0.02, 10]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <mesh position={[0.24, 0.96, 0.47]}>
          <cylinderGeometry args={[0.028, 0.028, 0.02, 10]} />
          <meshStandardMaterial color="#4ade80" emissive="#4ade80" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

export default function AILabScene({
  theme,
  activeStation,
  onSelectStation,
  onToggleTheme,
  isActive,
}: AILabSceneProps) {
  const [restoreKey, setRestoreKey] = useState(0);

  return (
    <Canvas
      key={restoreKey}
      frameloop={isActive ? "always" : "never"}
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [-2.4, 2.09, 2.4], fov: 55, near: 0.25, far: 40 }}
      gl={{
        alpha: false,
        antialias: false,
        stencil: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const onLost = (e: Event) => {
          e.preventDefault();
          console.warn("[AILabScene] WebGL context lost");
        };
        const onRestored = () => {
          console.warn("[AILabScene] WebGL context restored — re-rendering");
          setRestoreKey((k) => k + 1);
        };
        canvas.addEventListener("webglcontextlost", onLost, false);
        canvas.addEventListener("webglcontextrestored", onRestored, false);
      }}
      style={{ width: "100%", height: "100%" }}
    >
      <BedroomLabWorld
        theme={theme}
        activeStation={activeStation}
        onSelectStation={onSelectStation}
        onToggleTheme={onToggleTheme}
      />
      {ENABLE_POSTPROCESSING && (
        <Suspense fallback={null}>
          <LabPostprocessing />
        </Suspense>
      )}
    </Canvas>
  );
}
