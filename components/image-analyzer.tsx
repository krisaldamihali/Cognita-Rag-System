"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader, Send } from "lucide-react";
import { HISTOLOGY_EXAMPLES, loadExampleImage } from "@/lib/histology-examples";
import { markdownToHtml } from "@/lib/markdown-html";

type AttentionPatch = {
  rank: number;
  score: number;
  image: string;
};

type TumorResult = {
  diagnosis: string;
  malignant: boolean;
  confidence: number;
  runner_up: { diagnosis: string; confidence: number };
  all_probs: Record<string, number>;
  explanation?: string | null;
  explanation_error?: string | null;
  attention_overlay?: string | null;
  attention_patches?: AttentionPatch[] | null;
  attention_error?: string | null;
};

type Mode = "general" | "tumor";

type GeneralMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

function trimTumorExplanation(text: string): string {
  const idx = text.search(/\n##\s*Limitations\b/i);
  return idx === -1 ? text.trim() : text.slice(0, idx).trim();
}

function buildTumorImageContext(data: TumorResult): string {
  const lines = [
    "Specialist histopathology classification:",
    `- Diagnosis: ${data.diagnosis}`,
    `- Malignant: ${data.malignant ? "yes" : "no"}`,
    `- Confidence: ${data.confidence}%`,
    `- Runner-up: ${data.runner_up.diagnosis} (${data.runner_up.confidence}%)`,
  ];
  if (data.explanation) {
    lines.push("", "Educational explanation:", data.explanation);
  }
  return lines.join("\n");
}

function AttentionLegend({ diagnosis }: { diagnosis: string }) {
  return (
    <div className="space-y-3 rounded-xl bg-foreground/[0.04] p-3 ring-1 ring-foreground/10">
      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground/80">Color legend</p>
        <div
          className="h-3 w-full rounded-full"
          style={{
            background: "linear-gradient(to right, rgb(22, 82, 235), rgb(34, 197, 94))",
          }}
          role="img"
          aria-label="Attention scale from low blue to high green"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>Low focus</span>
          <span>High focus</span>
        </div>
      </div>
      <div className="text-xs text-muted-foreground space-y-1.5 leading-relaxed">
        <p>
          The overlay shows <strong className="text-foreground/90">where the AI looked</strong> when
          predicting <strong className="text-foreground/90">{diagnosis}</strong>. Cooler{" "}
          <span className="text-blue-600 dark:text-blue-400 font-medium">blue</span> areas had less
          influence; brighter{" "}
          <span className="text-green-600 dark:text-green-400 font-medium">green</span> areas drew more
          of the model&apos;s attention.
        </p>
        <p>
          <strong className="text-foreground/90">Top regions</strong> below are zoomed neighborhoods
          around the areas the model weighted most strongly — useful for seeing which tissue patterns
          may have driven the label. This is educational only; it is not a clinical boundary or tumor
          outline.
        </p>
      </div>
    </div>
  );
}

type SpecialistImageView = "original" | "attention";

function SpecialistVisualPanel({
  preview,
  tumorResult,
  view,
  onViewChange,
}: {
  preview: string;
  tumorResult: TumorResult;
  view: SpecialistImageView;
  onViewChange: (view: SpecialistImageView) => void;
}) {
  const hasAttention = Boolean(tumorResult.attention_overlay);

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onViewChange("original")}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
            view === "original"
              ? "bg-primary text-primary-foreground"
              : "glass text-muted-foreground hover:text-foreground"
          }`}
        >
          Original slide
        </button>
        {hasAttention && (
          <button
            type="button"
            onClick={() => onViewChange("attention")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              view === "attention"
                ? "bg-primary text-primary-foreground"
                : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            Attention map
          </button>
        )}
      </div>

      <div className="flex min-h-[220px] flex-1 items-center justify-center overflow-hidden rounded-2xl bg-foreground/[0.03] ring-1 ring-foreground/10 lg:min-h-0 lg:max-h-[min(46vh,480px)]">
        <img
          src={
            view === "attention" && tumorResult.attention_overlay
              ? `data:image/png;base64,${tumorResult.attention_overlay}`
              : preview
          }
          alt={view === "attention" ? `Attention heatmap for ${tumorResult.diagnosis}` : "Histopathology slide"}
          className="max-h-full w-full object-contain"
        />
      </div>

      {view === "attention" && tumorResult.attention_patches && tumorResult.attention_patches.length > 0 && (
        <div className="grid grid-cols-4 gap-2 lg:grid-cols-2 xl:grid-cols-4">
          {tumorResult.attention_patches.map((patch) => (
            <div key={patch.rank} className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
              <img
                src={`data:image/png;base64,${patch.image}`}
                alt={`Attention region ${patch.rank}`}
                className="h-16 w-full object-contain bg-foreground/[0.04] sm:h-20"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportImageSidebar({
  preview,
  title,
  onAnalyzeAnother,
  children,
}: {
  preview: string;
  title: string;
  onAnalyzeAnother: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      data-lenis-prevent
      className="sticky top-0 z-10 shrink-0 overflow-y-auto border-b border-border/40 bg-surface/95 p-4 backdrop-blur-md md:p-5 lg:z-auto lg:w-[min(42%,480px)] lg:border-b-0 lg:border-r lg:max-h-[calc(100vh-11rem)]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-foreground/60">{title}</p>
        <button type="button" onClick={onAnalyzeAnother} className="text-xs text-primary hover:underline">
          Analyze another
        </button>
      </div>
      {children ?? (
        <div className="flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl bg-foreground/[0.03] ring-1 ring-foreground/10 lg:min-h-0 lg:max-h-[min(46vh,480px)]">
          <img src={preview} alt="Uploaded image" className="max-h-full w-full object-contain" />
        </div>
      )}
    </div>
  );
}

function ReportScrollPanel({ children }: { children: ReactNode }) {
  return (
    <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-6 space-y-4">
      {children}
    </div>
  );
}

function MessageThread({ messages }: { messages: GeneralMsg[] }) {
  if (messages.length === 0) return null;

  return (
    <div className="space-y-3 rounded-2xl glass p-4 md:p-5">
      <h3 className="text-sm font-semibold">Analysis &amp; follow-up</h3>
      <div className="space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-2xl px-4 py-3 text-sm ${
              msg.role === "user" ? "bg-foreground/[0.06] ml-4" : "glass mr-4"
            }`}
          >
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              {msg.role === "user" ? "You" : "Assistant"}
            </p>
            <div
              className="prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: markdownToHtml(msg.content) }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function HistologyThumb({ src, label }: { src: string; label: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="flex h-52 w-full items-center justify-center bg-foreground/[0.06] text-sm text-muted-foreground px-4 text-center">
        {label} — image missing. Add PNG/JPG to public/histology-examples/
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={label}
      className="h-52 w-full object-cover bg-foreground/[0.04]"
      loading="eager"
      onError={() => setFailed(true)}
    />
  );
}

