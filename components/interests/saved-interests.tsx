"use client";

import Link from "next/link";
import { Reveal, RevealStagger, StaggerItem } from "@/components/motion/reveal";
import { Bookmark, FileText, Folder, MessageSquare, Trash2 } from "lucide-react";
import {
  groupInterests,
  INTEREST_GROUPS,
  parseInterestTags,
  resolveInterestGroup,
  type InterestGroup,
} from "@/lib/interests/categorize";
import { formatInterestPreview, formatInterestTitle } from "@/lib/interests/format";

export type SavedInterest = {
  id: string;
  sourceType: string;
  sourceId: string;
  title: string;
  excerpt: string;
  tags: string | null;
  createdAt: string;
};

export function SavedInterestsGrouped({
  items,
  onRemove,
  compact = false,
  gridClassName = "grid gap-4 md:grid-cols-2",
  gridStyle,
}: {
  items: SavedInterest[];
  onRemove?: (id: string) => void;
  compact?: boolean;
  gridClassName?: string;
  gridStyle?: React.CSSProperties;
}) {
  const grouped = groupInterests(items);

  return (
    <div className={compact ? "space-y-8" : "space-y-10"}>
      {INTEREST_GROUPS.map((group) => {
        const groupItems = grouped.get(group) ?? [];
        if (!groupItems.length) return null;
        return (
          <InterestSection
            key={group}
            group={group}
            items={groupItems}
            onRemove={onRemove}
            compact={compact}
            gridClassName={gridClassName}
            gridStyle={gridStyle}
          />
        );
      })}
    </div>
  );
}

function InterestSection({
  group,
  items,
  onRemove,
  compact = false,
  gridClassName = "grid gap-4 md:grid-cols-2",
  gridStyle,
}: {
  group: InterestGroup;
  items: SavedInterest[];
  onRemove?: (id: string) => void;
  compact?: boolean;
  gridClassName?: string;
  gridStyle?: React.CSSProperties;
}) {
  return (
    <Reveal>
      <div className="mb-4 flex items-center gap-2">
        <Folder className="h-4 w-4 text-accent" />
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-foreground/70">{group}</h2>
        <span className="text-xs text-foreground/45">{items.length}</span>
      </div>
      <RevealStagger className={gridClassName} style={gridStyle} stagger={0.05}>
        {items.map((it) => (
          <StaggerItem key={it.id}>
            <InterestCard item={it} onRemove={onRemove} compact={compact} />
          </StaggerItem>
        ))}
      </RevealStagger>
    </Reveal>
  );
}

export function InterestCard({
  item,
  onRemove,
  compact = false,
}: {
  item: SavedInterest;
  onRemove?: (id: string) => void;
  compact?: boolean;
}) {
  const tags = parseInterestTags(item.tags).filter((tag) => !tag.startsWith("group:"));
  const group = resolveInterestGroup(item);
  const heading = formatInterestTitle(item.title, item.excerpt);
  const preview = formatInterestPreview(item.excerpt, compact ? 120 : 240);

  if (compact) {
    return (
      <article className="group relative h-full rounded-2xl glass p-4 transition hover:-translate-y-0.5">
        <h3 className="font-semibold tracking-tight text-base leading-snug">{heading}</h3>
        {preview && (
          <p className="mt-2 text-sm text-foreground/65 leading-relaxed line-clamp-2">{preview}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full bg-accent/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-accent">
            {group}
          </span>
          {tags.map((t) => (
            <span key={t} className="rounded-full bg-foreground/5 px-2 py-0.5 text-[11px] text-foreground/70">
              {t}
            </span>
          ))}
        </div>
      </article>
    );
  }

  return (
    <article className="group relative h-full rounded-3xl glass p-6 transition hover:-translate-y-1">
      <div className="flex items-center justify-between text-[11px] text-foreground/55">
        <span className="inline-flex items-center gap-1.5">
          {item.sourceType === "message" ? (
            <MessageSquare className="h-3.5 w-3.5" />
          ) : item.sourceType === "document" ? (
            <FileText className="h-3.5 w-3.5 text-amber-200" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" />
          )}
          {item.sourceType}
        </span>
        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
      </div>
      <span className="mt-3 inline-flex rounded-full bg-accent/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-accent">
        {group}
      </span>
      <h3 className="mt-3 font-semibold tracking-tight text-lg">{heading}</h3>
      {preview && (
        <p className="mt-2 text-sm text-foreground/70 leading-relaxed">&ldquo;{preview}&rdquo;</p>
      )}
      {item.sourceType === "document" && (
        <Link
          href={`/workspace/documents/${item.sourceId}`}
          className="mt-4 inline-flex rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-xs text-amber-100 transition hover:border-amber-300/50"
        >
          Open document memory
        </Link>
      )}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span key={t} className="rounded-full bg-foreground/5 px-2 py-1 text-[11px] text-foreground/70">
            {t}
          </span>
        ))}
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-400/10 px-3 py-1.5 text-xs text-red-200 transition hover:border-red-400/50"
        >
          <Trash2 className="h-3.5 w-3.5" /> Remove
        </button>
      )}
    </article>
  );
}

export function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs transition ${
        active
          ? "bg-accent/20 text-accent ring-1 ring-accent/30"
          : "bg-foreground/[0.05] text-foreground/70 hover:bg-foreground/[0.08] hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}
