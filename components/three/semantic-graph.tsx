"use client";

import { Canvas } from "@react-three/fiber";
import { Float, Html, OrbitControls, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  classifyGraphNode,
  GRAPH_NODE_COLORS,
  nodeSizeFromConnections,
  shouldAlwaysShowLabel,
  sphereRadiusFromDisplaySize,
  type GraphNodeCategory,
} from "@/lib/graph-node-style";

export type GraphNodeInput = {
  id: string;
  label: string;
  kind: string;
  weight: number;
};

export type GraphEdgeInput = {
  fromId: string;
  toId: string;
  strength?: number;
};

type LayoutNode = GraphNodeInput & {
  pos: [number, number, number];
  size: number;
  displaySize: number;
  color: string;
  category: GraphNodeCategory;
  connectionCount: number;
  alwaysShowLabel: boolean;
};

function countConnections(nodes: GraphNodeInput[], edges: GraphEdgeInput[]) {
  const counts = new Map<string, number>(nodes.map((node) => [node.id, 0]));
  for (const edge of edges) {
    counts.set(edge.fromId, (counts.get(edge.fromId) ?? 0) + 1);
    counts.set(edge.toId, (counts.get(edge.toId) ?? 0) + 1);
  }
  return counts;
}

function computeLayout(
  nodes: GraphNodeInput[],
  edges: GraphEdgeInput[],
  documentTitles: Set<string>,
) {
  if (!nodes.length) return { nodes: [] as LayoutNode[], edgePairs: [] as [number, number][] };

  const connectionCounts = countConnections(nodes, edges);
  const indexById = new Map(nodes.map((node, index) => [node.id, index]));
  const positions = nodes.map(
    () =>
      new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5,
      ),
  );

  const docCount = nodes.filter((node) => node.kind === "document").length;
  const radius = Math.max(1.8, Math.min(3.2, 1.4 + docCount * 0.35));
  let docIndex = 0;
  nodes.forEach((node, index) => {
    if (node.kind !== "document") return;
    const angle = (docIndex / Math.max(docCount, 1)) * Math.PI * 2;
    positions[index].set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.55, Math.sin(angle) * 0.8);
    docIndex += 1;
  });

  const adjacency = edges
    .map((edge) => {
      const from = indexById.get(edge.fromId);
      const to = indexById.get(edge.toId);
      if (from === undefined || to === undefined) return null;
      return { from, to, strength: edge.strength ?? 0.5 };
    })
    .filter(Boolean) as { from: number; to: number; strength: number }[];

  for (let step = 0; step < 80; step++) {
    for (const link of adjacency) {
      const a = positions[link.from];
      const b = positions[link.to];
      const delta = new THREE.Vector3().subVectors(b, a);
      const distance = Math.max(delta.length(), 0.001);
      const target = nodes[link.from].kind === nodes[link.to].kind ? 1.35 : 1.05;
      const force = (distance - target) * 0.035 * link.strength;
      delta.normalize().multiplyScalar(force);
      a.add(delta);
      b.sub(delta);
    }

    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const delta = new THREE.Vector3().subVectors(positions[j], positions[i]);
        const distance = Math.max(delta.length(), 0.001);
        const repulsion = 0.08 / (distance * distance);
        delta.normalize().multiplyScalar(repulsion);
        positions[i].sub(delta);
        positions[j].add(delta);
      }
    }

    positions.forEach((pos, index) => {
      const node = nodes[index];
      if (node.kind === "document") return;
      pos.multiplyScalar(0.985);
    });
  }

  const layoutNodes: LayoutNode[] = nodes.map((node, index) => {
    const connectionCount = connectionCounts.get(node.id) ?? 0;
    const category = classifyGraphNode(node, documentTitles);
    const displaySize = nodeSizeFromConnections(connectionCount);
    return {
      ...node,
      pos: [positions[index].x, positions[index].y, positions[index].z],
      displaySize,
      size: sphereRadiusFromDisplaySize(displaySize),
      color: GRAPH_NODE_COLORS[category],
      category,
      connectionCount,
      alwaysShowLabel: shouldAlwaysShowLabel(connectionCount),
    };
  });

  const edgePairs = adjacency.map((link) => [link.from, link.to] as [number, number]);
  return { nodes: layoutNodes, edgePairs };
}

