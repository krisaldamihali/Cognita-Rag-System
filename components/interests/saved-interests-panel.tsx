"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Reveal, RevealStagger, StaggerItem } from "@/components/motion/reveal";
import Link from "next/link";
import { Loader, MessageSquare } from "lucide-react";
import {
  FilterChip,
  InterestCard,
  SavedInterestsGrouped,
  type SavedInterest,
} from "@/components/interests/saved-interests";
import { groupInterests, INTEREST_GROUPS, type InterestGroup } from "@/lib/interests/categorize";

const INTERESTS_GRID_STYLE: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 1fr)",
  gap: "16px",
};

export function SavedInterestsPanel() {
  const [items, setItems] = useState<SavedInterest[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setError] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<InterestGroup | "All">("All");

  useEffect(() => {
    fetch("/api/interests")
      .then((r) => r.json())
      .then((data) => setItems(data.interests ?? []))
      .finally(() => setLoading(false));
  }, []);

  const grouped = useMemo(() => groupInterests(items), [items]);

  const visibleItems = useMemo(() => {
    if (activeGroup === "All") return items;
    return grouped.get(activeGroup) ?? [];
  }, [activeGroup, grouped, items]);

  async function removeInterest(id: string) {
    const previous = items;
    setItems((current) => current.filter((item) => item.id !== id));
    setError(null);
    const res = await fetch(`/api/interests?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      setItems(previous);
      console.warn("[interests] Could not remove interest:", await res.json().catch(() => null));
    }
  }

  return (
    <div className="space-y-8">
      {!loading && (
        <Reveal delay={0.05}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
            {items.length > 0 && (
              <>
                <FilterChip
                  label={`All (${items.length})`}
                  active={activeGroup === "All"}
                  onClick={() => setActiveGroup("All")}
                />
                {INTEREST_GROUPS.map((group) => {
                  const count = grouped.get(group)?.length ?? 0;
                  if (!count) return null;
                  return (
                    <FilterChip
                      key={group}
                      label={`${group} (${count})`}
                      active={activeGroup === group}
                      onClick={() => setActiveGroup(group)}
                    />
                  );
                })}
              </>
            )}
            </div>
            <Link
              href="/workspace/chat"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-aurora-violet px-5 py-2.5 text-sm font-medium text-white shadow-[0_12px_28px_-8px_rgba(124,58,237,0.55)] transition hover:-translate-y-0.5 hover:bg-aurora-violet/90 hover:shadow-[0_16px_32px_-8px_rgba(124,58,237,0.65)]"
            >
              <MessageSquare className="h-4 w-4" />
              New Chat
            </Link>
          </div>
        </Reveal>
      )}

      {loading && (
        <p className="inline-flex items-center gap-2 text-sm text-foreground/60">
          <Loader className="h-4 w-4 animate-spin" /> Loading interests...
        </p>
      )}

      {activeGroup === "All" ? (
        <SavedInterestsGrouped
          items={items}
          onRemove={removeInterest}
          gridClassName=""
          gridStyle={INTERESTS_GRID_STYLE}
        />
      ) : (
        <RevealStagger style={INTERESTS_GRID_STYLE} stagger={0.05}>
          {visibleItems.map((it) => (
            <StaggerItem key={it.id}>
              <InterestCard item={it} onRemove={removeInterest} />
            </StaggerItem>
          ))}
        </RevealStagger>
      )}

      {!loading && !items.length && (
        <p className="text-sm text-foreground/55">
          No saved interests yet. Save an assistant response from Chat to start your Cognitive Mirror.
        </p>
      )}
    </div>
  );
}
