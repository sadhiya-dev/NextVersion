import { PageMeta } from "@/components/shared/page-meta";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { useTheme } from "@/contexts";
import { useProductivity } from "@/hooks/use-productivity";
import {
  addDays,
  dateKey,
  formatDate,
  habitStreaks,
  isHabitScheduledOn,
} from "@/features/productivity/dates";
import {
  categories,
  type Category,
  type Habit,
} from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import {
  BoltIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  TargetIcon,
  VerticalDotsIcon,
} from "@/icons";
import type { ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { useState, type FormEvent } from "react";
import {
  CategoryBadge,
  CategorySelect,
  EmptyState,
  FormDialog,
  PageHeading,
  SummaryCard,
  TextAreaField,
  TextField,
} from "./shared";

type HabitForm = {
  name: string;
  description: string;
  category: Category;
  frequency: "daily" | "selected";
  weekdays: number[];
  color: string;
  icon: string;
};

const blankHabit: HabitForm = {
  name: "",
  description: "",
  category: "Health",
  frequency: "daily",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  color: "#8b5cf6",
  icon: "✨",
};

const habitIcons = ["✨", "💧", "🏃", "📖", "🧘", "💻", "🎯", "☀️", "❤️", "📚"];
const categoryBarColors: Record<Category, string> = {
  Health: "bg-emerald-500",
  Fitness: "bg-orange-500",
  Career: "bg-blue-500",
  Learning: "bg-violet-500",
  Lifestyle: "bg-amber-500",
  "Personal Growth": "bg-pink-500",
  Other: "bg-slate-500",
};

function groupDatesByWeek(dates: string[]) {
  const weeks: { start: string; dates: string[] }[] = [];
  for (const key of dates) {
    const date = new Date(`${key}T12:00:00`);
    const mondayOffset = (date.getDay() + 6) % 7;
    const start = dateKey(addDays(date, -mondayOffset));
    const currentWeek = weeks[weeks.length - 1];
    if (currentWeek?.start === start) currentWeek.dates.push(key);
    else weeks.push({ start, dates: [key] });
  }
  return weeks;
}

function eligibleDaysForMonth(habit: Habit, dates: string[], today: string) {
  return dates.filter((key) => {
    const date = new Date(`${key}T12:00:00`);
    return (
      key >= habit.createdAt && key <= today && isHabitScheduledOn(habit, date)
    );
  });
}

function percentage(completed: number, eligible: number) {
  return eligible ? Math.round((completed / eligible) * 100) : 0;
}

function currentDateKey() {
  return dateKey(new Date());
}

function currentMonthKey() {
  return currentDateKey().slice(0, 7);
}

function HabitActionMenu({
  actionLabel,
  deleteLabel,
  editLabel,
  onDelete,
  onEdit,
}: {
  actionLabel: string;
  deleteLabel: string;
  editLabel: string;
  onDelete: () => void;
  onEdit: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={actionLabel}
          />
        }
      >
        <VerticalDotsIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onClick={onEdit}>{editLabel}</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          {deleteLabel}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function HabitsPage() {
  const { data, addHabit, updateHabit, deleteHabit, toggleHabitCompletion } =
    useProductivity();
  const { theme } = useTheme();
  const t = useTranslations("nextversion");
  const [filter, setFilter] = useState<Category | "All">("All");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [form, setForm] = useState<HabitForm>(blankHabit);
  const [formError, setFormError] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [today] = useState(currentDateKey);
  const locale = document.documentElement.lang || undefined;
  const [year, month] = selectedMonth.split("-").map(Number);
  const monthIndex = month - 1;
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(new Date(year, monthIndex, 1));
  const monthDates = Array.from(
    { length: new Date(year, monthIndex + 1, 0).getDate() },
    (_, index) => dateKey(new Date(year, monthIndex, index + 1)),
  );
  const weeks = groupDatesByWeek(monthDates);
  const weekEndDates = new Set(
    weeks.slice(0, -1).map((week) => week.dates[week.dates.length - 1]),
  );
  const visibleHabits = data.habits.filter(
    (habit) => filter === "All" || habit.category === filter,
  );
  const habitMonthStats = data.habits.map((habit) => {
    const eligible = eligibleDaysForMonth(habit, monthDates, today);
    const completed = eligible.filter((key) =>
      habit.completions.includes(key),
    ).length;
    return {
      habit,
      eligible,
      completed,
      rate: percentage(completed, eligible.length),
    };
  });
  const totalEligibleDays = habitMonthStats.reduce(
    (total, stats) => total + stats.eligible.length,
    0,
  );
  const totalCompletedDays = habitMonthStats.reduce(
    (total, stats) => total + stats.completed,
    0,
  );
  const monthlyRate = percentage(totalCompletedDays, totalEligibleDays);
  const currentStreak = Math.max(
    0,
    ...data.habits.map((habit) => habitStreaks(habit).current),
  );
  const bestStreak = Math.max(
    0,
    ...data.habits.map((habit) => habitStreaks(habit).best),
  );

  const weeklyStats = weeks.map((week) => {
    let eligible = 0;
    let completed = 0;
    for (const habit of data.habits) {
      const scheduled = eligibleDaysForMonth(habit, week.dates, today);
      eligible += scheduled.length;
      completed += scheduled.filter((key) =>
        habit.completions.includes(key),
      ).length;
    }
    return {
      ...week,
      eligible,
      completed,
      rate: percentage(completed, eligible),
    };
  });
  const dailyStats = monthDates.map((key) => {
    const date = new Date(`${key}T12:00:00`);
    const eligibleHabits = data.habits.filter(
      (habit) =>
        key >= habit.createdAt &&
        key <= today &&
        isHabitScheduledOn(habit, date),
    );
    const completed = eligibleHabits.filter((habit) =>
      habit.completions.includes(key),
    ).length;
    return {
      key,
      eligible: eligibleHabits.length,
      completed,
      rate: percentage(completed, eligibleHabits.length),
    };
  });
  const monthlyTrendOptions: ApexOptions = {
    chart: {
      type: "area",
      fontFamily: "Outfit, sans-serif",
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true, speed: 300 },
    },
    colors: ["#8b5cf6"],
    dataLabels: { enabled: false },
    fill: {
      type: "gradient",
      gradient: {
        opacityFrom: 0.3,
        opacityTo: 0.02,
        stops: [0, 100],
      },
    },
    grid: {
      borderColor: theme === "dark" ? "#273244" : "#eef0f4",
      strokeDashArray: 4,
      padding: { left: 8, right: 8 },
    },
    markers: { size: 2, hover: { size: 5 } },
    stroke: { curve: "smooth", width: 3 },
    xaxis: {
      categories: monthDates.map((_, index) => String(index + 1)),
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        formatter: (value) => {
          const day = Number(value);
          return day === 1 || day % 5 === 0 || day === monthDates.length
            ? String(value)
            : "";
        },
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
    tooltip: {
      theme,
      y: {
        formatter: (_value, options) => {
          const day = options ? dailyStats[options.dataPointIndex] : undefined;
          return day ? `${day.rate}% (${day.completed}/${day.eligible})` : "0%";
        },
      },
    },
  };
  const categoryStats = categories.map((category) => {
    const stats = habitMonthStats.filter(
      ({ habit }) => habit.category === category,
    );
    const eligible = stats.reduce(
      (total, item) => total + item.eligible.length,
      0,
    );
    const completed = stats.reduce((total, item) => total + item.completed, 0);
    return {
      category,
      eligible,
      completed,
      rate: percentage(completed, eligible),
    };
  });

  const openForm = (habit?: Habit) => {
    setEditing(habit ?? null);
    setForm(
      habit
        ? {
            name: habit.name,
            description: habit.description,
            category: habit.category,
            frequency: habit.frequency ?? "daily",
            weekdays: habit.weekdays ?? [0, 1, 2, 3, 4, 5, 6],
            color: habit.color ?? "#8b5cf6",
            icon: habit.icon ?? "✨",
          }
        : { ...blankHabit },
    );
    setFormError("");
    setOpen(true);
  };

  const saveHabit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError(t("common.nameRequired"));
      return;
    }
    if (form.frequency === "selected" && form.weekdays.length === 0) {
      setFormError(t("habits.frequencyError"));
      return;
    }
    const input = {
      name,
      description: form.description.trim(),
      category: form.category,
      frequency: form.frequency,
      weekdays:
        form.frequency === "daily" ? [0, 1, 2, 3, 4, 5, 6] : form.weekdays,
      color: form.color,
      icon: form.icon,
    };
    if (editing) updateHabit(editing.id, input);
    else addHabit(input);
    setOpen(false);
  };

  const confirmDeleteHabit = (habitId: string) => {
    if (window.confirm(t("common.deleteConfirm"))) {
      deleteHabit(habitId);
    }
  };

  const changeMonth = (amount: number) => {
    setSelectedMonth((current) => {
      const [currentYear, currentMonth] = current.split("-").map(Number);
      const next = new Date(currentYear, currentMonth - 1 + amount, 1);
      return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
    });
  };

  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
      new Date(2024, 0, index + 7),
    ),
  );

  return (
    <div className="w-full min-w-0 xl:max-w-[calc(100vw_-_var(--sidebar-width)_-_2.5rem)]">
      <PageMeta
        title={`${t("habits.title")} | NextVersion`}
        description={t("habits.description")}
      />
      <PageHeading
        title={t("habits.title")}
        description={t("habits.description")}
        action={{ label: t("habits.add"), onClick: () => openForm() }}
      />

      <div className="mb-4 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <SummaryCard
          label={t("habits.monthlyCompletion")}
          value={`${monthlyRate}%`}
          caption={t("habits.daysCount", {
            completed: totalCompletedDays,
            total: totalEligibleDays,
          })}
          icon={<TargetIcon className="size-5" />}
          tone="violet"
        />
        <SummaryCard
          label={t("habits.currentStreak")}
          value={t("habits.daysShort", { count: currentStreak })}
          icon={<BoltIcon className="size-5" />}
          tone="amber"
        />
        <SummaryCard
          label={t("habits.longestStreak")}
          value={t("habits.daysShort", { count: bestStreak })}
          caption={t("habits.best")}
          icon={<CalendarIcon className="size-5" />}
          tone="blue"
        />
        <SummaryCard
          label={t("habits.completedDays")}
          value={`${totalCompletedDays} / ${totalEligibleDays}`}
          caption={monthLabel}
          icon={<CheckCircleIcon className="size-5" />}
          tone="green"
        />
      </div>

      <Card className="gap-0 overflow-hidden p-0 shadow-theme-xs">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("habits.previousMonth")}
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <h2 className="min-w-36 text-center text-base font-semibold text-gray-900 dark:text-white">
              {monthLabel}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={t("habits.nextMonth")}
              onClick={() => changeMonth(1)}
            >
              <ChevronRightIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedMonth(dateKey(new Date()).slice(0, 7));
              }}
            >
              {t("habits.today")}
            </Button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            {(["All", ...categories] as const).map((category) => {
              const count =
                category === "All"
                  ? data.habits.length
                  : data.habits.filter((habit) => habit.category === category)
                      .length;
              const label =
                category === "All"
                  ? t("common.all")
                  : t(`categories.${category.toLowerCase().replace(" ", "")}`);
              return (
                <Button
                  key={category}
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={filter === category}
                  onClick={() => setFilter(category)}
                  className={
                    filter === category
                      ? "border-violet-600 bg-violet-600 text-white hover:bg-violet-700 hover:text-white"
                      : ""
                  }
                >
                  {label} ({count})
                </Button>
              );
            })}
          </div>
        </div>

        {visibleHabits.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title={t("habits.emptyTitle")}
              description={t("habits.emptyDescription")}
              action={
                data.habits.length === 0
                  ? { label: t("habits.add"), onClick: () => openForm() }
                  : undefined
              }
            />
          </div>
        ) : (
          <div
            className="custom-scrollbar max-w-full overflow-x-auto overscroll-x-contain"
            tabIndex={0}
            role="region"
            aria-label={t("habits.habit")}
          >
            <table className="w-max min-w-full border-separate border-spacing-0 text-xs">
              <thead>
                <tr>
                  <th
                    rowSpan={2}
                    className="sticky start-0 top-0 z-40 w-36 min-w-36 border-e border-b border-gray-100 bg-white px-3 py-2 text-start font-semibold text-gray-600 shadow-[4px_0_10px_-8px_rgba(76,29,149,0.5)] md:w-60 md:min-w-60 md:px-4 rtl:shadow-[-4px_0_10px_-8px_rgba(76,29,149,0.5)] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                  >
                    {t("habits.habit")}
                  </th>
                  {weeks.map((week, index) => (
                    <th
                      key={week.start}
                      colSpan={week.dates.length}
                      className="border-e border-b border-gray-100 bg-violet-50/70 px-2 py-2 text-center font-semibold text-violet-800 dark:border-gray-800 dark:bg-violet-500/10 dark:text-violet-200"
                    >
                      {t("habits.weekLabel", { number: index + 1 })}{" "}
                      <span className="font-normal text-violet-600/80 dark:text-violet-300/80">
                        ({week.dates[0].slice(-2)}–
                        {week.dates[week.dates.length - 1].slice(-2)})
                      </span>
                    </th>
                  ))}
                  <th
                    rowSpan={2}
                    className="hidden w-36 min-w-36 border-b border-gray-100 bg-white px-3 py-2 text-start font-semibold text-gray-600 md:sticky md:end-[220px] md:top-0 md:z-30 md:table-cell md:shadow-[-4px_0_10px_-8px_rgba(76,29,149,0.35)] dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                  >
                    {t("habits.progress")}
                  </th>
                  <th
                    rowSpan={2}
                    className="w-44 min-w-44 border-b border-gray-100 bg-white px-2 py-2 text-start font-semibold text-gray-600 md:hidden dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                  >
                    {t("habits.progress")}
                  </th>
                  <th
                    rowSpan={2}
                    className="hidden w-22 min-w-22 border-b border-gray-100 bg-white px-2 py-2 text-center font-semibold text-gray-600 md:sticky md:end-[132px] md:top-0 md:z-30 md:table-cell dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                  >
                    {t("habits.streak")}
                  </th>
                  <th
                    rowSpan={2}
                    className="hidden w-20 min-w-20 border-b border-gray-100 bg-white px-2 py-2 text-center font-semibold text-gray-600 md:sticky md:end-[52px] md:top-0 md:z-30 md:table-cell dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                  >
                    {t("habits.best")}
                  </th>
                  <th
                    rowSpan={2}
                    className="hidden w-13 min-w-13 border-b border-gray-100 bg-white md:sticky md:end-0 md:top-0 md:z-30 md:table-cell dark:border-gray-800 dark:bg-gray-900"
                  >
                    <span className="sr-only">{t("habits.habitActions")}</span>
                  </th>
                </tr>
                <tr>
                  {monthDates.map((key) => {
                    const date = new Date(`${key}T12:00:00`);
                    const weekday = new Intl.DateTimeFormat(locale, {
                      weekday: "short",
                    }).format(date);
                    const isWeekEnd = weekEndDates.has(key);
                    return (
                      <th
                        key={key}
                        className={`sticky top-8 z-20 w-10 min-w-10 border-b border-gray-100 px-1 py-1.5 text-center dark:border-gray-800 ${
                          key === today
                            ? "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200"
                            : "bg-white text-gray-500 dark:bg-gray-900 dark:text-gray-400"
                        } ${isWeekEnd ? "border-e-2 border-e-violet-200 dark:border-e-violet-500/30" : ""}`}
                      >
                        <span className="block text-[10px] font-medium">
                          {weekday.slice(0, 2)}
                        </span>
                        <span
                          className={`mx-auto mt-0.5 grid size-6 place-items-center rounded-full font-semibold ${
                            key === today ? "bg-violet-600 text-white" : ""
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleHabits.map((habit) => {
                  const eligible = eligibleDaysForMonth(
                    habit,
                    monthDates,
                    today,
                  );
                  const completed = eligible.filter((key) =>
                    habit.completions.includes(key),
                  ).length;
                  const rate = percentage(completed, eligible.length);
                  const streaks = habitStreaks(habit);
                  return (
                    <tr key={habit.id} className="group">
                      <th className="sticky start-0 z-20 w-36 min-w-36 border-e border-b border-gray-100 bg-white px-3 py-2 text-start shadow-[4px_0_10px_-8px_rgba(76,29,149,0.5)] md:w-60 md:min-w-60 rtl:shadow-[-4px_0_10px_-8px_rgba(76,29,149,0.5)] dark:border-gray-800 dark:bg-gray-900">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-base"
                            style={{
                              color: habit.color ?? "#8b5cf6",
                              backgroundColor: `${habit.color ?? "#8b5cf6"}20`,
                            }}
                          >
                            {habit.icon ?? "✨"}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-20 truncate text-sm font-semibold text-gray-800 md:max-w-36 dark:text-gray-100">
                              {habit.name}
                            </span>
                            <span className="mt-1 block">
                              <CategoryBadge category={habit.category} />
                            </span>
                          </span>
                        </div>
                      </th>
                      {monthDates.map((key) => {
                        const done = habit.completions.includes(key);
                        const isWeekEnd = weekEndDates.has(key);
                        const scheduled = isHabitScheduledOn(
                          habit,
                          new Date(`${key}T12:00:00`),
                        );
                        const disabled =
                          key > today || key < habit.createdAt || !scheduled;
                        const fullDate = formatDate(key, {
                          weekday: "long",
                          month: "long",
                          day: "numeric",
                        });
                        return (
                          <td
                            key={key}
                            className={`border-b border-gray-100 px-1 py-2 text-center dark:border-gray-800 ${
                              key === today
                                ? "bg-violet-50/70 dark:bg-violet-500/5"
                                : "bg-white dark:bg-gray-900"
                            } ${isWeekEnd ? "border-e-2 border-e-violet-200 dark:border-e-violet-500/30" : ""}`}
                          >
                            <button
                              type="button"
                              disabled={disabled}
                              aria-label={`${habit.name}, ${fullDate}`}
                              aria-pressed={done}
                              title={fullDate}
                              onClick={() =>
                                toggleHabitCompletion(habit.id, key)
                              }
                              className={`mx-auto flex size-7 items-center justify-center rounded-lg border transition duration-150 ease-out active:scale-95 ${
                                done
                                  ? "border-violet-600 bg-violet-600 text-white shadow-sm hover:border-violet-700 hover:bg-violet-700 dark:border-violet-500 dark:bg-violet-500 dark:hover:bg-violet-400"
                                  : "border-gray-200 bg-gray-50 text-transparent hover:border-violet-300 hover:bg-violet-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-violet-500/50 dark:hover:bg-violet-500/20"
                              } ${
                                disabled
                                  ? "cursor-not-allowed opacity-45"
                                  : "hover:-translate-y-0.5 hover:shadow-sm"
                              }`}
                            >
                              {done && <CheckIcon className="size-3.5" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="w-44 min-w-44 border-b border-gray-100 bg-white px-2 py-2 md:hidden dark:border-gray-800 dark:bg-gray-900">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                {rate}%
                              </span>
                              <span className="text-[10px] text-gray-500 dark:text-gray-400">
                                {completed}/{eligible.length}
                              </span>
                            </div>
                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                            <div className="mt-1 flex flex-col text-[10px] leading-tight text-gray-500 dark:text-gray-400">
                              <span>
                                {t("habits.streak")}:{" "}
                                {t("habits.daysShort", {
                                  count: streaks.current,
                                })}
                              </span>
                              <span>
                                {t("habits.best")}:{" "}
                                {t("habits.daysShort", { count: streaks.best })}
                              </span>
                            </div>
                          </div>
                          <HabitActionMenu
                            actionLabel={`${t("habits.habitActions")} ${habit.name}`}
                            editLabel={t("common.edit")}
                            deleteLabel={t("common.delete")}
                            onEdit={() => openForm(habit)}
                            onDelete={() => confirmDeleteHabit(habit.id)}
                          />
                        </div>
                      </td>
                      <td className="hidden w-36 min-w-36 border-b border-gray-100 bg-white px-3 py-2 md:sticky md:end-[220px] md:z-10 md:table-cell md:shadow-[-4px_0_10px_-8px_rgba(76,29,149,0.35)] dark:border-gray-800 dark:bg-gray-900">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            {rate}%
                          </span>
                          <span className="text-[10px] text-gray-500 dark:text-gray-400">
                            {completed}/{eligible.length}
                          </span>
                        </div>
                        <div
                          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
                          role="progressbar"
                          aria-valuenow={rate}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${habit.name} ${t("habits.progress")}`}
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-[width] duration-300"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                      </td>
                      <td className="hidden w-22 min-w-22 border-b border-gray-100 bg-white px-2 py-2 text-center font-medium text-gray-700 md:sticky md:end-[132px] md:z-10 md:table-cell dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                        {t("habits.daysShort", { count: streaks.current })}
                      </td>
                      <td className="hidden w-20 min-w-20 border-b border-gray-100 bg-white px-2 py-2 text-center font-medium text-gray-700 md:sticky md:end-[52px] md:z-10 md:table-cell dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                        {t("habits.daysShort", { count: streaks.best })}
                      </td>
                      <td className="hidden w-13 min-w-13 border-b border-gray-100 bg-white px-1 py-2 text-center md:sticky md:end-0 md:z-10 md:table-cell dark:border-gray-800 dark:bg-gray-900">
                        <HabitActionMenu
                          actionLabel={`${t("habits.habitActions")} ${habit.name}`}
                          editLabel={t("common.edit")}
                          deleteLabel={t("common.delete")}
                          onEdit={() => openForm(habit)}
                          onDelete={() => confirmDeleteHabit(habit.id)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-3">
        <Card className="gap-4 p-4 shadow-theme-xs">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {t("habits.weeklyProgress")}
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {monthLabel}
            </p>
          </div>
          {data.habits.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {t("habits.noAnalytics")}
            </p>
          ) : (
            <div className="flex h-44 items-end justify-between gap-2">
              {weeklyStats.map((week, index) => (
                <div
                  key={week.start}
                  className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-semibold text-violet-700 tabular-nums dark:text-violet-300">
                    {week.rate}%
                  </span>
                  <div className="flex h-28 w-full items-end overflow-hidden rounded-t-lg bg-violet-50 dark:bg-violet-500/10">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-violet-700 via-violet-600 to-indigo-400 transition-[height] duration-300"
                      style={{ height: `${week.rate}%` }}
                      title={`${week.completed}/${week.eligible}`}
                    />
                  </div>
                  <span className="text-[11px] whitespace-nowrap text-gray-500 dark:text-gray-400">
                    {t("habits.weekLabel", { number: index + 1 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="gap-4 p-4 shadow-theme-xs">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {t("habits.monthlyCompletion")}
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {t("habits.dailyConsistency")}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div
              className="grid size-20 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(#8b5cf6 ${monthlyRate * 3.6}deg, #ede9fe 0deg)`,
              }}
              role="img"
              aria-label={`${monthlyRate}% ${t("habits.monthlyCompletion")}`}
            >
              <div className="grid size-16 place-items-center rounded-full bg-white text-lg font-bold text-gray-900 dark:bg-gray-900 dark:text-white">
                {monthlyRate}%
              </div>
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-2">
              {[
                {
                  label: t("habits.completedDays"),
                  value: totalCompletedDays,
                },
                {
                  label: t("habits.remainingEligibleDays"),
                  value: Math.max(0, totalEligibleDays - totalCompletedDays),
                },
                {
                  label: t("habits.totalEligibleDays"),
                  value: totalEligibleDays,
                },
              ].map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {label}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-gray-800 tabular-nums dark:text-gray-200">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="h-48 min-w-0 border-t border-gray-100 pt-3 dark:border-gray-800">
            {data.habits.length > 0 ? (
              <ReactApexChart
                options={monthlyTrendOptions}
                series={[
                  {
                    name: t("habits.dailyConsistency"),
                    data: dailyStats.map((day) =>
                      day.eligible > 0 ? day.rate : null,
                    ),
                  },
                ]}
                type="area"
                height="100%"
              />
            ) : (
              <p className="grid h-full place-items-center text-center text-sm text-gray-500 dark:text-gray-400">
                {t("habits.noAnalytics")}
              </p>
            )}
          </div>
        </Card>

        <Card className="gap-4 p-4 shadow-theme-xs">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {t("habits.categoryBreakdown")}
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {monthLabel}
            </p>
          </div>
          <ul className="space-y-3">
            {categoryStats.map(({ category, eligible, rate }) => (
              <li key={category} className="flex items-center gap-2.5">
                <span className="w-24 shrink-0">
                  <CategoryBadge category={category} />
                </span>
                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${categoryBarColors[category]}`}
                    style={{ width: `${rate}%` }}
                  />
                </div>
                <span className="w-12 text-end text-xs font-medium text-gray-600 dark:text-gray-300">
                  {eligible ? `${rate}%` : "—"}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("habits.edit") : t("habits.add")}
        description={t("habits.formDescription")}
        submitLabel={editing ? t("common.save") : t("common.create")}
        onSubmit={saveHabit}
      >
        <TextField
          label={t("common.name")}
          value={form.name}
          onChange={(name) => setForm((current) => ({ ...current, name }))}
          required
        />
        {formError && (
          <p role="alert" className="text-sm text-rose-600">
            {formError}
          </p>
        )}
        <TextAreaField
          label={t("common.description")}
          value={form.description}
          onChange={(description) =>
            setForm((current) => ({ ...current, description }))
          }
        />
        <CategorySelect
          value={form.category}
          onChange={(category) =>
            setForm((current) => ({ ...current, category }))
          }
        />
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {t("habits.frequency")}
          </legend>
          <div className="flex gap-2">
            {(["daily", "selected"] as const).map((frequency) => (
              <Button
                key={frequency}
                type="button"
                size="sm"
                variant={form.frequency === frequency ? "default" : "outline"}
                aria-pressed={form.frequency === frequency}
                onClick={() =>
                  setForm((current) => ({ ...current, frequency }))
                }
                className={
                  form.frequency === frequency
                    ? "bg-violet-600 text-white hover:bg-violet-700"
                    : ""
                }
              >
                {t(
                  `habits.${frequency === "daily" ? "daily" : "selectedDays"}`,
                )}
              </Button>
            ))}
          </div>
          {form.frequency === "selected" && (
            <div className="flex flex-wrap gap-1.5">
              {weekdayLabels.map((label, day) => {
                const selected = form.weekdays.includes(day);
                return (
                  <Button
                    key={day}
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        weekdays: selected
                          ? current.weekdays.filter((item) => item !== day)
                          : [...current.weekdays, day].sort(
                              (left, right) => left - right,
                            ),
                      }))
                    }
                    className={
                      selected
                        ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200"
                        : ""
                    }
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
          )}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
            {t("habits.icon")}
            <select
              value={form.icon}
              onChange={(event) =>
                setForm((current) => ({ ...current, icon: event.target.value }))
              }
              className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-lg text-gray-900 outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {habitIcons.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
            {t("habits.color")}
            <input
              type="color"
              value={form.color}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  color: event.target.value,
                }))
              }
              className="h-11 w-full cursor-pointer rounded-[10px] border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-900"
            />
          </label>
        </div>
      </FormDialog>
    </div>
  );
}