function GraphControls({ interactive }: { interactive: boolean }) {
  if (!interactive) return null;
  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.5}
      maxDistance={28}
      enablePan
      enableZoom
      panSpeed={0.85}
      rotateSpeed={0.65}
      zoomSpeed={1.1}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
}

function NodeLabel({ label, visible, color }: { label: string; visible: boolean; color: string }) {
  if (!visible) return null;
  return (
    <Html distanceFactor={8} style={{ pointerEvents: "none" }}>
      <div
        className="rounded-full px-2.5 py-0.5 text-[10px] font-medium text-white/95 whitespace-nowrap max-w-[160px] truncate shadow-lg"
        style={{
          background: `linear-gradient(135deg, ${color}55, ${color}22)`,
          border: `1px solid ${color}55`,
          backdropFilter: "blur(8px)",
          boxShadow: `0 0 12px ${color}44`,
        }}
      >
        {label}
      </div>
    </Html>
  );
}

function GraphNodeMesh({
  node,
  hovered,
  onHover,
  onUnhover,
}: {
  node: LayoutNode;
  hovered: boolean;
  onHover: () => void;
  onUnhover: () => void;
}) {
  const showLabel = node.alwaysShowLabel || hovered;
  const color = new THREE.Color(node.color);
  const emissive = color.clone().multiplyScalar(hovered ? 1.2 : 0.75);
  const scale = hovered ? 1.3 : 1;

  return (
    <Float speed={0.7 + Math.random() * 0.4} rotationIntensity={0.08} floatIntensity={0.2}>
      <group position={node.pos} scale={scale}>
        {/* outer glow ring for hub nodes */}
        {node.alwaysShowLabel && (
          <mesh>
            <sphereGeometry args={[node.size * 2.2, 16, 16]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={0.06}
              emissive={emissive}
              emissiveIntensity={0.4}
            />
          </mesh>
        )}
        {/* inner glow */}
        <mesh>
          <sphereGeometry args={[node.size * 1.45, 16, 16]} />
          <meshStandardMaterial
            color={color}
            transparent
            opacity={0.12}
            emissive={emissive}
            emissiveIntensity={0.6}
          />
        </mesh>
        {/* main sphere */}
        <mesh
          onPointerOver={(e) => { e.stopPropagation(); onHover(); }}
          onPointerOut={(e) => { e.stopPropagation(); onUnhover(); }}
        >
          <sphereGeometry args={[node.size, 32, 32]} />
          <meshPhysicalMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={hovered ? 1.6 : (node.category === "document" ? 1.3 : 1.0)}
            roughness={0.12}
            metalness={0.35}
            clearcoat={1.0}
            clearcoatRoughness={0.1}
            transmission={0.1}
          />
        </mesh>
        <NodeLabel label={node.label} visible={showLabel} color={node.color} />
      </group>
    </Float>
  );
}

// Edge color based on categories
function edgeColor(
  catA: GraphNodeCategory,
  catB: GraphNodeCategory,
  touchesDoc: boolean,
): string {
  if (touchesDoc) return "#a78bfa";
  if (catA === "entity" || catB === "entity") return "#34d399";
  if (catA === "concept" || catB === "concept") return "#818cf8";
  return "#c084fc";
}

function DataGraph({
  graphNodes,
  graphEdges,
  documentTitles,
}: {
  graphNodes: GraphNodeInput[];
  graphEdges: GraphEdgeInput[];
  documentTitles: Set<string>;
}) {
  const { nodes, edgePairs } = useMemo(
    () => computeLayout(graphNodes, graphEdges, documentTitles),
    [graphNodes, graphEdges, documentTitles],
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <group>
      {edgePairs.map(([i, j], idx) => {
        const p = new Float32Array([...nodes[i].pos, ...nodes[j].pos]);
        const touchesDoc = nodes[i].category === "document" || nodes[j].category === "document";
        const col = edgeColor(nodes[i].category, nodes[j].category, touchesDoc);
        return (
          <line key={`e-${idx}`}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[p, 3]} />
            </bufferGeometry>
            <lineBasicMaterial
              color={col}
              transparent
              opacity={touchesDoc ? 0.38 : 0.22}
            />
          </line>
        );
      })}
      {nodes.map((node) => (
        <GraphNodeMesh
          key={node.id}
          node={node}
          hovered={hoveredId === node.id}
          onHover={() => setHoveredId(node.id)}
          onUnhover={() => setHoveredId((c) => (c === node.id ? null : c))}
        />
      ))}
    </group>
  );
}

