import { PageMeta } from "@/components/shared/page-meta";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useProductivity } from "@/hooks/use-productivity";
import {
  currentStreak,
  currentWeekDateKeys,
  dateKey,
  longestStreak,
} from "@/features/productivity/dates";
import {
  categories,
  type Category,
  type Habit,
} from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import {
  BoltIcon,
  BrainIcon,
  CodeIcon,
  PencilIcon,
  SparkIcon,
  TargetIcon,
  TrashBinIcon,
} from "@/icons";
import { useState, type FormEvent } from "react";
import {
  CategoryBadge,
  CategorySelect,
  EmptyState,
  FormDialog,
  PageHeading,
  TextAreaField,
  TextField,
} from "./shared";

const blankHabit = {
  name: "",
  description: "",
  category: "Health" as Category,
};

const categoryIcons = {
  Health: BoltIcon,
  Career: CodeIcon,
  Learning: BrainIcon,
  Lifestyle: SparkIcon,
  Other: TargetIcon,
};

export default function HabitsPage() {
  const { data, addHabit, updateHabit, deleteHabit, toggleHabitCompletion } =
    useProductivity();
  const t = useTranslations("nextversion");
  const [filter, setFilter] = useState<Category | "All">("All");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [form, setForm] = useState(blankHabit);
  const [formError, setFormError] = useState("");
  const [today] = useState(() => dateKey(new Date()));
  const week = currentWeekDateKeys();
  const visibleHabits = data.habits.filter(
    (habit) => filter === "All" || habit.category === filter,
  );

  const openForm = (habit?: Habit) => {
    setEditing(habit ?? null);
    setForm(
      habit
        ? {
            name: habit.name,
            description: habit.description,
            category: habit.category,
          }
        : blankHabit,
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
    const input = {
      name,
      description: form.description.trim(),
      category: form.category,
    };
    if (editing) updateHabit(editing.id, input);
    else addHabit(input);
    setOpen(false);
  };

  return (
    <>
      <PageMeta
        title={`${t("habits.title")} | NextVersion`}
        description={t("habits.description")}
      />
      <PageHeading
        title={t("habits.title")}
        description={t("habits.description")}
        action={{ label: t("habits.add"), onClick: () => openForm() }}
      />

      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {(["All", ...categories] as const).map((category) => {
          const count =
            category === "All"
              ? data.habits.length
              : data.habits.filter((habit) => habit.category === category)
                  .length;
          const label =
            category === "All"
              ? t("common.all")
              : t(`categories.${category.toLowerCase()}`);
          return (
            <Button
              key={category}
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

      {visibleHabits.length === 0 ? (
        <EmptyState
          title={t("habits.emptyTitle")}
          description={t("habits.emptyDescription")}
          action={
            data.habits.length === 0
              ? { label: t("habits.add"), onClick: () => openForm() }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleHabits.map((habit) => {
            const current = currentStreak(habit.completions);
            const longest = longestStreak(habit.completions);
            const HabitIcon = categoryIcons[habit.category];
            return (
              <Card key={habit.id} className="gap-3 p-4 shadow-theme-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                      <HabitIcon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-gray-900 dark:text-white">
                        {habit.name}
                      </h2>
                      <div className="mt-1.5">
                        <CategoryBadge category={habit.category} />
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${t("common.edit")} ${habit.name}`}
                      onClick={() => openForm(habit)}
                    >
                      <PencilIcon className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${t("common.delete")} ${habit.name}`}
                      onClick={() => {
                        if (window.confirm(t("common.deleteConfirm"))) {
                          deleteHabit(habit.id);
                        }
                      }}
                    >
                      <TrashBinIcon className="size-4 text-rose-500" />
                    </Button>
                  </div>
                </div>

                {habit.description && (
                  <p className="line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                    {habit.description}
                  </p>
                )}

                <div>
                  <p className="mb-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t("habits.thisWeek")}
                  </p>
                  <div className="grid grid-cols-7 gap-1.5">
                    {week.map((day) => {
                      const done = habit.completions.includes(day);
                      const label = new Intl.DateTimeFormat(undefined, {
                        weekday: "short",
                      }).format(new Date(`${day}T12:00:00`));
                      return (
                        <label
                          key={day}
                          className="flex flex-col items-center gap-1"
                        >
                          <span className="text-[10px] text-gray-400">
                            {label.slice(0, 1)}
                          </span>
                          <Checkbox
                            checked={done}
                            disabled={day > today}
                            aria-label={`${habit.name}, ${label}`}
                            onCheckedChange={() =>
                              toggleHabitCompletion(habit.id, day)
                            }
                            className="size-6 rounded-full"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => toggleHabitCompletion(habit.id, today)}
                    aria-pressed={habit.completions.includes(today)}
                    className="text-sm font-medium text-violet-700 hover:text-violet-800 dark:text-violet-300"
                  >
                    {habit.completions.includes(today)
                      ? t("habits.markIncomplete")
                      : t("habits.markComplete")}
                  </button>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t("habits.streak")}: <strong>{current}</strong>
                    {" · "}
                    {t("habits.best")}: <strong>{longest}</strong>
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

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
      </FormDialog>
    </>
  );
}
