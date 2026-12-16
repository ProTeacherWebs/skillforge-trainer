# SPEC — Техническая спецификация SkillForge AI

## 1. Технологический стек
- **Фреймворк**: Next.js 16 (App Router, TypeScript `strict: true`)
- **Стилизация и UI**: Tailwind CSS v4 (`@custom-variant dark`), `next-themes` (светлая/тёмная темы), `@phosphor-icons/react`, `motion/react`, `recharts`
- **Шрифты**: `Onest` (основной с полной кириллицей) и `JetBrains Mono` (метрики, код, теги, таймер) через `next/font/google`
- **База данных**: Neon Serverless Postgres (`@neondatabase/serverless`) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Валидация**: `zod`
- **AI-провайдеры (бесплатные уровни, серверная оркестрация)**:
  1. Groq API (`llama-3.3-70b-versatile` для диалога/оценки, `whisper-large-v3-turbo` для транскрибации речи)
  2. Google Gemini API (`gemini-3.5-flash-lite` с `responseMimeType: "application/json"`)
  3. OpenRouter API (резервный бесплатный пул моделей)
- **Telegram-бот**: нативный HTTPS-клиент к Telegram Bot API (без тяжёлых Node-only библиотек) — Webhook `POST /api/telegram/webhook` для Vercel + `scripts/telegram-polling.ts` для локального запуска.

---

## 2. Архитектура системы

```mermaid
flowchart LR
  UserWeb["Веб-приложение (Next.js App Router)"] --> API["Next.js Route Handlers (/api/*)"]
  UserTG["Telegram-бот (Inline Buttons)"] --> Webhook["/api/telegram/webhook (Vercel) / polling (Local)"]
  ExtResume["Внешний конструктор резюме"] --> BridgeAPI["POST /api/v1/resume-bridge"]
  Webhook --> BotEngine["Telegram Handler + Session Engine"]
  BridgeAPI --> NeonDB["Neon Postgres (Drizzle ORM)"]
  API --> SessionEngine["Training & Evaluation Engine"]
  BotEngine --> SessionEngine
  SessionEngine --> AI["Server AI Router (Groq / Gemini / OpenRouter)"]
  SessionEngine --> NeonDB
```

---

## 3. Структура директорий
```text
src/
  app/
    page.tsx                       # Главная страница
    sales/page.tsx                 # Конструктор тренировки продаж (12 методик)
    interview/page.tsx             # Конструктор собеседования (5 форматов + вакансия)
    session/[id]/page.tsx          # Интерактивная комната тренировки и разбора
    dashboard/page.tsx             # Дашборд со статистикой и графиками
    history/page.tsx               # История тренировок
    mistakes/page.tsx              # Работа над ошибками и слабыми темами
    plan/page.tsx                  # Персональный AI-план обучения
    knowledge/page.tsx             # База знаний (теория, методики, примеры)
    scenarios/page.tsx             # Конструктор собственных сценариев
    integrations/page.tsx          # Telegram-бот и песочница Open API резюме
    profile/page.tsx               # Личный кабинет и привязка Telegram
    login/page.tsx                 # Вход
    register/page.tsx              # Регистрация
    r/[code]/page.tsx              # Лендинг кандидата из конструктора резюме
    api/
      auth/{login,register,logout,me,guest}/route.ts
      sessions/route.ts
      sessions/[id]/{route.ts,respond/route.ts,hint/route.ts,finish/route.ts}
      scenarios/{route.ts,[id]/route.ts}
      dashboard/route.ts
      mistakes/{route.ts,[id]/route.ts}
      learning-plan/{route.ts,[id]/route.ts}
      profile/{route.ts,telegram-link/route.ts}
      speech/transcribe/route.ts
      telegram/{webhook/route.ts,setup/route.ts}
      v1/resume-bridge/{route.ts,[code]/route.ts,[code]/start/route.ts}
  components/
    layout/app-shell.tsx
    providers/theme-provider.tsx
    ui/*
    trainers/*
    session/*
    dashboard/*
  data/
    methodologies.ts               # 12 методик продаж с шагами, примерами и критериями
    interview-domains.ts           # Направления, специализации, 5 форматов
    knowledge-base.ts              # Статьи базы знаний
  db/
    index.ts                       # Подключение @neondatabase/serverless + drizzle
    schema.ts                      # 9 таблиц PostgreSQL
  lib/
    ai/{client.ts,prompts.ts,schemas.ts}
    telegram/{api.ts,keyboards.ts,handler.ts}
    adaptive.ts                    # Алгоритм адаптивной сложности
    auth.ts                        # scrypt + HttpOnly session cookies
    utils.ts
  types/training.ts
scripts/
  telegram-polling.ts              # Локальный запуск бота без webhook
```

---

