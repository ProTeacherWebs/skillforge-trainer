"use client";

import * as React from "react";
import { Microphone, Stop } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionInstanceLike;
}

interface VoiceInputProps {
  onTranscript: (text: string, mode: "voice") => void;
  disabled?: boolean;
}

export function VoiceInput({ onTranscript, disabled }: VoiceInputProps) {
  const { notify } = useToast();
  const [lang, setLang] = React.useState<"ru-RU" | "en-US">("ru-RU");
  const [recording, setRecording] = React.useState(false);
  const [transcribing, setTranscribing] = React.useState(false);
  const [seconds, setSeconds] = React.useState(0);

  const recognitionRef = React.useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      stopTimer();
      recognitionRef.current?.stop();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, [stopTimer]);

  const startRecording = async () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructorLike;
      webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = lang;
        rec.continuous = true;
        rec.interimResults = false;
        let accumulated = "";

        rec.onresult = (event) => {
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              accumulated += (accumulated ? " " : "") + res[0].transcript.trim();
            }
          }
        };

        rec.onerror = (ev) => {
          if (ev.error !== "aborted") {
            notify(`Ошибка распознавания речи: ${ev.error}`, "error");
          }
          stopTimer();
          setRecording(false);
        };

        rec.onend = () => {
          stopTimer();
          setRecording(false);
          if (accumulated.trim()) {
            onTranscript(accumulated.trim(), "voice");
          }
        };

        recognitionRef.current = rec;
        rec.start();
        setSeconds(0);
        setRecording(true);
        timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
        return;
      } catch {
        // Fallback to MediaRecorder below
      }
    }

    // Server Whisper fallback via MediaRecorder
    if (!navigator.mediaDevices?.getUserMedia) {
      notify("Голосовой ввод не поддерживается в этом браузере.", "error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stopTimer();
        setRecording(false);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        if (blob.size === 0) return;

        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("audio", blob, "recording.webm");
          fd.append("lang", lang === "ru-RU" ? "ru" : "en");
          const res = await fetch("/api/speech/transcribe", {
            method: "POST",
            body: fd,
          });
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            notify(
              data?.message ?? "Не удалось распознать аудио на сервере.",
              "error"
            );
            return;
          }
          if (data?.text) {
            onTranscript(data.text, "voice");
          }
        } catch {
          notify("Ошибка при отправке аудио.", "error");
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      notify("Нет доступа к микрофону. Разрешите доступ в браузере.", "error");
    }
  };

  const stopRecording = () => {
    stopTimer();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setRecording(false);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setLang((l) => (l === "ru-RU" ? "en-US" : "ru-RU"))}
        disabled={recording || disabled}
        title="Язык распознавания"
        className="h-9 rounded-xl border border-border bg-subtle px-2.5 font-mono text-xs font-medium text-secondary hover:text-primary cursor-pointer disabled:opacity-50"
      >
        {lang === "ru-RU" ? "RU" : "EN"}
      </button>

      {recording ? (
        <Button
          variant="danger"
          size="sm"
          onClick={stopRecording}
          className={cn("gap-1.5")}
        >
          <Stop className="h-4 w-4" weight="fill" />
          <span className="font-mono text-xs">
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")}
          </span>
          Стоп
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={startRecording}
          disabled={disabled || transcribing}
          isLoading={transcribing}
          title="Записать голосовой ответ"
        >
          <Microphone className="h-4 w-4" weight="bold" />
          <span className="hidden sm:inline">Голос</span>
        </Button>
      )}
    </div>
  );
}
