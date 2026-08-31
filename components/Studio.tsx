"use client";

import { useMemo, useRef, useState } from "react";
import { BlackHoleStage } from "@/components/BlackHoleStage";
import { DesignChat } from "@/components/DesignChat";
import { VariableEditor } from "@/components/VariableEditor";
import { applyDesign, setControl } from "@/lib/design/applyDesign";
import { blackholeSchema } from "@/lib/design/blackhole";
import { defaultInstance } from "@/lib/design/catalog";
import { exportInstance } from "@/lib/design/exportInstance";
import { mapPromptToDesign } from "@/lib/design/mapPrompt";
import type { DesignInstance, PartOp } from "@/lib/design/types";

export function Studio() {
  const schema = blackholeSchema;
  const baseline = useMemo(() => defaultInstance(schema), [schema]);
  const [instance, setInstance] = useState<DesignInstance>(baseline);
  const instanceRef = useRef(instance);
  instanceRef.current = instance;
  const [paused, setPaused] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function applyOrToast(result: ReturnType<typeof applyDesign>) {
    if (result.ok) {
      setInstance(result.instance);
      setNotice(null);
      return true;
    }
    setNotice(result.errors.join("; "));
    return false;
  }

  function onValue(id: string, value: unknown) {
    applyOrToast(setControl(schema, instance, id, value));
  }

  function onOp(op: PartOp, partId: string, instanceId?: string) {
    applyOrToast(applyDesign(schema, instance, { structureOps: [{ op, partId, instanceId }] }));
  }

  const exported = exportInstance(schema, instance);

  return (
    <div className="app-shell">
      <header className="topnav">
        <div className="logo">Originkit</div>
        <nav>
          <a className="active" href="/">
            Components
          </a>
          <a href="#sections">Sections</a>
          <a href="#templates">Templates</a>
          <a href="#docs">Docs</a>
          <a href="#tool">3D Tool</a>
        </nav>
      </header>
      <div className="layout">
        <aside className="left">
          <div className="kicker">Similar Components</div>
          <div className="sim-item active">
            <div className="thumb" style={{ background: "radial-gradient(#fff,#111)" }} />
            Black Hole
          </div>
          <div className="sim-item">
            <div className="thumb" style={{ background: "radial-gradient(#7cf0ff,#3b0764)" }} />
            Shiny Droplet
          </div>
          <div className="sim-item">
            <div className="thumb" style={{ background: "linear-gradient(#9cf,#036)" }} />
            Thunder Strike
          </div>
        </aside>
        <main className="stage">
          <div className="stage-head">
            <div>
              <h1>{schema.name}</h1>
              <div className="meta">
                <span>{schema.variant}</span>
                <span>21.3k views</span>
                <span>1.9k likes</span>
              </div>
            </div>
            <button className="get-btn" type="button" onClick={() => setExportOpen(true)}>
              Get this Component
            </button>
          </div>
          <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
            <BlackHoleStage instance={instance} paused={paused} />
            <div className="canvas-tools">
              <button className="icon-btn" type="button" onClick={() => setPaused((p) => !p)}>
                {paused ? "▶" : "❚❚"}
              </button>
              <button
                className="icon-btn"
                type="button"
                onClick={async () => {
                  await fetch("/api/ai/design/reset-source", { method: "POST" });
                  setInstance(defaultInstance(schema));
                }}
              >
                ↺
              </button>
            </div>
          </div>
        </main>
        <aside className="right">
          <div className="kicker">Variable editor</div>
          {notice ? (
            <p style={{ color: "#fca5a5", fontSize: 12 }}>{notice}</p>
          ) : null}
          <VariableEditor schema={schema} instance={instance} onValue={onValue} onOp={onOp} />
          <DesignChat
            onPrompt={async (prompt, history, signal) => {
              const current = instanceRef.current;
              const applyLocal = () => {
                const mapped = mapPromptToDesign(schema, current, prompt);
                if (mapped.kind === "refuse") {
                  return "Still working through a source edit, or that timed out. Ask again.";
                }
                const applied = applyDesign(schema, current, mapped.request);
                if (!applied.ok) {
                  setNotice(applied.errors.join("; "));
                  return applied.errors.join("; ");
                }
                setInstance(applied.instance);
                setNotice(null);
                return mapped.request.rationale || "Applied. Ask another change whenever you want.";
              };
              try {
                const res = await fetch("/api/ai/design", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  signal,
                  body: JSON.stringify({
                    componentId: schema.componentId,
                    variant: schema.variant,
                    prompt,
                    instance: current,
                    history: history.map((m) => ({ role: m.role, content: m.text })),
                  }),
                });
                const data = await res.json();
                if (!data.ok) {
                  setNotice(data.message ?? "Rejected");
                  return `${data.message ?? "Rejected"} You can keep asking.`;
                }
                if (data.codeChanged) {
                  setNotice(null);
                  return data.rationale || "Updated the Black Hole source. What next?";
                }
                setInstance(data.instance);
                setNotice(null);
                return (data.rationale || "Applied.") + " What next?";
              } catch {
                return applyLocal();
              }
            }}
          />
        </aside>
      </div>
      {exportOpen ? (
        <div className="modal-back" onClick={() => setExportOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Export instance</h2>
            <p style={{ color: "var(--muted)", fontSize: 13 }}>
              Copy / CLI / MCP should ship this same JSON — values and parts — as the live preview.
            </p>
            <pre>{JSON.stringify(exported.instance, null, 2)}</pre>
            <p style={{ fontSize: 12, wordBreak: "break-all" }}>{exported.cli}</p>
            <button className="get-btn close" type="button" onClick={() => setExportOpen(false)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
