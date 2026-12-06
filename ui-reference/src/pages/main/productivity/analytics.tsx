import { Card } from "@/components/ui/card";
import { useTheme } from "@/contexts";
import {
  addDays,
  dateKey,
  formatDate,
  isHabitScheduledOn,
} from "@/features/productivity/dates";
import {
  categories,
  type Habit,
  type Priority,
} from "@/features/productivity/types";
import { useProductivity } from "@/hooks/use-productivity";
import { useTranslations } from "@/i18n";
import {
  BarChartIcon,
  BoltIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  FlagIcon,
  LineChartIcon,
  PieChartIcon,
  StarIcon,
  TargetIcon,
} from "@/icons";
import type { ApexOptions } from "apexcharts";
import { useState, type ReactNode } from "react";
import ReactApexChart from "react-apexcharts";

type DateRange = "week" | "last7" | "month" | "last30" | "last90" | "year";
type ChartMode = "line" | "bar" | "pie";

function isDateRange(value: string): value is DateRange {
  return (
    value === "week" ||
    value === "last7" ||
    value === "month" ||
    value === "last30" ||
    value === "last90" ||
    value === "year"
  );
}

type DailyHabitStat = {
  key: string;
  label: string;
  completed: number;
  eligible: number;
  rate: number;
};

type TrendPoint = {
  label: string;
  tooltipDate: string;
  value: number;
  detail?: string;
};

function percentage(value: number, total: number) {
  return total ? Math.round((value / total) * 100) : 0;
}

function getRangeStart(range: DateRange, now: Date) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === "week") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  } else if (range === "month") {
    start.setDate(1);
  } else if (range === "last7") {
    start.setDate(start.getDate() - 6);
  } else if (range === "last30") {
    start.setDate(start.getDate() - 29);
  } else if (range === "last90") {
    start.setDate(start.getDate() - 89);
  } else {
    start.setMonth(0, 1);
  }
  return dateKey(start);
}

function getDateKeys(start: string, end: string) {
  const dates: string[] = [];
  for (
    let cursor = new Date(`${start}T12:00:00`);
    dateKey(cursor) <= end;
    cursor = addDays(cursor, 1)
  ) {
    dates.push(dateKey(cursor));
  }
  return dates;
}

function dateLabel(key: string) {
  return formatDate(key, { month: "short", day: "numeric" });
}

function mondayKey(key: string) {
  const date = new Date(`${key}T12:00:00`);
  return dateKey(addDays(date, -((date.getDay() + 6) % 7)));
}

function getWeeklyBuckets<T extends { key: string }>(days: T[]) {
  const weeks = new Map<string, { start: string; end: string; days: T[] }>();

  for (const day of days) {
    const weekKey = mondayKey(day.key);
    const week = weeks.get(weekKey);
    if (week) {
      week.start = day.key < week.start ? day.key : week.start;
      week.end = day.key > week.end ? day.key : week.end;
      week.days.push(day);
    } else {
      weeks.set(weekKey, { start: day.key, end: day.key, days: [day] });
    }
  }

  return [...weeks.values()];
}

function getHabitStreaks(habit: Habit, dates: string[]) {
  const completed = new Set(habit.completions);
  const scheduled = dates.filter(
    (key) =>
      key >= habit.createdAt &&
      isHabitScheduledOn(habit, new Date(`${key}T12:00:00`)),
  );
  let current = 0;
  for (let index = scheduled.length - 1; index >= 0; index -= 1) {
    if (!completed.has(scheduled[index])) break;
    current += 1;
  }

  let best = 0;
  let streak = 0;
  for (const key of scheduled) {
    if (completed.has(key)) {
      streak += 1;
      best = Math.max(best, streak);
    } else {
      streak = 0;
    }
  }
  return { current, best };
}

function baseChartOptions(theme: "light" | "dark", color = "#7c3aed") {
  const axisColor = theme === "dark" ? "#9ca3af" : "#6b7280";
  return {
    chart: {
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true, speed: 300 },
      foreColor: axisColor,
      parentHeightOffset: 0,
    },
    colors: [color],
    dataLabels: { enabled: false },
    tooltip: { theme },
  };
}

