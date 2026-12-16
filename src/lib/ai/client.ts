import type { ZodType } from "zod";

export class AiConfigError extends Error {
  code = "AI_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "AiConfigError";
  }
}

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

interface ProviderDef {
  id: "groq" | "gemini" | "openrouter";
  key: string;
}

function getConfiguredProviders(): ProviderDef[] {
  const list: ProviderDef[] = [];
  if (process.env.GROQ_API_KEY?.trim()) {
    list.push({ id: "groq", key: process.env.GROQ_API_KEY.trim() });
  }
  if (process.env.GEMINI_API_KEY?.trim()) {
    list.push({ id: "gemini", key: process.env.GEMINI_API_KEY.trim() });
  }
  if (process.env.OPENROUTER_API_KEY?.trim()) {
    list.push({ id: "openrouter", key: process.env.OPENROUTER_API_KEY.trim() });
  }
  return list;
}

export function getAiProviderStatus() {
  return {
    groq: Boolean(process.env.GROQ_API_KEY?.trim()),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    openrouter: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    hasAnyProvider: getConfiguredProviders().length > 0,
  };
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatTurnMessage[],
  extraHeaders?: Record<string, string>
): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Provider HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Пустой ответ от LLM-провайдера");
  }
  return content;
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  messages: ChatTurnMessage[]
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Пустой ответ от Gemini");
  }
  return text;
}

async function invokeSingleProvider(
  provider: ProviderDef,
  systemPrompt: string,
  messages: ChatTurnMessage[]
): Promise<string> {
  if (provider.id === "groq") {
    return callOpenAiCompatible(
      "https://api.groq.com/openai/v1/chat/completions",
      provider.key,
      "llama-3.3-70b-versatile",
      systemPrompt,
      messages
    );
  }
  if (provider.id === "gemini") {
    return callGemini(provider.key, systemPrompt, messages);
  }
  return callOpenAiCompatible(
    "https://openrouter.ai/api/v1/chat/completions",
    provider.key,
    "meta-llama/llama-3.3-70b-instruct:free",
    systemPrompt,
    messages,
    {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      "X-Title": "SkillForge AI",
    }
  );
}

export async function generateStructuredJson<T>({
  systemPrompt,
  messages,
  schema,
}: {
  systemPrompt: string;
  messages: ChatTurnMessage[];
  schema: ZodType<T>;
}): Promise<T> {
  const providers = getConfiguredProviders();
  if (providers.length === 0) {
    throw new AiConfigError(
      "Не настроен ни один AI-провайдер. Добавьте бесплатный ключ GROQ_API_KEY или GEMINI_API_KEY в .env.local (см. инструкцию в README.md)."
    );
  }

  let lastError: unknown = null;

  for (const provider of providers) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const promptMessages =
          attempt === 0
            ? messages
            : [
                ...messages,
                {
                  role: "user" as const,
                  content:
                    "Предыдущий ответ не прошёл строгую JSON-валидацию. Верни ТОЛЬКО валидный JSON строго по схеме без пояснительного текста.",
                },
              ];
        const raw = await invokeSingleProvider(
          provider,
          systemPrompt,
          promptMessages
        );
        const parsedJson = JSON.parse(extractJsonText(raw));
        return schema.parse(parsedJson);
      } catch (err) {
        lastError = err;
      }
    }
  }

  throw new Error(
    `AI-провайдеры временно не вернули валидный ответ: ${lastError instanceof Error ? lastError.message : "неизвестная ошибка"}`
  );
}
