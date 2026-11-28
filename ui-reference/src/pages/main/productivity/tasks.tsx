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
import { PencilIcon, TrashBinIcon } from "@/icons";
import { useState, type FormEvent } from "react";
import {
  CategoryBadge,
  CategorySelect,
  EmptyState,
  FormDialog,
  PageHeading,
  PrioritySelect,
  TextAreaField,
  TextField,
} from "./shared";

type TaskFilter = "all" | "today" | "upcoming" | "completed";
const blankTask = {
  title: "",
  description: "",
  dueDate: dateKey(new Date()),
  priority: "Medium" as Priority,
  category: "Career" as Category,
};

export default function TasksPage() {
  const { data, addTask, updateTask, deleteTask, toggleTaskCompletion } =
    useProductivity();
  const t = useTranslations("nextversion");
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState(blankTask);
  const [formError, setFormError] = useState("");
  const [today] = useState(() => dateKey(new Date()));

  const filteredTasks = data.tasks
    .filter((task) => {
      if (filter === "completed") return Boolean(task.completedAt);
      if (filter === "today") return task.dueDate === today;
      if (filter === "upcoming")
        return !task.completedAt && task.dueDate > today;
      return true;
    })
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate));

  const openForm = (task?: Task) => {
    setEditing(task ?? null);
    setForm(
      task
        ? {
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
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
    };
    if (editing) updateTask(editing.id, input);
    else addTask(input);
    setOpen(false);
  };

  const filters: TaskFilter[] = ["all", "today", "upcoming", "completed"];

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

      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        {filters.map((item) => {
          const count = data.tasks.filter((task) => {
            if (item === "completed") return Boolean(task.completedAt);
            if (item === "today") return task.dueDate === today;
            if (item === "upcoming")
              return !task.completedAt && task.dueDate > today;
            return true;
          }).length;
          return (
            <Button
              key={item}
              variant="outline"
              size="sm"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={
                filter === item
                  ? "border-violet-600 bg-violet-600 text-white hover:bg-violet-700 hover:text-white"
                  : ""
              }
            >
              {t(`tasks.filters.${item}`)} ({count})
            </Button>
          );
        })}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          title={t("tasks.emptyTitle")}
          description={t("tasks.emptyDescription")}
          action={
            data.tasks.length === 0
              ? { label: t("tasks.add"), onClick: () => openForm() }
              : undefined
          }
        />
      ) : (
        <Card className="gap-0 overflow-hidden p-0 shadow-theme-xs">
          {filteredTasks.map((task) => {
            const overdue = !task.completedAt && task.dueDate < today;
            return (
              <div
                key={task.id}
                className="flex flex-col gap-2.5 border-b border-gray-100 px-3 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4 sm:px-4 dark:border-gray-800"
              >
                <Checkbox
                  checked={Boolean(task.completedAt)}
                  aria-label={`${t(task.completedAt ? "tasks.markIncomplete" : "tasks.markComplete")} ${task.title}`}
                  onCheckedChange={() => toggleTaskCompletion(task.id)}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-medium ${
                      task.completedAt
                        ? "text-gray-400 line-through dark:text-gray-500"
                        : "text-gray-900 dark:text-white"
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="mt-1 line-clamp-1 text-sm text-gray-500 dark:text-gray-400">
                      {task.description}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CategoryBadge category={task.category} />
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        task.priority === "High"
                          ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                          : task.priority === "Medium"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                      }`}
                    >
                      {t(`common.${task.priority.toLowerCase()}`)}
                    </span>
                  </div>
                </div>
                <p
                  className={`text-sm ${
                    overdue
                      ? "font-semibold text-rose-600 dark:text-rose-400"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {overdue
                    ? `${t("tasks.overdue")} · ${formatDate(task.dueDate, { month: "short", day: "numeric" })}`
                    : formatDate(task.dueDate, {
                        month: "short",
                        day: "numeric",
                      })}
                </p>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${t("common.edit")} ${task.title}`}
                    onClick={() => openForm(task)}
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
                  >
                    <TrashBinIcon className="size-4 text-rose-500" />
                  </Button>
                </div>
              </div>
            );
          })}
        </Card>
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