function lineOptions(
  points: TrendPoint[],
  theme: "light" | "dark",
  isPercentage: boolean,
): ApexOptions {
  const base = baseChartOptions(theme);
  return {
    ...base,
    chart: {
      ...base.chart,
      type: "line",
      animations: { enabled: false },
    },
    stroke: { curve: "straight", width: 3, colors: ["#7c3aed"] },
    markers: {
      size: 4,
      colors: ["#7c3aed"],
      strokeColors: theme === "dark" ? "#111827" : "#ffffff",
      strokeWidth: 2,
      hover: { size: 6 },
    },
    grid: {
      show: true,
      borderColor: theme === "dark" ? "#374151" : "#ede9fe",
      strokeDashArray: 4,
      padding: { left: 2, right: 6, top: 4, bottom: -8 },
    },
    xaxis: {
      categories: points.map((point) => point.label),
      tickAmount: Math.min(5, points.length),
      labels: {
        style: {
          colors: theme === "dark" ? "#9ca3af" : "#6b7280",
          fontSize: "10px",
        },
        hideOverlappingLabels: true,
        rotate: 0,
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      max: isPercentage
        ? 100
        : Math.max(1, ...points.map((point) => point.value)),
      tickAmount: 5,
      forceNiceScale: !isPercentage,
      labels: {
        show: true,
        minWidth: 24,
        style: {
          colors: theme === "dark" ? "#9ca3af" : "#6b7280",
          fontSize: "10px",
        },
        formatter: (value) =>
          `${Math.round(Number(value ?? 0))}${isPercentage ? "%" : ""}`,
      },
    },
    legend: { show: false },
    tooltip: {
      theme,
      x: {
        formatter: (value, options) =>
          points[options?.dataPointIndex ?? -1]?.tooltipDate ??
          String(value ?? ""),
      },
      y: {
        formatter: (value, options) => {
          const point = points[options?.dataPointIndex ?? -1];
          const formatted = `${Math.round(Number(value ?? 0))}${isPercentage ? "%" : ""}`;
          return point?.detail ? `${formatted} · ${point.detail}` : formatted;
        },
      },
    },
  };
}

function barOptions(
  labels: string[],
  max: number,
  theme: "light" | "dark",
  stacked = false,
): ApexOptions {
  const base = baseChartOptions(theme);
  return {
    ...base,
    chart: { ...base.chart, type: "bar", stacked },
    colors: stacked ? ["#7c3aed", "#ddd6fe"] : ["#8b5cf6"],
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
        barHeight: "48%",
      },
    },
    grid: { show: false, padding: { left: 0, right: 0, top: -8, bottom: -8 } },
    xaxis: {
      categories: labels,
      min: 0,
      max: Math.max(1, max),
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        maxWidth: 88,
        style: {
          colors: theme === "dark" ? "#d1d5db" : "#4b5563",
          fontSize: "10px",
        },
      },
    },
    legend: stacked
      ? {
          show: true,
          position: "bottom",
          fontSize: "10px",
          markers: { size: 5 },
          itemMargin: { horizontal: 5, vertical: 0 },
        }
      : { show: false },
  };
}

function donutOptions(
  labels: [string, string],
  rate: number,
  theme: "light" | "dark",
): ApexOptions {
  const base = baseChartOptions(theme);
  const axisColor = theme === "dark" ? "#9ca3af" : "#6b7280";
  return {
    ...base,
    chart: { ...base.chart, type: "donut" },
    labels,
    colors: ["#7c3aed", "#e9ddff"],
    legend: { show: false },
    dataLabels: { enabled: false },
    stroke: {
      width: 2,
      colors: [theme === "dark" ? "#111827" : "#ffffff"],
    },
    plotOptions: {
      pie: {
        donut: {
          size: "76%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "",
              color: axisColor,
              formatter: () => `${rate}%`,
            },
          },
        },
      },
    },
  };
}

function ChartEmpty({ children }: { children: string }) {
  return (
    <div className="flex h-[148px] items-center justify-center rounded-xl bg-violet-50/70 px-3 text-center text-xs text-gray-500 dark:bg-violet-950/20 dark:text-gray-400">
      {children}
    </div>
  );
}

