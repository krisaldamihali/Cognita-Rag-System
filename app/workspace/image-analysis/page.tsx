import ImageAnalyzer from "@/components/image-analyzer";

export default function ImageAnalysisPage() {
  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col">
      <header className="shrink-0 border-b border-border/60 pb-3 mb-3">
        <p className="text-xs uppercase tracking-[0.22em] text-foreground/55">Workspace</p>
        <h1 className="mt-1 h-display text-3xl md:text-4xl">
          Image <span className="text-gradient italic">analysis</span>
        </h1>
        <p className="text-sm text-foreground/60 mt-1">
          Upload images for vision analysis, follow-up questions, or specialist histopathology review.
        </p>
      </header>
      <div className="min-h-0 flex-1 overflow-hidden">
        <ImageAnalyzer />
      </div>
    </div>
  );
}
