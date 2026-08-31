import fs from "node:fs";
import path from "node:path";

export const BLACKHOLE_FILE = path.join(process.cwd(), "components", "originkit", "ui", "blackhole.tsx");
export const BLACKHOLE_STOCK = path.join(process.cwd(), ".originkit", "blackhole.stock.tsx");

const BANNED = [/eval\s*\(/, /new Function\s*\(/, /child_process/, /process\.env/, /fs\.(read|write)/];

export function readBlackholeSource(): string {
  return fs.readFileSync(BLACKHOLE_FILE, "utf8");
}

export function ensureStock(): void {
  if (fs.existsSync(BLACKHOLE_STOCK)) return;
  fs.mkdirSync(path.dirname(BLACKHOLE_STOCK), { recursive: true });
  fs.copyFileSync(BLACKHOLE_FILE, BLACKHOLE_STOCK);
}

export function restoreBlackholeStock(): void {
  ensureStock();
  fs.copyFileSync(BLACKHOLE_STOCK, BLACKHOLE_FILE);
}

export function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:tsx|ts|javascript|jsx)?\s*([\s\S]*?)```$/);
  if (fenced) return fenced[1].trim();
  return trimmed.replace(/^```(?:tsx|ts|jsx)?\s*/i, "").replace(/\s*```$/i, "");
}

export function validateBlackholeTsx(source: string): string | null {
  if (source.length < 200 || source.length > 200_000) return "generated file size looks wrong";
  if (!source.includes("export default")) return "file must keep export default";
  if (!/BlackHole/.test(source)) return "file must keep the BlackHole component";
  if (!/"use client"/.test(source) && !/'use client'/.test(source)) return 'file must keep "use client"';
  for (const re of BANNED) {
    if (re.test(source)) return "generated file contained a blocked API";
  }
  return null;
}

export function writeBlackholeTsx(source: string): { ok: true } | { ok: false; error: string } {
  const err = validateBlackholeTsx(source);
  if (err) return { ok: false, error: err };
  const resolved = path.resolve(BLACKHOLE_FILE);
  const expected = path.resolve(process.cwd(), "components", "originkit", "ui", "blackhole.tsx");
  if (resolved !== expected) return { ok: false, error: "refusing to write outside blackhole.tsx" };
  ensureStock();
  const previous = fs.readFileSync(BLACKHOLE_FILE, "utf8");
  fs.writeFileSync(BLACKHOLE_FILE, source, "utf8");
  const check = validateBlackholeTsx(fs.readFileSync(BLACKHOLE_FILE, "utf8"));
  if (check) {
    fs.writeFileSync(BLACKHOLE_FILE, previous, "utf8");
    return { ok: false, error: check };
  }
  return { ok: true };
}
