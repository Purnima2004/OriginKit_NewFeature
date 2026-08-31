import { applyDesign, setControl } from "./applyDesign";
import { blackholeSchema } from "./blackhole";
import { defaultInstance as catalogDefault } from "./catalog";
import { exportInstance } from "./exportInstance";
import { mapPromptToDesign } from "./mapPrompt";
import { defaultInstance, shinyDropletSchema } from "./shiny-droplet";

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

const schema = shinyDropletSchema;
let inst = defaultInstance();

const faster = mapPromptToDesign(schema, inst, "Make it faster.");
assert(faster.kind === "design", "faster maps");
if (faster.kind !== "design") throw new Error("faster maps");
let r = applyDesign(schema, inst, faster.request);
assert(r.ok && (r.instance.values.speed as number) > 100, "speed increases");
inst = r.ok ? r.instance : inst;

inst = defaultInstance();
const abs = mapPromptToDesign(schema, inst, "Set speed to 150.");
r = applyDesign(schema, inst, abs.kind === "design" ? abs.request : {});
assert(r.ok && r.instance.values.speed === 150, "speed = 150");

inst = defaultInstance();
const lump = mapPromptToDesign(schema, inst, "Make it slightly lumpier.");
r = applyDesign(schema, inst, lump.kind === "design" ? lump.request : {});
assert(r.ok && (r.instance.values.lumpinessPct as number) > 25, "lumpiness up");

inst = defaultInstance();
const add = mapPromptToDesign(schema, inst, "Add another droplet.");
r = applyDesign(schema, inst, add.kind === "design" ? add.request : {});
assert(r.ok && r.instance.parts.filter((p) => p.partId === "droplet").length === 2, "two droplets");
assert(
  r.ok && new Set(r.instance.parts.map((p) => p.instanceId)).size === r.instance.parts.length,
  "unique ids",
);

inst = defaultInstance();
const rm = mapPromptToDesign(schema, inst, "Remove the spark.");
r = applyDesign(schema, inst, rm.kind === "design" ? rm.request : {});
assert(r.ok && r.instance.parts.every((p) => p.partId !== "spark"), "spark removed");

inst = defaultInstance();
const dup = mapPromptToDesign(schema, inst, "Duplicate the droplet.");
r = applyDesign(schema, inst, dup.kind === "design" ? dup.request : {});
assert(r.ok && r.instance.parts.filter((p) => p.partId === "droplet").length === 2, "duplicated");

const unknownVal = applyDesign(schema, defaultInstance(), { valuePatch: { unknownProperty: true } });
assert(!unknownVal.ok, "unknown value rejected");

const unknownPart = applyDesign(schema, defaultInstance(), {
  structureOps: [{ op: "duplicate", partId: "alien" }],
});
assert(!unknownPart.ok, "unknown part rejected");

const refuse = mapPromptToDesign(schema, defaultInstance(), "Create a new particle system around the droplet.");
assert(refuse.kind === "refuse", "unsupported refused");

const afterAi = applyDesign(schema, defaultInstance(), {
  structureOps: [
    { op: "duplicate", partId: "droplet" },
    { op: "remove", partId: "spark" },
  ],
});
assert(afterAi.ok && afterAi.instance.parts.filter((p) => p.partId === "droplet").length === 2, "ai graph");
const reset = defaultInstance();
assert(reset.parts.filter((p) => p.partId === "droplet").length === 1, "reset droplets");
assert(reset.parts.some((p) => p.partId === "spark"), "reset spark");

const exported = exportInstance(schema, afterAi.ok ? afterAi.instance : defaultInstance());
assert(exported.instance.parts.filter((p) => p.partId === "droplet").length === 2, "export matches");
assert(exported.cli.includes("shiny-droplet"), "cli mentions component");

const over = applyDesign(schema, defaultInstance(), { valuePatch: { speed: 5000 } });
assert(!over.ok, "out of range rejected from AI");
const slider = setControl(schema, defaultInstance(), "speed", 5000);
assert(slider.ok && slider.instance.values.speed === 200, "slider clamps");

const partial = applyDesign(schema, defaultInstance(), {
  valuePatch: { speed: 140 },
  structureOps: [{ op: "duplicate", partId: "alien" }],
});
assert(!partial.ok, "atomic reject");
assert((defaultInstance().values.speed as number) === 100, "baseline unchanged");

const bh = blackholeSchema;
const bh0 = catalogDefault(bh);
const bhFast = mapPromptToDesign(bh, bh0, "Make it faster.");
assert(bhFast.kind === "design", "blackhole faster maps");
const bhR = applyDesign(bh, bh0, bhFast.kind === "design" ? bhFast.request : {});
assert(bhR.ok && (bhR.instance.values.orbitSpeed as number) > 4, "orbitSpeed increases");
const bhAdd = mapPromptToDesign(bh, bh0, "Add another black hole.");
const bhR2 = applyDesign(bh, bh0, bhAdd.kind === "design" ? bhAdd.request : {});
assert(bhR2.ok && bhR2.instance.parts.filter((p) => p.partId === "blackhole").length === 2, "two black holes");
const cw = mapPromptToDesign(bh, bh0, "Make it rotate clockwise.");
assert(cw.kind === "design", "clockwise maps");
const cwR = applyDesign(bh, bh0, cw.kind === "design" ? cw.request : {});
assert(cwR.ok && cwR.instance.values.orbitDirection === "clockwise", "clockwise set");
const ccw = mapPromptToDesign(bh, bh0, "Rotate counterclockwise.");
const ccwR = applyDesign(bh, bh0, ccw.kind === "design" ? ccw.request : {});
assert(ccwR.ok && ccwR.instance.values.orbitDirection === "counterclockwise", "ccw set");
const pal = mapPromptToDesign(bh, bh0, "add colors");
assert(pal.kind === "design", "add colors maps");
const palR = applyDesign(bh, bh0, pal.kind === "design" ? pal.request : {});
assert(palR.ok && (palR.instance.values.colors as string[]).length > 1, "palette applied");

console.log("design checks passed");
