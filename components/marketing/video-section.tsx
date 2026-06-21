"use client";

/**
 * VideoSection — a full-screen section with a looping video background.
 * The clip plays on loop as long as the section is visible.
 * Content (children) overlays the video.
 */

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

interface VideoSectionProps {
  src: string;
  children?: React.ReactNode;
  className?: string;
  overlay?: "dark" | "light" | "none";
  minHeight?: string;
}

export function VideoSection({
  src,
  children,
  className = "",
  overlay = "dark",
  minHeight = "100vh",
}: VideoSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    // Play when visible, pause when not
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(vid);
    return () => observer.disconnect();
  }, []);

  const overlayClass =
    overlay === "dark"
      ? "bg-black/40"
      : overlay === "light"
      ? "bg-white/20"
      : "";

  return (
    <section
      className={`relative w-full overflow-hidden ${className}`}
      style={{ minHeight }}
    >
      {/* Looping video background */}
      <video
        ref={videoRef}
        src={src}
        loop
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Overlay */}
      {overlay !== "none" && (
        <div className={`absolute inset-0 ${overlayClass}`} />
      )}

      {/* Bottom fade into next section */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-background z-10 pointer-events-none" />

      {/* Content */}
      <div className="relative z-20 h-full">{children}</div>
    </section>
  );
}
