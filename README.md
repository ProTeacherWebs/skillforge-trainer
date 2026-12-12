# SkillForge AI — Тренажёр профессиональных навыков

Интерактивный AI-тренажёр для развития навыков продаж, маркетинга и прохождения собеседований. Построен на **Next.js 16 (App Router)**, **Neon Serverless Postgres (Drizzle ORM)**, бесплатных AI-провайдерах (**Groq / Google Gemini / OpenRouter**) и нативном **Telegram Bot API** с поддержкой деплоя на **Vercel**.

---

## Возможности платформы

1. **Тренажёр продаж и маркетинга (`/sales`)**:
   - 12 методик: `PAS`, `AIDA`, `BAB`, `4P`, `4U`, `FAB`, `ACCA`, `PASTOR`, `QUEST`, `SLAP`, `STAR`, `HSO`.
   - 4 формата: симуляция общения с клиентом, отработка возражений, составление продающих текстов, презентация товара/услуги.
   - 4 характера клиента: скептичный, агрессивный, сомневающийся, заинтересованный.
   - Проверка соблюдения каждого шага методики и демонстрация улучшенного варианта ответа.
2. **Подготовка к собеседованиям (`/interview`)**:
   - Выбор направления, специализации и уровня (`Junior` / `Middle` / `Senior` / `Lead` / `Адаптивный`).
   - 5 форматов: свободный ответ, тест с вариантами (MCQ), симуляция реального интервью с уточняющими вопросами, практические кейсы, поиск и исправление ошибок.
   - Режим подготовки по тексту конкретной вакансии.
3. **Общий функционал**:
   - Текстовый и голосовой ввод ответов (Web Speech API + серверная транскрибация Groq Whisper).
   - Оценка 0–100 по 4 критериям, сильные и слабые стороны, рекомендации.
   - Дашборд со статистикой и графиками (`/dashboard`), история (`/history`), работа над ошибками (`/mistakes`), AI-план обучения (`/plan`), база знаний (`/knowledge`), конструктор сценариев (`/scenarios`), режим экзамена с таймером.
4. **Telegram-бот и открытое API для конструктора резюме (`/integrations`)**:
   - Управление в Telegram полностью через inline-кнопки без текстовых команд.
   - Открытое CORS API `POST /api/v1/resume-bridge` с выдачей коротких ссылок на веб-тренажёр (`/r/<code>`) и Telegram-бота (`?start=rb_<code>`).

---

## Пошаговая настройка внешних сервисов

