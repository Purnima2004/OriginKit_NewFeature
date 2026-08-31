"use client";

import type { ComponentSchema, ControlDef, DesignInstance } from "@/lib/design/types";

function ControlField({
  def,
  value,
  onChange,
}: {
  def: ControlDef;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  if (def.type === "color") {
    return (
      <div className="field">
        <div className="row-between">
          <label>{def.label}</label>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{String(value)}</span>
        </div>
        <input
          className="swatch"
          type="color"
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }
  if (def.type === "colorList") {
    const list = (value as string[]) ?? [];
    return (
      <div className="field">
        <label>{def.label}</label>
        <div className="swatch-row">
          {list.map((c, i) => (
            <input
              key={i}
              className="swatch"
              type="color"
              value={c}
              onChange={(e) => {
                const next = [...list];
                next[i] = e.target.value;
                onChange(next);
              }}
            />
          ))}
        </div>
      </div>
    );
  }
  if (def.type === "number" || def.type === "percent") {
    const n = Number(value);
    return (
      <div className="field">
        <div className="row-between">
          <label>{def.label}</label>
          <span style={{ fontSize: 12 }}>{n}</span>
        </div>
        <input
          type="range"
          min={def.min}
          max={def.max}
          step={def.step ?? 1}
          value={n}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    );
  }
  if (def.type === "enum") {
    return (
      <div className="field">
        <label>{def.label}</label>
        <select value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {(def.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>
    );
  }
  if (def.type === "boolean") {
    return (
      <label className="toggle">
        {def.label}
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
      </label>
    );
  }
  if (def.type === "rangeTriple") {
    const t = (value as number[]) ?? [0, 0, 0];
    return (
      <div className="field">
        <label>{def.label}</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
          {t.map((n, i) => (
            <input
              key={i}
              className="textish"
              type="number"
              value={n}
              onChange={(e) => {
                const next = [...t];
                next[i] = Number(e.target.value);
                onChange(next);
              }}
            />
          ))}
        </div>
      </div>
    );
  }
  return null;
}

export function VariableEditor({
  schema,
  instance,
  onValue,
  onOp,
}: {
  schema: ComponentSchema;
  instance: DesignInstance;
  onValue: (id: string, value: unknown) => void;
  onOp: (op: "add" | "remove" | "duplicate", partId: string, instanceId?: string) => void;
}) {
  return (
    <>
      {schema.controls.map((def) => (
        <ControlField
          key={def.id}
          def={def}
          value={instance.values[def.id]}
          onChange={(v) => onValue(def.id, v)}
        />
      ))}
      <div className="kicker" style={{ marginTop: 18 }}>
        Parts
      </div>
      <div className="part-list">
        {instance.parts.map((p) => (
          <div className="part-row" key={p.instanceId}>
            <span>
              {schema.parts.find((d) => d.id === p.partId)?.label ?? p.partId} · {p.instanceId}
            </span>
            <span style={{ display: "flex", gap: 6 }}>
              <button type="button" className="icon-btn" onClick={() => onOp("duplicate", p.partId, p.instanceId)}>
                +
              </button>
              <button type="button" className="icon-btn" onClick={() => onOp("remove", p.partId, p.instanceId)}>
                −
              </button>
            </span>
          </div>
        ))}
      </div>
      {schema.parts.map((d) => (
        <button
          key={d.id}
          type="button"
          className="textish"
          style={{ marginBottom: 6, cursor: "pointer" }}
          onClick={() => onOp("add", d.id)}
        >
          Add {d.label}
        </button>
      ))}
    </>
  );
}
