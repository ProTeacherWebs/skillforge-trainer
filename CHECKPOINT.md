# CHECKPOINT — Состояние разработки SkillForge AI

Последнее обновление: Шаги 1–3 (вся визуальная часть) завершены и закоммичены. Переход к Шагу 4 (Neon Postgres + Drizzle + Auth).

## Выполнено
- **Шаг 1 (1.1–1.5)**: Next.js 16.5.1 + TypeScript strict, документация (`PRD.md`, `SPEC.md`, `tasks.md`), дизайн-система, `AppShell`, `/`, репозиторий `https://github.com/ProTeacherWebs/skillforge-trainer`.
- **Шаг 2 (2.1–2.5)**: каталоги (12 методик продаж, 4 характера клиента, 5 форматов интервью, база знаний), `/sales`, `/interview`, `/session/[id]` (`SessionRoom`, `VoiceInput`, `EvaluationPanel`, режим экзамена).
- **Шаг 3 (3.1–3.5)**: `/dashboard`, `/history`, `/mistakes`, `/plan`, `/knowledge`, `/scenarios`, `/login`, `/register`, `/profile`, `/r/[code]`, `/integrations`. Пройдены `eslint`, `tsc --noEmit`, `next build` без ошибок на всех 18 маршрутах.

## Следующие шаги
- **Шаг 4**: Neon Postgres (`--org-id org-odd-sky-64642269`), Drizzle 9 таблиц, `drizzle-kit push`, `src/lib/auth.ts`, `/api/auth/*`, `/api/scenarios`, `/api/profile`.
- **Шаг 5**: Серверный AI-клиент (Groq/Gemini/OpenRouter), промпты, движок сессий, адаптивная сложность, дашборд/ошибки/план/Whisper STT.
- **Шаг 6**: Telegram-бот (inline-кнопки, webhook + polling) и Open API `/api/v1/resume-bridge`.
- **Шаг 7**: E2E проверки, подробный `README.md`, финальный push в GitHub.
