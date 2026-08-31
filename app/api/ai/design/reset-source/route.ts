import { NextResponse } from "next/server";
import { restoreBlackholeStock } from "@/lib/design/blackholeSource";

export async function POST() {
  try {
    restoreBlackholeStock();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "restore failed" },
      { status: 500 },
    );
  }
}
