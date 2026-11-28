import { PageMeta } from "@/components/shared/page-meta";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useProductivity } from "@/hooks/use-productivity";
import {
  currentWeekDateKeys,
  dateKey,
  formatDate,
} from "@/features/productivity/dates";
import { categories } from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import { BarChartIcon, CheckCircleIcon, ListIcon, TargetIcon } from "@/icons";
import { useState } from "react";
import { Link } from "react-router";
import { CategoryBadge, ProgressLine, SummaryCard } from "./shared";

export default function ProductivityDashboard() {
  const { data, toggleHabitCompletion } = useProductivity();
  const t = useTranslations("nextversion");
  const [today] = useState(() => dateKey(new Date()));
  const week = currentWeekDateKeys();
  const todaysHabits = data.habits;
  const completedHabits = todaysHabits.filter((habit) =>
    habit.completions.includes(today),
  ).length;
  const todayProgress = todaysHabits.length
    ? Math.round((completedHabits / todaysHabits.length) * 100)
    : 0;
  const todaysTasks = data.tasks.filter((task) => task.dueDate === today);
  const completedTasks = todaysTasks.filter((task) => task.completedAt).length;
  const activeGoals = data.goals.filter((goal) => goal.progress < 100);
  const weekProgress = week.map((day) => {
    const count = data.habits.filter((habit) =>
      habit.completions.includes(day),
    ).length;
    return {
      day,
      count,
      percentage: data.habits.length
        ? Math.round((count / data.habits.length) * 100)
        : 0,
    };
  });
  const totalWeekCompletions = weekProgress.reduce(
    (total, item) => total + item.count,
    0,
  );
  const elapsedWeekDays = week.filter((day) => day <= today).length;
  const weekPossible = data.habits.length * elapsedWeekDays;
  const weekRate = weekPossible
    ? Math.round((totalWeekCompletions / weekPossible) * 100)
    : 0;

  return (
    <>
      <PageMeta
        title={`${t("dashboard.title")} | NextVersion`}
        description={t("dashboard.description")}
      />
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
            {t("dashboard.welcome")}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {t("dashboard.description")}
          </p>
        </div>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
          {formatDate(today, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>

      <section className="relative isolate mb-4 overflow-hidden rounded-2xl bg-gradient-to-r from-violet-100 via-indigo-50 to-sky-100 px-5 py-4 sm:px-6 sm:py-5 dark:from-violet-950/60 dark:via-indigo-950/50 dark:to-slate-900">
        <img
          src="/images/NextVersion-Welcome-Mountain.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 size-full object-cover object-[center_38%] dark:opacity-25"
        />
        <div className="relative">
          <p className="text-sm font-semibold tracking-wide text-violet-700 dark:text-violet-300">
            {t("tagline")}
          </p>
          <h2 className="mt-1 max-w-xl text-xl font-semibold text-gray-900 sm:text-2xl dark:text-white">
            {t("dashboard.hero")}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-gray-600 dark:text-gray-300">
            {t("dashboard.heroDescription")}
          </p>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label={t("dashboard.todayProgress")}
          value={`${todayProgress}%`}
          caption={t("dashboard.completedOf", {
            completed: completedHabits,
            total: todaysHabits.length,
          })}
          icon={<CheckCircleIcon className="size-5" />}
          tone="violet"
        />
        <SummaryCard
          label={t("dashboard.habitsCompleted")}
          value={`${completedHabits} / ${todaysHabits.length}`}
          caption={t("dashboard.today")}
          icon={<CheckCircleIcon className="size-5" />}
          tone="green"
        />
        <SummaryCard
          label={t("dashboard.tasksDone")}
          value={`${completedTasks} / ${todaysTasks.length}`}
          caption={t("dashboard.tasksDueToday")}
          icon={<ListIcon className="size-5" />}
          tone="blue"
        />
        <SummaryCard
          label={t("dashboard.activeGoals")}
          value={activeGoals.length}
          caption={t("dashboard.keepGoing")}
          icon={<TargetIcon className="size-5" />}
          tone="amber"
        />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card className="gap-3 p-4 shadow-theme-xs xl:col-span-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                {t("dashboard.todaysHabits")}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {t("dashboard.completedOf", {
                  completed: completedHabits,
                  total: todaysHabits.length,
                })}
              </p>
            </div>
            <Link
              to="/habits"
              className="text-sm font-medium text-violet-700 hover:text-violet-800 dark:text-violet-300"
            >
              {t("common.seeAll")}
            </Link>
          </div>
          {todaysHabits.length === 0 ? (
            <div className="rounded-xl bg-gray-50 px-4 py-6 text-center dark:bg-white/3">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("dashboard.noHabits")}
              </p>
              <Link
                to="/habits"
                className="mt-2 inline-flex text-sm font-medium text-violet-700 hover:text-violet-800 dark:text-violet-300"
              >
                {t("dashboard.addFirstHabit")}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {todaysHabits.slice(0, 6).map((habit) => {
                const done = habit.completions.includes(today);
                return (
                  <li
                    key={habit.id}
                    className="flex items-center gap-3 py-2 first:pt-1 last:pb-1"
                  >
                    <Checkbox
                      checked={done}
                      aria-label={`${habit.name}, ${t("habits.markComplete")}`}
                      onCheckedChange={() => toggleHabitCompletion(habit.id)}
                    />
                    <span
                      className={`min-w-0 flex-1 truncate text-sm font-medium ${
                        done
                          ? "text-gray-400 line-through dark:text-gray-500"
                          : "text-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {habit.name}
                    </span>
                    <CategoryBadge category={habit.category} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="gap-3 p-4 shadow-theme-xs xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                {t("dashboard.weeklyProgress")}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {t("dashboard.habitCompletion")}
              </p>
            </div>
            <BarChartIcon className="size-5 text-violet-500" />
          </div>
          {weekPossible === 0 ? (
            <div className="flex min-h-32 items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400">
              {t("dashboard.addHabitsForProgress")}
            </div>
          ) : (
            <>
              <div className="flex h-32 items-end justify-between gap-2 pt-2">
                {weekProgress.map(({ day, percentage }) => {
                  const shortDay = new Intl.DateTimeFormat(undefined, {
                    weekday: "short",
                  }).format(new Date(`${day}T12:00:00`));
                  return (
                    <div
                      key={day}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div className="flex h-full w-full items-end rounded-t-md bg-violet-50 dark:bg-violet-500/10">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-violet-600 to-violet-400 transition-[height]"
                          style={{ height: `${Math.max(percentage, 3)}%` }}
                          title={`${percentage}%`}
                        />
                      </div>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {shortDay.slice(0, 2)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {t("dashboard.thisWeek")}
                </span>
                <span className="text-lg font-semibold text-gray-900 dark:text-white">
                  {weekRate}%
                </span>
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="gap-3 p-4 shadow-theme-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {t("dashboard.currentGoals")}
            </h2>
            <Link
              to="/goals"
              className="text-sm font-medium text-violet-700 hover:text-violet-800 dark:text-violet-300"
            >
              {t("common.seeAll")}
            </Link>
          </div>
          {activeGoals.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              {t("dashboard.noGoals")}
            </p>
          ) : (
            <ul className="space-y-3">
              {activeGoals.slice(0, 4).map((goal) => (
                <li key={goal.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                      {goal.title}
                    </span>
                    <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                      {goal.progress}%
                    </span>
                  </div>
                  <ProgressLine value={goal.progress} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="gap-3 p-4 shadow-theme-xs">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            {t("dashboard.categoryActivity")}
          </h2>
          <div className="space-y-2.5">
            {categories.map((category) => {
              const categoryHabits = data.habits.filter(
                (habit) => habit.category === category,
              );
              const count = categoryHabits.reduce(
                (total, habit) =>
                  total + Number(habit.completions.includes(today)),
                0,
              );
              const percentage = categoryHabits.length
                ? Math.round((count / categoryHabits.length) * 100)
                : 0;
              return (
                <div key={category} className="flex items-center gap-3">
                  <CategoryBadge category={category} />
                  <div className="min-w-0 flex-1">
                    <ProgressLine value={percentage} />
                </div>
                  <span className="w-10 text-end text-xs text-gray-500 dark:text-gray-400">
                    {count} / {categoryHabits.length}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}
