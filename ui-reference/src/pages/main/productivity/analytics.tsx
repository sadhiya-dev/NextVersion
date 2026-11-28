import { PageMeta } from "@/components/shared/page-meta";
import { Card } from "@/components/ui/card";
import { useTheme } from "@/contexts";
import { useProductivity } from "@/hooks/use-productivity";
import {
  currentStreak,
  currentWeekDateKeys,
  dateKey,
  longestStreak,
  recentDateKeys,
} from "@/features/productivity/dates";
import { categories } from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import { BarChartIcon, BoltIcon, CheckCircleIcon, TargetIcon } from "@/icons";
import type { ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { useMemo, useState } from "react";
import { CategoryBadge, EmptyState, PageHeading, SummaryCard } from "./shared";

const chartColors = ["#7c3aed", "#3b82f6", "#10b981", "#f59e0b", "#ec4899"];

export default function AnalyticsPage() {
  const { data } = useProductivity();
  const { theme } = useTheme();
  const t = useTranslations("nextversion");
  const [now] = useState(() => new Date());
  const today = dateKey(now);
  const week = currentWeekDateKeys();
  const monthStart = dateKey(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthDays = recentDateKeys(30);
  const monthElapsed = now.getDate();
  const monthCompletions = data.habits.reduce(
    (total, habit) =>
      total +
      habit.completions.filter(
        (completion) => completion >= monthStart && completion <= today,
      ).length,
    0,
  );
  const tasksCompleted = data.tasks.filter(
    (task) =>
      task.completedAt &&
      task.completedAt >= monthStart &&
      task.completedAt <= today,
  ).length;
  const tasksPlannedThisMonth = data.tasks.filter(
    (task) =>
      (task.dueDate >= monthStart && task.dueDate <= today) ||
      Boolean(task.completedAt && task.completedAt >= monthStart),
  ).length;
  const monthlyPossible =
    data.habits.length * monthElapsed + tasksPlannedThisMonth;
  const productivity = monthlyPossible
    ? Math.round(((monthCompletions + tasksCompleted) / monthlyPossible) * 100)
    : 0;
  const currentStreakValue = Math.max(
    0,
    ...data.habits.map((habit) => currentStreak(habit.completions)),
  );
  const longestStreakValue = Math.max(
    0,
    ...data.habits.map((habit) => longestStreak(habit.completions)),
  );

  const weeklyValues = week.map((day) => {
    const done = data.habits.reduce(
      (total, habit) => total + Number(habit.completions.includes(day)),
      0,
    );
    return data.habits.length
      ? Math.round((done / data.habits.length) * 100)
      : 0;
  });
  const monthlyValues = monthDays.map((day) => {
    const done = data.habits.reduce(
      (total, habit) => total + Number(habit.completions.includes(day)),
      0,
    );
    return data.habits.length
      ? Math.round((done / data.habits.length) * 100)
      : 0;
  });
  const categoryValues = categories.map((category) =>
    data.habits.reduce(
      (total, habit) =>
        total +
        (habit.category === category
          ? habit.completions.filter(
              (completion) => completion >= monthStart && completion <= today,
            ).length
          : 0),
      0,
    ),
  );
  const categoryTotal = categoryValues.reduce(
    (total, value) => total + value,
    0,
  );

  const baseChartOptions = useMemo<ApexOptions>(
    () => ({
      chart: {
        fontFamily: "Outfit, sans-serif",
        toolbar: { show: false },
        zoom: { enabled: false },
      },
      dataLabels: { enabled: false },
      grid: {
        borderColor: theme === "dark" ? "#273244" : "#eef0f4",
        strokeDashArray: 4,
      },
      xaxis: {
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: {
          style: {
            colors: theme === "dark" ? "#9ca3af" : "#6b7280",
            fontFamily: "Outfit, sans-serif",
          },
        },
      },
      yaxis: {
        min: 0,
        max: 100,
        tickAmount: 4,
        labels: {
          formatter: (value) => `${Math.round(value)}%`,
          style: {
            colors: theme === "dark" ? "#9ca3af" : "#6b7280",
            fontFamily: "Outfit, sans-serif",
          },
        },
      },
      tooltip: { theme },
    }),
    [theme],
  );

  const weeklyOptions = useMemo<ApexOptions>(
    () => ({
      ...baseChartOptions,
      chart: { ...baseChartOptions.chart, type: "bar" },
      colors: [chartColors[0]],
      plotOptions: {
        bar: { borderRadius: 6, columnWidth: "42%", distributed: false },
      },
      xaxis: {
        ...baseChartOptions.xaxis,
        categories: week.map((day) =>
          new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(
            new Date(`${day}T12:00:00`),
          ),
        ),
      },
    }),
    [baseChartOptions, week],
  );

  const monthlyOptions = useMemo<ApexOptions>(
    () => ({
      ...baseChartOptions,
      chart: { ...baseChartOptions.chart, type: "area" },
      colors: [chartColors[1]],
      stroke: { curve: "smooth", width: 3 },
      fill: {
        type: "gradient",
        gradient: { opacityFrom: 0.3, opacityTo: 0.02 },
      },
      markers: { size: 2, hover: { size: 5 } },
      xaxis: {
        ...baseChartOptions.xaxis,
        categories: monthDays.map((day, index) =>
          index % 5 === 0 || index === monthDays.length - 1
            ? new Date(`${day}T12:00:00`).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : "",
        ),
      },
    }),
    [baseChartOptions, monthDays],
  );

  const donutOptions = useMemo<ApexOptions>(
    () => ({
      chart: { fontFamily: "Outfit, sans-serif", type: "donut" },
      labels: categories.map((category) =>
        t(`categories.${category.toLowerCase()}`),
      ),
      colors: chartColors,
      dataLabels: { enabled: false },
      legend: { show: false },
      stroke: { width: 3, colors: [theme === "dark" ? "#111827" : "#fff"] },
      plotOptions: {
        pie: {
          donut: {
            size: "72%",
            labels: {
              show: true,
              total: {
                show: true,
                label: t("analytics.completions"),
                formatter: () => String(categoryTotal),
              },
            },
          },
        },
      },
      tooltip: { theme },
    }),
    [categoryTotal, t, theme],
  );

  const hasActivity = data.habits.length > 0 || data.tasks.length > 0;

  return (
    <>
      <PageMeta
        title={`${t("analytics.title")} | NextVersion`}
        description={t("analytics.description")}
      />
      <PageHeading
        title={t("analytics.title")}
        description={t("analytics.description")}
      />
      {!hasActivity ? (
        <EmptyState
          title={t("analytics.emptyTitle")}
          description={t("analytics.emptyDescription")}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label={t("analytics.productivity")}
              value={`${productivity}%`}
              caption={t("analytics.thisMonth")}
              icon={<TargetIcon className="size-5" />}
              tone="violet"
            />
            <SummaryCard
              label={t("analytics.tasksCompleted")}
              value={tasksCompleted}
              caption={t("analytics.thisMonth")}
              icon={<CheckCircleIcon className="size-5" />}
              tone="green"
            />
            <SummaryCard
              label={t("analytics.currentStreak")}
              value={currentStreakValue}
              caption={t("analytics.days")}
              icon={<BoltIcon className="size-5" />}
              tone="amber"
            />
            <SummaryCard
              label={t("analytics.longestStreak")}
              value={longestStreakValue}
              caption={t("analytics.days")}
              icon={<BarChartIcon className="size-5" />}
              tone="blue"
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Card className="gap-3 p-4 shadow-theme-xs">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  {t("analytics.weeklyHabits")}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {t("analytics.weeklyDescription")}
                </p>
              </div>
              {data.habits.length === 0 ? (
                <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  {t("analytics.noHabitData")}
                </p>
              ) : (
                <ReactApexChart
                  type="bar"
                  height={240}
                  options={weeklyOptions}
                  series={[
                    { name: t("analytics.completionRate"), data: weeklyValues },
                  ]}
                />
              )}
            </Card>

            <Card className="gap-3 p-4 shadow-theme-xs">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  {t("analytics.monthlyProgress")}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {t("analytics.monthlyDescription")}
                </p>
              </div>
              {data.habits.length === 0 ? (
                <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  {t("analytics.noHabitData")}
                </p>
              ) : (
                <ReactApexChart
                  type="area"
                  height={240}
                  options={monthlyOptions}
                  series={[
                    {
                      name: t("analytics.completionRate"),
                      data: monthlyValues,
                    },
                  ]}
                />
              )}
            </Card>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Card className="gap-3 p-4 shadow-theme-xs">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  {t("analytics.categoryProgress")}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {t("analytics.monthlyDescription")}
                </p>
              </div>
              {categoryTotal === 0 ? (
                <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  {t("analytics.noCategoryData")}
                </p>
              ) : (
                <div className="grid items-center gap-4 sm:grid-cols-2">
                  <ReactApexChart
                    type="donut"
                    height={210}
                    options={donutOptions}
                    series={categoryValues}
                  />
                  <ul className="space-y-3">
                    {categories.map((category, index) => {
                      const percentage = categoryTotal
                        ? Math.round(
                            (categoryValues[index] / categoryTotal) * 100,
                          )
                        : 0;
                      return (
                        <li
                          key={category}
                          className="flex items-center justify-between gap-2"
                        >
                          <CategoryBadge category={category} />
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {percentage}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </Card>
            <Card className="gap-3 p-4 shadow-theme-xs">
              <h2 className="font-semibold text-gray-900 dark:text-white">
                {t("analytics.activitySummary")}
              </h2>
              <div className="space-y-3">
                {categories.map((category, index) => (
                  <div
                    key={category}
                    className="flex items-center justify-between gap-4"
                  >
                    <CategoryBadge category={category} />
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                      {categoryValues[index]} {t("analytics.completions")}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
