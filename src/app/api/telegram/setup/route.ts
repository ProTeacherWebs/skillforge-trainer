import { NextResponse } from "next/server";
import { tgGetWebhookInfo, tgSetWebhook } from "@/lib/telegram/api";

export async function POST(req: Request) {
  try {
    if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
      return NextResponse.json(
        {
          message:
            "TELEGRAM_BOT_TOKEN не задан. Добавьте токен бота от @BotFather в .env.local или настройки Vercel.",
        },
        { status: 503 }
      );
    }

    const reqOrigin = new URL(req.url).origin;
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || reqOrigin).replace(
      /\/$/,
      ""
    );
    const webhookUrl = `${baseUrl}/api/telegram/webhook`;
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

    await tgSetWebhook(webhookUrl, secret);
    const info = await tgGetWebhookInfo();

    return NextResponse.json({
      ok: true,
      webhookUrl,
      message: `Webhook зарегистрирован на ${webhookUrl}`,
      info,
    });
  } catch (err) {
    console.error("Telegram setup error:", err);
    return NextResponse.json(
      {
        message:
          err instanceof Error
            ? err.message
            : "Не удалось зарегистрировать webhook.",
      },
      { status: 500 }
    );
  }
}
