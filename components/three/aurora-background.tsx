"use client";

/**
 * Aurora background — pure CSS keyframes, zero Framer Motion.
 * CSS animations run on the compositor thread (GPU) and never
 * block JavaScript navigation or page hydration.
 */

export function AuroraBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <style>{`
        @keyframes orb1 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(120px,60px)} 66%{transform:translate(-40px,140px)} }
        @keyframes orb2 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(-80px,100px)} 66%{transform:translate(40px,40px)} }
        @keyframes orb3 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(80px,-60px)} 66%{transform:translate(-40px,40px)} }
        @keyframes orb4 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(60px,-80px)} 66%{transform:translate(-20px,20px)} }
        @keyframes orb5 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(-40px,50px)} 66%{transform:translate(50px,-60px)} }
        @keyframes orb6 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(30px,-40px)} 66%{transform:translate(-50px,30px)} }
        @keyframes rib1 { 0%,100%{transform:translateX(-100px) rotate(-8deg)} 50%{transform:translateX(60px) rotate(-8deg)} }
        @keyframes rib2 { 0%,100%{transform:translateX(80px) rotate(6deg)} 50%{transform:translateX(-80px) rotate(6deg)} }
      `}</style>

      {/* base mesh */}
      <div className="absolute inset-0 bg-gradient-mesh opacity-90" />

      {/* ribbons */}
      <div className="absolute inset-x-[-20%] top-[18%] h-[40%] opacity-50 blur-[120px]"
        style={{ background: "linear-gradient(90deg,transparent,hsl(var(--aurora-violet)/.55),hsl(var(--aurora-blue)/.45),transparent)", animation: "rib1 30s ease-in-out infinite" }} />
      <div className="absolute inset-x-[-20%] top-[55%] h-[35%] opacity-40 blur-[120px]"
        style={{ background: "linear-gradient(90deg,transparent,hsl(var(--aurora-pink)/.5),hsl(var(--aurora-peach)/.4),transparent)", animation: "rib2 36s ease-in-out infinite" }} />

      {/* orbs */}
      <div className="absolute -top-32 -left-32 h-[640px] w-[640px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side,hsl(var(--aurora-violet)/.55),transparent 70%)", animation: "orb1 28s ease-in-out infinite" }} />
      <div className="absolute top-[18%] -right-40 h-[560px] w-[560px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side,hsl(var(--aurora-blue)/.50),transparent 70%)", animation: "orb2 32s ease-in-out infinite" }} />
      <div className="absolute bottom-[-12%] left-[20%] h-[680px] w-[680px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side,hsl(var(--aurora-pink)/.45),transparent 70%)", animation: "orb3 34s ease-in-out infinite" }} />
      <div className="absolute top-[55%] left-[5%] h-[420px] w-[420px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side,hsl(var(--aurora-peach)/.38),transparent 70%)", animation: "orb4 30s ease-in-out infinite" }} />
      <div className="absolute top-[40%] right-[18%] h-[360px] w-[360px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side,hsl(var(--aurora-indigo)/.40),transparent 70%)", animation: "orb5 26s ease-in-out infinite" }} />
      <div className="absolute bottom-[10%] right-[5%] h-[440px] w-[440px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(closest-side,hsl(var(--aurora-cyan)/.32),transparent 70%)", animation: "orb6 38s ease-in-out infinite" }} />

      {/* grain */}
      <div className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />

      {/* vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,hsl(var(--background)/0.6)_100%)]" />
    </div>
  );
}
