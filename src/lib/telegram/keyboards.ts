import {
  CLIENT_PERSONAS,
  SALES_FORMATS,
  SALES_METHODOLOGIES,
} from "@/data/methodologies";
import { INTERVIEW_DOMAINS, INTERVIEW_FORMATS } from "@/data/interview-domains";
import type { TelegramInlineKeyboardMarkup } from "@/lib/telegram/api";

export function mainMenuKeyboard(): TelegramInlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        { text: "🎯 Продажи и маркетинг", callback_data: "m:sales" },
        { text: "💼 Собеседование", callback_data: "m:interview" },
      ],
      [
        { text: "✏️ Своя тема", callback_data: "m:custom" },
        { text: "📊 Моя статистика", callback_data: "m:stats" },
      ],
      [{ text: "🔗 Привязать веб-кабинет", callback_data: "m:link" }],
    ],
  };
}

export function salesMethodologiesKeyboard(
  page = 0
): TelegramInlineKeyboardMarkup {
  const pageSize = 6;
  const slice = SALES_METHODOLOGIES.slice(page * pageSize, (page + 1) * pageSize);
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < slice.length; i += 2) {
    const pair = slice.slice(i, i + 2).map((m) => ({
      text: `${m.code}`,
      callback_data: `s:meth:${m.code}`,
    }));
    rows.push(pair);
  }
  const navRow: { text: string; callback_data: string }[] = [];
  if (page > 0) {
    navRow.push({ text: "◀️ Назад", callback_data: `s:page:${page - 1}` });
  }
  if ((page + 1) * pageSize < SALES_METHODOLOGIES.length) {
    navRow.push({ text: "Ещё методики ▶️", callback_data: `s:page:${page + 1}` });
  }
  if (navRow.length > 0) rows.push(navRow);
  rows.push([{ text: "🏠 Главное меню", callback_data: "m:menu" }]);

  return { inline_keyboard: rows };
}

export function salesFormatKeyboard(
  methodology: string
): TelegramInlineKeyboardMarkup {
  return {
    inline_keyboard: [
      ...SALES_FORMATS.map((f) => [
        { text: f.title, callback_data: `s:fmt:${methodology}:${f.id}` },
      ]),
      [{ text: "◀️ К методикам", callback_data: "m:sales" }],
    ],
  };
}

export function salesPersonaKeyboard(
  methodology: string,
  format: string
): TelegramInlineKeyboardMarkup {
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < CLIENT_PERSONAS.length; i += 2) {
    rows.push(
      CLIENT_PERSONAS.slice(i, i + 2).map((p) => ({
        text: p.title,
        callback_data: `s:go:${methodology}:${format}:${p.id}`,
      }))
    );
  }
  rows.push([{ text: "🏠 Главное меню", callback_data: "m:menu" }]);
  return { inline_keyboard: rows };
}

export function interviewDomainsKeyboard(): TelegramInlineKeyboardMarkup {
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < INTERVIEW_DOMAINS.length; i += 2) {
    rows.push(
      INTERVIEW_DOMAINS.slice(i, i + 2).map((d) => ({
        text: d.title,
        callback_data: `i:dom:${d.id}`,
      }))
    );
  }
  rows.push([{ text: "🏠 Главное меню", callback_data: "m:menu" }]);
  return { inline_keyboard: rows };
}

export function interviewFormatsKeyboard(
  domainId: string
): TelegramInlineKeyboardMarkup {
  return {
    inline_keyboard: [
      ...INTERVIEW_FORMATS.map((f) => [
        { text: f.title, callback_data: `i:go:${domainId}:${f.id}` },
      ]),
      [{ text: "◀️ К направлениям", callback_data: "m:interview" }],
    ],
  };
}

export function activeSessionKeyboard(
  mcqOptions?: string[]
): TelegramInlineKeyboardMarkup {
  const rows: { text: string; callback_data: string }[][] = [];
  if (mcqOptions && mcqOptions.length > 0) {
    rows.push(
      mcqOptions.map((_, idx) => ({
        text: `Вариант ${String.fromCharCode(65 + idx)}`,
        callback_data: `t:mcq:${idx}`,
      }))
    );
  }
  rows.push([
    { text: "💡 Подсказка", callback_data: "t:hint" },
    { text: "➡️ Следующий вопрос", callback_data: "t:next" },
  ]);
  rows.push([
    { text: "🎯 Выбрать навык", callback_data: "t:skill" },
    { text: "🏁 Завершить с итогами", callback_data: "t:finish" },
  ]);
  return { inline_keyboard: rows };
}

export function resumeInviteKeyboard(
  shortCode: string,
  skills: string[]
): TelegramInlineKeyboardMarkup {
  const rows = skills.slice(0, 6).map((skill, idx) => [
    {
      text: `🎯 Тренировать: ${skill.slice(0, 36)}`,
      callback_data: `rb:one:${shortCode}:${idx}`,
    },
  ]);
  rows.push([
    {
      text: "🚀 Тренировать все пробелы",
      callback_data: `rb:all:${shortCode}`,
    },
  ]);
  rows.push([{ text: "🏠 Главное меню", callback_data: "m:menu" }]);
  return { inline_keyboard: rows };
}
