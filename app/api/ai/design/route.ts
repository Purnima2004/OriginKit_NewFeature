import { NextResponse } from "next/server";
import { applyDesign } from "@/lib/design/applyDesign";
import {
  readBlackholeSource,
  restoreBlackholeStock,
  stripCodeFence,
  writeBlackholeTsx,
} from "@/lib/design/blackholeSource";
import { getSchema } from "@/lib/design/catalog";
import { mapPromptToDesign } from "@/lib/design/mapPrompt";
import type { ComponentSchema, DesignInstance, DesignRequest } from "@/lib/design/types";

type Body = {
  componentId: string;
  variant: string;
  prompt: string;
  instance: DesignInstance;
  history?: { role: string; content: string }[];
};

function parseJsonObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function geminiText(system: string, user: string, jsonMode: boolean, timeoutMs: number) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: jsonMode
          ? { temperature: 0.2, responseMimeType: "application/json" }
          : { temperature: 0.3 },
      }),
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}

async function tryStructured(
  schema: ComponentSchema,
  instance: DesignInstance,
  prompt: string,
  history: { role: string; content: string }[] = [],
) {
  const prior = history
    .filter((h) => h.role === "user" || h.role === "bot")
    .slice(-8, -1)
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");
  const text = await geminiText(
    "You are a constrained Originkit design editor. Reply with JSON only: { valuePatch, structureOps, rationale, codePatch: null } or { refuse: true, needsCode: true, message }. Use only control ids and part ids from the schema. If the user wants a visual change the schema cannot express, return { refuse: true, needsCode: true, message }. Never invent unknown control ids.",
    JSON.stringify({
      prior,
      prompt,
      schema: { name: schema.name, controls: schema.controls, parts: schema.parts },
      instance,
    }),
    true,
    15000,
  );
  if (!text) return null;
  return parseJsonObject(text) as (DesignRequest & { refuse?: boolean; needsCode?: boolean; message?: string }) | null;
}

async function tryCodeEdit(prompt: string) {
  const source = readBlackholeSource();
  const text = await geminiText(
    `You edit one Originkit React component file. Return the COMPLETE updated TSX only — no markdown, no explanation.
Keep: "use client", export default function BlackHole, the Props type, and canvas rendering.
You MAY change physics, colors, particle behavior, rotation direction, extra rings, glow, counts, and similar visuals so the user request is visible.
Do not add network calls, eval, Node fs, process.env, or other files.
Do not remove the default export.`,
    `User request:\n${prompt}\n\nCurrent file:\n${source}`,
    false,
    55000,
  );
  if (!text) return { ok: false as const, error: "Gemini returned no code" };
  const next = stripCodeFence(text);
  return writeBlackholeTsx(next);
}

function structuredRequest(
  schema: ComponentSchema,
  llm: DesignRequest & { refuse?: boolean; needsCode?: boolean; message?: string },
  prompt: string,
  instance: DesignInstance,
): { request: DesignRequest | null; needsCode: boolean; refuse: string | null } {
  if (llm.refuse) {
    const mapped = mapPromptToDesign(schema, instance, prompt);
    if (mapped.kind === "design") return { request: mapped.request, needsCode: false, refuse: null };
    return { request: null, needsCode: llm.needsCode === true, refuse: mapped.message };
  }
  const ids = new Set(schema.controls.map((c) => c.id));
  const valuePatch = Object.fromEntries(Object.entries(llm.valuePatch ?? {}).filter(([k]) => ids.has(k)));
  const partIds = new Set(schema.parts.map((p) => p.id));
  const structureOps = (llm.structureOps ?? []).filter((op) => partIds.has(op.partId));
  if (Object.keys(valuePatch).length || structureOps.length) {
    return {
      request: { valuePatch, structureOps, codePatch: null, rationale: llm.rationale },
      needsCode: false,
      refuse: null,
    };
  }
  return { request: null, needsCode: true, refuse: null };
}

export async function POST(req: Request) {
  const body = (await req.json()) as Body;
  const schema = getSchema(body.componentId);
  if (!schema || schema.variant !== body.variant) {
    return NextResponse.json({ ok: false, errors: ["unknown component or variant"] }, { status: 400 });
  }
  if (!body.prompt?.trim()) {
    return NextResponse.json({ ok: false, errors: ["prompt required"] }, { status: 400 });
  }

  let request: DesignRequest | null = null;
  let needsCode = false;

  const mapped = mapPromptToDesign(schema, body.instance, body.prompt);
  if (mapped.kind === "design") request = mapped.request;

  if (!request) {
    try {
      const llm = await tryStructured(schema, body.instance, body.prompt, body.history);
      if (llm) {
        const got = structuredRequest(schema, llm, body.prompt, body.instance);
        request = got.request;
        needsCode = got.needsCode;
      } else {
        needsCode = true;
      }
    } catch {
      needsCode = true;
    }
  }

  if (request) {
    const applied = applyDesign(schema, body.instance, request);
    if (applied.ok) {
      return NextResponse.json({
        ok: true,
        valuePatch: request.valuePatch ?? {},
        structureOps: request.structureOps ?? [],
        rationale: request.rationale ?? "",
        instance: applied.instance,
        codeChanged: false,
      });
    }
    needsCode = true;
  }

  if (needsCode || mapped.kind === "refuse") {
    if (body.componentId !== "blackhole") {
      return NextResponse.json({
        ok: false,
        refused: true,
        message: mapped.kind === "refuse" ? mapped.message : "Code edits are only enabled for Black Hole.",
      });
    }
    const edited = await tryCodeEdit(body.prompt);
    if (!edited.ok) {
      return NextResponse.json({
        ok: false,
        refused: true,
        message: edited.error,
      });
    }
    return NextResponse.json({
      ok: true,
      codeChanged: true,
      instance: body.instance,
      rationale: "Updated blackhole.tsx for that request. Refresh if the preview does not hot-reload.",
    });
  }

  return NextResponse.json({
    ok: false,
    refused: true,
    message: "Could not apply that as values, parts, or a Black Hole code edit.",
  });
}
