import { PageMeta } from "@/components/shared/page-meta";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useProductivity } from "@/hooks/use-productivity";
import { dateKey, formatDate } from "@/features/productivity/dates";
import {
  type Category,
  type Priority,
  type Task,
} from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  ListIcon,
  PencilIcon,
  SearchIcon,
  TrashBinIcon,
} from "@/icons";
import { useState, type FormEvent } from "react";
import {
  CategoryBadge,
  CategorySelect,
  EmptyState,
  FormDialog,
  PageHeading,
  PrioritySelect,
  SummaryCard,
  TextAreaField,
  TextField,
} from "./shared";

type TaskFilter = "all" | "today" | "upcoming" | "overdue" | "completed";
type TaskSort = "dueDate" | "priority";

const priorityOrder: Record<Priority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

const priorityStyles: Record<Priority, string> = {
  High: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
  Medium:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  Low: "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700",
};

const blankTask = {
  title: "",
  description: "",
  dueDate: dateKey(new Date()),
  reminderTime: "",
  priority: "Medium" as Priority,
  category: "Career" as Category,
};

export default function TasksPage() {
  const { data, addTask, updateTask, deleteTask, toggleTaskCompletion } =
    useProductivity();
  const t = useTranslations("nextversion");
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [sort, setSort] = useState<TaskSort>("dueDate");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState(blankTask);
  const [formError, setFormError] = useState("");
  const [today] = useState(() => dateKey(new Date()));

  const countForFilter = (item: TaskFilter) =>
    data.tasks.filter((task) => {
      if (item === "completed") return Boolean(task.completedAt);
      if (item === "today") return task.dueDate === today;
      if (item === "upcoming") return !task.completedAt && task.dueDate > today;
      if (item === "overdue") return !task.completedAt && task.dueDate < today;
      return true;
    }).length;

  const filteredTasks = data.tasks
    .filter((task) => {
      if (filter === "completed" && !task.completedAt) return false;
      if (filter === "today" && task.dueDate !== today) return false;
      if (filter === "upcoming" && (task.completedAt || task.dueDate <= today))
        return false;
      if (filter === "overdue" && (task.completedAt || task.dueDate >= today))
        return false;
      return task.title
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase());
    })
    .sort((left, right) => {
      if (sort === "priority") {
        return (
          priorityOrder[left.priority] - priorityOrder[right.priority] ||
          left.dueDate.localeCompare(right.dueDate)
        );
      }
      return (
        left.dueDate.localeCompare(right.dueDate) ||
        priorityOrder[left.priority] - priorityOrder[right.priority]
      );
    });

  const todayCount = countForFilter("today");
  const upcomingCount = countForFilter("upcoming");
  const completedCount = countForFilter("completed");

  const openForm = (task?: Task) => {
    setEditing(task ?? null);
    setForm(
      task
        ? {
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
            reminderTime: task.reminderTime ?? "",
            priority: task.priority,
            category: task.category,
          }
        : { ...blankTask, dueDate: today },
    );
    setFormError("");
    setOpen(true);
  };

  const saveTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setFormError(t("common.nameRequired"));
      return;
    }
    const input = {
      ...form,
      title,
      description: form.description.trim(),
      reminderTime: form.reminderTime || undefined,
    };
    if (editing) updateTask(editing.id, input);
    else addTask(input);
    setOpen(false);
  };

  const filters: TaskFilter[] = [
    "all",
    "today",
    "upcoming",
    "overdue",
    "completed",
  ];

  return (
    <>
      <PageMeta
        title={`${t("tasks.title")} | NextVersion`}
        description={t("tasks.description")}
      />
      <PageHeading
        title={t("tasks.title")}
        description={t("tasks.description")}
        action={{ label: t("tasks.add"), onClick: () => openForm() }}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label={t("tasks.stats.total")}
          value={data.tasks.length}
          caption={t("tasks.stats.totalCaption")}
          icon={<ListIcon className="size-5" />}
          tone="violet"
        />
        <SummaryCard
          label={t("tasks.stats.today")}
          value={todayCount}
          caption={t("tasks.stats.todayCaption")}
          icon={<CalendarIcon className="size-5" />}
          tone="blue"
        />
        <SummaryCard
          label={t("tasks.stats.upcoming")}
          value={upcomingCount}
          caption={t("tasks.stats.upcomingCaption")}
          icon={<ClockIcon className="size-5" />}
          tone="amber"
        />
        <SummaryCard
          label={t("tasks.stats.completed")}
          value={completedCount}
          caption={t("tasks.stats.completedCaption")}
          icon={<CheckCircleIcon className="size-5" />}
          tone="green"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-theme-xs sm:p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((item) => {
            const count = countForFilter(item);
            return (
              <Button
                key={item}
                variant="ghost"
                size="sm"
                aria-pressed={filter === item}
                onClick={() => setFilter(item)}
                className={
                  filter === item
                    ? "shrink-0 rounded-xl bg-violet-100 text-violet-800 hover:bg-violet-100 hover:text-violet-800 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/20 dark:hover:text-violet-100"
                    : "shrink-0 rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                }
              >
                {t(`tasks.filters.${item}`)} ({count})
              </Button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("tasks.searchPlaceholder")}
              aria-label={t("tasks.searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 ps-10 pe-3 text-sm text-gray-900 transition outline-none focus:border-violet-400 focus:bg-white focus:ring-3 focus:ring-violet-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:bg-gray-900"
            />
          </label>
          <label className="flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            <span className="shrink-0">{t("tasks.sortBy")}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as TaskSort)}
              aria-label={t("tasks.sortBy")}
              className="min-w-0 bg-transparent font-medium text-gray-700 outline-none dark:text-gray-200"
            >
              <option value="dueDate">{t("tasks.sortDueDate")}</option>
              <option value="priority">{t("tasks.sortPriority")}</option>
            </select>
          </label>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          title={
            search.trim() ? t("tasks.noMatchesTitle") : t("tasks.emptyTitle")
          }
          description={
            search.trim()
              ? t("tasks.noMatchesDescription")
              : t("tasks.emptyDescription")
          }
          action={
            data.tasks.length === 0 && !search.trim()
              ? { label: t("tasks.add"), onClick: () => openForm() }
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const overdue = !task.completedAt && task.dueDate < today;
            const dueLabel =
              task.dueDate === today
                ? `${t("tasks.filters.today")} · ${formatDate(task.dueDate, { month: "short", day: "numeric" })}`
                : formatDate(task.dueDate, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
            return (
              <Card
                key={task.id}
                className={`flex flex-col gap-3 p-4 shadow-theme-xs transition-shadow hover:shadow-theme-sm sm:flex-row sm:items-center sm:gap-4 sm:p-5 ${
                  overdue ? "border-rose-200 dark:border-rose-900/60" : ""
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Checkbox
                    checked={Boolean(task.completedAt)}
                    aria-label={`${t(task.completedAt ? "tasks.markIncomplete" : "tasks.markComplete")} ${task.title}`}
                    onCheckedChange={() => toggleTaskCompletion(task.id)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-semibold ${
                        task.completedAt
                          ? "text-gray-400 line-through dark:text-gray-500"
                          : "text-gray-900 dark:text-white"
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-1 line-clamp-2 text-sm leading-5 text-gray-500 dark:text-gray-400">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <CategoryBadge category={task.category} />
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${priorityStyles[task.priority]}`}
                      >
                        {t(`common.${task.priority.toLowerCase()}`)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3 sm:contents dark:border-gray-800">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 sm:flex-none sm:flex-col sm:items-start sm:gap-1">
                    <p
                      className={`inline-flex items-center gap-1.5 text-sm ${
                        overdue
                          ? "font-semibold text-rose-600 dark:text-rose-400"
                          : "text-gray-600 dark:text-gray-300"
                      }`}
                    >
                      <CalendarIcon className="size-4 shrink-0" />
                      {overdue
                        ? `${t("tasks.overdue")} · ${dueLabel}`
                        : dueLabel}
                    </p>
                    {task.reminderTime && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <ClockIcon className="size-3.5" />
                        {task.reminderTime}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${t("common.edit")} ${task.title}`}
                      onClick={() => openForm(task)}
                      className="text-gray-500 hover:bg-violet-50 hover:text-violet-700 dark:text-gray-400 dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
                    >
                      <PencilIcon className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${t("common.delete")} ${task.title}`}
                      onClick={() => {
                        if (window.confirm(t("common.deleteConfirm"))) {
                          deleteTask(task.id);
                        }
                      }}
                      className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                    >
                      <TrashBinIcon className="size-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("tasks.edit") : t("tasks.add")}
        description={t("tasks.formDescription")}
        submitLabel={editing ? t("common.save") : t("common.create")}
        onSubmit={saveTask}
      >
        <TextField
          label={t("common.name")}
          value={form.title}
          onChange={(title) => setForm((current) => ({ ...current, title }))}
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
        <TextField
          label={t("tasks.dueDate")}
          type="date"
          value={form.dueDate}
          onChange={(dueDate) =>
            setForm((current) => ({ ...current, dueDate }))
          }
          required
        />
        <TextField
          label={t("tasks.reminder")}
          type="time"
          value={form.reminderTime}
          onChange={(reminderTime) =>
            setForm((current) => ({ ...current, reminderTime }))
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <CategorySelect
            value={form.category}
            onChange={(category) =>
              setForm((current) => ({ ...current, category }))
            }
          />
          <PrioritySelect
            value={form.priority}
            onChange={(priority) =>
              setForm((current) => ({ ...current, priority }))
            }
          />
        </div>
      </FormDialog>
    </>
  );
}
