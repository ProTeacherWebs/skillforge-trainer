import Link from "next/link";
import {
  ArrowRight,
  Target,
  Briefcase,
  Microphone,
  ChartBar,
  Timer,
  TelegramLogo,
  PlugsConnected,
  BookOpenText,
  SlidersHorizontal,
  Sparkle,
} from "@phosphor-icons/react/dist/ssr";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

const SALES_METHODOLOGIES = [
  { code: "PAS", label: "Problem – Agitate – Solve" },
  { code: "AIDA", label: "Attention – Interest – Desire – Action" },
  { code: "BAB", label: "Before – After – Bridge" },
  { code: "4P", label: "Picture – Promise – Prove – Push" },
  { code: "4U", label: "Useful – Urgent – Unique – Ultra-specific" },
  { code: "FAB", label: "Features – Advantages – Benefits" },
  { code: "ACCA", label: "Awareness – Comprehension – Conviction – Action" },
  { code: "PASTOR", label: "Problem – Amplify – Story – Transformation – Offer – Response" },
  { code: "QUEST", label: "Qualify – Understand – Educate – Stimulate – Transition" },
  { code: "SLAP", label: "Stop – Look – Act – Purchase" },
  { code: "STAR", label: "Situation – Task – Action – Result" },
  { code: "HSO", label: "Hook – Story – Offer" },
];

const INTERVIEW_FORMATS = [
  "Свободный ответ",
  "Тестирование с вариантами",
  "Симуляция реального интервью",
  "Практический кейс",
  "Поиск и исправление ошибок",
];

const PLATFORM_FEATURES = [
  {
    icon: Microphone,
    title: "Текст и голос",
    desc: "Отвечайте текстом или голосом с распознаванием речи прямо в окне тренировки.",
  },
  {
    icon: ChartBar,
    title: "Оценка 0–100 с аргументацией",
    desc: "Разбор критериев, чеклист соблюдения методики и пример улучшенного ответа.",
  },
  {
    icon: Sparkle,
    title: "Адаптивная сложность и план",
    desc: "Система подстраивает уровень заданий под ваши результаты и формирует AI-план.",
  },
  {
    icon: Timer,
    title: "Режим экзамена",
    desc: "Таймер обратного отсчёта, отключение подсказок и итоговый отчёт после сдачи.",
  },
  {
    icon: BookOpenText,
    title: "База знаний и ошибки",
    desc: "Теория с примерами и автоматический список слабых тем для повторения.",
  },
  {
    icon: SlidersHorizontal,
    title: "Свои сценарии",
    desc: "Создавайте тренажёры под свой продукт, целевую аудиторию или конкретную вакансию.",
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-col gap-10 pb-12">
      {/* Editorial Header */}
      <section className="border-b border-border pb-8 pt-2">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <h1 className="max-w-[26ch] text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              Практика переговоров, маркетинга и собеседований с объективным разбором
            </h1>
            <p className="max-w-[65ch] text-base leading-relaxed text-secondary">
              Выбирайте методику, характер клиента, специализацию или вставьте текст реальной
              вакансии. AI сохраняет контекст диалога, задаёт уточняющие вопросы, оценивает ответ
              по 100-балльной шкале и показывает, как сформулировать мысль сильнее.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/sales"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              Тренировать продажи
              <ArrowRight className="h-4 w-4" weight="bold" />
            </Link>
            <Link
              href="/interview"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 text-sm font-medium text-primary transition-colors hover:bg-subtle"
            >
              Готовиться к интервью
            </Link>
          </div>
        </div>
      </section>

      {/* Two Core Directions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Target className="h-5 w-5" weight="bold" />
            </div>
            <CardTitle className="text-xl">Тренажёр продаж и маркетинга</CardTitle>
            <CardDescription>
              Симуляция общения с клиентом, отработка возражений, составление продающих текстов и
              презентация продуктов по 12 методикам.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-1.5">
              {SALES_METHODOLOGIES.map((m) => (
                <Link
                  key={m.code}
                  href={`/sales?methodology=${m.code}`}
                  title={m.label}
                  className="rounded-md border border-border bg-subtle px-2.5 py-1 font-mono text-xs font-medium text-primary transition-colors hover:border-accent hover:text-accent"
                >
                  {m.code}
                </Link>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-secondary sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                Скептичный клиент
              </div>
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                Агрессивный клиент
              </div>
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                Сомневающийся
              </div>
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                Заинтересованный
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-4">
              <Link
                href="/knowledge"
                className="text-xs font-medium text-secondary hover:text-primary"
              >
                Открыть теорию методик
              </Link>
              <Link
                href="/sales"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
              >
                Настроить тренировку
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Briefcase className="h-5 w-5" weight="bold" />
            </div>
            <CardTitle className="text-xl">Подготовка к собеседованиям</CardTitle>
            <CardDescription>
              Выбор направления, специализации и уровня от Junior до Lead. Подготовка по
              описанию конкретной вакансии с разбором требований.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              {INTERVIEW_FORMATS.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-md border border-border bg-subtle px-2.5 py-1 text-xs font-medium text-primary"
                >
                  {fmt}
                </span>
              ))}
            </div>
            <div className="rounded-lg border border-border bg-canvas p-3.5 text-xs leading-relaxed text-secondary">
              <span className="font-semibold text-primary">Режим по вакансии: </span>
              вставьте описание вакансии — AI выделит ключевые требования, проверит недостающие
              навыки и проведёт целевое интервью с уточняющими вопросами.
            </div>
            <div className="flex items-center justify-between border-t border-border pt-4">
              <Link
                href="/scenarios"
                className="text-xs font-medium text-secondary hover:text-primary"
              >
                Мои сценарии и вакансии
              </Link>
              <Link
                href="/interview"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
              >
                Выбрать формат
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Platform Features (Architectural Grid on Canvas) */}
      <section className="space-y-5 border-t border-border pt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-primary">
            Система оценки, аналитики и адаптации
          </h2>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            Перейти в дашборд
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="flex items-start gap-3.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-primary">
                  <Icon className="h-4 w-4" weight="duotone" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-primary">
                    {feat.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-secondary">
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Unified Telegram & Resume Builder Bridge Strip */}
      <section className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-surface lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex items-start gap-4 p-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <TelegramLogo className="h-5 w-5" weight="bold" />
          </div>
          <div className="flex-1 space-y-2">
            <h3 className="text-base font-semibold text-primary">
              Telegram-бот на интерактивных кнопках
            </h3>
            <p className="text-sm leading-relaxed text-secondary">
              Тренируйтесь прямо в Telegram без текстовых команд: выбор направления,
              конкретного навыка или своей темы, подсказки, следующий вопрос и итоги по нажатию кнопок.
            </p>
            <Link
              href="/integrations"
              className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-accent hover:underline"
            >
              Настроить и подключить бота
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex items-start gap-4 p-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-primary">
            <PlugsConnected className="h-5 w-5" weight="bold" />
          </div>
          <div className="flex-1 space-y-2">
            <h3 className="text-base font-semibold text-primary">
              Открытое API для конструктора резюме
            </h3>
            <p className="text-sm leading-relaxed text-secondary">
              Передавайте должность, процент совпадения, недостающие навыки и описание вакансии
              на <code className="font-mono text-xs">/api/v1/resume-bridge</code> — система вернёт
              короткие ссылки на веб-тренажёр и Telegram-бота.
            </p>
            <Link
              href="/integrations"
              className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-accent hover:underline"
            >
              Открыть песочницу API
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
