export type ControlType =
  | "number"
  | "percent"
  | "color"
  | "colorList"
  | "enum"
  | "boolean"
  | "rangeTriple";

export type ControlGroup =
  | "Scene"
  | "Camera"
  | "Shape"
  | "Motion"
  | "Elements"
  | "Interaction";

export type ControlDef = {
  id: string;
  label: string;
  group: ControlGroup;
  type: ControlType;
  default: unknown;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
};

export type PartOp = "add" | "remove" | "duplicate";

export type PartDef = {
  id: string;
  label: string;
  operations: PartOp[];
  minCount: number;
  maxCount: number;
  perInstanceControls: string[];
};

export type ComponentSchema = {
  componentId: string;
  variant: string;
  name: string;
  description: string;
  controls: ControlDef[];
  parts: PartDef[];
};

export type PartInstance = {
  instanceId: string;
  partId: string;
  scalePct?: number;
  offset?: [number, number, number];
};

export type DesignInstance = {
  componentId: string;
  variant: string;
  values: Record<string, unknown>;
  parts: PartInstance[];
};

export type StructureOp = {
  op: PartOp;
  partId: string;
  instanceId?: string;
};

export type DesignRequest = {
  valuePatch?: Record<string, unknown>;
  structureOps?: StructureOp[];
  rationale?: string;
  codePatch?: null;
};

export type ApplyOk = { ok: true; instance: DesignInstance };
export type ApplyErr = { ok: false; errors: string[] };
export type ApplyResult = ApplyOk | ApplyErr;
