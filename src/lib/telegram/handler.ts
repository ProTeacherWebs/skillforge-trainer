import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  resumeInvites,
  telegramStates,
  trainingMessages,
  trainingSessions,
  users,
} from "@/db/schema";
import { INTERVIEW_DOMAINS } from "@/data/interview-domains";
import { SALES_METHODOLOGIES } from "@/data/methodologies";
import { AiConfigError } from "@/lib/ai/client";
import {
  finishTrainingSession,
  generateSessionHint,
  processUserResponse,
  startTrainingSession,
} from "@/lib/training-engine";
import {
  tgAnswerCallbackQuery,
  tgDownloadVoiceFile,
  tgSendMessage,
  type TelegramUpdate,
  type TelegramUser,
} from "@/lib/telegram/api";
import {
  activeSessionKeyboard,
  interviewDomainsKeyboard,
  interviewFormatsKeyboard,
  mainMenuKeyboard,
  resumeInviteKeyboard,
  salesFormatKeyboard,
  salesMethodologiesKeyboard,
  salesPersonaKeyboard,
} from "@/lib/telegram/keyboards";

async function ensureTelegramUser(tgUser: TelegramUser) {
  const db = getDb();
  const telegramId = String(tgUser.id);

  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.telegramId, telegramId))
    .limit(1);

  if (!user) {
    const displayName =
      tgUser.first_name || tgUser.username || `Telegram #${telegramId.slice(-4)}`;
    [user] = await db
      .insert(users)
      .values({
        name: displayName,
        isGuest: true,
        telegramId,
        telegramUsername: tgUser.username ?? null,
      })
      .returning();
  }

  let [state] = await db
    .select()
    .from(telegramStates)
    .where(eq(telegramStates.telegramId, telegramId))
    .limit(1);

  if (!state) {
    [state] = await db
      .insert(telegramStates)
      .values({
        telegramId,
        userId: user.id,
      })
      .returning();
  } else if (state.userId !== user.id) {
    [state] = await db
      .update(telegramStates)
      .set({ userId: user.id, updatedAt: new Date() })
      .where(eq(telegramStates.telegramId, telegramId))
      .returning();
  }

  return { user, state };
}

async function setTgState(
  telegramId: string,
  patch: Partial<{
    userId: string | null;
    activeSessionId: string | null;
    pendingAction: string | null;
  }>
) {
  const db = getDb();
  await db
    .update(telegramStates)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(telegramStates.telegramId, telegramId));
}

function formatQuestionMessage(
  content: string,
  options?: string[]
): string {
  if (!options || options.length === 0) return content;
  const formattedOpts = options
    .map((opt, i) => `${String.fromCharCode(65 + i)}) ${opt}`)
    .join("\n");
  return `${content}\n\n${formattedOpts}`;
}

