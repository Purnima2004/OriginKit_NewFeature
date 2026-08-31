import type { ComponentSchema, DesignInstance } from "./types";

export type ExportPayload = {
  componentId: string;
  variant: string;
  instance: DesignInstance;
  cli: string;
  tweaks: DesignInstance;
};

function toB64(s: string): string {
  if (typeof Buffer !== "undefined") return Buffer.from(s, "utf8").toString("base64");
  return btoa(s);
}

export function exportInstance(schema: ComponentSchema, instance: DesignInstance): ExportPayload {
  const encoded = toB64(JSON.stringify(instance));
  return {
    componentId: schema.componentId,
    variant: schema.variant,
    instance,
    tweaks: instance,
    cli: `npx originkit@latest add ${schema.componentId} --instance ${encoded}`,
  };
}