### Шаг 1. База данных Neon Postgres
Проект БД `skillforge-trainer` в Neon уже создан и прописан в локальном `.env.local` (таблицы развёрнуты через Drizzle).
Чтобы посмотреть базу или скопировать строки подключения для Vercel:
1. Откройте [console.neon.tech](https://console.neon.tech) и войдите в аккаунт.
2. В левом меню выберите проект **skillforge-trainer**.
3. На главной странице проекта нажмите кнопку **Connect** (в правом верхнем углу блока ветки `main`).
4. В выпадающем списке **Connection string**:
   - С включённой галочкой **Connection pooling** скопируйте строку — это значение для `DATABASE_URL` (в домене будет `-pooler`).
   - С выключенной галочкой **Connection pooling** скопируйте строку — это значение для `DATABASE_URL_UNPOOLED`.

---

### Шаг 2. Бесплатный AI-ключ (Groq или Google Gemini)

#### Вариант A — Groq (рекомендуется: быстрый LLM + бесплатный голосовой Whisper)
1. Перейдите на [console.groq.com](https://console.groq.com) и нажмите **Sign In** (можно войти через Google или GitHub).
2. В левом вертикальном меню выберите **API Keys** (иконка ключа).
3. Нажмите кнопку **Create API Key**.
4. В поле **Display Name** введите `skillforge-ai` и нажмите **Submit**.
5. Нажмите **Copy** и вставьте ключ в переменную `GROQ_API_KEY` в файле `.env.local`.

#### Вариант B — Google Gemini (резервный или основной бесплатный провайдер)
1. Перейдите в [aistudio.google.com](https://aistudio.google.com) и войдите под Google-аккаунтом.
2. В левом меню нажмите **Get API key** → затем кнопку **Create API key**.
3. Выберите любой проект Google Cloud (или нажмите **Create API key in new project**).
4. Скопируйте полученный ключ и вставьте в `GEMINI_API_KEY` в `.env.local`.

---

### Шаг 3. Создание Telegram-бота через `@BotFather`
1. Откройте Telegram и найдите официального бота **@BotFather** (с синей галочкой верификации).
2. Нажмите **Start** (или отправьте `/start`).
3. Отправьте команду `/newbot`.
4. На вопрос о названии бота введите отображаемое имя, например: `SkillForge AI Тренажёр`.
5. На вопрос об username введите уникальное имя, оканчивающееся на `bot`, например: `skillforge_trainer_bot`.
6. `@BotFather` пришлёт сообщение со строкой вида `Use this token to access the HTTP API:` — скопируйте токен целиком (вида `1234567890:AAF...`) и вставьте в `TELEGRAM_BOT_TOKEN`.
7. Username без `@` (например, `skillforge_trainer_bot`) вставьте в `TELEGRAM_BOT_USERNAME`.

---

## Локальный запуск

1. Установите зависимости (если ещё не установлены):
   ```bash
   npm install
   ```
2. Проверьте `.env.local` (шаблон — в `.env.example`), заполнив минимум `GROQ_API_KEY` (или `GEMINI_API_KEY`) и при необходимости `TELEGRAM_BOT_TOKEN` + `TELEGRAM_BOT_USERNAME`.
3. Запустите веб-приложение:
   ```bash
   npm run dev
   ```
4. В отдельном терминале запустите локального Telegram-бота (режим long-polling без необходимости публичного домена):
   ```bash
   npm run bot:dev
   ```
5. Откройте [http://localhost:3000](http://localhost:3000).

---

## Деплой на Vercel

1. Перейдите на [vercel.com](https://vercel.com), войдите через GitHub и нажмите **Add New… → Project**.
2. Выберите репозиторий `ProTeacherWebs/skillforge-trainer` и нажмите **Import**.
3. Откройте вкладку **Environment Variables** и добавьте переменные:
   - `DATABASE_URL` — pooled-строка из Neon (`-pooler`).
   - `DATABASE_URL_UNPOOLED` — прямая строка из Neon.
   - `AUTH_SECRET` — любая случайная строка длиной от 32 символов.
   - `NEXT_PUBLIC_APP_URL` — итоговый URL вашего проекта на Vercel (например, `https://skillforge-trainer.vercel.app`).
   - `GROQ_API_KEY` и/или `GEMINI_API_KEY`.
   - `TELEGRAM_BOT_TOKEN` и `TELEGRAM_BOT_USERNAME`.
   - `TELEGRAM_WEBHOOK_SECRET` — произвольная секретная строка (например, `sf_secret_2026`).
4. Нажмите **Deploy**.
5. После успешного деплоя откройте на задеплоенном сайте страницу `/integrations` и нажмите кнопку **«Зарегистрировать Webhook на текущий URL»** (или вызовите `POST https://ваш-домен.vercel.app/api/telegram/setup`). Бот переключится на облачный webhook и будет работать 24/7 без дополнительного сервера.

---

## Интеграция с внешним конструктором резюме

Внешний сервис отправляет `POST`-запрос на `https://ваш-домен.vercel.app/api/v1/resume-bridge`:

```bash
curl -X POST https://ваш-домен.vercel.app/api/v1/resume-bridge \
  -H "Content-Type: application/json" \
  -d '{
    "jobTitle": "Senior Frontend Engineer",
    "matchPercent": 68,
    "missingSkills": ["Next.js App Router", "Оптимизация Web Vitals", "PostgreSQL"],
    "vacancyDescription": "Полный текст вакансии...",
    "candidateName": "Анна"
  }'
```

Ответ `201 Created`:
```json
{
  "code": "a1b2c3d4",
  "webUrl": "https://ваш-домен.vercel.app/r/a1b2c3d4",
  "telegramUrl": "https://t.me/your_bot?start=rb_a1b2c3d4",
  "jobTitle": "Senior Frontend Engineer",
  "matchPercent": 68,
  "missingSkills": ["Next.js App Router", "Оптимизация Web Vitals", "PostgreSQL"],
  "expiresAt": "2027-01-11T12:00:00.000Z"
}
```
