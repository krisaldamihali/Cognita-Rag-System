"use client";

/* Static SVG knowledge graph — landing page only, no WebGL */

type GraphNodeInput = { id: string; label: string; kind: string; weight: number };
type GraphEdgeInput = { fromId: string; toId: string; strength?: number };

const W = 500, H = 500, CX = 250, CY = 250;

function polar(r: number, angleDeg: number): [number, number] {
  const a = (angleDeg - 90) * (Math.PI / 180);
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
}

const MID = [
  { label: "Memory",     angle: 0,   color: "#818cf8", r: 140 },
  { label: "Creativity", angle: 72,  color: "#e879f9", r: 140 },
  { label: "Research",   angle: 144, color: "#38bdf8", r: 140 },
  { label: "Writing",    angle: 216, color: "#f472b6", r: 140 },
  { label: "Analysis",   angle: 288, color: "#34d399", r: 140 },
];

const OUTER = [
  { angle: 340, r: 210, color: "#c4b5fd", parent: 0 },
  { angle: 24,  r: 210, color: "#c4b5fd", parent: 0 },
  { angle: 52,  r: 210, color: "#f0abfc", parent: 1 },
  { angle: 100, r: 210, color: "#f0abfc", parent: 1 },
  { angle: 128, r: 210, color: "#7dd3fc", parent: 2 },
  { angle: 168, r: 210, color: "#7dd3fc", parent: 2 },
  { angle: 200, r: 210, color: "#fda4af", parent: 3 },
  { angle: 240, r: 210, color: "#fda4af", parent: 3 },
  { angle: 268, r: 210, color: "#6ee7b7", parent: 4 },
  { angle: 308, r: 210, color: "#6ee7b7", parent: 4 },
];

export function SemanticGraph({
  className = "",
  graphNodes: _graphNodes,
  graphEdges: _graphEdges,
  documentTitles: _documentTitles,
  interactive: _interactive = true,
}: {
  className?: string;
  graphNodes?: GraphNodeInput[];
  graphEdges?: GraphEdgeInput[];
  documentTitles?: string[];
  interactive?: boolean;
}) {
  const midPts = MID.map((m) => polar(m.r, m.angle));
  const outerPts = OUTER.map((o) => polar(o.r, o.angle));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`${className} h-full w-full`}
      style={{ background: "transparent" }}
    >
      <defs>
        <radialGradient id="cg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-sm">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <style>{`
          @keyframes pulse { 0%,100%{opacity:.7} 50%{opacity:1} }
          @keyframes pulse2 { 0%,100%{opacity:.5} 50%{opacity:.9} }
          .n-center { animation: pulse 3s ease-in-out infinite; }
          .n-mid { animation: pulse2 4s ease-in-out infinite; }
          .edge { animation: pulse2 5s ease-in-out infinite; }
        `}</style>
      </defs>

      {/* Ambient glow center */}
      <circle cx={CX} cy={CY} r={80} fill="url(#cg)" />

      {/* Edges: center → mid */}
      {midPts.map(([x, y], i) => (
        <line key={`cm${i}`} x1={CX} y1={CY} x2={x} y2={y}
          stroke="#a78bfa" strokeOpacity={0.3} strokeWidth={1} className="edge"
          style={{ animationDelay: `${i * 0.4}s` }} />
      ))}

      {/* Edges: mid → outer */}
      {OUTER.map((o, i) => {
        const [px, py] = midPts[o.parent];
        const [ox, oy] = outerPts[i];
        return (
          <line key={`mo${i}`} x1={px} y1={py} x2={ox} y2={oy}
            stroke={o.color} strokeOpacity={0.2} strokeWidth={0.8} />
        );
      })}

      {/* Cross edges between mid nodes */}
      {[[0,2],[1,3],[2,4]].map(([a,b],i) => (
        <line key={`cc${i}`} x1={midPts[a][0]} y1={midPts[a][1]} x2={midPts[b][0]} y2={midPts[b][1]}
          stroke="#a78bfa" strokeOpacity={0.12} strokeWidth={0.7} strokeDasharray="4 4" />
      ))}

      {/* Outer nodes */}
      {outerPts.map(([x, y], i) => (
        <circle key={`o${i}`} cx={x} cy={y} r={5}
          fill={OUTER[i].color} filter="url(#glow-sm)" opacity={0.8} />
      ))}

      {/* Mid nodes + labels */}
      {MID.map((m, i) => {
        const [x, y] = midPts[i];
        const labelX = x + (x > CX ? 14 : x < CX - 5 ? -14 : 0);
        const labelAnchor = x > CX + 5 ? "start" : x < CX - 5 ? "end" : "middle";
        return (
          <g key={`m${i}`} className="n-mid" style={{ animationDelay: `${i * 0.6}s` }}>
            <circle cx={x} cy={y} r={11} fill={m.color} filter="url(#glow)" opacity={0.9} />
            <circle cx={x} cy={y} r={6} fill={m.color} />
            <text x={labelX} y={y + 1} textAnchor={labelAnchor} dominantBaseline="middle"
              fill="white" fontSize={10} fontFamily="inherit" opacity={0.85}>
              {m.label}
            </text>
          </g>
        );
      })}

      {/* Center node */}
      <g className="n-center">
        <circle cx={CX} cy={CY} r={28} fill="#7c3aed" opacity={0.25} />
        <circle cx={CX} cy={CY} r={20} fill="#a78bfa" filter="url(#glow)" />
        <circle cx={CX} cy={CY} r={14} fill="#c4b5fd" />
        <text x={CX} y={CY} textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize={9} fontWeight="600" fontFamily="inherit" letterSpacing="0.05em">
          Your Mind
        </text>
      </g>
    </svg>
  );
}
