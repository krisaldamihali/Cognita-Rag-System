"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Sparkles, Bookmark, FileText, Loader, Plus, Trash2,
  MessageSquare, PanelLeft, ExternalLink, X, Square,
  Mic, MicOff, Volume2, VolumeX, Languages, ImageIcon,
} from "lucide-react";
import { parseAnswerWithChart, type ChartPayload } from "@/lib/chart-from-answer";
import {
  formatUploadLimitMessage,
  isFileTooLarge,
  MAX_UPLOAD_MB,
} from "@/lib/documents/upload-limits";
import { sanitizeAiUserMessage } from "@/lib/sanitize-ai-message";

const ChatChart = dynamic(
  () => import("@/components/chat/chat-chart").then((m) => m.ChatChart),
  { ssr: false, loading: () => <div className="mt-4 h-72 animate-pulse rounded-2xl bg-foreground/[0.04]" /> },
);

type Citation = {
  index: number;
  title: string;
  score: number;
  excerpt: string;
  chunkId: string;
  documentId: string;
};
type Msg = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: Citation[];
  chart?: ChartPayload | null;
  imageUrl?: string;
};
type Conversation = { id: string; title: string; updatedAt: string; messageCount: number; preview: string };

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatConversationUpdatedAt(updatedAt: string) {
  const parsed = new Date(updatedAt);
  if (Number.isNaN(parsed.getTime())) return "";
  const updatedDay = startOfLocalDay(parsed);
  const today = startOfLocalDay(new Date());
  const diffDays = Math.floor((today.getTime() - updatedDay.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays <= 5) return `${diffDays} days ago`;
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${month}/${day}/${parsed.getFullYear()}`;
}

const LOADING_STAGES = [
  "Searching your documents...",
  "Ranking the best passages...",
  "Generating your answer...",
] as const;

const seedMessage: Msg = {
  id: "seed",
  role: "assistant",
  content: "Upload your documents and ask anything. Cognita finds the most relevant information and answers with clear source references.",
};

type VoiceLanguage = "sq-AL" | "en-US";

function voiceLabel(lang: VoiceLanguage) {
  return lang === "sq-AL" ? "SQ" : "EN";
}

function detectVoiceLanguage(text: string): VoiceLanguage {
  return /[çë]|(\b(cfare|çfare|çfarë|eshte|është|jane|janë|dhe|per|për|nga|ku|pse|cilat)\b)/i.test(text)
    ? "sq-AL"
    : "en-US";
}

function encodeWav(samples: Float32Array, sampleRate: number) {
  const bytesPerSample = 2;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);
  const write = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };

  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * bytesPerSample, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1, offset += bytesPerSample) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function mergeAudioChunks(chunks: Float32Array[]) {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const merged = new Float32Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

function AnswerText({ content, citations, chart }: { content: string; citations?: Citation[]; chart?: ChartPayload | null }) {
  const renderContent = (text: string) => {
    const thClass = "border border-border/40 px-3 py-2 text-sm font-semibold bg-foreground/[0.04] text-left";
    const tdClass = "border border-border/40 px-3 py-1 text-sm";
    const tableRowRe = /^\|(.+)\|$/;
    const isSeparatorRow = (inner: string) => {
      const cells = inner.split("|").map((c) => c.trim());
      return cells.length > 0 && cells.every((c) => /^[\s\-:]+$/.test(c));
    };
    const applyBlockFormatting = (chunk: string) =>
      chunk
        .replace(/^# (.*?)$/gm, "<h1 class=\"text-lg font-semibold mt-4 mb-2\">$1</h1>")
        .replace(/^## (.*?)$/gm, "<h2 class=\"text-base font-semibold mt-3 mb-1\">$1</h2>")
        .replace(/^### (.*?)$/gm, "<h3 class=\"text-sm font-semibold mt-2 mb-1\">$1</h3>")
        .replace(/^- (.*?)$/gm, "<li class=\"ml-4 list-disc\">$1</li>")
        .replace(/^(\d+)\. (.*?)$/gm, "<li class=\"ml-4 list-decimal\">$2</li>");
    const processed = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>");
    const lines = processed.split("\n");
    const parts: string[] = [];
    let i = 0;
    while (i < lines.length) {
      if (tableRowRe.test(lines[i])) {
        const tableLines: string[] = [];
        while (i < lines.length && tableRowRe.test(lines[i])) {
          tableLines.push(lines[i]);
          i += 1;
        }
        const dataRows = tableLines
          .map((line) => line.match(tableRowRe)![1])
          .filter((inner) => !isSeparatorRow(inner));
        if (dataRows.length > 0) {
          const [headerInner, ...bodyInners] = dataRows;
          const headerCells = headerInner
            .split("|")
            .map((cell) => `<th class="${thClass}">${cell.trim()}</th>`)
            .join("");
          const bodyRows = bodyInners
            .map((inner) => {
              const cells = inner
                .split("|")
                .map((cell) => `<td class="${tdClass}">${cell.trim()}</td>`)
                .join("");
              return `<tr>${cells}</tr>`;
            })
            .join("");
          parts.push(
            `<table class="border-collapse my-2 w-full"><thead><tr>${headerCells}</tr></thead>${
              bodyRows ? `<tbody>${bodyRows}</tbody>` : ""
            }</table>`,
          );
        }
      } else {
        const nonTableLines: string[] = [];
        while (i < lines.length && !tableRowRe.test(lines[i])) {
          nonTableLines.push(lines[i]);
          i += 1;
        }
        parts.push(applyBlockFormatting(nonTableLines.join("\n")).replace(/\n/g, "<br/>"));
      }
    }
    return parts.join("");
  };

  if (!citations?.length) {
    return (
      <>
        <div className="text-[15px] text-foreground/90 leading-relaxed" dangerouslySetInnerHTML={{ __html: renderContent(content) }} />
        {chart?.has_chart && <ChatChart chart={chart} />}
      </>
    );
  }

  const parts = content.split(/(\[\d+\])/g);
  return (
    <>
      <div className="text-[15px] text-foreground/90 leading-relaxed">
        {parts.map((part, i) => {
          const match = part.match(/^\[(\d+)\]$/);
          if (!match) return <span key={i} dangerouslySetInnerHTML={{ __html: renderContent(part) }} />;
          const idx = Number(match[1]);
          const citation = citations.find((c) => c.index === idx);
          if (!citation) return <span key={i}>{part}</span>;
          return (
            <a key={i} href={`/api/documents/${citation.documentId}/file`} target="_blank" rel="noopener noreferrer" title={citation.excerpt}
              className="inline-flex items-baseline gap-0.5 rounded-md bg-accent/20 px-1 py-0.5 text-[13px] font-medium text-accent hover:bg-accent/30 transition cursor-pointer no-underline mx-0.5">
              [{idx}]
            </a>
          );
        })}
      </div>
      {chart?.has_chart && <ChatChart chart={chart} />}
    </>
  );
}

function toAssistantMessage(message: { id: string; role: string; content: string; citations?: Citation[] }): Msg {
  if (message.role !== "assistant") {
    return { id: message.id, role: message.role as Msg["role"], content: message.content, citations: message.citations };
  }
  const parsed = parseAnswerWithChart(message.content);
  return { id: message.id, role: "assistant", content: parsed.text, citations: message.citations, chart: parsed.chart };
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>([seedMessage]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [activeImageContext, setActiveImageContext] = useState<string | null>(null);
  const [activeImagePreview, setActiveImagePreview] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [, setError] = useState<string | null>(null);
  const [showMemory, setShowMemory] = useState(true);
  const [savedMessageIds, setSavedMessageIds] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>("sq-AL");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const speakingRequestIdRef = useRef<string | null>(null);
  const sttAbortRef = useRef<AbortController | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioChunksRef = useRef<Float32Array[]>([]);
  const recordingSampleRateRef = useRef(44100);

  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  function logSilentError(scope: string, value: unknown) {
    console.warn(`[chat] ${scope}:`, value);
  }

  // ── API Text-to-Speech ──────────────────────────────────────────
  async function speakMessage(msg: Msg) {
    const plain = msg.content.replace(/\[[\d]+\]/g, "").replace(/<[^>]+>/g, "").trim();
    if (!plain) return;

    stopSpeaking();
    const requestId = crypto.randomUUID();
    const controller = new AbortController();
    speakingRequestIdRef.current = requestId;
    ttsAbortRef.current = controller;
    setSpeakingMsgId(msg.id);
    setError(null);

    try {
      const res = await fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: plain, language: detectVoiceLanguage(plain) }),
        signal: controller.signal,
      });
      if (!res.ok) {
        console.debug("[voice] Text-to-speech skipped:", res.status);
        stopSpeaking();
        return;
      }
      if (controller.signal.aborted || speakingRequestIdRef.current !== requestId) return;

      const blob = await res.blob();
      if (!blob.type.startsWith("audio/") || blob.size === 0) {
        console.debug("[voice] Text-to-speech returned no playable audio.");
        stopSpeaking();
        return;
      }
      if (controller.signal.aborted || speakingRequestIdRef.current !== requestId) return;

      const url = URL.createObjectURL(blob);
      speechUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = stopSpeaking;
      audio.onerror = stopSpeaking;
      await audio.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        console.debug("[voice] Text-to-speech unavailable:", error);
      }
      stopSpeaking();
    }
  }

  function stopSpeaking() {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    speakingRequestIdRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (speechUrlRef.current) {
      URL.revokeObjectURL(speechUrlRef.current);
      speechUrlRef.current = null;
    }
    setSpeakingMsgId(null);
  }

  function stopVoiceCapture() {
    processorRef.current?.disconnect();
    sourceRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    void audioContextRef.current?.close();
    processorRef.current = null;
    sourceRef.current = null;
    streamRef.current = null;
    audioContextRef.current = null;
  }

  // ── API Speech-to-Text ──────────────────────────────────────────
  async function toggleListening() {
    if (isTranscribing) {
      sttAbortRef.current?.abort();
      sttAbortRef.current = null;
      setIsTranscribing(false);
      setNotice("Transcription stopped.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      stopVoiceCapture();
      const chunks = audioChunksRef.current;
      audioChunksRef.current = [];
      if (!chunks.length) return;

      const controller = new AbortController();
      sttAbortRef.current = controller;
      setIsTranscribing(true);
      setError(null);
      try {
        const audio = encodeWav(mergeAudioChunks(chunks), recordingSampleRateRef.current);
        const form = new FormData();
        form.append("audio", audio, "speech.wav");
        form.append("language", voiceLang);
        const res = await fetch("/api/voice/stt", { method: "POST", body: form, signal: controller.signal });
        if (!res.ok) throw new Error(await readError(res, "Speech-to-text failed."));
        const data = await res.json();
        if (data.transcript) setInput(String(data.transcript));
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          logSilentError("Speech-to-text failed", error);
        }
      } finally {
        if (sttAbortRef.current === controller) sttAbortRef.current = null;
        setIsTranscribing(false);
      }
      return;
    }

    try {
      setError(null);
      setNotice(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) throw new Error("Audio recording is not supported in this browser.");

      const audioContext = new AudioContextCtor();
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(2048, 1, 1);

      audioChunksRef.current = [];
      recordingSampleRateRef.current = audioContext.sampleRate;
      processor.onaudioprocess = (event) => {
        audioChunksRef.current.push(new Float32Array(event.inputBuffer.getChannelData(0)));
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
      streamRef.current = stream;
      audioContextRef.current = audioContext;
      sourceRef.current = source;
      processorRef.current = processor;
      setIsListening(true);
    } catch (error) {
      stopVoiceCapture();
      setIsListening(false);
      logSilentError("Could not start microphone", error);
    }
  }

  useEffect(() => {
    return () => {
      sttAbortRef.current?.abort();
      stopVoiceCapture();
      stopSpeaking();
    };
  }, []);

  async function loadConversations() {
    const res = await fetch("/api/chat", { cache: "no-store" });
    if (res.ok) setConversations((await res.json()).conversations ?? []);
  }

  async function loadSavedMessageInterests() {
    const res = await fetch("/api/interests", { cache: "no-store" });
    if (!res.ok) return;
    const interests = (await res.json()).interests ?? [];
    setSavedMessageIds(new Set(
      interests
        .filter((interest: { sourceType: string; sourceId: string }) => interest.sourceType === "message")
        .map((interest: { sourceId: string }) => interest.sourceId),
    ));
  }

  async function openConversation(id: string) {
    setLoadingHistory(true);
    setError(null);
    const res = await fetch(`/api/chat?conversationId=${encodeURIComponent(id)}`, { cache: "no-store" });
    setLoadingHistory(false);
    if (!res.ok) { logSilentError("Could not open chat", await readError(res, "Could not open chat")); return; }
    const data = await res.json();
    setConversationId(data.conversation.id);
    setMessages(
      data.conversation.messages.length
        ? data.conversation.messages.map((message: { id: string; role: string; content: string; citations?: Citation[] }) => toAssistantMessage(message))
        : [seedMessage],
    );
  }

  function newChat() {
    setConversationId(null);
    setMessages([seedMessage]);
    setInput("");
    setError(null);
    setActiveImageContext(null);
    setActiveImagePreview(null);
  }

  function clearImageContext() {
    setActiveImageContext(null);
    setActiveImagePreview(null);
    setNotice("Image context cleared.");
  }

  async function analyzeImageInChat(file: File) {
    if (!file.type.startsWith("image/")) {
      logSilentError("Invalid image upload", "Please choose an image file for vision analysis.");
      return;
    }
    if (isFileTooLarge(file)) {
      logSilentError("Image upload too large", formatUploadLimitMessage());
      return;
    }

    const question = input.trim();
    const previewUrl = URL.createObjectURL(file);
    const userLabel = question || "Analyze this image and extract any visible text.";
    const userMsg: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      content: userLabel,
      imageUrl: previewUrl,
    };

    setMessages((m) => [...m, userMsg]);
    setInput("");
    setAnalyzingImage(true);
    setError(null);
    setNotice(null);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(",")[1] ?? "");
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mimeType: file.type, question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Image analysis failed");

      const analysis = String(data.result ?? "").trim();
      setActiveImageContext(analysis);
      setActiveImagePreview(previewUrl);
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: "assistant", content: analysis }]);
      setNotice("Image context active — follow-up questions will use this analysis.");

      if (question) {
        await sendMessage(question, analysis, { skipUserMessage: true });
      }
    } catch (err) {
      setMessages((m) => m.filter((item) => item.id !== userMsg.id));
      logSilentError("Image analysis failed", err);
    } finally {
      setAnalyzingImage(false);
    }
  }

  async function deleteConversation(id: string) {
    setConversations((items) => items.filter((item) => item.id !== id));
    if (conversationId === id) newChat();
    const res = await fetch(`/api/chat?conversationId=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) { logSilentError("Could not delete chat", await readError(res, "Could not delete chat")); await loadConversations(); }
  }

  function requestDeleteConversation(conversation: Conversation) { setPendingDelete(conversation); }

  async function confirmDeleteConversation() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setError(null);
    const id = pendingDelete.id;
    setPendingDelete(null);
    try { await deleteConversation(id); } finally { setDeleting(false); }
  }

  useEffect(() => { loadConversations(); loadSavedMessageInterests(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: "end" }); }, [messages, busy, loadingStage]);
  useEffect(() => {
    if (!busy) { setLoadingStage(0); return; }
    const timer = window.setInterval(() => { setLoadingStage((s) => (s + 1) % LOADING_STAGES.length); }, 2200);
    return () => window.clearInterval(timer);
  }, [busy]);

  function stopResponse() {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setNotice("Response stopped.");
  }

  async function send() {
    const content = input.trim();
    if (!content || busy) return;
    setInput("");
    await sendMessage(content);
  }

  async function sendMessage(
    content: string,
    imageContextOverride?: string | null,
    opts?: { skipUserMessage?: boolean },
  ) {
    if (!content || busy) return;
    if (isListening) {
      stopVoiceCapture();
      audioChunksRef.current = [];
      setIsListening(false);
    }
    if (isTranscribing) {
      sttAbortRef.current?.abort();
      sttAbortRef.current = null;
      setIsTranscribing(false);
    }

    const imageContext = imageContextOverride ?? activeImageContext;
    const userMsg: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      ...(activeImagePreview && imageContext ? { imageUrl: activeImagePreview } : {}),
    };
    if (!opts?.skipUserMessage) setMessages((m) => [...m, userMsg]);
    setBusy(true);
    setError(null);
    if (!imageContextOverride) setNotice(null);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          ...(conversationId ? { conversationId } : {}),
          ...(imageContext ? { imageContext } : {}),
        }),
        signal: controller.signal,
      });
      if (res.status === 499) { setNotice("Response stopped."); return; }
      if (!res.ok) {
        if (!opts?.skipUserMessage) setMessages((m) => m.filter((item) => item.id !== userMsg.id));
        logSilentError("Chat failed", await readError(res, "Chat failed"));
        return;
      }
      const data = await res.json();
      setConversationId(data.conversationId);
      if (data.llmStatus) logSilentError("LLM status", data.llmStatus);
      const parsed = parseAnswerWithChart(data.answer);
      setMessages((m) => [...m, { id: data.message.id, role: "assistant", content: parsed.text, citations: data.citations, chart: parsed.chart }]);
      await loadConversations();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") { setNotice("Response stopped."); return; }
      if (!opts?.skipUserMessage) setMessages((m) => m.filter((item) => item.id !== userMsg.id));
      logSilentError("Chat failed", error);
    } finally { abortRef.current = null; setBusy(false); }
  }

  async function toggleMessageInterest(m: Msg) {
    const isSaved = savedMessageIds.has(m.id);
    setSavedMessageIds((ids) => { const next = new Set(ids); if (isSaved) next.delete(m.id); else next.add(m.id); return next; });
    if (isSaved) {
      const res = await fetch(`/api/interests?sourceType=message&sourceId=${encodeURIComponent(m.id)}`, { method: "DELETE" });
      if (!res.ok) { setSavedMessageIds((ids) => new Set(ids).add(m.id)); logSilentError("Could not remove interest", await readError(res, "Could not remove interest")); }
      return;
    }
    const res = await fetch("/api/interests", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceType: "message", sourceId: m.id, title: m.content.slice(0, 80), excerpt: m.content }),
    });
    if (!res.ok) { setSavedMessageIds((ids) => { const next = new Set(ids); next.delete(m.id); return next; }); logSilentError("Could not save interest", await readError(res, "Could not save interest")); }
  }

  async function uploadDocument(file: File) {
    if (isFileTooLarge(file)) { logSilentError("Document upload too large", formatUploadLimitMessage()); return; }
    setUploading(true);
    setError(null);
    setMessages((items) => [...items, { id: crypto.randomUUID(), role: "assistant", content: `Indexing "${file.name}"...` }]);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: form });
    setUploading(false);
    if (!res.ok) { logSilentError("Upload failed", await readError(res, "Upload failed")); return; }
    const data = await res.json();
    setMessages((items) => [...items, { id: crypto.randomUUID(), role: "assistant", content: `"${file.name}" is indexed (${data.chunks ?? 0} chunks). Ask me anything about it.` }]);
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-0 gap-4">
      {showMemory && (
        <aside className="hidden w-72 shrink-0 rounded-3xl glass p-4 md:flex md:flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/45">Memory</p>
              <h2 className="mt-1 text-sm font-semibold">Chat history</h2>
            </div>
            <button onClick={newChat} className="grid h-9 w-9 place-items-center rounded-full bg-foreground/[0.06] text-foreground/75 transition hover:bg-foreground/[0.1] hover:text-foreground" title="New chat">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div data-lenis-prevent className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2 touch-pan-y">
            {conversations.length ? (
              <div className="space-y-2">
                {conversations.map((conversation) => (
                  <div key={conversation.id} className={`group relative rounded-2xl transition ${conversation.id === conversationId ? "bg-foreground/[0.08]" : "hover:bg-foreground/[0.05]"}`}>
                    <button type="button" onClick={() => openConversation(conversation.id)}
                      className={`w-full rounded-2xl p-3 pr-10 text-left transition ${conversation.id === conversationId ? "text-foreground" : "text-foreground/70 hover:text-foreground"}`}>
                      <div className="flex items-center gap-2 text-sm"><MessageSquare className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{conversation.title}</span></div>
                      <p className="mt-2 text-xs text-foreground/55">{formatConversationUpdatedAt(conversation.updatedAt)}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-foreground/45">{conversation.preview}</p>
                      <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-foreground/35">{conversation.messageCount} messages</p>
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); requestDeleteConversation(conversation); }}
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full text-red-400/70 opacity-0 transition hover:bg-red-600/25 hover:text-red-400 group-hover:opacity-100 focus:opacity-100"
                      title="Delete chat" aria-label={`Delete chat: ${conversation.title}`}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-6 text-sm text-foreground/50">No saved chats yet. Start one with the plus button.</p>
            )}
          </div>
        </aside>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-foreground/55 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-glow shadow-[0_0_8px_2px_rgba(74,222,128,0.6)]" />
              {conversationId ? "Saved conversation" : "New conversation"}
            </p>
            <h1 className="mt-2 h-display text-4xl">Ask your <span className="text-gradient italic">corpus.</span></h1>
            <p className="text-sm text-foreground/60 mt-2">Powered by your knowledge library and connected to your Cognitive Mirror.</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowMemory((v) => !v)} className="grid h-10 w-10 place-items-center rounded-full glass text-foreground/70 transition hover:text-foreground" title="Toggle memory">
              <PanelLeft className="h-4 w-4" />
            </button>
            <button onClick={newChat} className="inline-flex h-10 items-center gap-2 rounded-full glass px-4 text-sm text-foreground/75 transition hover:text-foreground">
              <Plus className="h-4 w-4" /> New
            </button>
          </div>
        </header>

        {notice && (
          <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
            className="mt-3 shrink-0 rounded-xl bg-amber-400/10 border border-amber-400/30 px-4 py-2 text-xs text-amber-100">{notice}</motion.p>
        )}

        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-6 pr-2 space-y-5 scroll-fade-y">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className={`max-w-3xl ${m.role === "user" ? "ml-auto" : ""}`}>
                <div className="text-[11px] text-foreground/55 mb-2 flex items-center gap-1.5 px-1 uppercase tracking-[0.18em]">
                  {m.role === "assistant" ? <><Sparkles className="h-3 w-3" /> Cognita</> : "You"}
                </div>
                <div className={`rounded-3xl px-5 py-4 leading-relaxed ${m.role === "assistant" ? "glass" : "bg-foreground/[0.06] ring-1 ring-foreground/[0.06]"}`}>
                  {m.imageUrl && (
                    <img
                      src={m.imageUrl}
                      alt="Uploaded for analysis"
                      className="mb-3 max-h-48 rounded-2xl object-contain ring-1 ring-foreground/10"
                    />
                  )}
                  <AnswerText content={m.content} citations={m.citations} chart={m.chart} />
                  {!!m.citations?.length && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {m.citations.map((c) => (
                        <a key={c.chunkId} href={`/api/documents/${c.documentId}/file`} target="_blank" rel="noopener noreferrer" title={c.excerpt}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-surface/55 px-2.5 py-1 text-[11px] text-foreground/72 transition hover:border-accent/50 hover:text-foreground hover:bg-accent/10 cursor-pointer no-underline">
                          <FileText className="h-3 w-3" />
                          [{c.index}] {c.title} · {formatRelevanceScore(c.score)}%
                          <ExternalLink className="h-2.5 w-2.5 opacity-50" />
                        </a>
                      ))}
                    </div>
                  )}
                  {m.role === "assistant" && m.id !== "seed" && (
                    <div className="mt-4 flex items-center gap-2 flex-wrap">
                      <button onClick={() => toggleMessageInterest(m)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition ${savedMessageIds.has(m.id) ? "border border-amber-300/40 bg-amber-300/15 text-amber-200" : "text-foreground/60 hover:bg-foreground/[0.05] hover:text-foreground"}`}>
                        <Bookmark className="h-3 w-3" /> {savedMessageIds.has(m.id) ? "Remove from My Interests" : "Save in My Interests"}
                      </button>
                      {speakingMsgId === m.id ? (
                        <button onClick={stopSpeaking}
                          className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-1 text-xs text-accent transition hover:bg-accent/25">
                          <VolumeX className="h-3 w-3" /> Stop
                        </button>
                      ) : (
                        <button onClick={() => speakMessage(m)}
                          disabled={speakingMsgId !== null && speakingMsgId !== m.id}
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-foreground/60 transition hover:bg-foreground/[0.05] hover:text-foreground disabled:opacity-40">
                          <Volume2 className="h-3 w-3" /> Listen
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {(busy || loadingHistory || analyzingImage) && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
              <div className="text-[11px] text-foreground/55 mb-2 flex items-center gap-1.5 px-1 uppercase tracking-[0.18em]">
                <Sparkles className="h-3 w-3" /> Cognita
              </div>
              <div className="rounded-3xl glass px-5 py-4">
                <div className="flex items-center gap-3 text-sm text-foreground/70">
                  <Loader className="h-4 w-4 shrink-0 animate-spin text-accent" />
                  <span>{analyzingImage ? "Analyzing image..." : loadingHistory ? "Opening chat..." : LOADING_STAGES[loadingStage]}</span>
                </div>
                {busy && !loadingHistory && (
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2].map((dot) => (
                        <motion.span key={dot} className="h-2 w-2 rounded-full bg-accent/70"
                          animate={{ opacity: [0.35, 1, 0.35], y: [0, -2, 0] }}
                          transition={{ duration: 1, repeat: Infinity, delay: dot * 0.18 }} />
                      ))}
                    </div>
                    <button type="button" onClick={stopResponse}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-400/30 bg-red-400/10 px-3 py-1 text-xs text-red-200 transition hover:border-red-400/50">
                      <Square className="h-3 w-3 fill-current" /> Stop
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="shrink-0 border-t border-border/60 pt-4">
          {activeImageContext && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-2 text-xs text-foreground/80">
              <div className="flex min-w-0 items-center gap-2">
                {activeImagePreview && (
                  <img src={activeImagePreview} alt="" className="h-8 w-8 rounded-lg object-cover ring-1 ring-foreground/10" />
                )}
                <span className="truncate">Image context active — ask about extracted text or what you see.</span>
              </div>
              <button type="button" onClick={clearImageContext} className="shrink-0 rounded-full px-2 py-1 hover:bg-foreground/[0.08]">
                Clear
              </button>
            </div>
          )}
          <div className="flex items-end gap-2 rounded-3xl glass p-3">
            <label className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground/[0.06] text-foreground/70 transition hover:bg-foreground/[0.1] hover:text-foreground" title="Upload document">
              {uploading ? <Loader className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <input type="file" className="hidden" disabled={uploading}
                accept=".pdf,.doc,.docx,.csv,.xls,.xlsx,.pptx,.txt,.md,.json,.js,.ts,.tsx,.jsx,.py,.java,.cs,.sql,.png,.jpg,.jpeg,.tiff,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/*"
                onChange={(e) => { const file = e.target.files?.[0]; e.currentTarget.value = ""; if (file) uploadDocument(file); }} />
            </label>
            <label className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground/[0.06] text-foreground/70 transition hover:bg-foreground/[0.1] hover:text-foreground" title="Analyze image">
              {analyzingImage ? <Loader className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
              <input
                ref={imageInputRef}
                type="file"
                className="hidden"
                disabled={analyzingImage || busy}
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.currentTarget.value = "";
                  if (file) void analyzeImageInChat(file);
                }}
              />
            </label>

            {/* Language toggle SQ/EN */}
            <button type="button" onClick={() => setVoiceLang((l) => l === "sq-AL" ? "en-US" : "sq-AL")}
              title={`Voice language: ${voiceLang === "sq-AL" ? "Albanian" : "English"}`}
              className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-foreground/70 transition hover:bg-foreground/[0.1] hover:text-foreground">
              <Languages className="h-4 w-4" />
              <span className="absolute bottom-1 right-1 rounded-full bg-background/90 px-1 text-[9px] font-semibold leading-none text-foreground/70">{voiceLabel(voiceLang)}</span>
            </button>

            {/* Mic toggle */}
            <button type="button" onClick={toggleListening}
              title={isTranscribing ? "Cancel transcription" : isListening ? "Stop listening" : `Speak your question (${voiceLabel(voiceLang)})`}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition ${isListening ? "bg-red-500/20 text-red-300 ring-1 ring-red-400/50 animate-pulse" : "bg-foreground/[0.06] text-foreground/70 hover:bg-foreground/[0.1] hover:text-foreground"}`}>
              {isTranscribing ? <Loader className="h-4 w-4 animate-spin" /> : isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <textarea value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={isTranscribing ? "Transcribing..." : isListening ? "Listening..." : analyzingImage ? "Analyzing image..." : "Ask across your documents or upload an image..."} rows={1}
              className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-3 py-2 text-sm text-foreground caret-accent placeholder:text-foreground/40 outline-none" />

            <button type="button" disabled={uploading || analyzingImage || isTranscribing || (!busy && !input.trim())}
              onClick={() => (busy ? stopResponse() : send())}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition disabled:opacity-50 ${busy ? "bg-red-500/20 text-red-200 ring-1 ring-red-400/40 hover:bg-red-500/30" : "bg-gradient-aurora text-white shadow-[0_10px_28px_-8px_hsl(var(--aurora-violet)/0.6)] hover:-translate-y-0.5"}`}
              title={busy ? "Stop response" : "Send message"}>
              {busy ? <Square className="h-4 w-4 fill-current" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-foreground/45">
            Enter to send · Shift + Enter for new line · Image button analyzes uploads · Max upload {MAX_UPLOAD_MB} MB
          </p>
        </div>
      </section>

      <AnimatePresence>
        {pendingDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => !deleting && setPendingDelete(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }}
              role="dialog" aria-modal="true" aria-labelledby="delete-chat-title"
              className="w-full max-w-md rounded-3xl glass-strong p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <h2 id="delete-chat-title" className="text-lg font-semibold text-foreground">Delete chat?</h2>
              <p className="mt-3 text-sm text-foreground/70">Are you sure you want to delete this chat? This cannot be undone.</p>
              <p className="mt-2 truncate text-sm font-medium text-foreground/85">{pendingDelete.title}</p>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" disabled={deleting} onClick={() => setPendingDelete(null)}
                  className="inline-flex h-10 items-center rounded-full px-4 text-sm text-foreground/75 transition hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-50">Cancel</button>
                <button type="button" disabled={deleting} onClick={confirmDeleteConversation}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-red-500/60 bg-red-600/30 px-4 text-sm font-medium text-red-300 transition hover:border-red-500 hover:bg-red-600/45 hover:text-red-200 disabled:opacity-50">
                  {deleting ? <Loader className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function formatRelevanceScore(score: number) {
  const pct = score <= 1 ? score * 100 : score;
  return Math.round(Math.min(100, Math.max(0, pct)));
}

function formatFetchError(message: string): string {
  const clean = sanitizeAiUserMessage(message);
  if (/failed to fetch|fetch failed|networkerror|load failed/i.test(clean)) {
    return "Could not reach the server. Make sure Next.js is running (npm run dev or npm start) and Python RAG is running (python python_rag/server.py on port 8001).";
  }
  return clean;
}

async function readError(res: Response, fallback: string) {
  const text = await res.text();
  if (!text) return fallback;
  try { const msg = JSON.parse(text).error ?? fallback; return formatFetchError(msg); }
  catch { return formatFetchError(text.slice(0, 240) || fallback); }
}
