import { DashboardView } from "@/components/dashboard/dashboard-view";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Дашборд прогресса
        </h1>
        <p className="text-sm text-secondary">
          Статистика тренировок, динамика оценки 0–100, адаптивная сложность и пробелы
        </p>
      </div>
      <DashboardView />
    </div>
  );
}
