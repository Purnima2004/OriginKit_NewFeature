"use client";

import BlackHole from "@/components/originkit/ui/blackhole";
import { blackholeProps } from "@/lib/design/blackhole";
import type { DesignInstance } from "@/lib/design/types";

export function BlackHoleStage({
  instance,
  paused,
}: {
  instance: DesignInstance;
  paused: boolean;
}) {
  const holes = instance.parts.filter((p) => p.partId === "blackhole");
  const props = blackholeProps(instance);
  if (paused) props.orbitSpeed = 0;
  const many = holes.length > 1;

  return (
    <div
      className="canvas-wrap"
      style={{
        background: String(instance.values.background ?? "#000"),
        display: "flex",
        flexDirection: many ? "row" : "column",
        gap: many ? 8 : 0,
        padding: many ? 8 : 0,
      }}
    >
      {holes.map((p) => (
        <div
          key={p.instanceId}
          style={{
            position: "relative",
            flex: 1,
            minWidth: 0,
            height: "100%",
            overflow: "hidden",
            borderRadius: many ? 12 : 0,
          }}
        >
          <BlackHole {...props} />
        </div>
      ))}
    </div>
  );
}
