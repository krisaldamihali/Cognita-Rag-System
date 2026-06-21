"use client";

/**
 * Cinematic hero scene — "Cognita Kernel".
 *
 *   • a precise wireframe icosphere (architectural, not blobby)
 *   • an inner luminous core with subtle iridescent shader
 *   • multiple concentric ring lattices rotating at variable speeds
 *   • a constellation of semantic nodes connected by adaptive edges
 *   • floating geometric satellites in outer orbits
 *   • streaming particles along orbital paths
 *   • post-processing: bloom, subtle chromatic aberration, vignette
 *   • mouse parallax, scroll-reactive camera dolly, theme-aware lighting
 *
 * Built on @react-three/fiber + drei + @react-three/postprocessing.
 * Engineered for the kind of polish a $20k landing page deserves.
 */

import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  Environment,
  MeshTransmissionMaterial,
} from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  ChromaticAberration,
  Vignette,
  Noise,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useTheme } from "next-themes";

/* ─── Shared scroll progress (0 → 1, drives morph) ─────────────────────── */

const scrollState = { progress: 0 };

function useGlobalScrollListener() {
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      scrollState.progress = Math.min(Math.max(p, 0), 1);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
}

/* ─── Inner luminous core (transmission glass + bloom) ─────────────────── */

function InnerCore() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock, mouse }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const s = 1 + Math.sin(t * 0.6) * 0.025;
    ref.current.scale.setScalar(s);
    ref.current.rotation.y = t * 0.05 + mouse.x * 0.15;
    ref.current.rotation.x = mouse.y * 0.12;
  });
  return (
    <Float speed={0.8} rotationIntensity={0.15} floatIntensity={0.4}>
      <mesh ref={ref}>
        <sphereGeometry args={[0.7, 64, 64]} />
        <MeshTransmissionMaterial
          transmission={1}
          thickness={1.2}
          roughness={0.05}
          ior={1.45}
          chromaticAberration={0.06}
          backside
          samples={6}
          resolution={256}
          distortion={0.25}
          distortionScale={0.4}
          temporalDistortion={0.08}
          color="#c4b5fd"
        />
      </mesh>
    </Float>
  );
}

/* ─── Wireframe architectural icosphere (the "kernel") ─────────────────── */

function KernelShell() {
  const ref = useRef<THREE.Group>(null);
  const outer = useRef<THREE.LineSegments>(null);
  const mid = useRef<THREE.LineSegments>(null);

  const geomMid = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1.45, 2);
    return new THREE.EdgesGeometry(g);
  }, []);
  const geomOuter = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(2.05, 1);
    return new THREE.EdgesGeometry(g);
  }, []);

  useFrame(({ clock, mouse }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const p = scrollState.progress;
    ref.current.rotation.y = t * 0.06 + mouse.x * 0.3;
    ref.current.rotation.x = Math.sin(t * 0.18) * 0.10 + mouse.y * 0.18;
    if (mid.current) {
      mid.current.rotation.z = t * 0.08;
      mid.current.scale.setScalar(1 + p * 0.18);
    }
    if (outer.current) {
      outer.current.rotation.z = -t * 0.05;
      outer.current.scale.setScalar(1 + p * 0.35);
    }
  });

  return (
    <group ref={ref}>
      <lineSegments ref={mid} geometry={geomMid}>
        <lineBasicMaterial color="#a78bfa" transparent opacity={0.55} />
      </lineSegments>
      <lineSegments ref={outer} geometry={geomOuter}>
        <lineBasicMaterial color="#7dd3fc" transparent opacity={0.28} />
      </lineSegments>
    </group>
  );
}

/* ─── Fragmenting facets — split outward on scroll, reassemble on scroll back ─── */