async function transcribeTelegramVoice(fileId: string): Promise<string> {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) {
    throw new Error(
      "Для голосовых сообщений в Telegram нужен GROQ_API_KEY в переменных окружения. Отправьте ответ текстом."
    );
  }
  const blob = await tgDownloadVoiceFile(fileId);
  const fd = new FormData();
  fd.append("file", blob, "voice.ogg");
  fd.append("model", "whisper-large-v3-turbo");
  fd.append("language", "ru");

  const res = await fetch(
    "https://api.groq.com/openai/v1/audio/transcriptions",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey}` },
      body: fd,
    }
  );
  if (!res.ok) {
    throw new Error("Не удалось распознать голосовое сообщение.");
  }
  const json = (await res.json()) as { text?: string };
  return json.text?.trim() || "";
}

async function linkWebAccountByCode(
  telegramId: string,
  username: string | undefined,
  code: string
): Promise<string> {
  const db = getDb();
  const normalized = code.trim().toUpperCase();
  const [webUser] = await db
    .select()
    .from(users)
    .where(eq(users.linkCode, normalized))
    .limit(1);

  if (
    !webUser ||
    !webUser.linkCodeExpiresAt ||
    webUser.linkCodeExpiresAt.getTime() < Date.now()
  ) {
    return "Код привязки не найден или истёк. Сгенерируйте новый код в разделе «Личный кабинет» на сайте.";
  }

  // Clear telegramId from any old guest telegram user before attaching to webUser
  await db
    .update(users)
    .set({ telegramId: null, telegramUsername: null })
    .where(eq(users.telegramId, telegramId));

  await db
    .update(users)
    .set({
      telegramId,
      telegramUsername: username ?? null,
      linkCode: null,
      linkCodeExpiresAt: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, webUser.id));

  await setTgState(telegramId, { userId: webUser.id, pendingAction: null });
  return `Веб-кабинет «${webUser.name}» успешно привязан! Теперь вся статистика и история синхронизируются.`;
}

async function openResumeBridgeCard(
  chatId: number,
  shortCode: string
) {
  const db = getDb();
  const [invite] = await db
    .select()
    .from(resumeInvites)
    .where(eq(resumeInvites.shortCode, shortCode))
    .limit(1);

  if (!invite) {
    await tgSendMessage(
      chatId,
      "Приглашение по вакансии не найдено или устарело. Выберите направление ниже:",
      mainMenuKeyboard()
    );
    return;
  }

  const skills = invite.missingSkillsJson ?? [];
  const text = [
    `📄 Подготовка по вакансии: ${invite.jobTitle}`,
    `📊 Совпадение резюме: ${invite.matchPercent}%`,
    skills.length > 0
      ? `🧩 Пробелы: ${skills.join(", ")}`
      : "",
    "\nВыберите конкретный навык или запустите тренировку по всем пробелам:",
  ]
    .filter(Boolean)
    .join("\n");

  await tgSendMessage(chatId, text, resumeInviteKeyboard(shortCode, skills));
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const db = getDb();

  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat.id ?? cq.from.id;
    const data = cq.data ?? "";
    await tgAnswerCallbackQuery(cq.id);

    const { user, state } = await ensureTelegramUser(cq.from);
    const telegramId = String(cq.from.id);

    try {
      if (data === "m:menu") {
        await setTgState(telegramId, { pendingAction: null });
        await tgSendMessage(
          chatId,
          "Главное меню SkillForge AI. Выберите режим тренировки кнопкой:",
          mainMenuKeyboard()
        );
        return;
      }

      if (data === "m:sales" || data === "t:skill") {
        await setTgState(telegramId, { pendingAction: null });
        await tgSendMessage(
          chatId,
          "🎯 Выберите методику продаж и маркетинга:",
          salesMethodologiesKeyboard(0)
        );
        return;
      }

      if (data.startsWith("s:page:")) {
        const page = Number(data.split(":")[2] ?? 0);
        await tgSendMessage(
          chatId,
          "🎯 Методики продаж (продолжение):",
          salesMethodologiesKeyboard(page)
        );
        return;
      }

      if (data.startsWith("s:meth:")) {
        const code = data.split(":")[2];
        const info = SALES_METHODOLOGIES.find((m) => m.code === code);
        await tgSendMessage(
          chatId,
          `Методика ${code}${info ? ` — ${info.shortDesc}` : ""}\n\nВыберите формат тренировки:`,
          salesFormatKeyboard(code)
        );
        return;
      }

      if (data.startsWith("s:fmt:")) {
        const [, , code, fmt] = data.split(":");
        await tgSendMessage(
          chatId,
          "Выберите характер клиента:",
          salesPersonaKeyboard(code, fmt)
        );
        return;
      }

      if (data.startsWith("s:go:")) {
        const [, , code, fmt, persona] = data.split(":");
        const started = await startTrainingSession({
          userId: user.id,
          source: "telegram",
          direction: "sales",
          methodology: code,
          format: fmt,
          clientPersona: persona,
          businessSphere: "B2B-услуги",
          isAdaptive: true,
        });
        await setTgState(telegramId, {
          activeSessionId: started.session.id,
          pendingAction: null,
        });
        const firstMsg = started.messages[0];
        await tgSendMessage(
          chatId,
          `🚀 Тренировка ${code} началась!\n\n${firstMsg?.content ?? ""}`,
          activeSessionKeyboard(firstMsg?.questionPayload?.options)
        );
        return;
      }

      if (data === "m:interview") {
        await setTgState(telegramId, { pendingAction: null });
        await tgSendMessage(
          chatId,
          "💼 Выберите профессиональное направление:",
          interviewDomainsKeyboard()
        );
        return;
      }

      if (data.startsWith("i:dom:")) {
        const domId = data.split(":")[2];
        await tgSendMessage(
          chatId,
          "Выберите формат собеседования:",
          interviewFormatsKeyboard(domId)
        );
        return;
      }

      if (data.startsWith("i:go:")) {
        const [, , domId, fmt] = data.split(":");
        const dom = INTERVIEW_DOMAINS.find((d) => d.id === domId);
        const started = await startTrainingSession({
          userId: user.id,
          source: "telegram",
          direction: "interview",
          format: fmt,
          domain: dom?.title ?? "IT и бизнес",
          specialization: dom?.specializations[0] ?? "Специалист",
          isAdaptive: true,
        });
        await setTgState(telegramId, {
          activeSessionId: started.session.id,
          pendingAction: null,
        });
        const firstMsg = started.messages[0];
        await tgSendMessage(
          chatId,
          `💼 Собеседование началось (${dom?.title ?? ""})!\n\n${formatQuestionMessage(
            firstMsg?.content ?? "",
            firstMsg?.questionPayload?.options
          )}`,
          activeSessionKeyboard(firstMsg?.questionPayload?.options)
        );
        return;
      }

      if (data === "m:custom") {
        await setTgState(telegramId, { pendingAction: "awaiting_custom_topic" });
        await tgSendMessage(
          chatId,
          "✏️ Отправьте следующим сообщением вашу тему, описание продукта или текст вакансии — я сразу запущу персональную тренировку."
        );
        return;
      }

      if (data === "m:link") {
        await setTgState(telegramId, { pendingAction: "awaiting_link_code" });
        await tgSendMessage(
          chatId,
          "🔗 Откройте «Личный кабинет» на сайте, сгенерируйте 6-значный код и отправьте его сюда."
        );
        return;
      }

      if (data === "m:stats") {
        const recent = await db
          .select()
          .from(trainingSessions)
          .where(eq(trainingSessions.userId, user.id))
          .orderBy(desc(trainingSessions.createdAt))
          .limit(30);
        const completed = recent.filter((s) => s.status === "completed");
        const avg =
          completed.length > 0
            ? Math.round(
                completed.reduce((a, b) => a + (b.totalScore ?? 0), 0) /
                  completed.length
              )
            : 0;
        await tgSendMessage(
          chatId,
          `📊 Ваша статистика:\n• Всего сессий: ${recent.length}\n• Завершено: ${completed.length}\n• Средний балл: ${avg}/100`,
          mainMenuKeyboard()
        );
        return;
      }

      if (data.startsWith("rb:")) {
        const parts = data.split(":");
        const mode = parts[1];
        const shortCode = parts[2];
        const [invite] = await db
          .select()
          .from(resumeInvites)
          .where(eq(resumeInvites.shortCode, shortCode))
          .limit(1);

        if (!invite) {
          await tgSendMessage(
            chatId,
            "Приглашение не найдено.",
            mainMenuKeyboard()
          );
          return;
        }

        const skills = invite.missingSkillsJson ?? [];
        const focusSkills =
          mode === "one"
            ? [skills[Number(parts[3] ?? 0)]].filter(Boolean)
            : skills;

        const started = await startTrainingSession({
          userId: user.id,
          source: "telegram",
          direction: "interview",
          format: "live_interview",
          domain: "По вакансии из резюме",
          specialization: invite.jobTitle,
          vacancyText: invite.vacancyDescription,
          resumeInviteId: invite.id,
          focusSkills,
          isAdaptive: true,
        });
        await setTgState(telegramId, {
          activeSessionId: started.session.id,
          pendingAction: null,
        });
        const firstMsg = started.messages[0];
        await tgSendMessage(
          chatId,
          `🎯 Тренировка на «${invite.jobTitle}»\nФокус: ${focusSkills.join(", ")}\n\n${firstMsg?.content ?? ""}`,
          activeSessionKeyboard(firstMsg?.questionPayload?.options)
        );
        return;
      }

      if (!state.activeSessionId) {
        await tgSendMessage(
          chatId,
          "Активная тренировка не найдена. Выберите режим:",
          mainMenuKeyboard()
        );
        return;
      }

      if (data === "t:hint") {
        const hint = await generateSessionHint({
          sessionId: state.activeSessionId,
          userId: user.id,
        });
        await tgSendMessage(
          chatId,
          `💡 Подсказка:\n${hint}`,
          activeSessionKeyboard()
        );
        return;
      }

      if (data === "t:next") {
        const result = await processUserResponse({
          sessionId: state.activeSessionId,
          userId: user.id,
          content: "Прошу перейти к следующему вопросу или новой ситуации.",
          inputMode: "text",
        });
        const lastMsg = result.messages[result.messages.length - 1];
        await tgSendMessage(
          chatId,
          `➡️ Следующий шаг:\n\n${formatQuestionMessage(
            lastMsg?.content ?? "",
            lastMsg?.questionPayload?.options
          )}`,
          activeSessionKeyboard(lastMsg?.questionPayload?.options)
        );
        return;
      }

      if (data === "t:finish") {
        const finished = await finishTrainingSession({
          sessionId: state.activeSessionId,
          userId: user.id,
        });
        await setTgState(telegramId, { activeSessionId: null });
        const summary = finished.session.summary;
        const text = [
          `🏁 Тренировка завершена!`,
          `Итоговый балл: ${finished.session.totalScore ?? 0}/100`,
          summary?.verdict ? `\n${summary.verdict}` : "",
          summary?.strengths?.length
            ? `\n✅ Сильные стороны:\n• ${summary.strengths.join("\n• ")}`
            : "",
          summary?.recommendations?.length
            ? `\n📌 Рекомендации:\n• ${summary.recommendations.join("\n• ")}`
            : "",
        ]
          .filter(Boolean)
          .join("\n");
        await tgSendMessage(chatId, text, mainMenuKeyboard());
        return;
      }

      if (data.startsWith("t:mcq:")) {
        const idx = Number(data.split(":")[2] ?? 0);
        const msgs = await db
          .select()
          .from(trainingMessages)
          .where(eq(trainingMessages.sessionId, state.activeSessionId));
        const lastAssistant = [...msgs]
          .reverse()
          .find((m) => m.role === "assistant");
        const optionLabel =
          lastAssistant?.questionPayloadJson?.options?.[idx] ??
          `Вариант ${String.fromCharCode(65 + idx)}`;

        const result = await processUserResponse({
          sessionId: state.activeSessionId,
          userId: user.id,
          content: optionLabel,
          inputMode: "choice",
          choiceIndex: idx,
        });
        const evalData = result.evaluation;
        const nextMsg = result.messages[result.messages.length - 1];
        const replyText = [
          `Оценка: ${evalData?.score ?? 0}/100`,
          evalData?.argumentation ?? "",
          `\nСледующий вопрос:\n${formatQuestionMessage(
            nextMsg?.content ?? "",
            nextMsg?.questionPayload?.options
          )}`,
        ].join("\n\n");

        await tgSendMessage(
          chatId,
          replyText,
          activeSessionKeyboard(nextMsg?.questionPayload?.options)
        );
      }
    } catch (err) {
      const msg =
        err instanceof AiConfigError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Произошла ошибка обработки запроса.";
      await tgSendMessage(chatId, `⚠️ ${msg}`, mainMenuKeyboard());
    }
    return;
  }

  // Message handling (text or voice)
  const msg = update.message;
  if (!msg || !msg.from) return;

  const chatId = msg.chat.id;
  const telegramId = String(msg.from.id);
  const { user, state } = await ensureTelegramUser(msg.from);

  try {
    const rawText = msg.text?.trim() ?? "";

    // Deep links on /start
    if (rawText.startsWith("/start")) {
      const arg = rawText.split(/\s+/)[1] ?? "";
      await setTgState(telegramId, { pendingAction: null });
      if (arg.startsWith("rb_")) {
        await openResumeBridgeCard(chatId, arg.slice(3));
        return;
      }
      if (arg.startsWith("link_")) {
        const linkMsg = await linkWebAccountByCode(
          telegramId,
          msg.from.username,
          arg.slice(5)
        );
        await tgSendMessage(chatId, linkMsg, mainMenuKeyboard());
        return;
      }

      await tgSendMessage(
        chatId,
        "Добро пожаловать в SkillForge AI! Выберите направление или тему кнопками ниже:",
        mainMenuKeyboard()
      );
      return;
    }

    if (state.pendingAction === "awaiting_link_code" && rawText) {
      const linkMsg = await linkWebAccountByCode(
        telegramId,
        msg.from.username,
        rawText
      );
      await tgSendMessage(chatId, linkMsg, mainMenuKeyboard());
      return;
    }

    if (state.pendingAction === "awaiting_custom_topic" && rawText) {
      const started = await startTrainingSession({
        userId: user.id,
        source: "telegram",
        direction: "interview",
        format: "live_interview",
        domain: "Своя тема",
        specialization: rawText.slice(0, 80),
        vacancyText: rawText,
        isAdaptive: true,
      });
      await setTgState(telegramId, {
        activeSessionId: started.session.id,
        pendingAction: null,
      });
      const firstMsg = started.messages[0];
      await tgSendMessage(
        chatId,
        `🎯 Персональная тренировка запущена!\n\n${firstMsg?.content ?? ""}`,
        activeSessionKeyboard(firstMsg?.questionPayload?.options)
      );
      return;
    }

    if (!state.activeSessionId) {
      await tgSendMessage(
        chatId,
        "Выберите режим тренировки через кнопки меню:",
        mainMenuKeyboard()
      );
      return;
    }

    let userAnswer = rawText;
    let inputMode: "text" | "voice" = "text";

    if (msg.voice) {
      userAnswer = await transcribeTelegramVoice(msg.voice.file_id);
      inputMode = "voice";
      if (!userAnswer) {
        await tgSendMessage(
          chatId,
          "Не удалось разобрать голосовое сообщение. Попробуйте ещё раз или напишите текстом.",
          activeSessionKeyboard()
        );
        return;
      }
    }

    if (!userAnswer) return;

    const result = await processUserResponse({
      sessionId: state.activeSessionId,
      userId: user.id,
      content: userAnswer,
      inputMode,
    });

    const ev = result.evaluation;
    const nextMsg = result.messages[result.messages.length - 1];
    const replyLines = [
      inputMode === "voice" ? `🎙 Распознано: «${userAnswer}»` : "",
      `📊 Оценка: ${ev?.score ?? 0}/100`,
      ev?.argumentation ? `💬 ${ev.argumentation}` : "",
      ev?.improvedAnswer
        ? `✨ Улучшенный вариант:\n${ev.improvedAnswer}`
        : "",
      `\n➡️ Продолжение:\n${formatQuestionMessage(
        nextMsg?.content ?? "",
        nextMsg?.questionPayload?.options
      )}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    await tgSendMessage(
      chatId,
      replyLines,
      activeSessionKeyboard(nextMsg?.questionPayload?.options)
    );
  } catch (err) {
    const errMsg =
      err instanceof AiConfigError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Ошибка обработки сообщения.";
    await tgSendMessage(chatId, `⚠️ ${errMsg}`, mainMenuKeyboard());
  }
}