export default function ImageAnalyzer() {
  const [result, setResult] = useState<string>("");
  const [tumorResult, setTumorResult] = useState<TumorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string>("");
  const [prompt, setPrompt] = useState(
    "Analyze this image. Extract any text you see and describe what's in it.",
  );
  const [, setError] = useState<string>("");
  const [mode, setMode] = useState<Mode>("general");
  const [activeImageContext, setActiveImageContext] = useState<string | null>(null);
  const [generalMessages, setGeneralMessages] = useState<GeneralMsg[]>([]);
  const [followUpInput, setFollowUpInput] = useState("");
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [specialistImageView, setSpecialistImageView] = useState<SpecialistImageView>("original");
  const fileRef = useRef<HTMLInputElement>(null);
  const attentionSectionRef = useRef<HTMLDivElement>(null);

  function logSilentError(scope: string, value: unknown) {
    console.warn(`[image-analysis] ${scope}:`, value);
  }

  const showSpecialistReport = mode === "tumor" && Boolean(preview) && Boolean(tumorResult || loading);
  const showGeneralReport =
    mode === "general" && Boolean(preview) && Boolean(loading || activeImageContext || generalMessages.length > 0);
  const showSplitReport = showSpecialistReport || showGeneralReport;

  useEffect(() => {
    if (!tumorResult?.attention_overlay || !attentionSectionRef.current) return;

    const node = attentionSectionRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSpecialistImageView("attention");
      },
      { root: null, threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [tumorResult?.attention_overlay, tumorResult?.diagnosis]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setResult("");
    setTumorResult(null);
    setPreview("");
    setActiveImageContext(null);
    setGeneralMessages([]);
    setFollowUpInput("");
    setSpecialistImageView("original");
  };

  async function runAnalysis(base64: string, mimeType: string, previewUrl: string, question?: string) {
    setPreview(previewUrl);
    setSpecialistImageView("original");
    setLoading(true);
    setError("");
    setResult("");
    setTumorResult(null);
    setActiveImageContext(null);
    setGeneralMessages([]);
    setFollowUpInput("");

    try {
      if (mode === "tumor") {
        const res = await fetch("/api/predict-tumor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64, includeAttention: true }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Prediction failed");
        setTumorResult(data);
        const tumorContext = buildTumorImageContext(data);
        setActiveImageContext(tumorContext);
        setGeneralMessages([
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content:
              data.explanation?.trim() ||
              `**${data.diagnosis}** — ${data.malignant ? "malignant" : "benign"} (${data.confidence}% confidence).`,
          },
        ]);
      } else {
        const res = await fetch("/api/analyze-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: base64,
            mimeType,
            prompt,
            question: question?.trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Analysis failed");

        const analysis = String(data.result ?? "").trim();
        setResult(analysis);
        setActiveImageContext(analysis);
        setGeneralMessages((msgs) => [
          ...msgs,
          ...(question?.trim()
            ? [{ id: crypto.randomUUID(), role: "user" as const, content: question.trim() }]
            : []),
          { id: crypto.randomUUID(), role: "assistant", content: analysis },
        ]);

        if (question?.trim()) {
          await sendFollowUp(question.trim(), analysis, { skipUserBubble: true });
        }
      }
    } catch (err) {
      logSilentError("Analysis failed", err);
    } finally {
      setLoading(false);
    }
  }

  async function sendFollowUp(
    content: string,
    imageContextOverride?: string | null,
    opts?: { skipUserBubble?: boolean },
  ) {
    const imageContext = imageContextOverride ?? activeImageContext;
    if (!content.trim() || !imageContext) return;

    if (!opts?.skipUserBubble) {
      setGeneralMessages((msgs) => [...msgs, { id: crypto.randomUUID(), role: "user", content: content.trim() }]);
    }
    setFollowUpInput("");
    setFollowUpBusy(true);
    setError("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content.trim(), imageContext }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not get a response.");
      setGeneralMessages((msgs) => [
        ...msgs,
        { id: crypto.randomUUID(), role: "assistant", content: String(data.answer ?? data.message?.content ?? "") },
      ]);
    } catch (err) {
      if (!opts?.skipUserBubble) {
        setGeneralMessages((msgs) => msgs.slice(0, -1));
      }
      logSilentError("Follow-up failed", err);
    } finally {
      setFollowUpBusy(false);
    }
  }

  const handleFile = async (file: File) => {
    const question = mode === "general" ? prompt : undefined;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const base64 = dataUrl.split(",")[1];
      void runAnalysis(base64, file.type, dataUrl, question);
    };
    reader.readAsDataURL(file);
  };

  const handleExample = async (exampleId: string) => {
    const example = HISTOLOGY_EXAMPLES.find((item) => item.id === exampleId);
    if (!example) return;
    setLoading(true);
    setError("");
    try {
      const { base64, mimeType, preview: previewUrl } = await loadExampleImage(example);
      await runAnalysis(base64, mimeType, previewUrl);
    } catch (err) {
      setLoading(false);
      logSilentError("Could not load example slide", err);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) void handleFile(file);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="flex min-h-0 flex-1 flex-col rounded-3xl glass overflow-hidden">

        <div className="shrink-0 flex flex-wrap gap-2 border-b border-border/50 p-4 md:p-6">
          <button
            type="button"
            onClick={() => switchMode("general")}
            className={`px-4 py-2 rounded-full text-sm transition ${
              mode === "general"
                ? "bg-primary text-primary-foreground"
                : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            General Analysis
          </button>
          <button
            type="button"
            onClick={() => switchMode("tumor")}
            className={`px-4 py-2 rounded-full text-sm transition ${
              mode === "tumor"
                ? "bg-primary text-primary-foreground"
                : "glass text-muted-foreground hover:text-foreground"
            }`}
          >
            Specialist Analysis
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        {showSplitReport ? (
          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <ReportImageSidebar
              preview={preview}
              title={mode === "tumor" ? "Slide view" : "Image view"}
              onAnalyzeAnother={() => fileRef.current?.click()}
            >
              {mode === "tumor" && tumorResult ? (
                <SpecialistVisualPanel
                  preview={preview}
                  tumorResult={tumorResult}
                  view={specialistImageView}
                  onViewChange={setSpecialistImageView}
                />
              ) : null}
            </ReportImageSidebar>

            <ReportScrollPanel>
              {loading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
                  <Loader className="h-4 w-4 animate-spin" />
                  {mode === "tumor" ? "Running specialist analysis..." : "Analyzing image..."}
                </div>
              )}

              {mode === "general" && prompt.trim() && generalMessages.length > 0 && (
                <div className="rounded-2xl glass px-4 py-3 ring-1 ring-foreground/10">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Your prompt</p>
                  <p className="text-sm text-foreground/90">{prompt.trim()}</p>
                </div>
              )}

              {mode === "tumor" && tumorResult && (
                <>
                  <div
                    className={`rounded-2xl border-2 p-4 ${
                      tumorResult.malignant
                        ? "border-red-400/60 bg-red-50/80 dark:bg-red-950/20"
                        : "border-green-400/60 bg-green-50/80 dark:bg-green-950/20"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 ${
                            tumorResult.malignant ? "bg-red-500" : "bg-green-500"
                          }`}
                        />
                        <span
                          className={`font-bold text-lg ${
                            tumorResult.malignant ? "text-red-600" : "text-green-600"
                          }`}
                        >
                          {tumorResult.malignant ? "MALIGNANT" : "BENIGN"}
                        </span>
                        <span className="text-foreground font-medium">— {tumorResult.diagnosis}</span>
                      </div>
                      <span
                        className={`font-bold text-lg ${
                          tumorResult.confidence > 90 ? "text-green-600" : "text-amber-600"
                        }`}
                      >
                        {tumorResult.confidence}% {tumorResult.confidence > 90 ? "[High]" : "[Medium]"}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground mb-3">
                      Runner-up: <strong>{tumorResult.runner_up.diagnosis}</strong> ({tumorResult.runner_up.confidence}%)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {Object.entries(tumorResult.all_probs)
                        .sort((a, b) => b[1] - a[1])
                        .map(([cls, prob]) => (
                          <div key={cls} className="flex justify-between text-xs gap-2">
                            <span className="text-muted-foreground">{cls}</span>
                            <span className="font-medium">{prob}%</span>
                          </div>
                        ))}
                    </div>
                  </div>

                  {tumorResult.explanation ? (
                    <div className="rounded-2xl glass p-4 space-y-2">
                      <h3 className="text-sm font-semibold">Diagnosis explanation</h3>
                      <div
                        className="text-sm prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{
                          __html: markdownToHtml(trimTumorExplanation(tumorResult.explanation)),
                        }}
                      />
                    </div>
                  ) : tumorResult.explanation_error ? (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Classification ready, but the explanation could not be generated. Try again in a moment.
                    </p>
                  ) : null}

                  {tumorResult.attention_overlay && (
                    <div ref={attentionSectionRef} className="rounded-2xl glass p-4 space-y-4 scroll-mt-4">
                      <div>
                        <h3 className="text-sm font-semibold">Where the model looked</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Scroll here to read about attention — the slide view switches to the heatmap
                          automatically. Use <strong className="text-foreground/80">Original slide</strong> /{" "}
                          <strong className="text-foreground/80">Attention map</strong> on the left anytime.
                        </p>
                      </div>

                      <AttentionLegend diagnosis={tumorResult.diagnosis} />

                      {tumorResult.attention_patches && tumorResult.attention_patches.length > 0 && (
                        <div className="space-y-2 lg:hidden">
                          <p className="text-xs font-medium text-foreground/70 uppercase tracking-wider">
                            Top regions (strongest influence)
                          </p>
                          <div className="grid grid-cols-2 gap-3">
                            {tumorResult.attention_patches.map((patch) => (
                              <div key={patch.rank} className="rounded-xl ring-1 ring-foreground/10 overflow-hidden">
                                <img
                                  src={`data:image/png;base64,${patch.image}`}
                                  alt={`High-attention region ${patch.rank}`}
                                  className="h-28 w-full object-contain bg-foreground/[0.04]"
                                />
                                <p className="px-2 py-1.5 text-[10px] text-muted-foreground text-center leading-snug">
                                  Region #{patch.rank}
                                  <span className="block text-green-600 dark:text-green-400 font-medium">
                                    {patch.rank === 1
                                      ? "Strongest region"
                                      : `${(patch.score * 100).toFixed(0)}% of peak`}
                                  </span>
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {tumorResult.attention_error && !tumorResult.attention_overlay && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Diagnosis ready, but the attention map could not be generated.
                    </p>
                  )}

                </>
              )}

              <MessageThread messages={generalMessages} />
            </ReportScrollPanel>
          </div>
        ) : (
          <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-6 pb-2">
            <div className={`grid min-h-full gap-6 lg:items-stretch ${mode === "tumor" ? "lg:grid-cols-1" : "lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.9fr)]"}`}>
              <div className="flex min-w-0 flex-col gap-5">
            {mode === "tumor" && (
              <>
                <div className="text-sm text-muted-foreground leading-relaxed rounded-2xl glass p-4 ring-1 ring-foreground/10 space-y-3">
                  <p>
                    The specialist model classifies the histopathology slide; an AI assistant then explains the
                    assessment in educational language. For research and training only — not for clinical diagnosis.
                  </p>
                  <p className="text-xs">
                    This workspace includes a specialist model trained for histopathology image analysis. Domain
                    models are curated to reflect the research focus of each workspace. If you would like to
                    integrate a custom model aligned with your field of expertise, you may submit a request to
                    the Cognita team for evaluation and onboarding.
                  </p>
                </div>
                <div className="space-y-3">
                  <p className="text-xs font-medium text-foreground/70 uppercase tracking-wider">
                    Try sample histology slides — click to analyze
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {HISTOLOGY_EXAMPLES.map((example) => (
                      <button
                        key={example.id}
                        type="button"
                        disabled={loading}
                        onClick={() => void handleExample(example.id)}
                        className="group overflow-hidden rounded-2xl ring-1 ring-foreground/10 text-left transition hover:ring-primary/50 hover:shadow-lg disabled:opacity-50"
                      >
                        <HistologyThumb src={example.src} label={example.label} />
                        <div className="p-3 bg-foreground/[0.02]">
                          <p className="text-sm font-medium">{example.label}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{example.hint}</p>
                          <p className="mt-2 text-[11px] text-primary opacity-0 group-hover:opacity-100 transition">
                            Click to run analysis →
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {mode === "general" && (
              <>
                <p className="text-sm text-muted-foreground leading-relaxed rounded-2xl glass p-4 ring-1 ring-foreground/10">
                  Upload an image to extract text, understand its content, or ask a specific question about what it shows.
                </p>
                <textarea
                  className="w-full rounded-2xl glass p-3 text-sm bg-transparent resize-none ring-1 ring-foreground/10 focus:outline-none focus:ring-primary/40"
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="What do you want to know about the image? (optional — used on upload)"
                />
              </>
            )}

            {mode === "tumor" && (
              <p className="text-xs text-muted-foreground opacity-80">
                The first setup may take a few minutes while Cognita prepares the analysis engine. Once ready, you can
                start your scan.
              </p>
            )}

            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              className={
                mode === "tumor"
                  ? "border-2 border-dashed border-foreground/20 rounded-2xl p-10 md:p-14 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  : "relative flex min-h-[260px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-foreground/20 px-4 py-8 text-center transition-colors hover:border-primary/50"
              }
            >
              <p className="text-base text-muted-foreground">
                Drop an image here or click to upload
              </p>
            </div>

              </div>

              {mode === "general" && (
                <div className="relative hidden min-h-[420px] overflow-hidden rounded-2xl bg-foreground/[0.025] ring-1 ring-foreground/10 lg:flex lg:items-center lg:justify-center">
                  <img
                    src="/upload-image.png"
                    alt=""
                    className="pointer-events-none h-[min(44vw,520px)] w-auto max-w-[92%] select-none object-contain opacity-25"
                    draggable={false}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeImageContext && !loading && (
          <div className="shrink-0 border-t border-border/50 bg-surface/95 backdrop-blur-md p-4 md:px-6">
            <FollowUpBar
              mode={mode}
              value={followUpInput}
              busy={followUpBusy}
              onChange={setFollowUpInput}
              onSend={() => void sendFollowUp(followUpInput)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function FollowUpBar({
  mode,
  value,
  busy,
  onChange,
  onSend,
}: {
  mode: Mode;
  value: string;
  busy: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}) {
  return (
    <div className="flex items-end gap-2">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
        placeholder={
          mode === "tumor"
            ? "Ask about this diagnosis or differential..."
            : "Ask about the image or extracted text..."
        }
        rows={2}
        disabled={busy}
        className="flex-1 resize-none rounded-xl bg-foreground/[0.04] px-3 py-2 text-sm outline-none ring-1 ring-foreground/10 focus:ring-primary/40"
      />
      <button
        type="button"
        disabled={busy || !value.trim()}
        onClick={onSend}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
        aria-label="Send follow-up"
      >
        {busy ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
      </button>
    </div>
  );
}
