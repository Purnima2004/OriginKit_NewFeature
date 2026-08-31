"use client";

import { useRef, useState } from "react";

type Msg = { role: "user" | "bot"; text: string };

export function DesignChat({
  onPrompt,
}: {
  onPrompt: (prompt: string, history: Msg[], signal: AbortSignal) => Promise<string>;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "bot",
      text: "Tune sliders in chat, or ask for visuals that are not in the panel — I can edit the Black Hole TSX. Reset restores the original Originkit file.",
    },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const prompt = text.trim();
    if (!prompt) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const timer = window.setTimeout(() => ac.abort(), 70000);
    setText("");
    const nextHistory = [...msgs, { role: "user" as const, text: prompt }];
    setMsgs(nextHistory);
    setBusy(true);
    try {
      const reply = await onPrompt(prompt, nextHistory.slice(-10), ac.signal);
      setMsgs((m) => [...m, { role: "bot", text: reply }]);
    } catch (err) {
      const message = err instanceof Error && err.name !== "AbortError" ? err.message : "Still here — try the next change.";
      setMsgs((m) => [...m, { role: "bot", text: message }]);
    } finally {
      window.clearTimeout(timer);
      if (abortRef.current === ac) abortRef.current = null;
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      <h2>AI design bot</h2>
      <div className="msgs">
        {msgs.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <input
          className="textish"
          placeholder="Keep going — e.g. faster, more particles, another black hole"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={busy}>
          {busy ? "…" : "Apply"}
        </button>
      </form>
    </div>
  );
}
