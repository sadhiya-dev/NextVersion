import { PageMeta } from "@/components/shared/page-meta";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useProductivity } from "@/hooks/use-productivity";
import { dateKey, formatDate } from "@/features/productivity/dates";
import {
  goalCategories,
  type Goal,
  type GoalCategory,
  type GoalInput,
  type GoalMilestone,
} from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  ListIcon,
  OctagonAlertIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TargetIcon,
  TrashBinIcon,
} from "@/icons";
import { useState, type FormEvent } from "react";
import {
  CategoryBadge,
  EmptyState,
  FormDialog,
  GoalCategorySelect,
  PageHeading,
  ProgressLine,
  SummaryCard,
  TextAreaField,
  TextField,
} from "./shared";

type GoalFilter = "all" | "active" | "completed" | "overdue";
type CategoryFilter = "all" | GoalCategory;

type GoalForm = {
  title: string;
  description: string;
  category: GoalCategory;
  startDate: string;
  targetDate: string;
  progress: number;
  targetValue: string;
  currentValue: string;
};

function blankGoal(today: string): GoalForm {
  return {
    title: "",
    description: "",
    category: "Career",
    startDate: today,
    targetDate: today,
    progress: 0,
    targetValue: "",
    currentValue: "",
  };
}

function getGoalStatus(goal: Goal, today: string): Exclude<GoalFilter, "all"> {
  if (goal.progress >= 100) return "completed";
  if (goal.targetDate < today) return "overdue";
  return "active";
}

function toGoalInput(goal: Goal, updates: Partial<GoalInput> = {}): GoalInput {
  return {
    title: goal.title,
    description: goal.description,
    category: goal.category,
    startDate: goal.startDate ?? goal.createdAt,
    targetDate: goal.targetDate,
    progress: goal.progress,
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    milestones: goal.milestones,
    ...updates,
  };
}

