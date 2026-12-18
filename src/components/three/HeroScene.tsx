"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface NeuralGraphProps {
  theme: string;
  isMobile: boolean;
  isActive: boolean;
}

const PALETTE = {
  dark: {
    primary: "#00f3ff",
    secondary: "#bd00ff",
    haloOpacity: 0.18,
    lineOpacity: 0.22,
  },
  light: {
    primary: "#0070F3",
    secondary: "#7928CA",
    haloOpacity: 0.12,
    lineOpacity: 0.18,
  },
} as const;

function NeuralGraph({ theme, isMobile, isActive }: NeuralGraphProps) {
  const { invalidate } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const halosRef = useRef<THREE.InstancedMesh>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  const nodeCount = isMobile ? 28 : 56;
  const maxDistance = isMobile ? 2.15 : 1.85;

  // Deterministic procedural node positions & edges
  const { positions, edges, nodeFactors } = useMemo(() => {
    let seed = 1803;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const pts: THREE.Vector3[] = [];
    const factors: number[] = [];
    const radiusX = isMobile ? 2.7 : 4.2;
    const radiusY = isMobile ? 2.1 : 2.6;
    const radiusZ = 2.2;

    for (let i = 0; i < nodeCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 0.45 + rand() * 0.55;
      pts.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * r * radiusX,
          Math.cos(phi) * r * radiusY,
          Math.sin(phi) * Math.sin(theta) * r * radiusZ
        )
      );
      factors.push(rand());
    }

    const edgePairs: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < maxDistance) {
          edgePairs.push([i, j]);
        }
      }
    }

    return { positions: pts, edges: edgePairs, nodeFactors: factors };
  }, [nodeCount, maxDistance, isMobile]);

  // Geometries & materials (disposed on unmount)
  const { sphereGeo, haloGeo, nodeMat, haloMat, lineGeo, lineMat } = useMemo(() => {
    const sGeo = new THREE.SphereGeometry(0.058, 12, 12);
    const hGeo = new THREE.SphereGeometry(0.13, 10, 10);

    const nMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      toneMapped: false,
    });

    const hMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const posArray = new Float32Array(edges.length * 6);
    const colArray = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], idx) => {
      const pa = positions[a];
      const pb = positions[b];
      posArray[idx * 6] = pa.x;
      posArray[idx * 6 + 1] = pa.y;
      posArray[idx * 6 + 2] = pa.z;
      posArray[idx * 6 + 3] = pb.x;
      posArray[idx * 6 + 4] = pb.y;
      posArray[idx * 6 + 5] = pb.z;
    });

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute("position", new THREE.BufferAttribute(posArray, 3));
    lGeo.setAttribute("color", new THREE.BufferAttribute(colArray, 3));

    const lMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });

    return {
      sphereGeo: sGeo,
      haloGeo: hGeo,
      nodeMat: nMat,
      haloMat: hMat,
      lineGeo: lGeo,
      lineMat: lMat,
    };
  }, [positions, edges]);

  // Dispose geometries and materials on unmount
  useEffect(() => {
    return () => {
      sphereGeo.dispose();
      haloGeo.dispose();
      lineGeo.dispose();
      nodeMat.dispose();
      haloMat.dispose();
      lineMat.dispose();
    };
  }, [sphereGeo, haloGeo, lineGeo, nodeMat, haloMat, lineMat]);

  // Set instance transforms once when positions change
  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach((pos, i) => {
      const scale = 0.75 + nodeFactors[i] * 0.65;
      dummy.position.copy(pos);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      nodesRef.current?.setMatrixAt(i, dummy.matrix);
      halosRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (nodesRef.current) nodesRef.current.instanceMatrix.needsUpdate = true;
    if (halosRef.current) halosRef.current.instanceMatrix.needsUpdate = true;
  }, [positions, nodeFactors]);

  // Recolor in-place when theme changes without remounting
  useEffect(() => {
    const scheme = theme === "light" ? PALETTE.light : PALETTE.dark;
    const c1 = new THREE.Color(scheme.primary);
    const c2 = new THREE.Color(scheme.secondary);
    const temp = new THREE.Color();

    positions.forEach((_, i) => {
      temp.copy(c1).lerp(c2, nodeFactors[i]);
      nodesRef.current?.setColorAt(i, temp);
      halosRef.current?.setColorAt(i, temp);
    });

    if (nodesRef.current?.instanceColor) {
      nodesRef.current.instanceColor.needsUpdate = true;
    }
    if (halosRef.current?.instanceColor) {
      halosRef.current.instanceColor.needsUpdate = true;
    }

    haloMat.blending =
      theme === "light" ? THREE.NormalBlending : THREE.AdditiveBlending;
    haloMat.opacity = scheme.haloOpacity;
    haloMat.needsUpdate = true;

    const colorAttr = lineGeo.getAttribute("color") as THREE.BufferAttribute;
    const arr = colorAttr.array as Float32Array;
    edges.forEach(([a, b], idx) => {
      const ca = temp.copy(c1).lerp(c2, nodeFactors[a]);
      arr[idx * 6] = ca.r;
      arr[idx * 6 + 1] = ca.g;
      arr[idx * 6 + 2] = ca.b;
      const cb = temp.copy(c1).lerp(c2, nodeFactors[b]);
      arr[idx * 6 + 3] = cb.r;
      arr[idx * 6 + 4] = cb.g;
      arr[idx * 6 + 5] = cb.b;
    });
    colorAttr.needsUpdate = true;
    lineMat.opacity = scheme.lineOpacity;
    lineMat.needsUpdate = true;
  }, [theme, positions, edges, nodeFactors, haloMat, lineGeo, lineMat]);

  // Track pointer on window so canvas never needs pointer-events
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  useEffect(() => {
    if (!isMobile || !isActive) return;
    const id = setInterval(() => invalidate(), 33); // ~30fps cap on mobile
    return () => clearInterval(id);
  }, [isMobile, isActive, invalidate]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const clampedDelta = Math.min(delta, 0.05);
    group.rotation.y += clampedDelta * 0.09;

    const targetX = mouseRef.current.y * 0.22;
    const targetZ = -mouseRef.current.x * 0.14;
    group.rotation.x += (targetX - group.rotation.x) * 0.05;
    group.rotation.z += (targetZ - group.rotation.z) * 0.05;
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={lineGeo} material={lineMat} />
      <instancedMesh
        ref={halosRef}
        args={[haloGeo, haloMat, nodeCount]}
      />
      <instancedMesh
        ref={nodesRef}
        args={[sphereGeo, nodeMat, nodeCount]}
      />
    </group>
  );
}

interface HeroSceneProps {
  theme: string;
  isActive: boolean;
  isMobile: boolean;
}

export default function HeroScene({ theme, isActive, isMobile }: HeroSceneProps) {
  return (
    <Canvas
      frameloop={!isActive ? "never" : isMobile ? "demand" : "always"}
      dpr={isMobile ? [1, 1.25] : [1, 2]}
      camera={{ position: [0, 0, isMobile ? 7.2 : 6.2], fov: 48 }}
      gl={{ alpha: true, antialias: !isMobile, powerPreference: "high-performance" }}
      style={{ width: "100%", height: "100%", pointerEvents: "none" }}
    >
      <NeuralGraph theme={theme} isMobile={isMobile} isActive={isActive} />
    </Canvas>
  );
}
