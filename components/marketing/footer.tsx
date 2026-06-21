"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="relative mt-40">
      {/* aurora wash */}
      <div className="pointer-events-none absolute inset-x-0 -top-32 h-64 mask-fade-top">
        <div className="mx-auto h-full max-w-6xl bg-gradient-mesh opacity-60 blur-3xl" />
      </div>

      <div className="relative border-t border-border/60">
        <img
          src="/logo.png"
          alt=""
          className="pointer-events-none absolute left-[clamp(-3rem,-3vw,0.5rem)] top-[clamp(4.5rem,8vw,7rem)] z-0 h-[clamp(16rem,30vw,28rem)] w-auto select-none object-contain opacity-25 blur-[1px]"
        />
        <div className="mx-auto max-w-[1180px] px-8 py-20">
          {/* enormous wordmark */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="relative select-none mt-16 mb-14"
          >
            <h2 className="h-display-tight relative z-10 text-[clamp(3.5rem,11vw,9.5rem)] font-normal leading-[0.85] text-foreground/85">
              cognita
            </h2>
          </motion.div>

          <div className="grid gap-12 md:grid-cols-5">
            <div className="md:col-span-2 space-y-4">
              <p className="text-sm text-foreground/65 max-w-sm leading-relaxed">
                The first AI ecosystem that learns the shape of your thinking and grows with you.
              </p>
              <form className="mt-5 flex max-w-sm items-center gap-2 rounded-full glass p-1.5 pl-4">
                <input
                  placeholder="Stay in the orbit — your email"
                  className="flex-1 bg-transparent text-sm placeholder:text-foreground/45 outline-none"
                />
                <button
                  type="button"
                  className="grid h-9 w-9 place-items-center rounded-full bg-gradient-aurora text-white shadow-[0_8px_24px_-8px_hsl(var(--aurora-violet)/0.6)] hover:-translate-y-0.5 transition-transform"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            <Col title="Product" links={[
              ["/#product",   "Overview"],
              ["/#mirror",    "Cognitive Mirror"],
              ["/#workspace", "Workspace"],
            ]} />
            <Col title="Company" links={[
              ["/#stories", "Story"],
              ["/contact", "Contact"],
              ["/faq",     "FAQ"],
            ]} />
            <Col title="Begin" links={[
              ["/signup", "Create account"],
              ["/login",  "Sign in"],
            ]} />
          </div>

          <div className="mt-16 flex flex-col items-start justify-between gap-3 border-t border-border/60 pt-6 md:flex-row md:items-center">
            <p className="text-xs text-foreground/55">
              © {new Date().getFullYear()} cognita team · Designed for the way humans actually think.
            </p>
            <p className="text-xs text-foreground/55">
              Crafted with curiosity · v2 · Living interface
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function Col({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div className="space-y-3">
      <h4 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-foreground/55">{title}</h4>
      <ul className="space-y-2.5">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link
              href={href}
              className="group inline-flex items-center gap-1.5 text-sm text-foreground/75 hover:text-foreground transition"
            >
              <span className="relative">
                {label}
                <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-foreground/60 transition-all duration-500 ease-out-expo group-hover:w-full" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