function newMilestoneId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `milestone-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
}

function formatValue(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export default function GoalsPage() {
  const { data, addGoal, updateGoal, deleteGoal } = useProductivity();
  const t = useTranslations("nextversion");
  const [today] = useState(() => dateKey(new Date()));
  const [filter, setFilter] = useState<GoalFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState<GoalForm>(() => blankGoal(today));
  const [formError, setFormError] = useState("");
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [milestoneGoalId, setMilestoneGoalId] = useState<string | null>(null);
  const [milestoneEditing, setMilestoneEditing] =
    useState<GoalMilestone | null>(null);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneError, setMilestoneError] = useState("");

  const countForFilter = (item: GoalFilter) =>
    data.goals.filter(
      (goal) => item === "all" || getGoalStatus(goal, today) === item,
    ).length;

  const totalCount = data.goals.length;
  const activeCount = countForFilter("active");
  const completedCount = countForFilter("completed");
  const overdueCount = countForFilter("overdue");
  const filteredGoals = data.goals
    .filter((goal) => {
      const status = getGoalStatus(goal, today);
      return (
        (filter === "all" || status === filter) &&
        (categoryFilter === "all" || goal.category === categoryFilter) &&
        goal.title
          .toLocaleLowerCase()
          .includes(search.trim().toLocaleLowerCase())
      );
    })
    .sort(
      (left, right) =>
        left.targetDate.localeCompare(right.targetDate) ||
        left.title.localeCompare(right.title),
    );

  const openForm = (goal?: Goal) => {
    setEditing(goal ?? null);
    setForm(
      goal
        ? {
            title: goal.title,
            description: goal.description,
            category: goal.category,
            startDate: goal.startDate ?? goal.createdAt,
            targetDate: goal.targetDate,
            progress: goal.progress,
            targetValue:
              goal.targetValue === undefined ? "" : String(goal.targetValue),
            currentValue:
              goal.currentValue === undefined ? "" : String(goal.currentValue),
          }
        : blankGoal(today),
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
    if (form.startDate > form.targetDate) {
      setFormError(t("goals.dateRangeError"));
      return;
    }

    const targetValue = form.targetValue.trim()
      ? Number(form.targetValue)
      : undefined;
    const enteredCurrentValue = form.currentValue.trim()
      ? Number(form.currentValue)
      : undefined;
    if (
      (targetValue !== undefined &&
        (!Number.isFinite(targetValue) || targetValue <= 0)) ||
      (enteredCurrentValue !== undefined &&
        (!Number.isFinite(enteredCurrentValue) || enteredCurrentValue < 0))
    ) {
      setFormError(t("goals.valueError"));
      return;
    }

    const currentValue =
      enteredCurrentValue ??
      (targetValue === undefined
        ? undefined
        : Number(((targetValue * form.progress) / 100).toFixed(2)));
    const progress =
      targetValue === undefined
        ? Math.max(0, Math.min(100, form.progress))
        : Math.min(100, Math.round(((currentValue ?? 0) / targetValue) * 100));
    const input: GoalInput = {
      title,
      description: form.description.trim(),
      category: form.category,
      startDate: form.startDate,
      targetDate: form.targetDate,
      progress,
      targetValue,
      currentValue,
      milestones: editing?.milestones,
    };

    if (editing) updateGoal(editing.id, input);
    else addGoal(input);
    setOpen(false);
  };

  const openMilestoneForm = (goal: Goal, milestone?: GoalMilestone) => {
    setMilestoneGoalId(goal.id);
    setMilestoneEditing(milestone ?? null);
    setMilestoneTitle(milestone?.title ?? "");
    setMilestoneError("");
    setMilestoneOpen(true);
  };

  const saveMilestone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = milestoneTitle.trim();
    if (!title) {
      setMilestoneError(t("common.nameRequired"));
      return;
    }
    const goal = data.goals.find((item) => item.id === milestoneGoalId);
    if (!goal) return;

    const milestones = goal.milestones ?? [];
    const updatedMilestones = milestoneEditing
      ? milestones.map((milestone) =>
          milestone.id === milestoneEditing.id
            ? { ...milestone, title }
            : milestone,
        )
      : [...milestones, { id: newMilestoneId(), title, completed: false }];
    updateGoal(goal.id, toGoalInput(goal, { milestones: updatedMilestones }));
    setMilestoneOpen(false);
  };

  const updateMilestone = (
    goal: Goal,
    milestone: GoalMilestone,
    updates: Partial<GoalMilestone>,
  ) => {
    const milestones = (goal.milestones ?? []).map((item) =>
      item.id === milestone.id ? { ...item, ...updates } : item,
    );
    updateGoal(goal.id, toGoalInput(goal, { milestones }));
  };

  const deleteMilestone = (goal: Goal, milestone: GoalMilestone) => {
    const milestones = (goal.milestones ?? []).filter(
      (item) => item.id !== milestone.id,
    );
    updateGoal(goal.id, toGoalInput(goal, { milestones }));
  };

  const updateProgress = (goal: Goal, progress: number) => {
    const currentValue =
      goal.targetValue === undefined
        ? goal.currentValue
        : Number(((goal.targetValue * progress) / 100).toFixed(2));
    updateGoal(
      goal.id,
      toGoalInput(goal, {
        progress,
        currentValue,
      }),
    );
  };

  const filters: GoalFilter[] = ["all", "active", "completed", "overdue"];
  const hasFilters =
    filter !== "all" || categoryFilter !== "all" || Boolean(search.trim());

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

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label={t("goals.stats.total")}
          value={totalCount}
          caption={t("goals.stats.totalCaption")}
          icon={<ListIcon className="size-5" />}
          tone="violet"
        />
        <SummaryCard
          label={t("goals.stats.active")}
          value={activeCount}
          caption={t("goals.stats.activeCaption")}
          icon={<TargetIcon className="size-5" />}
          tone="blue"
        />
        <SummaryCard
          label={t("goals.stats.completed")}
          value={completedCount}
          caption={t("goals.stats.completedCaption")}
          icon={<CheckCircleIcon className="size-5" />}
          tone="green"
        />
        <SummaryCard
          label={t("goals.stats.overdue")}
          value={overdueCount}
          caption={t("goals.stats.overdueCaption")}
          icon={<OctagonAlertIcon className="size-5" />}
          tone="amber"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-theme-xs sm:p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((item) => (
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
              {t(`goals.filters.${item}`)} ({countForFilter(item)})
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("goals.searchPlaceholder")}
              aria-label={t("goals.searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 ps-10 pe-3 text-sm text-gray-900 transition outline-none focus:border-violet-400 focus:bg-white focus:ring-3 focus:ring-violet-500/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:bg-gray-900"
            />
          </label>
          <label className="flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            <span className="shrink-0">{t("goals.categoryFilter")}</span>
            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value as CategoryFilter)
              }
              aria-label={t("goals.categoryFilter")}
              className="min-w-0 bg-transparent font-medium text-gray-700 outline-none dark:text-gray-200"
            >
              <option value="all">{t("goals.allCategories")}</option>
              {goalCategories.map((category) => (
                <option key={category} value={category}>
                  {t(`categories.${category.toLowerCase().replace(" ", "")}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {filteredGoals.length === 0 ? (
        <EmptyState
          title={hasFilters ? t("goals.noMatchesTitle") : t("goals.emptyTitle")}
          description={
            hasFilters
              ? t("goals.noMatchesDescription")
              : t("goals.emptyDescription")
          }
          action={
            totalCount === 0
              ? { label: t("goals.add"), onClick: () => openForm() }
              : undefined
          }
        />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGoals.map((goal) => {
            const status = getGoalStatus(goal, today);
            const milestones = goal.milestones ?? [];
            const completedMilestones = milestones.filter(
              (milestone) => milestone.completed,
            ).length;
            const milestoneProgress = milestones.length
              ? Math.round((completedMilestones / milestones.length) * 100)
              : 0;
            const startDate = goal.startDate ?? goal.createdAt;

            return (
              <Card
                key={goal.id}
                className="gap-4 p-4 shadow-theme-xs transition-shadow hover:shadow-theme-sm sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="rounded-xl bg-violet-100 p-2 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    <TargetIcon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-semibold break-words text-gray-900 dark:text-white">
                          {goal.title}
                        </h2>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            status === "completed"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                              : status === "overdue"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                                : "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
                          }`}
                        >
                          {t(`goals.status.${status}`)}
                        </span>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${t("common.edit")} ${goal.title}`}
                          onClick={() => openForm(goal)}
                          className="text-gray-500 hover:bg-violet-50 hover:text-violet-700 dark:text-gray-400 dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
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
                          className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                        >
                          <TrashBinIcon className="size-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <CategoryBadge category={goal.category} />
                      <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <CalendarIcon className="size-3.5" />
                        {formatDate(startDate, {
                          month: "short",
                          day: "numeric",
                        })}
                        <span aria-hidden="true">→</span>
                        {formatDate(goal.targetDate, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                      {status === "overdue" && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                          <ClockIcon className="size-3.5" />
                          {t("goals.status.overdue")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {goal.description && (
                  <p className="line-clamp-2 text-sm leading-5 text-gray-500 dark:text-gray-400">
                    {goal.description}
                  </p>
                )}

                <div className="rounded-xl bg-gray-50 p-3.5 dark:bg-gray-800/60">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                      {t("goals.progress")}
                    </span>
                    <span className="text-lg font-semibold text-violet-700 dark:text-violet-300">
                      {goal.progress}%
                    </span>
                  </div>
                  <ProgressLine value={goal.progress} />
                  {goal.targetValue !== undefined ||
                  goal.currentValue !== undefined ? (
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      {goal.targetValue !== undefined
                        ? `${t("goals.currentValue")}: ${formatValue(goal.currentValue ?? 0)} / ${formatValue(goal.targetValue)}`
                        : `${t("goals.currentValue")}: ${formatValue(goal.currentValue ?? 0)}`}
                    </p>
                  ) : null}
                  <label className="mt-3 block text-xs text-gray-500 dark:text-gray-400">
                    {t("goals.updateProgress")}
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={goal.progress}
                      aria-label={`${t("goals.updateProgress")} ${goal.title}`}
                      onChange={(event) =>
                        updateProgress(goal, Number(event.target.value))
                      }
                      className="mt-2 w-full accent-violet-600"
                    />
                  </label>
                </div>

                <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        {t("goals.milestones.title")}
                      </h3>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {milestones.length
                          ? t("goals.milestones.completedCount", {
                              completed: completedMilestones,
                              total: milestones.length,
                            })
                          : t("goals.milestones.empty")}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openMilestoneForm(goal)}
                      className="shrink-0"
                    >
                      <PlusIcon className="size-4" />
                      {t("goals.milestones.add")}
                    </Button>
                  </div>
                  {milestones.length > 0 && (
                    <>
                      <div className="mt-3">
                        <ProgressLine value={milestoneProgress} />
                      </div>
                      <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
                        {milestones.map((milestone) => (
                          <li
                            key={milestone.id}
                            className="flex items-center gap-2 py-2 first:pt-1 last:pb-0"
                          >
                            <Checkbox
                              checked={milestone.completed}
                              aria-label={`${t(milestone.completed ? "goals.milestones.markIncomplete" : "goals.milestones.markComplete")} ${milestone.title}`}
                              onCheckedChange={() =>
                                updateMilestone(goal, milestone, {
                                  completed: !milestone.completed,
                                })
                              }
                            />
                            <span
                              className={`min-w-0 flex-1 truncate text-sm ${
                                milestone.completed
                                  ? "text-gray-400 line-through dark:text-gray-500"
                                  : "text-gray-700 dark:text-gray-300"
                              }`}
                            >
                              {milestone.title}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`${t("common.edit")} ${milestone.title}`}
                              onClick={() => openMilestoneForm(goal, milestone)}
                              className="size-8 text-gray-500 hover:text-violet-700 dark:text-gray-400 dark:hover:text-violet-300"
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`${t("common.delete")} ${milestone.title}`}
                              onClick={() => {
                                if (window.confirm(t("common.deleteConfirm"))) {
                                  deleteMilestone(goal, milestone);
                                }
                              }}
                              className="size-8 text-rose-500 hover:text-rose-600 dark:hover:text-rose-300"
                            >
                              <TrashBinIcon className="size-3.5" />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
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
        <GoalCategorySelect
          value={form.category}
          onChange={(category) =>
            setForm((current) => ({ ...current, category }))
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t("goals.startDate")}
            type="date"
            value={form.startDate}
            onChange={(startDate) =>
              setForm((current) => ({ ...current, startDate }))
            }
            required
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
        </div>
        <TextField
          label={t("goals.initialProgress")}
          type="number"
          value={String(form.progress)}
          onChange={(progress) => {
            const value = Number(progress);
            setForm((current) => ({
              ...current,
              progress: Number.isFinite(value)
                ? Math.max(0, Math.min(100, value))
                : 0,
            }));
          }}
          min={0}
          max={100}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t("goals.targetValue")}
            type="number"
            value={form.targetValue}
            onChange={(targetValue) =>
              setForm((current) => ({ ...current, targetValue }))
            }
            min={0.01}
            step="any"
          />
          <TextField
            label={t("goals.currentValue")}
            type="number"
            value={form.currentValue}
            onChange={(currentValue) =>
              setForm((current) => ({ ...current, currentValue }))
            }
            min={0}
            step="any"
          />
        </div>
      </FormDialog>

      <FormDialog
        open={milestoneOpen}
        onOpenChange={setMilestoneOpen}
        title={
          milestoneEditing
            ? t("goals.milestones.edit")
            : t("goals.milestones.add")
        }
        description={t("goals.milestones.formDescription")}
        submitLabel={milestoneEditing ? t("common.save") : t("common.create")}
        onSubmit={saveMilestone}
      >
        <TextField
          label={t("goals.milestones.name")}
          value={milestoneTitle}
          onChange={setMilestoneTitle}
          required
        />
        {milestoneError && (
          <p role="alert" className="text-sm text-rose-600">
            {milestoneError}
          </p>
        )}
      </FormDialog>
    </>
  );
}
