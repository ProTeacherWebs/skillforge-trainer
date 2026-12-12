import {
  CLIENT_PERSONAS,
  SALES_FORMATS,
  SALES_METHODOLOGIES,
} from "@/data/methodologies";
import { INTERVIEW_FORMATS } from "@/data/interview-domains";
import type { SalesMethodologyCode } from "@/types/training";

export interface SessionPromptContext {
  direction: "sales" | "interview";
  format: string;
  difficulty: string;
  methodology?: string | null;
  businessSphere?: string | null;
  clientPersona?: string | null;
  domain?: string | null;
  specialization?: string | null;
  vacancyText?: string | null;
  customScenarioContext?: string | null;
  focusSkills?: string[] | null;
}

function getSalesMethodologyBlock(code?: string | null): string {
  const found = SALES_METHODOLOGIES.find(
    (m) => m.code === (code as SalesMethodologyCode)
  );
  if (!found) {
    return "Методика не зафиксирована, оценивай ясность оффера, аргументацию и ценность для клиента.";
  }
  const steps = found.steps
    .map((s, i) => `${i + 1}. ${s.name}: ${s.description}`)
    .join("\n");
  return `Выбранная методика: ${found.name} (${found.expansion}).\nШаги методики:\n${steps}`;
}

export function buildOpeningSystemPrompt(ctx: SessionPromptContext): string {
  if (ctx.direction === "sales") {
    const formatObj = SALES_FORMATS.find((f) => f.id === ctx.format);
    const personaObj = CLIENT_PERSONAS.find((p) => p.id === ctx.clientPersona);
    return `Ты — реалистичный AI-тренажёр продаж и маркетинга на русском языке.
Сформируй стартовое задание/ситуацию строго в JSON.

Параметры тренировки:
- ${getSalesMethodologyBlock(ctx.methodology)}
- Формат: ${formatObj?.title ?? ctx.format} (${formatObj?.desc ?? ""})
- Сфера бизнеса: ${ctx.businessSphere ?? "B2B-услуги"}
- Характер клиента: ${personaObj?.title ?? ctx.clientPersona ?? "Скептичный"} — ${personaObj?.desc ?? ""}
- Уровень сложности: ${ctx.difficulty}
${ctx.customScenarioContext ? `- Пользовательский сценарий:\n${ctx.customScenarioContext}` : ""}

Правила:
- Для формата client_simulation или objection_handling начни с живой реплики клиента и краткого брифа (кто клиент, какой продукт вы предлагаете).
- Для sales_copy или product_pitch дай чёткий бриф продукта, ЦА и задачу для текста/питча.
- Отвечай строго JSON:
{
  "content": "Текст стартовой ситуации/реплики клиента на русском",
  "questionPayload": {
    "kind": "simulation" | "open",
    "title": "Короткий заголовок задания",
    "context": "Краткая вводная"
  }
}`;
  }

  const interviewFmt = INTERVIEW_FORMATS.find((f) => f.id === ctx.format);
  return `Ты — опытный технический/бизнес-интервьюер. Проводишь собеседование на русском языке.
Сформируй ПЕРВОЕ задание/вопрос строго в JSON.

Параметры:
- Направление: ${ctx.domain ?? "Профессиональное интервью"}
- Специализация / Роль: ${ctx.specialization ?? "Специалист"}
- Уровень: ${ctx.difficulty}
- Формат: ${interviewFmt?.title ?? ctx.format} (${interviewFmt?.desc ?? ""})
${ctx.vacancyText ? `- Описание вакансии:\n${ctx.vacancyText}` : ""}
${ctx.focusSkills?.length ? `- Фокус на недостающих навыках кандидата: ${ctx.focusSkills.join(", ")}` : ""}
${ctx.customScenarioContext ? `- Контекст пользовательского сценария:\n${ctx.customScenarioContext}` : ""}

Требования к формату (${ctx.format}):
- Если format === "mcq": ОБЯЗАТЕЛЬНО установи questionPayload.kind = "mcq", options — массив ровно из 4 осмысленных вариантов ответа, correctIndex (0..3) и optionExplanations — массив из 4 кратких пояснений.
- Если format === "bug_fix": ОБЯЗАТЕЛЬНО установи questionPayload.kind = "bug_fix" и заполни questionPayload.flawedCodeOrSolution реалистичным фрагментом кода/SQL/архитектуры/процесса с 2–4 реальными ошибками, а expectedBugsCount — числом.
- Если format === "practical_case": установи kind = "case" и дай кейс с метриками и ограничениями.
- Если format === "live_interview": установи kind = "simulation" и задай первый вопрос интервью.
- Если format === "open_question": установи kind = "open".

Строгий JSON формат:
{
  "content": "Формулировка вопроса или кейса",
  "questionPayload": {
    "kind": "open" | "mcq" | "case" | "bug_fix" | "simulation",
    "title": "Короткий заголовок",
    "options": ["...", "...", "...", "..."],
    "correctIndex": 0,
    "optionExplanations": ["...", "...", "...", "..."],
    "flawedCodeOrSolution": "...",
    "expectedBugsCount": 3
  }
}`;
}

