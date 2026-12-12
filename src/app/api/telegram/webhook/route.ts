import { NextResponse } from "next/server";
import type { TelegramUpdate } from "@/lib/telegram/api";
import { handleTelegramUpdate } from "@/lib/telegram/handler";

export async function POST(req: Request) {
  try {
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
    if (secret) {
      const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
      if (headerSecret !== secret) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
      }
    }

    const update = (await req.json().catch(() => null)) as TelegramUpdate | null;
    if (!update || typeof update.update_id !== "number") {
      return NextResponse.json({ ok: true });
    }

    await handleTelegramUpdate(update);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram webhook error:", err);
    return NextResponse.json({ ok: true });
  }
}
