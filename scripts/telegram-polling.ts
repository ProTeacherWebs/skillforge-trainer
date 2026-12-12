import { config } from "dotenv";
config({ path: ".env.local" });
config();

import {
  tgDeleteWebhook,
  tgGetUpdates,
} from "../src/lib/telegram/api";
import { handleTelegramUpdate } from "../src/lib/telegram/handler";

async function runPolling() {
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    console.error(
      "Ошибка: переменная TELEGRAM_BOT_TOKEN не задана в .env.local."
    );
    process.exit(1);
  }

  console.log("Отключаем webhook для локального polling...");
  await tgDeleteWebhook();
  console.log("SkillForge Telegram Bot запущен в режиме long-polling.");

  let offset = 0;
  while (true) {
    try {
      const updates = await tgGetUpdates(offset, 25);
      for (const update of updates) {
        offset = update.update_id + 1;
        await handleTelegramUpdate(update);
      }
    } catch (err) {
      console.error("Ошибка polling:", err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

void runPolling();
