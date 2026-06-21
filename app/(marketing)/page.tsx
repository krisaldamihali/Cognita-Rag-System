import { Hero } from "@/components/marketing/hero";
import { LogoCloud } from "@/components/marketing/logo-cloud";
import { AssemblyScene } from "@/components/marketing/assembly-scene";
import { Features } from "@/components/marketing/features";
import { CognitiveSection } from "@/components/marketing/cognitive-section";
import { Manifesto } from "@/components/marketing/manifesto";
import { DashboardPreview } from "@/components/marketing/dashboard-preview";
import { Stories } from "@/components/marketing/stories";
import { FAQ } from "@/components/marketing/faq";
import { CTA } from "@/components/marketing/cta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <LogoCloud />
      <AssemblyScene />
      <Features />
      <CognitiveSection />
      <Manifesto />
      <DashboardPreview />
      <Stories />
      <FAQ />
      <CTA />
    </>
  );
}