function Facets({ count = 14 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const arr: { origin: THREE.Vector3; dir: THREE.Vector3; rot: THREE.Euler; size: number }[] = [];
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi),
      ).normalize();
      arr.push({
        origin: dir.clone().multiplyScalar(1.55),
        dir,
        rot: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
        size: 0.10 + Math.random() * 0.06,
      });
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    const p = scrollState.progress;
    group.current.rotation.y = t * 0.04;
    group.current.children.forEach((child, i) => {
      const it = items[i];
      const push = 0.5 + p * 2.2;
      child.position.copy(it.origin).addScaledVector(it.dir, push * 0.4);
      child.rotation.x = it.rot.x + t * 0.25;
      child.rotation.y = it.rot.y + t * 0.18;
      (child as THREE.Mesh).scale.setScalar(it.size * (1 + p * 0.6));
    });
  });

  return (
    <group ref={group}>
      {items.map((it, i) => (
        <mesh key={i} position={it.origin}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#e9d5ff"
            emissive="#a78bfa"
            emissiveIntensity={0.9}
            metalness={0.7}
            roughness={0.25}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ─── Semantic constellation — refined nodes + adaptive edges ──────────── */

type SemNode = { pos: THREE.Vector3; size: number; hue: number };

function SemanticConstellation({ count = 44 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);

  const { nodes, edges } = useMemo(() => {
    const n: SemNode[] = [];
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 3.2 + (Math.random() - 0.5) * 0.55;
      n.push({
        pos: new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        ),
        size: 0.03 + Math.random() * 0.04,
        hue: 0.62 + Math.random() * 0.28,
      });
    }
    const e: [number, number][] = [];
    for (let i = 0; i < n.length; i++) {
      for (let j = i + 1; j < n.length; j++) {
        if (n[i].pos.distanceTo(n[j].pos) < 1.45) e.push([i, j]);
      }
    }
    return { nodes: n, edges: e };
  }, [count]);

  useFrame(({ clock, mouse }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    const p = scrollState.progress;
    group.current.rotation.y = t * 0.04 + mouse.x * 0.30;
    group.current.rotation.x = Math.sin(t * 0.11) * 0.08 + mouse.y * 0.17;
    group.current.scale.setScalar(1 + p * 0.25);
  });

  return (
    <group ref={group}>
      {edges.map(([i, j], idx) => {
        const p = new Float32Array([
          nodes[i].pos.x, nodes[i].pos.y, nodes[i].pos.z,
          nodes[j].pos.x, nodes[j].pos.y, nodes[j].pos.z,
        ]);
        return (
          <line key={`e${idx}`}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[p, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color="#a78bfa" transparent opacity={0.18} />
          </line>
        );
      })}
      {nodes.map((n, i) => (
        <Float key={i} speed={1.2} rotationIntensity={0.12} floatIntensity={0.3}>
          <mesh position={[n.pos.x, n.pos.y, n.pos.z]}>
            <sphereGeometry args={[n.size, 20, 20]} />
            <meshStandardMaterial
              color={new THREE.Color().setHSL(n.hue, 0.75, 0.7)}
              emissive={new THREE.Color().setHSL(n.hue, 0.9, 0.55)}
              emissiveIntensity={1.6}
              roughness={0.25}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

/* ─── Precision orbital rings ──────────────────────────────────────────── */

function Orbits() {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const r3 = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (r1.current) { r1.current.rotation.z = t * 0.12;  r1.current.rotation.x = Math.PI / 2.4; }
    if (r2.current) { r2.current.rotation.z = -t * 0.08; r2.current.rotation.x = -Math.PI / 2.8; }
    if (r3.current) { r3.current.rotation.z = t * 0.05;  r3.current.rotation.y = Math.PI / 3.5; r3.current.rotation.x = Math.PI / 6; }
  });
  return (
    <>
      <mesh ref={r1}>
        <torusGeometry args={[2.85, 0.006, 16, 240]} />
        <meshBasicMaterial color="#c4b5fd" transparent opacity={0.55} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[3.55, 0.005, 16, 240]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.40} />
      </mesh>
      <mesh ref={r3}>
        <torusGeometry args={[4.30, 0.004, 16, 240]} />
        <meshBasicMaterial color="#f0abfc" transparent opacity={0.28} />
      </mesh>
    </>
  );
}

/* ─── Orbiting satellite glyphs (refined geometric primitives) ─────────── */

function Satellites() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    group.current.rotation.y = t * 0.07;
    group.current.rotation.x = Math.sin(t * 0.13) * 0.06;
  });
  const items = useMemo(
    () => [
      { pos: [2.9, 0.4, 0.6],  geom: "tetra", size: 0.10, color: "#a78bfa" },
      { pos: [-2.7, -0.7, 1.0], geom: "octa",  size: 0.09, color: "#7dd3fc" },
      { pos: [0.6, 2.95, -0.6], geom: "box",   size: 0.08, color: "#f0abfc" },
      { pos: [-0.8, -3.05, 0.4], geom: "tetra", size: 0.08, color: "#c4b5fd" },
      { pos: [3.2, -1.4, -0.6], geom: "octa",  size: 0.07, color: "#fbcfe8" },
      { pos: [-3.3, 1.5, 0.2],  geom: "box",   size: 0.07, color: "#bae6fd" },
    ],
    [],
  );
  return (
    <group ref={group}>
      {items.map((it, i) => (
        <Float key={i} speed={1.8} rotationIntensity={0.6} floatIntensity={0.6}>
          <mesh position={it.pos as [number, number, number]}>
            {it.geom === "tetra" && <tetrahedronGeometry args={[it.size, 0]} />}
            {it.geom === "octa" && <octahedronGeometry args={[it.size, 0]} />}
            {it.geom === "box" && <boxGeometry args={[it.size, it.size, it.size]} />}
            <meshStandardMaterial
              color={it.color}
              emissive={it.color}
              emissiveIntensity={1.2}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

/* ─── Streaming particle dust ──────────────────────────────────────────── */

function Dust({ count = 850 }: { count?: number }) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 4.5 + Math.random() * 5.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (!points.current) return;
    const t = clock.getElapsedTime();
    points.current.rotation.y = t * 0.025;
    points.current.rotation.x = Math.sin(t * 0.05) * 0.06;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.018}
        color="#c4b5fd"
        transparent
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

/* ─── Camera dolly driven by scroll ────────────────────────────────────── */

function CameraRig() {
  useFrame(({ camera, mouse }) => {
    const p = scrollState.progress;
    // dolly z 6.5 → 9 as you scroll, slight y lift
    const targetZ = 6.5 + p * 2.6;
    const targetY = -p * 0.45;
    camera.position.x += (mouse.x * 0.35 - camera.position.x) * 0.05;
    camera.position.y += (mouse.y * 0.22 + targetY - camera.position.y) * 0.06;
    camera.position.z += (targetZ - camera.position.z) * 0.06;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/* ─── Scene root ───────────────────────────────────────────────────────── */

function SceneContents({ isDark }: { isDark: boolean }) {
  return (
    <>
      <ambientLight intensity={isDark ? 0.45 : 0.9} />
      <directionalLight position={[5, 5, 5]} intensity={isDark ? 0.55 : 0.35} />
      <pointLight position={[-4, -2, 3]} intensity={1.6} color="#f0abfc" />
      <pointLight position={[4, 2, 3]} intensity={1.4} color="#7dd3fc" />
      <pointLight position={[0, 4, -2]} intensity={1.0} color="#a78bfa" />

      <KernelShell />
      <InnerCore />
      <Facets count={14} />
      <Orbits />
      <SemanticConstellation count={42} />
      <Satellites />
      <Dust count={780} />

      <CameraRig />

      <Environment preset={isDark ? "night" : "dawn"} />

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={isDark ? 0.95 : 0.45}
          luminanceThreshold={0.25}
          luminanceSmoothing={0.85}
          mipmapBlur
          radius={0.85}
        />
        <ChromaticAberration
          offset={[0.0006, 0.0010]}
          radialModulation={false}
          modulationOffset={0}
          blendFunction={BlendFunction.NORMAL}
        />
        <Vignette eskil={false} offset={0.35} darkness={isDark ? 0.55 : 0.25} />
        <Noise opacity={isDark ? 0.035 : 0.02} />
      </EffectComposer>
    </>
  );
}

export function HeroScene() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  useGlobalScrollListener();

  return (
    <Canvas
      camera={{ position: [0, 0, 6.5], fov: 38 }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        stencil: false,
      }}
      style={{ background: "transparent" }}
    >
      <SceneContents isDark={isDark} />
    </Canvas>
  );
}
