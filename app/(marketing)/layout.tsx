import { MarketingNav } from "@/components/marketing/nav";
import { MarketingFooter } from "@/components/marketing/footer";
import { AuroraBackground } from "@/components/three/aurora-background";
import { ScrollToTop } from "@/components/marketing/scroll-to-top";
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuroraBackground />
      <ScrollToTop />
      <MarketingNav />
      <main className="relative">{children}</main>
      <MarketingFooter />
    </>
  );
}
