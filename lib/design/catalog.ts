import { blackholeSchema } from "./blackhole";
import { shinyDropletSchema } from "./shiny-droplet";
import type { ComponentSchema, DesignInstance } from "./types";

export const catalog: ComponentSchema[] = [blackholeSchema, shinyDropletSchema];

export function getSchema(componentId: string): ComponentSchema | undefined {
  return catalog.find((s) => s.componentId === componentId);
}

export function defaultInstance(schema: ComponentSchema): DesignInstance {
  const values: Record<string, unknown> = {};
  for (const c of schema.controls) values[c.id] = structuredClone(c.default);
  const parts = schema.parts
    .filter((p) => p.minCount > 0)
    .flatMap((p) =>
      Array.from({ length: p.minCount }, (_, i) => ({
        instanceId: `${p.id}-${i + 1}`,
        partId: p.id,
        offset: [0, 0, 0] as [number, number, number],
      })),
    );
  return { componentId: schema.componentId, variant: schema.variant, values, parts };
}
