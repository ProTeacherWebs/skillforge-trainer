import type { DifficultyLevel, InterviewFormat } from "@/types/training";

export interface InterviewDomain {
  id: string;
  title: string;
  specializations: string[];
}

export const INTERVIEW_DOMAINS: InterviewDomain[] = [
  {
    id: "frontend",
    title: "Frontend-разработка",
    specializations: ["React / Next.js", "TypeScript / JavaScript", "Vue / Nuxt", "Web Performance & A11y"],
  },
  {
    id: "backend",
    title: "Backend-разработка",
    specializations: ["Node.js / NestJS", "Python / FastAPI / Django", "Go / Microservices", "SQL / PostgreSQL & System Design"],
  },
  {
    id: "fullstack",
    title: "Fullstack-разработка",
    specializations: ["Next.js + Postgres", "TypeScript End-to-End", "Архитектура веб-приложений"],
  },
  {
    id: "qa",
    title: "QA / Тестирование",
    specializations: ["Manual QA & Test Design", "Automation (Playwright / Cypress)", "API Testing & Performance"],
  },
  {
    id: "devops",
    title: "DevOps / SRE",
    specializations: ["Docker / Kubernetes", "CI/CD & Observability", "Cloud (AWS / GCP / Vercel)"],
  },
  {
    id: "data",
    title: "Data Science / Аналитика",
    specializations: ["Product Analytics (SQL / A/B)", "Data Engineering", "ML / LLM Engineering"],
  },
  {
    id: "product",
    title: "Product & Project Management",
    specializations: ["Product Manager", "Project Manager / Scrum", "Product Owner"],
  },
  {
    id: "design",
    title: "UX/UI и Продуктовый дизайн",
    specializations: ["Product Designer", "UX Research", "Design Systems"],
  },
  {
    id: "marketing_sales",
    title: "Маркетинг, Продажи и HR",
    specializations: ["B2B Sales / Account Manager", "Performance / Growth Marketing", "IT Recruiter / HRBP"],
  },
];

export const INTERVIEW_DIFFICULTIES: {
  id: DifficultyLevel;
  title: string;
  desc: string;
}[] = [
  { id: "junior", title: "Junior", desc: "Базовые концепции, типовые задачи и понимание основ" },
  { id: "middle", title: "Middle", desc: "Самостоятельные решения, edge-cases, оптимизация" },
  { id: "senior", title: "Senior", desc: "Архитектура, компромиссы, масштабирование и лидерство" },
  { id: "lead", title: "Lead / Staff", desc: "Системная стратегия, кросс-командные риски и бизнес-метрики" },
];

export const INTERVIEW_FORMATS: {
  id: InterviewFormat;
  title: string;
  desc: string;
  tag: string;
}[] = [
  {
    id: "open_question",
    title: "Свободный ответ",
    desc: "Развёрнутый ответ на технический, продуктовый или поведенческий вопрос с оценкой глубины.",
    tag: "Глубина",
  },
  {
    id: "mcq",
    title: "Тестирование с вариантами",
    desc: "Вопросы с 4 вариантами ответа, проверкой понимания деталей и разбором каждого варианта.",
    tag: "Квиз",
  },
  {
    id: "live_interview",
    title: "Симуляция реального собеседования",
    desc: "Интервьюер сохраняет контекст, цепляется за ваши формулировки и задаёт уточняющие вопросы.",
    tag: "Диалог",
  },
  {
    id: "practical_case",
    title: "Решение практических кейсов",
    desc: "Бизнес- или архитектурный сценарий с ограничениями, метриками и необходимостью выбрать решение.",
    tag: "Кейс",
  },
  {
    id: "bug_fix",
    title: "Поиск и исправление ошибок",
    desc: "Предложенное решение с заложенными багами или дефектами логики — найдите ошибки и исправьте.",
    tag: "Аудит",
  },
];
