import { PageMeta } from "@/components/shared/page-meta";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useProductivity } from "@/hooks/use-productivity";
import { dateKey, formatDate } from "@/features/productivity/dates";
import { type Category, type Goal } from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import { PencilIcon, TargetIcon, TrashBinIcon } from "@/icons";
import { useState, type FormEvent } from "react";
import {
  CategoryBadge,
  CategorySelect,
  EmptyState,
  FormDialog,
  PageHeading,
  ProgressLine,
  TextAreaField,
  TextField,
} from "./shared";

type GoalFilter = "active" | "completed";
const blankGoal = {
  title: "",
  description: "",
  category: "Career" as Category,
  targetDate: dateKey(new Date()),
  progress: 0,
};

export default function GoalsPage() {
  const { data, addGoal, updateGoal, deleteGoal } = useProductivity();
  const t = useTranslations("nextversion");
  const [filter, setFilter] = useState<GoalFilter>("active");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState(blankGoal);
  const [formError, setFormError] = useState("");
  const [today] = useState(() => dateKey(new Date()));

  const visibleGoals = data.goals.filter((goal) =>
    filter === "completed" ? goal.progress >= 100 : goal.progress < 100,
  );

  const openForm = (goal?: Goal) => {
    setEditing(goal ?? null);
    setForm(
      goal
        ? {
            title: goal.title,
            description: goal.description,
            category: goal.category,
            targetDate: goal.targetDate,
            progress: goal.progress,
          }
        : { ...blankGoal, targetDate: today },
    );
    setFormError("");
    setOpen(true);
  };

  const saveGoal = (event: FormEvent<HTMLFormElement>) => {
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
      progress: Math.max(0, Math.min(100, Number(form.progress))),
    };
    if (editing) updateGoal(editing.id, input);
    else addGoal(input);
    setOpen(false);
  };

  return (
    <>
      <PageMeta
        title={`${t("goals.title")} | NextVersion`}
        description={t("goals.description")}
      />
      <PageHeading
        title={t("goals.title")}
        description={t("goals.description")}
        action={{ label: t("goals.add"), onClick: () => openForm() }}
      />

      <div className="mb-5 flex gap-2">
        {(["active", "completed"] as const).map((item) => {
          const count = data.goals.filter((goal) =>
            item === "completed" ? goal.progress >= 100 : goal.progress < 100,
          ).length;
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
              {t(`goals.filters.${item}`)} ({count})
            </Button>
          );
        })}
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          title={t("goals.emptyTitle")}
          description={t("goals.emptyDescription")}
          action={
            filter === "active"
              ? { label: t("goals.add"), onClick: () => openForm() }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleGoals.map((goal) => (
            <Card key={goal.id} className="gap-3 p-4 shadow-theme-xs">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-violet-100 p-2 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  <TargetIcon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      {goal.title}
                    </h2>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`${t("common.edit")} ${goal.title}`}
                        onClick={() => openForm(goal)}
                      >
                        <PencilIcon className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`${t("common.delete")} ${goal.title}`}
                        onClick={() => {
                          if (window.confirm(t("common.deleteConfirm"))) {
                            deleteGoal(goal.id);
                          }
                        }}
                      >
                        <TrashBinIcon className="size-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CategoryBadge category={goal.category} />
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {t("goals.targetDate")}:{" "}
                      {formatDate(goal.targetDate, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
              {goal.description && (
                <p className="line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                  {goal.description}
                </p>
              )}
              <div>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">
                    {t("goals.progress")}
                  </span>
                  <span className="font-semibold text-violet-700 dark:text-violet-300">
                    {goal.progress}%
                  </span>
                </div>
                <ProgressLine value={goal.progress} />
                <label className="mt-2 block text-xs text-gray-500 dark:text-gray-400">
                  {t("goals.updateProgress")}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={goal.progress}
                    aria-label={`${t("goals.updateProgress")} ${goal.title}`}
                    onChange={(event) =>
                      updateGoal(goal.id, {
                        title: goal.title,
                        description: goal.description,
                        category: goal.category,
                        targetDate: goal.targetDate,
                        progress: Number(event.target.value),
                      })
                    }
                    className="mt-2 w-full accent-violet-600"
                  />
                </label>
              </div>
            </Card>
          ))}
        </div>
      )}

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("goals.edit") : t("goals.add")}
        description={t("goals.formDescription")}
        submitLabel={editing ? t("common.save") : t("common.create")}
        onSubmit={saveGoal}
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
        <CategorySelect
          value={form.category}
          onChange={(category) =>
            setForm((current) => ({ ...current, category }))
          }
        />
        <TextField
          label={t("goals.targetDate")}
          type="date"
          value={form.targetDate}
          onChange={(targetDate) =>
            setForm((current) => ({ ...current, targetDate }))
          }
          required
        />
        <TextField
          label={t("goals.progress")}
          type="number"
          value={String(form.progress)}
          onChange={(progress) =>
            setForm((current) => ({
              ...current,
              progress: Math.min(100, Math.max(0, Number(progress))),
            }))
          }
          min={0}
          max={100}
        />
      </FormDialog>
    </>
  );
}
