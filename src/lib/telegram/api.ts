export interface TelegramInlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export interface TelegramInlineKeyboardMarkup {
  inline_keyboard: TelegramInlineButton[][];
}

export interface TelegramUser {
  id: number;
  username?: string;
  first_name?: string;
}

export interface TelegramMessage {
  message_id: number;
  chat: { id: number };
  from?: TelegramUser;
  text?: string;
  voice?: { file_id: string; duration: number };
}

export interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN не задан.");
  }
  return token;
}

async function tgRequest<T>(
  method: string,
  payload?: Record<string, unknown>
): Promise<T> {
  const token = getBotToken();
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  });

  const data = (await res.json()) as {
    ok: boolean;
    result?: T;
    description?: string;
  };
  if (!data.ok) {
    throw new Error(`Telegram ${method} error: ${data.description ?? res.status}`);
  }
  return data.result as T;
}

export async function tgSendMessage(
  chatId: number | string,
  text: string,
  replyMarkup?: TelegramInlineKeyboardMarkup
) {
  const safeText = text.length > 4000 ? `${text.slice(0, 3990)}…` : text;
  return tgRequest<TelegramMessage>("sendMessage", {
    chat_id: chatId,
    text: safeText,
    reply_markup: replyMarkup,
  });
}

export async function tgAnswerCallbackQuery(
  callbackQueryId: string,
  text?: string
) {
  return tgRequest<boolean>("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text,
  }).catch(() => false);
}

export async function tgSetWebhook(url: string, secretToken?: string) {
  return tgRequest<boolean>("setWebhook", {
    url,
    secret_token: secretToken || undefined,
    allowed_updates: ["message", "callback_query"],
  });
}

export async function tgDeleteWebhook() {
  return tgRequest<boolean>("deleteWebhook", { drop_pending_updates: false });
}

export async function tgGetWebhookInfo() {
  return tgRequest<Record<string, unknown>>("getWebhookInfo");
}

export async function tgGetUpdates(offset: number, timeout = 25) {
  return tgRequest<TelegramUpdate[]>("getUpdates", {
    offset,
    timeout,
    allowed_updates: ["message", "callback_query"],
  });
}

export async function tgDownloadVoiceFile(fileId: string): Promise<Blob> {
  const token = getBotToken();
  const fileInfo = await tgRequest<{ file_path: string }>("getFile", {
    file_id: fileId,
  });
  const fileRes = await fetch(
    `https://api.telegram.org/file/bot${token}/${fileInfo.file_path}`
  );
  if (!fileRes.ok) {
    throw new Error("Не удалось скачать голосовое сообщение из Telegram.");
  }
  const buf = await fileRes.arrayBuffer();
  return new Blob([buf], { type: "audio/ogg" });
}
