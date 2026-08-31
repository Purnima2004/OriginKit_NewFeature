"use client";

import type { DesignInstance } from "@/lib/design/types";

export function DropletPreview({
  instance,
  paused,
}: {
  instance: DesignInstance;
  paused: boolean;
}) {
  const bg = String(instance.values.background ?? "#000");
  const colors = (instance.values.colors as string[]) ?? ["#7cf0ff", "#c084fc"];
  const speed = Number(instance.values.speed ?? 100);
  const scale = Number(instance.values.scalePct ?? 20);
  const lump = Number(instance.values.lumpinessPct ?? 25);
  const dir = instance.values.direction === "counterclockwise" ? -1 : 1;
  const iri = (instance.values.iridescence as number[]) ?? [100, 20, 100];
  const duration = Math.max(2, 14 - speed / 20);

  return (
    <div className="canvas-wrap" style={{ background: bg }}>
      {instance.parts
        .filter((p) => p.partId === "glow")
        .map((p) => {
          const [x, y] = p.offset ?? [0, 0, 0];
          return (
            <div
              key={p.instanceId}
              className="glow"
              style={{
                left: `${50 + x * 40}%`,
                top: `${50 + y * 40}%`,
                width: `${scale * 4.2}px`,
                height: `${scale * 4.2}px`,
                background: colors[1] ?? colors[0],
              }}
            />
          );
        })}
      {instance.parts
        .filter((p) => p.partId === "droplet")
        .map((p, idx) => {
          const [x, y] = p.offset ?? [0, 0, 0];
          const s = p.scalePct ?? scale;
          const w = 8 + s * 4.5;
          const h = w * (1.05 + lump / 400);
          const rx = 42 + lump / 4;
          return (
            <div
              key={p.instanceId}
              className="blob"
              style={{
                left: `${50 + x * 40}%`,
                top: `${50 + y * 40}%`,
                width: w,
                height: h,
                borderRadius: `${rx}% ${100 - rx}% ${rx}% ${100 - rx}%`,
                background: `radial-gradient(circle at 30% 30%, ${colors[0]}, ${colors[1] ?? colors[0]} 55%, #0a0a12)`,
                boxShadow: `0 0 ${iri[1]}px ${colors[0]}66, inset 0 0 ${iri[0] / 4}px ${colors[1] ?? colors[0]}`,
                animation: paused ? "none" : `spin ${duration}s linear infinite`,
                animationDirection: dir < 0 ? "reverse" : "normal",
                animationDelay: `${idx * 0.2}s`,
              }}
            />
          );
        })}
      {instance.parts
        .filter((p) => p.partId === "spark")
        .map((p) => {
          const [x, y] = p.offset ?? [0.2, 0.2, 0];
          return (
            <div
              key={p.instanceId}
              className="spark"
              style={{ left: `${50 + x * 40}%`, top: `${48 + y * 40}%` }}
            />
          );
        })}
      <style>{`
        @keyframes spin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