## 4. Схема базы данных Neon Postgres (`src/db/schema.ts`)
1. **`users`** — `id` (uuid PK), `email` (unique nullable), `passwordHash`, `name`, `isGuest`, `telegramId` (unique nullable), `telegramUsername`, `linkCode`, `linkCodeExpiresAt`, `createdAt`, `updatedAt`.
2. **`auth_sessions`** — `id`, `userId` (FK), `tokenHash` (unique), `expiresAt`, `createdAt`.
3. **`custom_scenarios`** — `id`, `userId` (FK), `direction` (`sales` | `interview`), `title`, `methodology`, `businessSphere`, `productDescription`, `targetAudience`, `clientPersona`, `specialization`, `vacancyText`, `difficulty`, `createdAt`, `updatedAt`.
4. **`training_sessions`** — `id`, `userId` (FK), `source` (`web` | `telegram`), `direction` (`sales` | `interview`), `format`, `methodology`, `businessSphere`, `clientPersona`, `domain`, `specialization`, `vacancyText`, `customScenarioId`, `resumeInviteId`, `difficulty`, `isAdaptive`, `isExamMode`, `examDurationSec`, `examStartedAt`, `status` (`active` | `completed`), `currentQuestionIndex`, `totalScore`, `summaryJson`, `createdAt`, `completedAt`.
5. **`training_messages`** — `id`, `sessionId` (FK), `role` (`assistant` | `user`), `content`, `questionPayloadJson` (варианты MCQ, баг-сниппет, контекст), `evaluationJson` (оценка 0–100, критерии, чеклист методики, сильные/слабые стороны, улучшенный вариант), `usedHint`, `inputMode` (`text` | `voice` | `choice`), `createdAt`.
6. **`mistake_items`** — `id`, `userId` (FK), `sessionId` (FK), `direction`, `topicKey`, `topicLabel`, `mistakeSummary`, `recommendation`, `score`, `status` (`open` | `resolved`), `createdAt`, `resolvedAt`.
7. **`learning_plans`** — `id`, `userId` (FK), `title`, `goal`, `direction`, `modulesJson`, `createdAt`, `updatedAt`.
8. **`resume_invites`** — `id`, `shortCode` (unique 8-char), `jobTitle`, `matchPercent`, `missingSkillsJson`, `vacancyDescription`, `candidateName`, `usageCount`, `createdAt`, `expiresAt`.
9. **`telegram_states`** — `telegramId` (PK), `userId`, `activeSessionId`, `pendingAction`, `draftConfigJson`, `updatedAt`.

---

## 5. Ключевые алгоритмы и контракты

### 5.1 Адаптивная сложность (`src/lib/adaptive.ts`)
- Анализируются последние 5 завершённых сессий пользователя в том же направлении (и по той же методике/домену при наличии).
- Базовая сложность: `middle` (или `junior`, если сессий < 2 и средний балл < 60).
- Если средний балл ≥ 82 за 2+ последних сессий — уровень повышается на шаг (`junior -> middle -> senior -> lead`).
- Если средний балл ≤ 52 — уровень снижается на шаг для закрепления базы.
- Алгоритм возвращает вычисленный уровень и текстовое обоснование для UI.

### 5.2 Режим экзамена (`isExamMode`)
- Хранит `examStartedAt` и `examDurationSec` на сервере.
- `POST /api/sessions/[id]/hint` возвращает `403` в режиме экзамена.
- `POST /api/sessions/[id]/respond` проверяет истечение таймера и скрывает детальную оценку до завершения экзамена (`POST /api/sessions/[id]/finish`), после чего раскрывается полный разбор всех ответов.

### 5.3 Открытое API конструктора резюме (`POST /api/v1/resume-bridge`)
- Заголовки CORS: `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, GET, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key`.
- Тело запроса:
  ```json
  {
    "jobTitle": "Senior Frontend Engineer",
    "matchPercent": 64,
    "missingSkills": ["Next.js App Router", "Оптимизация Web Vitals", "PostgreSQL"],
    "vacancyDescription": "Полное описание вакансии...",
    "candidateName": "Анна"
  }
  ```
- Ответ `201 Created`:
  ```json
  {
    "code": "k9m2p4x7",
    "webUrl": "https://your-app.vercel.app/r/k9m2p4x7",
    "telegramUrl": "https://t.me/your_bot?start=rb_k9m2p4x7",
    "jobTitle": "Senior Frontend Engineer",
    "matchPercent": 64,
    "missingSkills": ["Next.js App Router", "Оптимизация Web Vitals", "PostgreSQL"],
    "expiresAt": "2027-01-11T12:00:00.000Z"
  }
  ```

### 5.4 Telegram-бот без текстовых команд
- Пользователь нажимает inline-кнопки (`callback_data`):
  - `m:sales`, `m:interview`, `m:custom`, `m:stats`, `m:link`
  - `s:meth:<CODE>`, `s:fmt:<FORMAT>`, `s:pers:<PERSONA>`
  - `i:dom:<DOMAIN>`, `i:fmt:<FORMAT>`
  - Во время тренировки: `t:hint`, `t:next`, `t:skill`, `t:finish`, `t:mcq:<IDX>`
- Текстовый ввод используется только как ответ на вопрос/клиента или при нажатии кнопки «Своя тема».
