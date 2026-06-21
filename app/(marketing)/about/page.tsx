import { Reveal, RevealStagger, StaggerItem } from "@/components/motion/reveal";
import { Sparkles } from "lucide-react";

export const metadata = { title: "Story" };

export default function AboutPage() {
  return (
    <section className="relative pt-40 pb-32">
      <div className="mx-auto max-w-3xl px-8">
        <Reveal>
          <span className="chip">
            <Sparkles className="h-3.5 w-3.5" /> Our story
          </span>
          <h1 className="mt-6 h-display text-5xl md:text-7xl font-normal leading-[1.04] text-balance">
            We're building a{" "}
            <span className="text-gradient italic">kinder</span> kind of intelligence.
          </h1>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-14 space-y-7 text-foreground/82 text-[17px] leading-[1.85] text-pretty">
            <p>
              Cognita started with a small frustration: tools that forget. We
              open a new tab, write a sharp thought, and three weeks later that
              thought is gone, buried in a doc, a chat, a screenshot.
            </p>
            <p>
              We wanted something that <em>remembers like a mind</em>. Not just
              storage. Connection. Continuity. The quiet pleasure of seeing how
              your interests evolved over a year.
            </p>
            <p>
              So we built two pipelines. The first reads everything you upload
              and answers any question grounded in your own knowledge, a
              Retrieval-Augmented Generation system tuned for nuance. The second
              is more ambitious: it studies the shape of your thinking, and
              grows a digital companion that knows what you'd say next.
            </p>
            <p>
              We believe this kind of AI shouldn't feel cold. It should feel
              like candlelight in a library.{" "}
              <span className="text-gradient italic">Cognita is our attempt at that.</span>
            </p>
          </div>
        </Reveal>

<Reveal delay={0.2}>
          <div className="mt-24 rounded-3xl glass-aurora p-10">
            <p className="text-foreground/72 italic font-display text-2xl md:text-3xl leading-relaxed text-balance">
              "We don't want to replace your thinking. We want to give your
              thinking a place to live, to be reflected back to you, and to grow."
            </p>
            <p className="mt-6 text-sm text-foreground/55">, The Cognita team</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
