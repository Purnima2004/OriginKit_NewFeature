import type { ComponentSchema, DesignInstance } from "./types";

export const SHINY_DROPLET_ID = "shiny-droplet";
export const SHINY_DROPLET_VARIANT = "variant-1";

export const shinyDropletSchema: ComponentSchema = {
  componentId: SHINY_DROPLET_ID,
  variant: SHINY_DROPLET_VARIANT,
  name: "Shiny Droplet",
  description: "Iridescent amorphous droplet with optional spark and glow.",
  controls: [
    {
      id: "background",
      label: "Background",
      group: "Scene",
      type: "color",
      default: "#000000",
    },
    {
      id: "colors",
      label: "Colors",
      group: "Scene",
      type: "colorList",
      default: ["#7cf0ff", "#c084fc"],
    },
    {
      id: "speed",
      label: "Speed",
      group: "Motion",
      type: "number",
      min: 0,
      max: 200,
      step: 1,
      default: 100,
    },
    {
      id: "direction",
      label: "Direction",
      group: "Motion",
      type: "enum",
      options: ["clockwise", "counterclockwise"],
      default: "clockwise",
    },
    {
      id: "scalePct",
      label: "Scale (%)",
      group: "Shape",
      type: "percent",
      min: 5,
      max: 80,
      step: 1,
      default: 20,
    },
    {
      id: "lumpinessPct",
      label: "Lumpiness (%)",
      group: "Shape",
      type: "percent",
      min: 0,
      max: 100,
      step: 1,
      default: 25,
    },
    {
      id: "iridescence",
      label: "Iridescence",
      group: "Shape",
      type: "rangeTriple",
      default: [100, 20, 100],
    },
    {
      id: "transition",
      label: "Transition",
      group: "Motion",
      type: "enum",
      options: ["ease-out", "ease-in", "linear", "ease-in-out"],
      default: "ease-out",
    },
    {
      id: "helperMode",
      label: "Helper Mode",
      group: "Interaction",
      type: "boolean",
      default: false,
    },
  ],
  parts: [
    {
      id: "droplet",
      label: "Droplet",
      operations: ["add", "duplicate", "remove"],
      minCount: 1,
      maxCount: 5,
      perInstanceControls: ["scalePct", "offset"],
    },
    {
      id: "spark",
      label: "Spark",
      operations: ["add", "remove", "duplicate"],
      minCount: 0,
      maxCount: 3,
      perInstanceControls: ["offset"],
    },
    {
      id: "glow",
      label: "Glow",
      operations: ["add", "remove", "duplicate"],
      minCount: 0,
      maxCount: 2,
      perInstanceControls: ["offset"],
    },
  ],
};

export function defaultInstance(schema: ComponentSchema = shinyDropletSchema): DesignInstance {
  const values: Record<string, unknown> = {};
  for (const c of schema.controls) values[c.id] = structuredClone(c.default);
  return {
    componentId: schema.componentId,
    variant: schema.variant,
    values,
    parts: [
      { instanceId: "droplet-1", partId: "droplet", scalePct: 20, offset: [0, 0, 0] },
      { instanceId: "spark-1", partId: "spark", offset: [0.22, 0.18, 0] },
    ],
  };
}