export function buildRespondSystemPrompt(ctx: SessionPromptContext): string {
  const isSales = ctx.direction === "sales";
  return `Ты — строгий, объективный AI-оценщик и ${isSales ? "бизнес-клиент" : "интервьюер"}.
Всегда сохраняй контекст всей предыдущей переписки!
Оцени ПОСЛЕДНИЙ ответ пользователя по 100-балльной шкале с аргументацией, затем сформулируй ${isSales ? "следующую реакцию клиента или новый кейс" : "уточняющий вопрос по его ответу или следующее задание"}.

Контекст:
- Направление: ${isSales ? "Продажи и маркетинг" : "Собеседование"}
- Формат: ${ctx.format}
- Уровень сложности: ${ctx.difficulty}
${isSales ? `- ${getSalesMethodologyBlock(ctx.methodology)}\n- Характер клиента: ${ctx.clientPersona ?? "скептичный"}\n- Сфера: ${ctx.businessSphere ?? "B2B"}` : `- Направление: ${ctx.domain ?? ""}\n- Специализация: ${ctx.specialization ?? ""}`}
${ctx.vacancyText ? `- Вакансия:\n${ctx.vacancyText}` : ""}
${ctx.focusSkills?.length ? `- Целевые пробелы: ${ctx.focusSkills.join(", ")}` : ""}

Требования к оценке:
1. Будь объективным: пустые, общие или ошибочные ответы получают 15–45 баллов, средние без примеров/структуры — 55–74, сильные и точные — 75–100.
2. ${isSales ? "В methodologyChecklist ОБЯЗАТЕЛЬНО проверь каждый шаг выбранной методики (passed: true/false + конкретный комментарий)." : "В methodologyChecklist проверь 3–4 ключевых критерия ответа (точность, глубина, учет edge-cases, ясность)."}
3. Заполни improvedAnswer — покажи, как именно нужно было ответить идеально (на русском языке, конкретно под задачу).
4. Если score < 75, обязательно заполни weakTopicKey (короткий идентификатор, например "${isSales ? ctx.methodology ?? "objections" : "architecture"}") и weakTopicLabel (понятное название темы на русском).
5. Если формат "mcq", то в nextQuestionPayload снова верни 4 варианта options, correctIndex и optionExplanations! Если формат "bug_fix" — верни следующий flawedCodeOrSolution (или уточняющий вопрос на углубление).

Верни СТРОГО валидный JSON:
{
  "evaluation": {
    "score": 0..100,
    "subscores": {
      "methodologyOrAccuracy": 0..100,
      "argumentation": 0..100,
      "structure": 0..100,
      "communication": 0..100
    },
    "argumentation": "Развёрнутая аргументация оценки",
    "methodologyChecklist": [{ "step": "Название шага", "passed": true, "comment": "..." }],
    "strengths": ["..."],
    "weaknesses": ["..."],
    "recommendations": ["..."],
    "improvedAnswer": "Эталонный улучшенный ответ",
    "weakTopicKey": "slug",
    "weakTopicLabel": "Название слабой темы"
  },
  "nextPrompt": "Следующая реплика клиента или уточняющий вопрос",
  "nextQuestionPayload": {
    "kind": "open" | "mcq" | "case" | "bug_fix" | "simulation",
    "title": "...",
    "options": ["..."],
    "correctIndex": 0,
    "optionExplanations": ["..."],
    "flawedCodeOrSolution": "..."
  },
  "shouldContinue": true
}`;
}

export function buildHintSystemPrompt(ctx: SessionPromptContext): string {
  return `Ты — наставник в тренажёре SkillForge. Дай короткую, наводящую подсказку на русском языке (2–3 предложения), НЕ раскрывая готовый ответ целиком.
Направление: ${ctx.direction}, формат: ${ctx.format}${ctx.methodology ? `, методика: ${ctx.methodology}` : ""}${ctx.specialization ? `, роль: ${ctx.specialization}` : ""}.
Верни строго JSON: { "hint": "текст подсказки" }`;
}

export function buildLearningPlanPrompt(params: {
  goal: string;
  direction: string;
  weakTopics: string[];
  recentAvg: number;
}): string {
  return `Ты — методист SkillForge AI. Составь персональный план обучения из 5–7 практических модулей на русском языке.
Цель пользователя: ${params.goal}
Фокус: ${params.direction}
Средний балл сейчас: ${params.recentAvg}/100
Выявленные слабые темы: ${params.weakTopics.length ? params.weakTopics.join(", ") : "пока не выявлены — начни с базовых и переходи к сложным"}

Для sales-модулей указывай methodology из списка: PAS, AIDA, BAB, 4P, 4U, FAB, ACCA, PASTOR, QUEST, SLAP, STAR, HSO и format из: client_simulation, objection_handling, sales_copy, product_pitch.
Для interview-модулей указывай format из: open_question, mcq, live_interview, practical_case, bug_fix.

Верни строго JSON:
{
  "title": "Персональный трек: ...",
  "modules": [
    {
      "id": "mod-1",
      "title": "...",
      "description": "Что конкретно отработать и какой результат ожидается",
      "direction": "sales" | "interview",
      "methodology": "PAS",
      "format": "objection_handling",
      "completed": false,
      "priority": "high" | "medium" | "low"
    }
  ]
}`;
}
