import type { ComponentSchema, DesignInstance } from "./types";

export const BLACKHOLE_ID = "blackhole";
export const BLACKHOLE_VARIANT = "variant-1";

/** Control schema mapped from official Originkit BlackHole props (components/originkit/ui/blackhole.tsx). */
export const blackholeSchema: ComponentSchema = {
  componentId: BLACKHOLE_ID,
  variant: BLACKHOLE_VARIANT,
  name: "Black Hole",
  description:
    "A physically convincing 3D black hole — orbiting particles, simulated gravity inflow, and a glowing event horizon rendered entirely in canvas.",
  controls: [
    { id: "showCenter", label: "Center", group: "Shape", type: "boolean", default: true },
    {
      id: "voidRadius",
      label: "Center radius",
      group: "Shape",
      type: "number",
      min: 8,
      max: 120,
      step: 1,
      default: 40,
    },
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
      default: ["#ffffff"],
    },
    {
      id: "outerRadius",
      label: "Orbit Radius (%)",
      group: "Shape",
      type: "percent",
      min: 0,
      max: 100,
      step: 1,
      default: 70,
    },
    {
      id: "particleCount",
      label: "Particle Count",
      group: "Elements",
      type: "number",
      min: 50,
      max: 4000,
      step: 1,
      default: 1000,
    },
    {
      id: "particleSize",
      label: "Particle Size",
      group: "Elements",
      type: "number",
      min: 1,
      max: 50,
      step: 1,
      default: 4,
    },
    {
      id: "orbitSpeed",
      label: "Speed",
      group: "Motion",
      type: "number",
      min: 0,
      max: 20,
      step: 1,
      default: 4,
    },
    {
      id: "orbitDirection",
      label: "Direction",
      group: "Motion",
      type: "enum",
      options: ["clockwise", "counterclockwise"],
      default: "clockwise",
    },
    {
      id: "trail",
      label: "Trail",
      group: "Motion",
      type: "number",
      min: 0,
      max: 50,
      step: 1,
      default: 50,
    },
    {
      id: "tilt",
      label: "Tilt",
      group: "Camera",
      type: "number",
      min: 0,
      max: 80,
      step: 1,
      default: 20,
    },
    {
      id: "pullSpeed",
      label: "Pull",
      group: "Motion",
      type: "number",
      min: 0,
      max: 20,
      step: 1,
      default: 0,
    },
  ],
  parts: [
    {
      id: "blackhole",
      label: "Black Hole",
      operations: ["add", "duplicate", "remove"],
      minCount: 1,
      maxCount: 3,
      perInstanceControls: ["offset"],
    },
  ],
};

export function blackholeProps(instance: DesignInstance) {
  const v = instance.values;
  return {
    showCenter: Boolean(v.showCenter),
    centre: {
      voidRadius: Number(v.voidRadius ?? 40),
      voidX: 50,
      voidY: 50,
    },
    colors: (v.colors as string[]) ?? ["#ffffff"],
    outerRadius: Number(v.outerRadius ?? 70),
    particleCount: Number(v.particleCount ?? 1000),
    particleSize: Number(v.particleSize ?? 4),
    orbitSpeed:
      Number(v.orbitSpeed ?? 4) * (v.orbitDirection === "counterclockwise" ? -1 : 1),
    trail: Number(v.trail ?? 50),
    tilt: Number(v.tilt ?? 20),
    tiltSideway: 160,
    pullSpeed: Number(v.pullSpeed ?? 0),
    style: { background: String(v.background ?? "#000000") },
  };
}
