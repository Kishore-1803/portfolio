"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import {
  createCornerAoTexture,
  createGpuRackFrontTexture,
  createMarbleTileTexture,
  createQuiltedDuvetTexture,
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

export type LabStation = "projects" | "experience" | "contact";

interface AILabSceneProps {
  theme: string;
  activeStation: LabStation | null;
  onSelectStation: (station: LabStation) => void;
  isActive: boolean;
}

const STATION_CAMERAS: Record<
  LabStation,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  projects: { pos: [-1.45, 2.15, -0.45], target: [-1.95, 1.15, -3.2] },
  experience: { pos: [-0.95, 1.85, -0.85], target: [0.82, 0.95, -3.15] },
  contact: { pos: [-1.1, 1.95, 2.45], target: [0.95, 1.1, 0.65] },
};

const OVERVIEW_TARGET = new THREE.Vector3(-0.1, 1.15, -0.5);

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
}: {
  theme: string;
  activeStation: LabStation | null;
  onSelectStation: (station: LabStation) => void;
}) {
  const { camera, gl } = useThree();
  const [hovered, setHovered] = useState<LabStation | null>(null);
  const isLight = theme === "light";

  // Pulled back ~8% so desk legs & left floor corner are fully framed above dock
  const baseAzimuth = -Math.PI / 4;
  const basePolar = 0.96;
  const orbitRef = useRef({ azimuth: baseAzimuth, polar: basePolar, distance: 13.7 });
  const dragRef = useRef({ dragging: false, x: 0, y: 0 });
  const lookTargetRef = useRef(OVERVIEW_TARGET.clone());
  const desiredPosRef = useRef(new THREE.Vector3(-7.7, 5.9, 7.7));
  const desiredLookRef = useRef(OVERVIEW_TARGET.clone());

  // Animated refs
  const ceilingFanRef = useRef<THREE.Group>(null);
  const gpuFanRefs = useRef<(THREE.Group | null)[]>([]);
  const pcFanRefs = useRef<(THREE.Group | null)[]>([]);
  const gpuLedRef = useRef<THREE.Mesh>(null);
  const holoEnvRef = useRef<THREE.Group>(null);
  const blindsRef = useRef<THREE.InstancedMesh>(null);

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

  // Clamped +/- 20 deg orbit drag
  useEffect(() => {
    const dom = gl.domElement;
    const maxAzimuthOffset = THREE.MathUtils.degToRad(20);
    const maxPolarOffset = THREE.MathUtils.degToRad(12);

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

      orbitRef.current.azimuth = THREE.MathUtils.clamp(
        orbitRef.current.azimuth - dx * 0.004,
        baseAzimuth - maxAzimuthOffset,
        baseAzimuth + maxAzimuthOffset
      );
      orbitRef.current.polar = THREE.MathUtils.clamp(
        orbitRef.current.polar - dy * 0.0035,
        basePolar - maxPolarOffset,
        basePolar + maxPolarOffset
      );
    };
    const onPointerUp = () => {
      dragRef.current.dragging = false;
      if (!hovered) dom.style.cursor = "grab";
    };
    const onWheel = (e: WheelEvent) => {
      if (activeStation) return;
      e.preventDefault();
      orbitRef.current.distance = THREE.MathUtils.clamp(
        orbitRef.current.distance + e.deltaY * 0.008,
        6.5,
        18.0
      );
    };

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [gl, activeStation, hovered, baseAzimuth, basePolar]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const lerpFactor = 1 - Math.exp(-5.5 * dt);

    if (activeStation) {
      const targetCam = STATION_CAMERAS[activeStation];
      desiredPosRef.current.set(...targetCam.pos);
      desiredLookRef.current.set(...targetCam.target);
    } else {
      const sway = Math.sin(t * 0.35) * 0.02;
      const az = orbitRef.current.azimuth + sway;
      const { polar, distance } = orbitRef.current;
      desiredPosRef.current.set(
        Math.sin(polar) * Math.sin(az) * distance,
        Math.cos(polar) * distance + 0.3,
        Math.sin(polar) * Math.cos(az) * distance
      );
      desiredLookRef.current.copy(OVERVIEW_TARGET);
    }

    camera.position.lerp(desiredPosRef.current, lerpFactor);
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
        position={[3.1, 2.1, -1.6]}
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
        {/* Glossy White Marble Tile Floor (#eceaf2 warm white, roughness ~0.12) */}
        <mesh position={[0, -0.1, 0]} receiveShadow>
          <boxGeometry args={[8.4, 0.2, 8.4]} />
          <meshStandardMaterial
            map={textures.marble}
            color="#eceaf2"
            roughness={0.12}
            metalness={0.04}
          />
        </mesh>

        {/* Soft baked AO floor shadows under rug, bed, desk, GPU stack */}
        <mesh position={[0.45, 0.004, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.55, 3.95]} />
          <meshBasicMaterial color="#1e1b2e" transparent opacity={isLight ? 0.08 : 0.18} depthWrite={false} />
        </mesh>
        <mesh position={[-2.05, 0.005, -3.2]} rotation={[-Math.PI / 2, 0, 0]}>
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

        {/* Back-Left Wall (z = -4.0) */}
        <mesh position={[0, 2.0, -4.0]} receiveShadow>
          <boxGeometry args={[8.4, 4.2, 0.2]} />
          <meshStandardMaterial map={textures.wallTex} roughness={0.88} />
        </mesh>
        {/* Back-Right Wall (x = +4.0) */}
        <mesh position={[4.0, 2.0, 0]} receiveShadow>
          <boxGeometry args={[0.2, 4.2, 8.4]} />
          <meshStandardMaterial map={textures.wallTex} roughness={0.88} />
        </mesh>

        {/* Ceiling Edges */}
        <mesh position={[0, 4.08, -3.9]}>
          <boxGeometry args={[8.4, 0.14, 0.24]} />
          <meshStandardMaterial color={palette.trim} roughness={0.6} />
        </mesh>
        <mesh position={[3.9, 4.08, 0]}>
          <boxGeometry args={[0.24, 0.14, 8.4]} />
          <meshStandardMaterial color={palette.trim} roughness={0.6} />
        </mesh>

        {/* White Baseboards */}
        <mesh position={[0, 0.09, -3.88]}>
          <boxGeometry args={[8.1, 0.18, 0.05]} />
          <meshStandardMaterial color={palette.trim} roughness={0.5} />
        </mesh>
        <mesh position={[3.88, 0.09, 0]}>
          <boxGeometry args={[0.05, 0.18, 8.1]} />
          <meshStandardMaterial color={palette.trim} roughness={0.5} />
        </mesh>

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

      {/* ═════════ LARGE FLUFFY WARM-WHITE SHAGGY RUG (#f6f2ea + subtle fringe edge) ═════════ */}
      <group position={[0.45, 0.015, 1.55]}>
        {/* Slight fringe edge */}
        <mesh position={[0, 0.005, 1.84]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.12, 0.12]} />
          <meshStandardMaterial color="#ece5d8" roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.005, -1.84]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.12, 0.12]} />
          <meshStandardMaterial color="#ece5d8" roughness={0.98} />
        </mesh>
        {[0, 0.014, 0.028, 0.042, 0.056].map((ry, idx) => (
          <RoundedBox
            key={idx}
            args={[4.2 - idx * 0.08, 0.024, 3.6 - idx * 0.08]}
            radius={0.012}
            position={[0, ry, 0]}
            receiveShadow
          >
            <meshStandardMaterial
              map={textures.rug}
              roughness={0.97}
              color={idx >= 3 ? "#f6f2ea" : "#ede7dc"}
            />
          </RoundedBox>
        ))}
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
        {/* Right wall LED strip line (raised above AC unit so zero overlap) */}
        <LedStrip position={[3.87, 3.55, -1.65]} args={[0.04, 0.05, 4.4]} color={palette.lavender} intensity={1.25} isLight={isLight} />
        <LedStrip position={[3.87, 2.58, 0.55]} args={[0.04, 1.95, 0.05]} color={palette.cyan} intensity={1.25} isLight={isLight} />

        {waveGeo && (
          <mesh geometry={waveGeo} position={[3.85, 2.15, -2.05]}>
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

        {/* Floating Shelves + Figurines (far-left wall) */}
        {[1.65, 2.15].map((sy, idx) => (
          <group key={idx} position={[-3.75, sy, -3.72]}>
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

        {/* Split AC Unit (positioned clearly below LED strip) */}
        <group position={[3.68, 2.86, -0.55]}>
          <RoundedBox args={[0.34, 0.42, 1.55]} radius={0.05} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </RoundedBox>
          <mesh position={[-0.172, -0.1, 0]}>
            <boxGeometry args={[0.02, 0.05, 1.35]} />
            <meshStandardMaterial color="#64748b" />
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

      {/* ═════════ STATION 1: LONG DESK + TRIPLE MONITORS + WHITE PC -> PROJECTS ═════════ */}
      <group
        position={[-2.05, hovered === "projects" ? 0.04 : 0, -3.22]}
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

        {/* Small White PC Tower with Glass Side Panel + visible GPU & 2 RGB fans */}
        <group position={[1.55, 1.12, -0.05]}>
          <RoundedBox args={[0.32, 0.62, 0.56]} radius={0.02} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </RoundedBox>
          {/* Glass side window facing left */}
          <mesh position={[-0.165, 0, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.48, 0.52]} />
            <meshStandardMaterial color="#1e293b" transparent opacity={0.36} roughness={0.1} />
          </mesh>
          {/* Visible GPU shroud inside case */}
          <RoundedBox args={[0.18, 0.075, 0.36]} radius={0.01} position={[-0.06, -0.06, 0.01]}>
            <meshStandardMaterial color="#2a2f3d" metalness={0.4} roughness={0.4} />
          </RoundedBox>
          <mesh position={[-0.155, -0.06, 0.01]}>
            <boxGeometry args={[0.01, 0.018, 0.32]} />
            <meshStandardMaterial color={palette.cyan} emissive={palette.cyan} emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
          {/* 2 RGB spinning fans visible behind glass */}
          <group position={[-0.152, 0.14, 0.11]} rotation={[0, -Math.PI / 2, 0]}>
            <CircularFan radius={0.072} fanRef={(el) => { pcFanRefs.current[0] = el; }} />
          </group>
          <group position={[-0.152, 0.14, -0.08]} rotation={[0, -Math.PI / 2, 0]}>
            <CircularFan radius={0.072} fanRef={(el) => { pcFanRefs.current[1] = el; }} />
          </group>
          {/* Cyan/purple inner glow strip */}
          <mesh position={[-0.12, -0.19, 0]}>
            <boxGeometry args={[0.03, 0.03, 0.42]} />
            <meshStandardMaterial color={palette.lavender} emissive={palette.lavender} emissiveIntensity={1.45} toneMapped={false} />
          </mesh>
        </group>

        {/* Mousepad, Keyboard, Mouse, Notebook, Water Bottle, Mic Arm, Desk Lamp */}
        <RoundedBox args={[0.92, 0.01, 0.36]} radius={0.004} position={[-0.25, 0.818, 0.18]}>
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.48, 0.026, 0.16]} radius={0.008} position={[-0.32, 0.835, 0.18]} castShadow>
          <meshStandardMaterial color="#e2e8f0" />
        </RoundedBox>
        <RoundedBox args={[0.075, 0.024, 0.11]} radius={0.01} position={[0.06, 0.835, 0.18]}>
          <meshStandardMaterial color="#f8fafc" />
        </RoundedBox>
        <RoundedBox args={[0.24, 0.02, 0.3]} radius={0.005} position={[-1.45, 0.822, 0.18]} rotation={[0, 0.2, 0]}>
          <meshStandardMaterial color="#f8fafc" />
        </RoundedBox>
        {/* Water Bottle */}
        <mesh position={[-1.78, 0.94, 0.12]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.26, 12]} />
          <meshStandardMaterial color="#7fe7ff" roughness={0.3} />
        </mesh>
        {/* Mic Arm */}
        <mesh position={[-1.02, 1.04, 0.22]} rotation={[0.45, 0.2, -0.35]}>
          <cylinderGeometry args={[0.014, 0.014, 0.56, 8]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[-0.78, 1.24, 0.28]}>
          <capsuleGeometry args={[0.032, 0.08, 6, 10]} />
          <meshStandardMaterial color="#1e293b" />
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

      {/* ═════════ STATION 3: CONTACT BEDSIDE CONSOLE (1.3x, clear of bed) -> CONTACT ═════════ */}
      <group
        position={[0.95, hovered === "contact" ? 0.04 : 0, 0.65]}
        rotation={[0, -0.52, 0]}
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
        <group position={[0, 1.82, 0]}>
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
    </>
  );
}

export default function AILabScene({
  theme,
  activeStation,
  onSelectStation,
  isActive,
}: AILabSceneProps) {
  const [restoreKey, setRestoreKey] = useState(0);

  return (
    <Canvas
      key={restoreKey}
      frameloop={isActive ? "always" : "never"}
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [-7.7, 5.9, 7.7], fov: 30, near: 0.5, far: 60 }}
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
      />
      {ENABLE_POSTPROCESSING && (
        <Suspense fallback={null}>
          <LabPostprocessing />
        </Suspense>
      )}
    </Canvas>
  );
}