function DecorativeGraph({ nodeCount = 30 }: { nodeCount?: number }) {
  const documentTitles = new Set<string>();
  const { nodes, edgePairs } = useMemo(() => {
    const decorativeNodes: GraphNodeInput[] = Array.from({ length: nodeCount }, (_, i) => ({
      id: `n${i}`,
      label: i % 5 === 0 ? "Risk Management" : i % 3 === 0 ? "Atlas" : `Topic ${i + 1}`,
      kind: i % 3 === 0 ? "document" : "concept",
      weight: 0.5 + Math.random() * 0.4,
    }));
    const decorativeEdges: GraphEdgeInput[] = [];
    for (let i = 0; i < decorativeNodes.length; i++) {
      for (let j = i + 1; j < decorativeNodes.length; j++) {
        if (Math.random() < 0.08) {
          decorativeEdges.push({ fromId: decorativeNodes[i].id, toId: decorativeNodes[j].id, strength: 0.4 });
        }
      }
    }
    return computeLayout(decorativeNodes, decorativeEdges, documentTitles);
  }, [nodeCount]);

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <group>
      {edgePairs.map(([i, j], idx) => {
        const p = new Float32Array([...nodes[i].pos, ...nodes[j].pos]);
        return (
          <line key={`e-${idx}`}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[p, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color="#a78bfa" transparent opacity={0.22} />
          </line>
        );
      })}
      {nodes.map((node) => (
        <GraphNodeMesh
          key={node.id}
          node={node}
          hovered={hoveredId === node.id}
          onHover={() => setHoveredId(node.id)}
          onUnhover={() => setHoveredId((c) => (c === node.id ? null : c))}
        />
      ))}
    </group>
  );
}

export function SemanticGraph({
  className = "",
  nodeCount = 30,
  graphNodes,
  graphEdges,
  documentTitles,
  interactive = true,
}: {
  className?: string;
  nodeCount?: number;
  graphNodes?: GraphNodeInput[];
  graphEdges?: GraphEdgeInput[];
  documentTitles?: string[];
  interactive?: boolean;
}) {
  const useRealData = Boolean(graphNodes?.length);
  const nodeTotal = graphNodes?.length ?? nodeCount;
  const cameraDistance = Math.max(7, Math.min(13, 6 + Math.sqrt(nodeTotal) * 0.55));
  const titleSet = useMemo(
    () => new Set((documentTitles ?? []).map((t) => t.trim().toLowerCase())),
    [documentTitles],
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!interactive) return;
    const container = containerRef.current;
    if (!container) return;
    const prevent = (e: WheelEvent) => e.preventDefault();
    container.addEventListener("wheel", prevent, { passive: false, capture: true });
    return () => container.removeEventListener("wheel", prevent, { capture: true });
  }, [interactive]);

  return (
    <div
      ref={containerRef}
      className={`graph-canvas-host overscroll-contain ${className} h-full w-full ${interactive ? "cursor-grab active:cursor-grabbing touch-none" : "pointer-events-none"}`}
    >
      <Canvas
        camera={{ position: [0, 0, cameraDistance], fov: 42 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}
        style={{ background: "transparent", width: "100%", height: "100%", touchAction: interactive ? "none" : "auto" }}
      >
        {/* Stars background */}
        <Stars radius={80} depth={40} count={600} factor={2} saturation={0.8} fade speed={0.4} />

        {/* Rich lighting */}
        <ambientLight intensity={0.4} />
        <pointLight position={[5, 5, 5]}   intensity={2.2} color="#c4b5fd" />
        <pointLight position={[-5, -3, 4]} intensity={1.6} color="#7dd3fc" />
        <pointLight position={[0,  3, -4]} intensity={1.2} color="#f0abfc" />
        <pointLight position={[3, -4,  2]} intensity={0.9} color="#34d399" />

        <GraphControls interactive={interactive} />

        {useRealData ? (
          <DataGraph graphNodes={graphNodes!} graphEdges={graphEdges ?? []} documentTitles={titleSet} />
        ) : (
          <DecorativeGraph nodeCount={nodeCount} />
        )}
      </Canvas>
    </div>
  );
}
