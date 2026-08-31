import { applyDesign } from "./applyDesign";
import type { ComponentSchema, DesignInstance, DesignRequest, PartOp } from "./types";

const LUMP_BUMP = 10;
const SCALE_BUMP = 5;

function num(v: unknown, fallback: number): number {
  return typeof v === "number" ? v : fallback;
}

function relative(current: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, current + delta));
}

function findPartId(schema: ComponentSchema, phrase: string): string | undefined {
  const lower = phrase.toLowerCase();
  return schema.parts.find((p) => lower.includes(p.id) || lower.includes(p.label.toLowerCase()))?.id;
}

function allowed(schema: ComponentSchema, partId: string, op: PartOp): boolean {
  return schema.parts.find((p) => p.id === partId)?.operations.includes(op) ?? false;
}

export type MapResult =
  | { kind: "design"; request: DesignRequest }
  | { kind: "refuse"; message: string };

/**
 * Deterministic mapper for Phase 1 tests and no-key demos.
 * Optional LLM output is validated the same way; this never mutates state.
 */
function speedDef(schema: ComponentSchema) {
  return schema.controls.find((c) => c.id === "orbitSpeed" || c.id === "speed");
}

export function mapPromptToDesign(
  schema: ComponentSchema,
  instance: DesignInstance,
  prompt: string,
): MapResult {
  const p = prompt.trim();
  const lower = p.toLowerCase();
  const request: DesignRequest = { valuePatch: {}, structureOps: [], codePatch: null };
  const speed = speedDef(schema);
  const speedId = speed?.id ?? "speed";
  const sMin = speed?.min ?? 0;
  const sMax = speed?.max ?? 200;
  const bump = Math.max(1, Math.round((sMax - sMin) * 0.1));

  const absSpeed = lower.match(/set speed to (\d+)/);
  if (absSpeed) {
    request.valuePatch![speedId] = Number(absSpeed[1]);
    request.rationale = `Set ${speedId} to ${absSpeed[1]}.`;
    return { kind: "design", request };
  }

  if (/\bfaster\b/.test(lower) || /increase speed/.test(lower)) {
    request.valuePatch![speedId] = relative(num(instance.values[speedId], Number(speed?.default ?? 100)), bump, sMin, sMax);
  }
  if (/\bslower\b/.test(lower) || /decrease speed/.test(lower)) {
    const delta = /slightly/.test(lower) ? -Math.max(1, Math.round(bump / 2)) : -bump;
    request.valuePatch![speedId] = relative(num(instance.values[speedId], Number(speed?.default ?? 100)), delta, sMin, sMax);
  }
  if (/lump/.test(lower) && schema.controls.some((c) => c.id === "lumpinessPct")) {
    const delta = /slightly/.test(lower) ? LUMP_BUMP : /less/.test(lower) ? -LUMP_BUMP : LUMP_BUMP * 2;
    request.valuePatch!.lumpinessPct = relative(num(instance.values.lumpinessPct, 25), delta, 0, 100);
  }
  const sizeId = schema.controls.some((c) => c.id === "scalePct")
    ? "scalePct"
    : schema.controls.some((c) => c.id === "outerRadius")
      ? "outerRadius"
      : null;
  if (sizeId && (/\bbigger\b|\blarger\b|\bscale up\b|\bwider orbit\b/.test(lower))) {
    const def = schema.controls.find((c) => c.id === sizeId)!;
    const delta = /slightly|a little/.test(lower) ? SCALE_BUMP : SCALE_BUMP * 2;
    request.valuePatch![sizeId] = relative(
      num(instance.values[sizeId], Number(def.default)),
      delta,
      def.min ?? 0,
      def.max ?? 100,
    );
  }
  if (sizeId && (/\bsmaller\b|\bscale down\b/.test(lower))) {
    const def = schema.controls.find((c) => c.id === sizeId)!;
    request.valuePatch![sizeId] = relative(
      num(instance.values[sizeId], Number(def.default)),
      -SCALE_BUMP,
      def.min ?? 0,
      def.max ?? 100,
    );
  }
  if (/more particles|denser/.test(lower) && schema.controls.some((c) => c.id === "particleCount")) {
    request.valuePatch!.particleCount = relative(num(instance.values.particleCount, 1000), 250, 50, 4000);
  }
  if (/less particles|fewer particles/.test(lower) && schema.controls.some((c) => c.id === "particleCount")) {
    request.valuePatch!.particleCount = relative(num(instance.values.particleCount, 1000), -250, 50, 4000);
  }
  if (/more trail|longer trail/.test(lower) && schema.controls.some((c) => c.id === "trail")) {
    request.valuePatch!.trail = relative(num(instance.values.trail, 50), 8, 0, 50);
  }

  const dirId = schema.controls.find((c) => c.id === "orbitDirection" || c.id === "direction")?.id;
  if (dirId && (/clockwise/.test(lower) || /counter.?clockwise|anticlockwise|spin (the )?other way|reverse/.test(lower))) {
    const ccw =
      /counter.?clockwise|anticlockwise/.test(lower) ||
      (/reverse|other way/.test(lower) && instance.values[dirId] === "clockwise");
    request.valuePatch![dirId] = ccw ? "counterclockwise" : "clockwise";
  }

  const colorHex = p.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})/);
  if (/background/.test(lower) && colorHex) {
    request.valuePatch!.background = colorHex[0];
  }
  if (schema.controls.some((c) => c.id === "colors")) {
    if (/\badd colors?\b|\bcolorful\b|\bcolours?\b|\brainbow\b|\bvibrant\b|\bpalette\b/.test(lower) && !colorHex) {
      request.valuePatch!.colors = ["#22d3ee", "#3b82f6", "#a855f7", "#ec4899", "#f59e0b"];
    } else if (/\bred\b/.test(lower) && /color|particle/.test(lower)) {
      request.valuePatch!.colors = ["#ff4d4d", "#ff8a5b", "#ffffff"];
    } else if (/\bblue\b/.test(lower) && /color|particle|background/.test(lower) && !/background/.test(lower)) {
      request.valuePatch!.colors = ["#3b82f6", "#22d3ee"];
    } else if (/\bblue\b/.test(lower) && /color|colours/.test(lower)) {
      request.valuePatch!.colors = ["#3b82f6", "#22d3ee"];
    }
  }

  const partId = findPartId(schema, lower);
  const wantsAdd = /\badd\b|\banother\b|\bone more\b/.test(lower);
  const wantsDup = /\bduplicate\b|\bcopy\b/.test(lower);
  const wantsRm = /\bremove\b|\bdelete\b|\btake away\b/.test(lower);

  if ((wantsAdd || wantsDup || wantsRm) && !partId && !/color|colour|palette/.test(lower)) {
    return {
      kind: "refuse",
      message:
        "The current component does not expose a declared part that matches that request. Available parts: " +
        schema.parts.map((x) => x.label).join(", ") +
        ".",
    };
  }

  if (partId && wantsRm) {
    if (!allowed(schema, partId, "remove")) {
      return { kind: "refuse", message: `Remove is not allowed on ${partId}.` };
    }
    request.structureOps!.push({ op: "remove", partId });
  } else if (partId && wantsDup) {
    if (!allowed(schema, partId, "duplicate")) {
      return { kind: "refuse", message: `Duplicate is not allowed on ${partId}.` };
    }
    request.structureOps!.push({ op: "duplicate", partId });
  } else if (partId && wantsAdd) {
    const op: PartOp = allowed(schema, partId, "duplicate") ? "duplicate" : "add";
    if (!allowed(schema, partId, op)) {
      return { kind: "refuse", message: `${op} is not allowed on ${partId}.` };
    }
    request.structureOps!.push({ op, partId });
  }

  const hasValues = Object.keys(request.valuePatch!).length > 0;
  const hasOps = request.structureOps!.length > 0;
  if (!hasValues && !hasOps) {
    return {
      kind: "refuse",
      message:
        "That request is outside the available design controls. You can tune " +
        schema.controls.map((c) => c.label).join(", ") +
        ", or add/remove/duplicate: " +
        schema.parts.map((x) => x.label).join(", ") +
        ".",
    };
  }

  const preview = applyDesign(schema, instance, request);
  if (!preview.ok) {
    return { kind: "refuse", message: preview.errors.join("; ") };
  }

  request.rationale = [
    hasValues ? `Updated ${Object.keys(request.valuePatch!).join(", ")}.` : "",
    hasOps ? request.structureOps!.map((o) => `${o.op} ${o.partId}`).join(", ") : "",
  ]
    .filter(Boolean)
    .join(" ");

  return { kind: "design", request };
}
