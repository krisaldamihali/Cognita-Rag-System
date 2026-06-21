import { AuroraBackground } from "@/components/three/aurora-background";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <AuroraBackground />

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5">
        <Logo size="sm" />
        <ThemeSwitcher />
      </header>

      <main className="relative z-10 grid min-h-screen place-items-center px-8 py-24">
        {children}
      </main>

      {/* corner reticles */}
      <span className="pointer-events-none absolute top-6 left-6 h-3 w-3 border-l border-t border-foreground/20" />
      <span className="pointer-events-none absolute top-6 right-6 h-3 w-3 border-r border-t border-foreground/20" />
      <span className="pointer-events-none absolute bottom-6 left-6 h-3 w-3 border-l border-b border-foreground/20" />
      <span className="pointer-events-none absolute bottom-6 right-6 h-3 w-3 border-r border-b border-foreground/20" />
    </div>
  );
}
