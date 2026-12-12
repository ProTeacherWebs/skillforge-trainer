"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignIn, UserCircle } from "@phosphor-icons/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Неверный email или пароль.", "error");
        return;
      }
      notify("Вы вошли в аккаунт.", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      notify("Ошибка сети при входе.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      if (!res.ok) {
        notify("Не удалось создать гостевую сессию.", "error");
        return;
      }
      notify("Гостевой профиль активирован.", "success");
      router.push("/sales");
      router.refresh();
    } catch {
      notify("Ошибка сети.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Вход в SkillForge AI</CardTitle>
          <CardDescription>
            Сохраняйте историю тренировок, ошибки, планы обучения и синхронизацию с Telegram
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="name@company.ru"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Пароль"
              type="password"
              placeholder="Минимум 6 символов"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              <SignIn className="h-4 w-4" weight="bold" />
              Войти
            </Button>
          </form>

          <div className="relative py-2 text-center text-xs text-muted">
            <span className="bg-surface px-2">или</span>
          </div>

          <Button
            variant="outline"
            className="w-full"
            onClick={() => void handleGuest()}
            disabled={loading}
          >
            <UserCircle className="h-4 w-4" />
            Продолжить как гость
          </Button>

          <p className="text-center text-xs text-secondary">
            Нет аккаунта?{" "}
            <Link href="/register" className="font-semibold text-accent hover:underline">
              Создать профиль
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
