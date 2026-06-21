import {
  Briefcase,
  ClipboardList,
  GraduationCap,
  Heart,
  Layers,
  Megaphone,
  Microscope,
  Settings,
  Scale,
  Sparkles,
  Stethoscope,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { InterestGroup } from "@/lib/interests/categorize";

export const GROUP_META: Record<
  InterestGroup,
  { icon: LucideIcon; tint: string; ring: string; blurb: string }
> = {
  Finance: {
    icon: Wallet,
    tint: "text-emerald-300",
    ring: "ring-emerald-400/25 bg-emerald-400/10",
    blurb: "Budgets, revenue, and financial analysis",
  },
  Healthcare: {
    icon: Stethoscope,
    tint: "text-teal-300",
    ring: "ring-teal-400/25 bg-teal-400/10",
    blurb: "Medical records, clinical notes, and healthcare research",
  },
  "Human Resources": {
    icon: Briefcase,
    tint: "text-orange-300",
    ring: "ring-orange-400/25 bg-orange-400/10",
    blurb: "CVs, hiring, employee files, and work contracts",
  },
  Research: {
    icon: Microscope,
    tint: "text-sky-300",
    ring: "ring-sky-400/25 bg-sky-400/10",
    blurb: "Studies, papers, and deep investigation",
  },
  Education: {
    icon: GraduationCap,
    tint: "text-indigo-300",
    ring: "ring-indigo-400/25 bg-indigo-400/10",
    blurb: "Courses, lessons, exams, and academic material",
  },
  Legal: {
    icon: Scale,
    tint: "text-amber-200",
    ring: "ring-amber-400/25 bg-amber-400/10",
    blurb: "Contracts, policy, and compliance",
  },
  Product: {
    icon: Layers,
    tint: "text-violet-300",
    ring: "ring-violet-400/25 bg-violet-400/10",
    blurb: "Features, roadmaps, and specifications",
  },
  Technical: {
    icon: Settings,
    tint: "text-cyan-300",
    ring: "ring-cyan-400/25 bg-cyan-400/10",
    blurb: "Code, APIs, architecture, and system documents",
  },
  Marketing: {
    icon: Megaphone,
    tint: "text-fuchsia-300",
    ring: "ring-fuchsia-400/25 bg-fuchsia-400/10",
    blurb: "Campaigns, brand, content, and audience strategy",
  },
  Operations: {
    icon: ClipboardList,
    tint: "text-lime-300",
    ring: "ring-lime-400/25 bg-lime-400/10",
    blurb: "Processes, logistics, vendors, and workflows",
  },
  Personal: {
    icon: Heart,
    tint: "text-rose-300",
    ring: "ring-rose-400/25 bg-rose-400/10",
    blurb: "Reflections, goals, and life notes",
  },
  General: {
    icon: Sparkles,
    tint: "text-foreground/80",
    ring: "ring-foreground/15 bg-foreground/[0.06]",
    blurb: "Mixed topics and open exploration",
  },
};
