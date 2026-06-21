"use client";

import { useEffect, useRef } from "react";

export function VideoBg({
  src,
  opacity = 0.35,
  style,
}: {
  src: string;
  opacity?: number;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.05 },
    );
    obs.observe(video);
    return () => obs.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="auto"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      style={{
        opacity,
        zIndex: 0,
        willChange: "transform",
        transform: "translateZ(0)",
        ...style,
      }}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
