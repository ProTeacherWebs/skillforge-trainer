"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  House,
  ChartLineUp,
  Briefcase,
  Target,
  ClockCounterClockwise,
  WarningOctagon,
  Path,
  BookOpenText,
  SlidersHorizontal,
  PlugsConnected,
  UserCircle,
  Sun,
  Moon,
  List,
  X,
  Compass,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; weight?: "regular" | "fill" | "bold" }>;
  group: "main" | "practice" | "analytics" | "tools";
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Обзор", icon: House, group: "main" },
  { href: "/sales", label: "Продажи и маркетинг", icon: Target, group: "practice" },
  { href: "/interview", label: "Собеседования", icon: Briefcase, group: "practice" },
  { href: "/dashboard", label: "Дашборд", icon: ChartLineUp, group: "analytics" },
  { href: "/history", label: "История тренировок", icon: ClockCounterClockwise, group: "analytics" },
  { href: "/mistakes", label: "Работа над ошибками", icon: WarningOctagon, group: "analytics" },
  { href: "/plan", label: "План обучения", icon: Path, group: "analytics" },
  { href: "/knowledge", label: "База знаний", icon: BookOpenText, group: "tools" },
  { href: "/scenarios", label: "Мои сценарии", icon: SlidersHorizontal, group: "tools" },
  { href: "/integrations", label: "Telegram и API", icon: PlugsConnected, group: "tools" },
  { href: "/profile", label: "Личный кабинет", icon: UserCircle, group: "tools" },
];

const GROUP_LABELS: Record<NavItem["group"], string> = {
  main: "Платформа",
  practice: "Тренажёры",
  analytics: "Прогресс",
  tools: "Материалы и сервисы",
};

interface CurrentUserPreview {
  name: string;
  email: string | null;
  isGuest: boolean;
}

const emptySubscribe = () => () => {};

function getRouteTitle(pathname: string): string {
  if (pathname.startsWith("/session/")) return "Тренировочная сессия";
  if (pathname.startsWith("/r/")) return "Персональная подготовка по вакансии";
  if (pathname === "/login") return "Вход в аккаунт";
  if (pathname === "/register") return "Регистрация";
  const match = NAV_ITEMS.find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );
  return match?.label ?? "SkillForge AI";
}

function SidebarContent({
  user,
  onNavigate,
}: {
  user: CurrentUserPreview | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const groups: NavItem["group"][] = ["main", "practice", "analytics", "tools"];

  return (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="flex flex-col gap-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-primary"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-fg">
            <Compass className="h-5 w-5" weight="bold" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight">SkillForge</span>
            <span className="font-mono text-[11px] text-muted">
              AI-тренажёр
            </span>
          </div>
        </Link>

        <nav aria-label="Основная навигация" className="flex flex-col gap-4">
          {groups.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group} className="flex flex-col gap-1">
                <span className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {GROUP_LABELS[group]}
                </span>
                {items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-accent-soft text-accent"
                          : "text-secondary hover:bg-subtle hover:text-primary"
                      )}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        weight={isActive ? "fill" : "regular"}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl border border-border bg-subtle/60 p-3">
        {user ? (
          <Link
            href="/profile"
            onClick={onNavigate}
            className="flex items-center gap-2.5 text-sm hover:opacity-90"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-semibold text-accent-fg">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-primary">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-secondary">
                {user.isGuest ? "Гостевой профиль" : user.email}
              </p>
            </div>
          </Link>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-secondary">
              Сохраняйте историю тренировок и рейтинг
            </p>
            <div className="flex gap-2">
              <Link
                href="/login"
                onClick={onNavigate}
                className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-center text-xs font-medium text-primary hover:bg-subtle"
              >
                Войти
              </Link>
              <Link
                href="/register"
                onClick={onNavigate}
                className="flex-1 rounded-lg bg-accent px-2.5 py-1.5 text-center text-xs font-medium text-accent-fg hover:bg-accent-hover"
              >
                Создать
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function HeaderRouteTitle() {
  const pathname = usePathname();
  return (
    <span className="text-sm font-semibold text-primary">
      {getRouteTitle(pathname)}
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [user, setUser] = React.useState<CurrentUserPreview | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // Auth endpoint is wired in Step 4; ignore quietly during initial steps
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-[100dvh] bg-canvas text-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">
          <React.Suspense fallback={null}>
            <SidebarContent user={user} />
          </React.Suspense>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 overflow-y-auto border-r border-border bg-surface shadow-xl">
            <button
              type="button"
              aria-label="Закрыть меню"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-secondary hover:bg-subtle hover:text-primary cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <React.Suspense fallback={null}>
              <SidebarContent
                user={user}
                onNavigate={() => setMobileOpen(false)}
              />
            </React.Suspense>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Открыть навигацию"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-secondary hover:bg-subtle hover:text-primary lg:hidden cursor-pointer"
            >
              <List className="h-5 w-5" />
            </button>
            <React.Suspense
              fallback={
                <span className="text-sm font-semibold text-primary">
                  SkillForge AI
                </span>
              }
            >
              <HeaderRouteTitle />
            </React.Suspense>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/sales"
              className="hidden rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-subtle sm:inline-flex"
            >
              Продажи
            </Link>
            <Link
              href="/interview"
              className="hidden rounded-xl bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg hover:bg-accent-hover sm:inline-flex"
            >
              Собеседование
            </Link>
            <button
              type="button"
              aria-label="Переключить тему"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-secondary transition-colors hover:bg-subtle hover:text-primary cursor-pointer"
            >
              {mounted ? (
                resolvedTheme === "dark" ? (
                  <Sun className="h-4 w-4" weight="bold" />
                ) : (
                  <Moon className="h-4 w-4" weight="bold" />
                )
              ) : (
                <span className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
