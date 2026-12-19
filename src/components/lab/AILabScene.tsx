"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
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

    return () => {
      at.dispose();
      rt.dispose();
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
        bg: "#e6e4f0",
        wall: "#dcd9ea",
        trim: "#ffffff",
        deskWood: "#c69f78",
        lavender: "#b9a6ff",
        cyan: "#7fe7ff",
      }
    : {
        bg: "#262c42",
        wall: "#4a5170",
        trim: "#5a6282",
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
      <hemisphereLight args={["#ffffff", "#d9d6ff", isLight ? 1.6 : 1.15]} />
      <ambientLight intensity={isLight ? 0.38 : 0.42} color="#f5f3ff" />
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
          {/* Room Door (centered-left) */}
          <group position={[-1.4, 1.18, -0.05]} rotation={[0, Math.PI, 0]}>
            {/* Outer door frame */}
            <mesh position={[0, 0, -0.02]}>
              <planeGeometry args={[1.42, 2.42]} />
              <meshStandardMaterial color={palette.trim} roughness={0.5} />
            </mesh>
            {/* Door slab (warm wood tone) */}
            <mesh key="room-door-slab" position={[0, -0.03, 0]}>
              <planeGeometry args={[1.24, 2.28]} />
              <meshStandardMaterial
                key="door-slab-mat"
                map={null}
                color={isLight ? "#c69f78" : "#6b5442"}
                roughness={0.62}
              />
            </mesh>
            {/* Upper & lower inset panel frames */}
            <mesh position={[0, 0.52, 0.01]}>
              <planeGeometry args={[0.82, 0.72]} />
              <meshStandardMaterial color={isLight ? "#b88f67" : "#5c4737"} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.52, 0.01]}>
              <planeGeometry args={[0.82, 0.72]} />
              <meshStandardMaterial color={isLight ? "#b88f67" : "#5c4737"} roughness={0.7} />
            </mesh>
            {/* Metallic Door Handle */}
            <mesh position={[0.46, -0.08, 0.045]}>
              <sphereGeometry args={[0.045, 12, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
            </mesh>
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

        {/* Ceiling / Roof (y = 4.1, downward-facing FrontSide) */}
        <group position={[-0.1, 4.1, 0.15]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.6, 8.6]} />
            <meshStandardMaterial color={isLight ? "#f6f5fa" : "#2e354a"} roughness={0.9} />
          </mesh>
          {/* Ceiling AC vent grille (matching reference photo) */}
          <mesh position={[-0.75, -0.01, -0.55]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.72, 0.52]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
          </mesh>
        </group>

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

        {/* Corner Indoor Potted Plant (between Door & About Me whiteboard) */}
        <group position={[-3.95, 0, 3.65]}>
          {/* Ceramic planter pot */}
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.21, 0.56, 16]} />
            <meshStandardMaterial color="#e8e3da" roughness={0.62} />
          </mesh>
          {/* Rim */}
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.3, 0.28, 0.05, 16]} />
            <meshStandardMaterial color="#dcd5c9" roughness={0.6} />
          </mesh>
          {/* Soil disc */}
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.04, 14]} />
            <meshStandardMaterial color="#4a3728" roughness={0.95} />
          </mesh>
          {/* Stems + lush leafy clusters */}
          {[
            { x: 0, z: 0, h: 0.72, rx: 0, rz: 0, s: 0.24, c: "#15803d" },
            { x: 0.16, z: 0.1, h: 0.52, rx: 0.22, rz: -0.25, s: 0.2, c: "#16a34a" },
            { x: -0.15, z: 0.12, h: 0.48, rx: 0.2, rz: 0.24, s: 0.19, c: "#22c55e" },
            { x: 0.12, z: -0.14, h: 0.56, rx: -0.22, rz: -0.18, s: 0.2, c: "#15803d" },
            { x: -0.13, z: -0.11, h: 0.45, rx: -0.18, rz: 0.2, s: 0.18, c: "#16a34a" },
          ].map((leaf, idx) => (
            <group key={idx} position={[leaf.x * 0.4, 0.56, leaf.z * 0.4]} rotation={[leaf.rx, 0, leaf.rz]}>
              <mesh position={[0, leaf.h / 2, 0]} castShadow>
                <cylinderGeometry args={[0.015, 0.022, leaf.h, 8]} />
                <meshStandardMaterial color="#166534" roughness={0.8} />
              </mesh>
              <mesh position={[0, leaf.h, 0]} castShadow>
                <dodecahedronGeometry args={[leaf.s]} />
                <meshStandardMaterial color={leaf.c} roughness={0.72} />
              </mesh>
            </group>
          ))}
        </group>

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
        {/* Deep window frame + sill */}
        <mesh position={[0, 0.98, 0.04]}>
          <boxGeometry args={[3.14, 0.09, 0.14]} />
          <meshStandardMaterial color={palette.trim} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.98, 0.07]}>
          <boxGeometry args={[3.22, 0.1, 0.22]} />
          <meshStandardMaterial color={palette.trim} roughness={0.45} />
        </mesh>
        <mesh position={[-1.52, 0, 0.04]}>
          <boxGeometry args={[0.09, 2.04, 0.14]} />
          <meshStandardMaterial color={palette.trim} roughness={0.45} />
        </mesh>
        <mesh position={[1.52, 0, 0.04]}>
          <boxGeometry args={[0.09, 2.04, 0.14]} />
          <meshStandardMaterial color={palette.trim} roughness={0.45} />
        </mesh>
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
          {/* Main white rounded housing */}
          <RoundedBox args={[0.36, 0.44, 1.65]} radius={0.055} castShadow>
            <meshStandardMaterial color="#f4f6fa" roughness={0.28} />
          </RoundedBox>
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
            <mesh>
              <cylinderGeometry args={[0.24, 0.24, 0.14, 18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3, 4].map((idx) => {
              const ang = (idx / 5) * Math.PI * 2;
              return (
                <mesh
                  key={idx}
                  position={[Math.cos(ang) * 0.72, 0.01, Math.sin(ang) * 0.72]}
                  rotation={[0, -ang, 0]}
                >
                  <boxGeometry args={[1.05, 0.038, 0.2]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.72} roughness={0.28} />
                </mesh>
              );
            })}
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

        {/* Long light-wood desk top */}
        <RoundedBox args={[4.15, 0.065, 0.92]} radius={0.025} position={[0, 0.78, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={palette.deskWood} roughness={0.55} />
        </RoundedBox>
        {/* White metal legs */}
        {[-1.92, -0.7].map((lx, idx) => (
          <group key={idx} position={[lx, 0.39, 0]}>
            <mesh position={[0, 0, -0.36]} castShadow>
              <boxGeometry args={[0.055, 0.76, 0.055]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.36]} castShadow>
              <boxGeometry args={[0.055, 0.76, 0.055]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* White 3-drawer unit under right side of desk */}
        <group position={[1.55, 0.37, 0.02]}>
          <RoundedBox args={[0.58, 0.72, 0.72]} radius={0.02} castShadow receiveShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.45} />
          </RoundedBox>
          {[-0.2, 0, 0.2].map((dy, idx) => (
            <mesh key={idx} position={[0, dy, 0.37]}>
              <boxGeometry args={[0.48, 0.02, 0.02]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} />
            </mesh>
          ))}
        </group>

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

        {/* Black RGB Gaming PC Tower / CPU (matches reference photo) */}
        <group position={[1.55, 1.12, -0.05]}>
          {/* Matte black mid-tower chassis */}
          <RoundedBox args={[0.32, 0.64, 0.58]} radius={0.015} castShadow>
            <meshStandardMaterial color="#181c24" roughness={0.55} metalness={0.25} />
          </RoundedBox>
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

        {/* Mousepad, White RGB Keyboard, White Sculpted RGB Gaming Mouse, Notebook, Water Bottle, Desk Lamp */}
        <RoundedBox args={[0.92, 0.01, 0.36]} radius={0.004} position={[-0.25, 0.818, 0.18]}>
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </RoundedBox>
        {/* White full-size RGB keyboard */}
        <group position={[-0.32, 0.835, 0.18]}>
          <RoundedBox args={[0.5, 0.026, 0.18]} radius={0.008} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </RoundedBox>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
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
        {/* White sculpted RGB gaming mouse */}
        <group position={[0.07, 0.836, 0.18]}>
          <RoundedBox args={[0.078, 0.028, 0.125]} radius={0.014} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.32} />
          </RoundedBox>
          {/* Pink/cyan RGB side accent strips */}
          <mesh position={[-0.04, 0.0, 0.0]}>
            <boxGeometry args={[0.005, 0.01, 0.09]} />
            <meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[0.04, 0.0, 0.0]}>
            <boxGeometry args={[0.005, 0.01, 0.09]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          {/* Glowing RGB scroll wheel */}
          <mesh position={[0, 0.015, -0.025]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.012, 10]} />
            <meshStandardMaterial color="#c084fc" emissive="#c084fc" emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
        </group>
        <RoundedBox args={[0.24, 0.02, 0.3]} radius={0.005} position={[-1.45, 0.822, 0.18]} rotation={[0, 0.2, 0]}>
          <meshStandardMaterial color="#f8fafc" />
        </RoundedBox>
        {/* Water Bottle */}
        <mesh position={[-1.78, 0.94, 0.12]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.26, 12]} />
          <meshStandardMaterial color="#7fe7ff" roughness={0.3} />
        </mesh>
        {/* Desk Lamp */}
        <mesh position={[1.05, 1.02, -0.25]} rotation={[0.15, 0, -0.2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.44, 8]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        <mesh position={[0.98, 1.22, -0.2]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>

        {/* Ergonomic Mesh Office Chair (rotated ~25 deg toward desk, #5a6480 mesh) */}
        <group position={[-0.25, 0, 1.08]} rotation={[0, 0.44, 0]}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const ang = (idx * Math.PI * 2) / 5;
            return (
              <group key={idx}>
                <mesh position={[Math.cos(ang) * 0.2, 0.06, Math.sin(ang) * 0.2]} rotation={[0, -ang, 0]}>
                  <boxGeometry args={[0.28, 0.03, 0.04]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.25} />
                </mesh>
                <mesh position={[Math.cos(ang) * 0.3, 0.03, Math.sin(ang) * 0.3]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.028, 0.028, 0.024, 10]} />
                  <meshStandardMaterial color="#475569" />
                </mesh>
              </group>
            );
          })}
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.038, 0.042, 0.38, 12]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
          </mesh>
          <RoundedBox args={[0.56, 0.095, 0.54]} radius={0.032} position={[0, 0.46, 0]} castShadow>
            <meshStandardMaterial color="#5a6480" roughness={0.75} />
          </RoundedBox>
          <RoundedBox args={[0.52, 0.72, 0.085]} radius={0.032} position={[0, 0.87, 0.23]} rotation={[-0.08, 0, 0]} castShadow>
            <meshStandardMaterial color="#5a6480" roughness={0.78} />
          </RoundedBox>
          {/* Headrest */}
          <RoundedBox args={[0.32, 0.16, 0.08]} radius={0.025} position={[0, 1.32, 0.26]} castShadow>
            <meshStandardMaterial color="#6a7594" roughness={0.72} />
          </RoundedBox>
          {/* Armrests */}
          <RoundedBox args={[0.075, 0.04, 0.32]} radius={0.014} position={[-0.28, 0.66, 0.04]}>
            <meshStandardMaterial color="#64748b" />
          </RoundedBox>
          <RoundedBox args={[0.075, 0.04, 0.32]} radius={0.014} position={[0.28, 0.66, 0.04]}>
            <meshStandardMaterial color="#64748b" />
          </RoundedBox>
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

        {/* Main matte dark cabinet chassis */}
        <RoundedBox args={[0.98, 2.02, 0.72]} radius={0.025} position={[0, 1.01, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1f2430" metalness={0.42} roughness={0.48} />
        </RoundedBox>

        {/* High-detail front face texture (louver vent, 8 GPU blades, cables, blue LCD) */}
        <mesh position={[0, 1.01, 0.365]}>
          <planeGeometry args={[0.9, 1.92]} />
          <meshStandardMaterial
            map={textures.gpuRackTex}
            emissive="#ffffff"
            emissiveMap={textures.gpuRackTex}
            emissiveIntensity={hovered === "experience" ? 0.52 : 0.28}
            roughness={0.45}
            metalness={0.2}
          />
        </mesh>

        {/* Vertical silver/white liquid-cooling manifolds on left & right sides */}
        <mesh position={[-0.41, 0.96, 0.382]} castShadow>
          <boxGeometry args={[0.042, 1.48, 0.036]} />
          <meshStandardMaterial color="#d8dee9" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0.41, 0.96, 0.382]} castShadow>
          <boxGeometry args={[0.042, 1.48, 0.036]} />
          <meshStandardMaterial color="#d8dee9" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* 3D horizontal blade trim bars + alternating red/blue manifold fittings */}
        {[0.38, 0.54, 0.7, 0.86, 1.02, 1.18, 1.34, 1.5].map((by, idx) => (
          <group key={idx} position={[0, by, 0.376]}>
            {/* Brushed silver blade lip */}
            <mesh>
              <boxGeometry args={[0.72, 0.036, 0.02]} />
              <meshStandardMaterial color="#b6becb" metalness={0.65} roughness={0.3} />
            </mesh>
            {/* Left/right red (warm) & blue (cold) quick-disconnect couplings */}
            <mesh position={[-0.41, 0.014, 0.018]}>
              <boxGeometry args={[0.028, 0.022, 0.02]} />
              <meshStandardMaterial color={idx % 2 === 0 ? "#ef4444" : "#3b82f6"} roughness={0.35} />
            </mesh>
            <mesh position={[0.41, 0.014, 0.018]}>
              <boxGeometry args={[0.028, 0.022, 0.02]} />
              <meshStandardMaterial color={idx % 2 === 0 ? "#3b82f6" : "#ef4444"} roughness={0.35} />
            </mesh>
            {/* Glowing cyan/green status LED */}
            <mesh position={[-0.31, 0, 0.016]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#22d3ee" : "#4ade80"}
                emissive={idx % 2 === 0 ? "#22d3ee" : "#4ade80"}
                emissiveIntensity={hovered === "experience" ? 2.0 : 1.4}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* Bottom glowing blue LCD status screen */}
        <mesh position={[-0.12, 0.21, 0.382]}>
          <planeGeometry args={[0.21, 0.12]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={hovered === "experience" ? 1.8 : 1.25}
            toneMapped={false}
          />
        </mesh>

        {/* Top blinking status LED */}
        <mesh ref={gpuLedRef} position={[0.38, 1.92, 0.378]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>

      {/* ═════════ BED (shifted slightly right so GPU stack has clean space) ═════════ */}
      <group position={[2.68, 0, -1.65]}>
        {/* Under-bed LED glow strip */}
        <LedStrip position={[-1.08, 0.14, 0]} args={[0.03, 0.04, 2.35]} color={palette.lavender} intensity={1.35} isLight={isLight} />
        <LedStrip position={[0, 0.14, 1.24]} args={[2.15, 0.04, 0.03]} color={palette.cyan} intensity={1.35} isLight={isLight} />

        {/* Grey frame */}
        <RoundedBox args={[2.22, 0.34, 2.55]} radius={0.04} position={[0, 0.22, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#64748b" roughness={0.7} />
        </RoundedBox>
        {/* Headboard against back wall */}
        <RoundedBox args={[2.24, 1.05, 0.14]} radius={0.04} position={[0, 0.65, -1.25]} castShadow>
          <meshStandardMaterial color="#64748b" roughness={0.72} />
        </RoundedBox>
        {/* Puffy white quilted duvet */}
        <RoundedBox args={[2.12, 0.36, 2.38]} radius={0.12} position={[0, 0.54, 0.04]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.duvet} roughness={0.88} />
        </RoundedBox>
        {/* Grey folded throw blanket across foot */}
        <RoundedBox args={[2.16, 0.12, 0.62]} radius={0.05} position={[0, 0.72, 0.85]} castShadow>
          <meshStandardMaterial color="#64748b" roughness={0.9} />
        </RoundedBox>
        {/* 3 Pillows */}
        <RoundedBox args={[0.78, 0.18, 0.44]} radius={0.08} position={[-0.56, 0.79, -0.88]} rotation={[0.18, 0, 0]} castShadow>
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.78, 0.18, 0.44]} radius={0.08} position={[0.56, 0.79, -0.88]} rotation={[0.18, 0, 0]} castShadow>
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.58, 0.16, 0.36]} radius={0.07} position={[0, 0.84, -0.68]} rotation={[0.25, 0, 0]} castShadow>
          <meshStandardMaterial color="#64748b" roughness={0.88} />
        </RoundedBox>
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

        {/* Bedside console table */}
        <RoundedBox args={[0.78, 0.62, 0.56]} radius={0.03} position={[0, 0.32, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f8fafc" roughness={0.45} />
        </RoundedBox>
        <RoundedBox args={[0.82, 0.05, 0.6]} radius={0.02} position={[0, 0.64, 0]} castShadow>
          <meshStandardMaterial color={palette.deskWood} roughness={0.55} />
        </RoundedBox>

        {/* Tilted Tablet */}
        <group position={[0, 0.77, -0.02]} rotation={[-0.42, 0, 0]}>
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

        {/* Cabinet body */}
        <RoundedBox args={[0.92, 1.98, 0.72]} radius={0.03} position={[0, 0.99, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1a2030" roughness={0.48} metalness={0.3} />
        </RoundedBox>
        {/* Side neon trim strips */}
        <mesh position={[-0.465, 1.0, 0.22]}>
          <boxGeometry args={[0.02, 1.82, 0.03]} />
          <meshStandardMaterial color={palette.cyan} emissive={palette.cyan} emissiveIntensity={hovered === "arcade" ? 1.9 : 1.25} toneMapped={false} />
        </mesh>
        <mesh position={[0.465, 1.0, 0.22]}>
          <boxGeometry args={[0.02, 1.82, 0.03]} />
          <meshStandardMaterial color={palette.lavender} emissive={palette.lavender} emissiveIntensity={hovered === "arcade" ? 1.9 : 1.25} toneMapped={false} />
        </mesh>
        {/* Glowing marquee banner */}
        <mesh position={[0, 1.82, 0.365]}>
          <planeGeometry args={[0.8, 0.18]} />
          <meshStandardMaterial color={palette.lavender} emissive={palette.lavender} emissiveIntensity={1.25} toneMapped={false} />
        </mesh>
        {/* CRT Game Preview Screen */}
        <mesh position={[0, 1.32, 0.366]}>
          <planeGeometry args={[0.74, 0.62]} />
          <meshStandardMaterial
            map={textures.arcadeTex}
            emissive="#ffffff"
            emissiveMap={textures.arcadeTex}
            emissiveIntensity={hovered === "arcade" ? 1.35 : 0.95}
            toneMapped={false}
          />
        </mesh>
        {/* Control deck shelf + joystick + arcade buttons */}
        <RoundedBox args={[0.88, 0.08, 0.34]} radius={0.015} position={[0, 0.94, 0.44]} castShadow>
          <meshStandardMaterial color="#252c3f" roughness={0.45} />
        </RoundedBox>
        {/* Joystick */}
        <mesh position={[-0.22, 1.02, 0.46]}>
          <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
        </mesh>
        <mesh position={[-0.22, 1.08, 0.46]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
        {/* Buttons */}
        <mesh position={[0.12, 0.99, 0.46]}>
          <cylinderGeometry args={[0.028, 0.028, 0.02, 10]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <mesh position={[0.24, 0.99, 0.46]}>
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
