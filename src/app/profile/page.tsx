"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  UserCircle,
  TelegramLogo,
  SignOut,
  Copy,
  Sun,
  Moon,
  Desktop,
} from "@phosphor-icons/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

interface ProfileData {
  id: string;
  name: string;
  email: string | null;
  isGuest: boolean;
  telegramId: string | null;
  telegramUsername: string | null;
}

const emptySubscribe = () => () => {};

export default function ProfilePage() {
  const router = useRouter();
  const { notify } = useToast();
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<ProfileData | null>(null);
  const [name, setName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [linkInfo, setLinkInfo] = React.useState<{
    code: string;
    telegramUrl: string | null;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setUser(data.user);
          setName(data.user.name ?? "");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Не удалось обновить профиль.", "error");
        return;
      }
      setUser(data.user);
      notify("Имя профиля обновлено.", "success");
    } catch {
      notify("Ошибка сети.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateTelegramCode = async () => {
    try {
      const res = await fetch("/api/profile/telegram-link", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Не удалось сгенерировать код.", "error");
        return;
      }
      setLinkInfo({ code: data.code, telegramUrl: data.telegramUrl });
      notify("Код привязки сгенерирован.", "success");
    } catch {
      notify("Ошибка сети.", "error");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    notify("Вы вышли из аккаунта.", "info");
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Личный кабинет
        </h1>
        <p className="text-sm text-secondary">
          Профиль, тема оформления и синхронизация прогресса с Telegram-ботом
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : !user ? (
        <Card className="p-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <UserCircle className="h-10 w-10 text-muted" />
              <div>
                <p className="text-sm font-semibold text-primary">
                  Вы не авторизованы
                </p>
                <p className="text-xs text-secondary">
                  Войдите, создайте аккаунт или активируйте гостевой профиль.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link
                href="/login"
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-medium text-primary hover:bg-subtle"
              >
                Войти
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-accent px-4 py-2 text-xs font-medium text-accent-fg hover:bg-accent-hover"
              >
                Регистрация
              </Link>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>{user.name}</CardTitle>
                <CardDescription>
                  {user.isGuest ? "Гостевой профиль (история сохраняется)" : user.email}
                </CardDescription>
              </div>
              <Badge variant={user.isGuest ? "warning" : "success"}>
                {user.isGuest ? "Гость" : "Аккаунт подтверждён"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleSaveName}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <Input
                  label="Отображаемое имя"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <Button type="submit" isLoading={saving}>
                Сохранить
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              {user.isGuest && (
                <Link
                  href="/register"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Зарегистрироваться с email, чтобы не потерять прогресс →
                </Link>
              )}
              <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
                <SignOut className="h-4 w-4" />
                Выйти
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Theme Switcher */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Оформление интерфейса</CardTitle>
          <CardDescription>Выберите светлую, тёмную или системную тему</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {mounted && (
            <>
              <Button
                variant={theme === "light" ? "primary" : "outline"}
                size="sm"
                onClick={() => setTheme("light")}
              >
                <Sun className="h-4 w-4" />
                Светлая
              </Button>
              <Button
                variant={theme === "dark" ? "primary" : "outline"}
                size="sm"
                onClick={() => setTheme("dark")}
              >
                <Moon className="h-4 w-4" />
                Тёмная
              </Button>
              <Button
                variant={theme === "system" ? "primary" : "outline"}
                size="sm"
                onClick={() => setTheme("system")}
              >
                <Desktop className="h-4 w-4" />
                Как в системе
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Telegram Linking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TelegramLogo className="h-5 w-5 text-accent" weight="bold" />
            Привязка Telegram-бота
          </CardTitle>
          <CardDescription>
            Объедините веб-кабинет и Telegram-бота, чтобы все тренировки и баллы отображались в одном дашборде
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {user?.telegramId ? (
            <div className="flex items-center justify-between rounded-xl border border-success/30 bg-success-soft/30 p-4">
              <div>
                <p className="text-sm font-semibold text-primary">
                  Telegram подключён
                </p>
                <p className="text-xs text-secondary">
                  {user.telegramUsername
                    ? `@${user.telegramUsername}`
                    : `ID: ${user.telegramId}`}
                </p>
              </div>
              <Badge variant="success">Синхронизировано</Badge>
            </div>
          ) : (
            <div className="space-y-3">
              <Button
                variant="outline"
                onClick={() => void handleGenerateTelegramCode()}
                disabled={!user}
              >
                <TelegramLogo className="h-4 w-4" />
                Сгенерировать код привязки
              </Button>

              {linkInfo && (
                <div className="rounded-xl border border-border bg-canvas p-4 space-y-2">
                  <p className="text-xs text-secondary">
                    Перейдите по кнопке ниже в Telegram — привязка произойдёт автоматически,
                    или отправьте код при нажатии кнопки «Привязать веб-кабинет» в боте:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded-lg border border-border bg-surface px-3 py-1.5 font-mono text-sm font-bold text-primary">
                      {linkInfo.code}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        void navigator.clipboard.writeText(linkInfo.code);
                        notify("Код скопирован.", "success");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                      Копировать
                    </Button>
                    {linkInfo.telegramUrl && (
                      <a
                        href={linkInfo.telegramUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-accent-fg hover:bg-accent-hover"
                      >
                        Открыть бота →
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