function DataLegend({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="flex min-w-0 items-center gap-2 text-gray-600 dark:text-gray-300">
        <span className={`size-2.5 shrink-0 rounded-full ${color}`} />
        <span className="truncate">{label}</span>
      </span>
      <span className="font-medium text-gray-900 dark:text-white">{value}</span>
    </div>
  );
}

function SummaryCard({
  title,
  subtitle,
  rate,
  icon,
  primary,
  secondary,
  children,
}: {
  title: string;
  subtitle: string;
  rate: number | null;
  icon: ReactNode;
  primary: { label: string; value: string | number };
  secondary: { label: string; value: string | number };
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0 rounded-2xl p-4 shadow-theme-xs sm:p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-semibold text-gray-900 dark:text-white">
            {title}
          </h2>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {subtitle}
          </p>
        </div>
      </div>
      <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(92px,0.9fr)] items-center gap-2">
        <div className="min-w-0">{children}</div>
        <div className="min-w-0 space-y-3">
          <div>
            <p className="text-2xl leading-none font-semibold text-gray-950 dark:text-white">
              {rate === null ? "—" : `${rate}%`}
            </p>
            <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
              {subtitle}
            </p>
          </div>
          <div className="space-y-2">
            <DataLegend
              label={primary.label}
              value={primary.value}
              color="bg-violet-600"
            />
            <DataLegend
              label={secondary.label}
              value={secondary.value}
              color="bg-violet-200 dark:bg-violet-900"
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

function ProgressRow({
  label,
  value,
  detail,
}: {
  label: string;
  value: number | null;
  detail: string;
}) {
  const width = Math.min(100, Math.max(0, value ?? 0));
  return (
    <div className="grid grid-cols-[minmax(68px,0.85fr)_minmax(45px,1fr)_auto] items-center gap-2.5">
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-700 dark:text-gray-200">
          {label}
        </p>
        <p className="truncate text-[10px] text-gray-400 dark:text-gray-500">
          {detail}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuenow={value ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-violet-100 dark:bg-gray-800"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-[width]"
          style={{ width: `${width}%` }}
        />
      </div>
      <span className="w-9 text-end text-xs font-medium text-gray-700 dark:text-gray-200">
        {value === null ? "—" : `${value}%`}
      </span>
    </div>
  );
}

function BreakdownCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0 rounded-2xl p-4 shadow-theme-xs sm:p-5">
      <h2 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">
        {title}
      </h2>
      <div className="space-y-3.5">{children}</div>
    </Card>
  );
}

