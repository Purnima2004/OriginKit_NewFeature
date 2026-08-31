import type {
  ApplyResult,
  ComponentSchema,
  ControlDef,
  DesignInstance,
  DesignRequest,
  PartDef,
  PartInstance,
  StructureOp,
} from "./types";

const HEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

function cloneInstance(i: DesignInstance): DesignInstance {
  return structuredClone(i);
}

function controlById(schema: ComponentSchema, id: string): ControlDef | undefined {
  return schema.controls.find((c) => c.id === id);
}

function partById(schema: ComponentSchema, id: string): PartDef | undefined {
  return schema.parts.find((p) => p.id === id);
}

function isIntLike(n: number, step: number | undefined): boolean {
  if (step == null) return true;
  const q = n / step;
  return Math.abs(q - Math.round(q)) < 1e-9;
}

export function validateValue(
  def: ControlDef,
  raw: unknown,
  clamp: boolean,
): { ok: true; value: unknown } | { ok: false; error: string } {
  switch (def.type) {
    case "number":
    case "percent": {
      if (typeof raw !== "number" || !Number.isFinite(raw)) {
        return { ok: false, error: `${def.id}: expected a number` };
      }
      let n = raw;
      if (def.min != null && n < def.min) {
        if (!clamp) return { ok: false, error: `${def.id}: ${n} is below min ${def.min}` };
        n = def.min;
      }
      if (def.max != null && n > def.max) {
        if (!clamp) return { ok: false, error: `${def.id}: ${n} is above max ${def.max}` };
        n = def.max;
      }
      if (!isIntLike(n, def.step)) {
        return { ok: false, error: `${def.id}: ${n} is not a valid step of ${def.step}` };
      }
      return { ok: true, value: n };
    }
    case "color": {
      if (typeof raw !== "string" || !HEX.test(raw)) {
        return { ok: false, error: `${def.id}: expected a hex color` };
      }
      return { ok: true, value: raw };
    }
    case "colorList": {
      if (!Array.isArray(raw) || raw.length === 0 || raw.some((c) => typeof c !== "string" || !HEX.test(c))) {
        return { ok: false, error: `${def.id}: expected a list of hex colors` };
      }
      return { ok: true, value: raw };
    }
    case "enum": {
      if (typeof raw !== "string" || !def.options?.includes(raw)) {
        return { ok: false, error: `${def.id}: expected one of ${(def.options ?? []).join(", ")}` };
      }
      return { ok: true, value: raw };
    }
    case "boolean": {
      if (typeof raw !== "boolean") return { ok: false, error: `${def.id}: expected boolean` };
      return { ok: true, value: raw };
    }
    case "rangeTriple": {
      if (
        !Array.isArray(raw) ||
        raw.length !== 3 ||
        raw.some((n) => typeof n !== "number" || !Number.isFinite(n))
      ) {
        return { ok: false, error: `${def.id}: expected three numbers` };
      }
      return { ok: true, value: raw };
    }
    default:
      return { ok: false, error: `${def.id}: unknown control type` };
  }
}

function nextId(parts: PartInstance[], partId: string): string {
  let max = 0;
  for (const p of parts) {
    if (p.partId !== partId) continue;
    const m = p.instanceId.match(new RegExp(`^${partId}-(\\d+)$`));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${partId}-${max + 1}`;
}

function offsetForNew(count: number): [number, number, number] {
  const angle = count * 1.2;
  return [Math.cos(angle) * 0.32, Math.sin(angle) * 0.22, 0];
}

function applyOp(
  schema: ComponentSchema,
  instance: DesignInstance,
  op: StructureOp,
): string | null {
  const def = partById(schema, op.partId);
  if (!def) return `unknown part: ${op.partId}`;
  if (!def.operations.includes(op.op)) {
    return `operation ${op.op} is not allowed on ${op.partId}`;
  }
  const ofType = instance.parts.filter((p) => p.partId === op.partId);

  if (op.op === "add" || op.op === "duplicate") {
    if (ofType.length >= def.maxCount) {
      return `cannot ${op.op} ${op.partId}: maxCount ${def.maxCount}`;
    }
    let source: PartInstance | undefined;
    if (op.op === "duplicate") {
      source = op.instanceId
        ? instance.parts.find((p) => p.instanceId === op.instanceId)
        : ofType[ofType.length - 1];
      if (op.instanceId && !source) return `instance not found: ${op.instanceId}`;
      if (!source) return `cannot duplicate ${op.partId}: no existing instance`;
    }
    const created: PartInstance = {
      instanceId: nextId(instance.parts, op.partId),
      partId: op.partId,
      scalePct: source?.scalePct,
      offset: offsetForNew(ofType.length),
    };
    instance.parts.push(created);
    return null;
  }

  if (op.op === "remove") {
    if (ofType.length <= def.minCount) {
      return `cannot remove ${op.partId}: minCount ${def.minCount}`;
    }
    const target = op.instanceId
      ? instance.parts.find((p) => p.instanceId === op.instanceId)
      : ofType[ofType.length - 1];
    if (!target || target.partId !== op.partId) {
      return `instance not found: ${op.instanceId ?? op.partId}`;
    }
    instance.parts = instance.parts.filter((p) => p.instanceId !== target.instanceId);
    return null;
  }

  return `unknown op: ${op.op}`;
}

/** Clamp numeric patches from sliders; reject out-of-range from AI unless clampNumeric is true. */
export function applyDesign(
  schema: ComponentSchema,
  current: DesignInstance,
  request: DesignRequest,
  opts: { clampNumeric?: boolean } = {},
): ApplyResult {
  if (current.componentId !== schema.componentId) {
    return { ok: false, errors: ["componentId does not match schema"] };
  }
  if (request.codePatch != null) {
    return { ok: false, errors: ["codePatch is not supported in this version"] };
  }

  const next = cloneInstance(current);
  const errors: string[] = [];
  const patch = request.valuePatch ?? {};
  const clamp = opts.clampNumeric === true;

  for (const key of Object.keys(patch)) {
    const def = controlById(schema, key);
    if (!def) {
      errors.push(`unknown control: ${key}`);
      continue;
    }
    const checked = validateValue(def, patch[key], clamp);
    if (!checked.ok) errors.push(checked.error);
    else next.values[key] = checked.value;
  }

  for (const op of request.structureOps ?? []) {
    const err = applyOp(schema, next, op);
    if (err) errors.push(err);
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, instance: next };
}

export function setControl(
  schema: ComponentSchema,
  current: DesignInstance,
  id: string,
  value: unknown,
): ApplyResult {
  return applyDesign(schema, current, { valuePatch: { [id]: value } }, { clampNumeric: true });
}
