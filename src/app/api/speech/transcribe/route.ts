import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const groqKey = process.env.GROQ_API_KEY?.trim();
    if (!groqKey) {
      return NextResponse.json(
        {
          code: "SPEECH_NOT_CONFIGURED",
          message:
            "Для серверного распознавания аудио добавьте бесплатный GROQ_API_KEY в .env.local (в браузерах Chrome/Edge распознавание речи работает и без ключа).",
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const audio = formData.get("audio");
    const lang = (formData.get("lang") as string | null) || "ru";

    if (!(audio instanceof Blob)) {
      return NextResponse.json(
        { message: "Аудиофайл не передан." },
        { status: 400 }
      );
    }

    const forwardData = new FormData();
    forwardData.append("file", audio, "voice.webm");
    forwardData.append("model", "whisper-large-v3-turbo");
    forwardData.append("language", lang);

    const res = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
        },
        body: forwardData,
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { message: `Ошибка Whisper API: ${errText.slice(0, 150)}` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { text?: string };
    return NextResponse.json({ text: data.text?.trim() ?? "" });
  } catch (err) {
    console.error("Speech transcribe error:", err);
    return NextResponse.json(
      { message: "Ошибка обработки аудио." },
      { status: 500 }
    );
  }
}