function BottomMetric({
  icon,
  label,
  value,
  detail,
  divided,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  detail?: string;
  divided?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-3 px-2 py-2 sm:px-4 ${divided ? "border-s border-violet-200 dark:border-violet-900/60" : ""}`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-violet-700 shadow-theme-xs dark:bg-gray-900 dark:text-violet-300">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <p className="truncate text-lg leading-tight font-semibold text-gray-950 dark:text-white">
          {value}
        </p>
        {detail && (
          <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
            {detail}
          </p>
        )}
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const t = useTranslations("nextversion");
  const { data } = useProductivity();
  const { theme } = useTheme();
  const [range, setRange] = useState<DateRange>("last30");
  const [chartMode, setChartMode] = useState<ChartMode>("pie");
  const [now] = useState(() => new Date());
  const today = dateKey(now);
  const rangeStart = getRangeStart(range, now);
  const rangeDates = getDateKeys(rangeStart, today);
  const isInRange = (key: string) => key >= rangeStart && key <= today;
  const analytics = (
    key: string,
    values?: Record<string, string | number | Date>,
  ) => t(`analytics.${key}`, values);

  const dailyHabitStats: DailyHabitStat[] = rangeDates.map((key) => {
    const date = new Date(`${key}T12:00:00`);
    const eligibleHabits = data.habits.filter(
      (habit) => key >= habit.createdAt && isHabitScheduledOn(habit, date),
    );
    const completed = eligibleHabits.filter((habit) =>
      habit.completions.includes(key),
    ).length;
    return {
      key,
      label: dateLabel(key),
      completed,
      eligible: eligibleHabits.length,
      rate: percentage(completed, eligibleHabits.length),
    };
  });
  const eligibleHabitCompletions = dailyHabitStats.reduce(
    (total, day) => total + day.eligible,
    0,
  );
  const completedHabitCompletions = dailyHabitStats.reduce(
    (total, day) => total + day.completed,
    0,
  );
  const remainingHabitCompletions =
    eligibleHabitCompletions - completedHabitCompletions;
  const habitCompletionRate = percentage(
    completedHabitCompletions,
    eligibleHabitCompletions,
  );

  const habitCategoryStats = categories
    .map((category) => {
      const categoryHabits = data.habits.filter(
        (habit) => habit.category === category,
      );
      const eligible = rangeDates.reduce((total, key) => {
        const date = new Date(`${key}T12:00:00`);
        return (
          total +
          categoryHabits.filter(
            (habit) =>
              key >= habit.createdAt && isHabitScheduledOn(habit, date),
          ).length
        );
      }, 0);
      const completed = rangeDates.reduce(
        (total, key) =>
          total +
          categoryHabits.filter(
            (habit) =>
              key >= habit.createdAt &&
              isHabitScheduledOn(habit, new Date(`${key}T12:00:00`)) &&
              habit.completions.includes(key),
          ).length,
        0,
      );
      return {
        category,
        eligible,
        completed,
        rate: percentage(completed, eligible),
      };
    })
    .filter((category) => category.eligible > 0);

  const habitStreakStats = data.habits.map((habit) =>
    getHabitStreaks(habit, rangeDates),
  );
  const currentStreak = Math.max(
    0,
    ...habitStreakStats.map((streak) => streak.current),
  );
  const longestStreak = Math.max(
    0,
    ...habitStreakStats.map((streak) => streak.best),
  );

  const rangeTasks = data.tasks.filter(
    (task) =>
      isInRange(task.dueDate) ||
      Boolean(task.completedAt && isInRange(task.completedAt)),
  );
  const completedTasks = rangeTasks.filter((task) => Boolean(task.completedAt));
  const pendingTasks = rangeTasks.filter((task) => !task.completedAt);
  const taskCompletionRate = percentage(
    completedTasks.length,
    rangeTasks.length,
  );
  const taskCompletionsByDate = new Map<string, number>();
  for (const task of data.tasks) {
    if (task.completedAt && isInRange(task.completedAt)) {
      taskCompletionsByDate.set(
        task.completedAt,
        (taskCompletionsByDate.get(task.completedAt) ?? 0) + 1,
      );
    }
  }
  const taskTrend = rangeDates.map((key) => ({
    key,
    label: dateLabel(key),
    count: taskCompletionsByDate.get(key) ?? 0,
  }));
  const priorities: Priority[] = ["High", "Medium", "Low"];
  const priorityStats = priorities.map((priority) => {
    const tasks = rangeTasks.filter((task) => task.priority === priority);
    const completed = tasks.filter((task) => Boolean(task.completedAt)).length;
    return {
      priority,
      total: tasks.length,
      completed,
      pending: tasks.length - completed,
      rate: percentage(completed, tasks.length),
    };
  });

  const rangeGoals = data.goals.filter((goal) => {
    const start = goal.startDate ?? goal.createdAt;
    const timelineOverlapsRange = goal.targetDate >= rangeStart;
    const createdInRange = isInRange(start);
    const overdueDuringRange =
      goal.progress < 100 && goal.targetDate < rangeStart;
    return (
      start <= today &&
      (timelineOverlapsRange || createdInRange || overdueDuringRange)
    );
  });
  const activeGoals = rangeGoals.filter(
    (goal) => goal.progress < 100 && goal.targetDate >= today,
  );
  const averageGoalProgress = rangeGoals.length
    ? Math.round(
        rangeGoals.reduce((total, goal) => total + goal.progress, 0) /
          rangeGoals.length,
      )
    : 0;
  const remainingGoalProgress = rangeGoals.length
    ? Math.max(0, 100 - averageGoalProgress)
    : 0;

  const habitTrendPoints: TrendPoint[] =
    range === "last90"
      ? getWeeklyBuckets(dailyHabitStats).map((week) => {
          const completed = week.days.reduce(
            (total, day) => total + day.completed,
            0,
          );
          const eligible = week.days.reduce(
            (total, day) => total + day.eligible,
            0,
          );
          return {
            label: dateLabel(week.start),
            tooltipDate: `${week.start} – ${week.end}`,
            value: percentage(completed, eligible),
            detail: analytics("habits.checkInTooltip", {
              completed,
              total: eligible,
            }),
          };
        })
      : dailyHabitStats.map((day) => ({
          label: day.label,
          tooltipDate: day.key,
          value: day.rate,
          detail: analytics("habits.checkInTooltip", {
            completed: day.completed,
            total: day.eligible,
          }),
        }));
  const taskTrendPoints: TrendPoint[] =
    range === "last90"
      ? getWeeklyBuckets(taskTrend).map((week) => {
          const completed = week.days.reduce(
            (total, day) => total + day.count,
            0,
          );
          return {
            label: dateLabel(week.start),
            tooltipDate: `${week.start} – ${week.end}`,
            value: completed,
            detail: analytics("tasks.completedTooltip", { count: completed }),
          };
        })
      : taskTrend.map((day) => ({
          label: day.label,
          tooltipDate: day.key,
          value: day.count,
          detail: analytics("tasks.completedTooltip", { count: day.count }),
        }));

  const chartModes: {
    mode: ChartMode;
    label: string;
    icon: ReactNode;
  }[] = [
    { mode: "line", label: analytics("charts.line"), icon: <LineChartIcon /> },
    { mode: "bar", label: analytics("charts.bar"), icon: <BarChartIcon /> },
    { mode: "pie", label: analytics("charts.pie"), icon: <PieChartIcon /> },
  ];

  const habitBarLabels = habitCategoryStats.map((item) =>
    t(`categories.${item.category.toLowerCase().replace(" ", "")}`),
  );
  const taskBarLabels = priorityStats.map((item) =>
    t(`common.${item.priority.toLowerCase()}`),
  );
  const goalBarLabels = rangeGoals.map((goal) => goal.title);
  const labels = {
    completed: analytics("tasks.completed"),
    remaining: analytics("summary.remainingCheckIns"),
    pending: analytics("tasks.pending"),
    onTrack: analytics("summary.onTrack"),
    progress: analytics("goals.progress"),
  };

  const modeChart = (
    section: "habits" | "tasks" | "goals",
    completionRate: number,
  ) => {
    if (chartMode === "pie") {
      const hasData =
        section === "habits"
          ? eligibleHabitCompletions > 0
          : section === "tasks"
            ? rangeTasks.length > 0
            : rangeGoals.length > 0;
      if (!hasData) {
        return (
          <ChartEmpty>
            {analytics(
              section === "habits"
                ? "habits.noData"
                : section === "tasks"
                  ? "tasks.noData"
                  : "goals.noData",
            )}
          </ChartEmpty>
        );
      }

      const series =
        section === "habits"
          ? [completedHabitCompletions, remainingHabitCompletions]
          : section === "tasks"
            ? [completedTasks.length, pendingTasks.length]
            : [averageGoalProgress, remainingGoalProgress];
      const legendLabels =
        section === "habits"
          ? [labels.completed, labels.remaining]
          : section === "tasks"
            ? [labels.completed, labels.pending]
            : [labels.onTrack, labels.remaining];
      return (
        <ReactApexChart
          type="donut"
          height={148}
          options={donutOptions(
            legendLabels as [string, string],
            completionRate,
            theme,
          )}
          series={series}
        />
      );
    }

    if (chartMode === "bar") {
      if (section === "habits") {
        if (!habitCategoryStats.length) {
          return <ChartEmpty>{analytics("habits.noData")}</ChartEmpty>;
        }
        return (
          <ReactApexChart
            type="bar"
            height={148}
            options={barOptions(habitBarLabels, 100, theme)}
            series={[
              {
                name: analytics("habits.completionRate"),
                data: habitCategoryStats.map((item) => item.rate),
              },
            ]}
          />
        );
      }
      if (section === "tasks") {
        if (!rangeTasks.length) {
          return <ChartEmpty>{analytics("tasks.noData")}</ChartEmpty>;
        }
        return (
          <ReactApexChart
            type="bar"
            height={148}
            options={barOptions(taskBarLabels, rangeTasks.length, theme, true)}
            series={[
              {
                name: labels.completed,
                data: priorityStats.map((item) => item.completed),
              },
              {
                name: labels.pending,
                data: priorityStats.map((item) => item.pending),
              },
            ]}
          />
        );
      }
      if (!rangeGoals.length) {
        return <ChartEmpty>{analytics("goals.noData")}</ChartEmpty>;
      }
      return (
        <ReactApexChart
          type="bar"
          height={148}
          options={barOptions(goalBarLabels, 100, theme)}
          series={[
            {
              name: labels.progress,
              data: rangeGoals.map((goal) => goal.progress),
            },
          ]}
        />
      );
    }

    if (section === "goals") {
      return <ChartEmpty>{analytics("summary.noGoalHistory")}</ChartEmpty>;
    }
    if (section === "habits" && !data.habits.length) {
      return <ChartEmpty>{analytics("habits.noData")}</ChartEmpty>;
    }
    if (section === "tasks" && !rangeTasks.length) {
      return <ChartEmpty>{analytics("tasks.noData")}</ChartEmpty>;
    }

    return (
      <ReactApexChart
        type="line"
        height={148}
        options={lineOptions(
          section === "habits" ? habitTrendPoints : taskTrendPoints,
          theme,
          section === "habits",
        )}
        series={[
          {
            name:
              section === "habits"
                ? analytics("habits.completionRate")
                : analytics("tasks.completed"),
            data:
              section === "habits"
                ? habitTrendPoints.map((point) => point.value)
                : taskTrendPoints.map((point) => point.value),
          },
        ]}
      />
    );
  };

  const rangeOptions: { value: DateRange; label: string }[] = [
    { value: "week", label: analytics("ranges.week") },
    { value: "last7", label: analytics("ranges.last7") },
    { value: "month", label: analytics("ranges.month") },
    { value: "last30", label: analytics("ranges.last30") },
    { value: "last90", label: analytics("ranges.last90") },
    { value: "year", label: analytics("ranges.year") },
  ];

  return (
    <div className="min-w-0 space-y-4">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
            {analytics("title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {analytics("description")}
          </p>
        </div>
        <div className="flex min-w-0 items-center gap-2 self-start sm:self-auto">
          <label className="relative min-w-0">
            <span className="sr-only">{analytics("dateRange")}</span>
            <CalendarIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <select
              value={range}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isDateRange(value)) setRange(value);
              }}
              aria-label={analytics("dateRange")}
              className="h-10 w-full min-w-[164px] appearance-none rounded-xl border border-gray-200 bg-white ps-9 pe-9 text-sm font-medium text-gray-800 shadow-theme-xs transition outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/10 sm:w-auto dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
            >
              {rangeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
          </label>
          <div
            className="flex shrink-0 items-center gap-1 rounded-xl bg-violet-50 p-1 dark:bg-violet-950/40"
            role="group"
            aria-label={analytics("chartType")}
          >
            {chartModes.map(({ mode, label, icon }) => (
              <button
                key={mode}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={chartMode === mode}
                onClick={() => setChartMode(mode)}
                className={`flex size-9 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none ${
                  chartMode === mode
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-violet-700 hover:bg-white hover:text-violet-800 dark:text-violet-300 dark:hover:bg-gray-900"
                }`}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section
        className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label={analytics("sections.overview")}
      >
        <SummaryCard
          title={analytics("summary.habits")}
          subtitle={analytics("summary.habitSubtitle")}
          rate={eligibleHabitCompletions ? habitCompletionRate : null}
          icon={<CheckCircleIcon className="size-5" />}
          primary={{
            label: analytics("summary.completedCheckIns"),
            value: completedHabitCompletions,
          }}
          secondary={{
            label: analytics("summary.remainingCheckIns"),
            value: remainingHabitCompletions,
          }}
        >
          {modeChart("habits", habitCompletionRate)}
        </SummaryCard>

        <SummaryCard
          title={analytics("summary.tasks")}
          subtitle={analytics("summary.taskSubtitle")}
          rate={rangeTasks.length ? taskCompletionRate : null}
          icon={<BoltIcon className="size-5" />}
          primary={{
            label: analytics("tasks.completed"),
            value: completedTasks.length,
          }}
          secondary={{
            label: analytics("tasks.pending"),
            value: pendingTasks.length,
          }}
        >
          {modeChart("tasks", taskCompletionRate)}
        </SummaryCard>

        <SummaryCard
          title={analytics("summary.goals")}
          subtitle={analytics("summary.goalSubtitle")}
          rate={rangeGoals.length ? averageGoalProgress : null}
          icon={<FlagIcon className="size-5" />}
          primary={{
            label: analytics("summary.onTrack"),
            value: activeGoals.length,
          }}
          secondary={{
            label: analytics("summary.remainingProgress"),
            value: rangeGoals.length ? `${remainingGoalProgress}%` : "—",
          }}
        >
          {modeChart("goals", averageGoalProgress)}
        </SummaryCard>
      </section>

      <section
        className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label={analytics("categoryActivity")}
      >
        <BreakdownCard title={analytics("summary.habitsByCategory")}>
          {habitCategoryStats.length ? (
            habitCategoryStats.map((item) => (
              <ProgressRow
                key={item.category}
                label={t(
                  `categories.${item.category.toLowerCase().replace(" ", "")}`,
                )}
                value={item.rate}
                detail={`${item.completed}/${item.eligible}`}
              />
            ))
          ) : (
            <ChartEmpty>{analytics("habits.noData")}</ChartEmpty>
          )}
        </BreakdownCard>

        <BreakdownCard title={analytics("summary.tasksByPriority")}>
          {rangeTasks.length ? (
            priorityStats.map((item) => (
              <ProgressRow
                key={item.priority}
                label={t(`common.${item.priority.toLowerCase()}`)}
                value={item.total ? item.rate : null}
                detail={`${item.completed}/${item.total}`}
              />
            ))
          ) : (
            <ChartEmpty>{analytics("tasks.noData")}</ChartEmpty>
          )}
        </BreakdownCard>

        <BreakdownCard title={analytics("summary.goalProgress")}>
          {rangeGoals.length ? (
            rangeGoals.map((goal) => (
              <ProgressRow
                key={goal.id}
                label={goal.title}
                value={goal.progress}
                detail={analytics("goals.progress")}
              />
            ))
          ) : (
            <ChartEmpty>{analytics("goals.noData")}</ChartEmpty>
          )}
        </BreakdownCard>
      </section>

      <section
        className="grid grid-cols-2 gap-2 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 via-white to-purple-50 p-3 shadow-theme-xs sm:grid-cols-4 sm:gap-0 sm:p-4 dark:border-violet-900/50 dark:from-violet-950/30 dark:via-gray-900 dark:to-purple-950/30"
        aria-label={analytics("overview.productivity")}
      >
        <BottomMetric
          icon={<BoltIcon className="size-5" />}
          label={analytics("habits.currentStreak")}
          value={
            data.habits.length ? `${currentStreak} ${analytics("days")}` : "—"
          }
        />
        <BottomMetric
          divided
          icon={<StarIcon className="size-5" />}
          label={analytics("habits.longestStreak")}
          value={
            data.habits.length ? `${longestStreak} ${analytics("days")}` : "—"
          }
        />
        <BottomMetric
          divided
          icon={<CheckCircleIcon className="size-5" />}
          label={analytics("summary.totalCheckIns")}
          value={completedHabitCompletions}
          detail={analytics("habits.consistencyDetail", {
            completed: completedHabitCompletions,
            total: eligibleHabitCompletions,
          })}
        />
        <BottomMetric
          divided
          icon={<TargetIcon className="size-5" />}
          label={analytics("goals.active")}
          value={activeGoals.length}
        />
      </section>
    </div>
  );
}
