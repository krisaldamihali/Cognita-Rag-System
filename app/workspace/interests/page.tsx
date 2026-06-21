"use client";

import { Reveal } from "@/components/motion/reveal";
import { SavedInterestsPanel } from "@/components/interests/saved-interests-panel";

export default function InterestsPage() {
  return (
    <div className="space-y-8">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">My interests</p>
        <h1 className="mt-2 h-display text-5xl font-normal">
          Saved by you. <span className="text-gradient italic">Learned by MIRROR AI.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-foreground/65 leading-relaxed">
          Interests are grouped automatically into Finance, Healthcare, Human Resources, Research, Education, Legal, Product, Technical, Marketing, Operations, and Personal based on their content.
        </p>
      </Reveal>

      <SavedInterestsPanel />
    </div>
  );
}
