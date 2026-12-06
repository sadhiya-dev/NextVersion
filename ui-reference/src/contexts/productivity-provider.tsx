import {
  emptyProductivityData,
  type Goal,
  type GoalInput,
  type GoalMilestone,
  type Habit,
  type HabitInput,
  type ProductivityData,
  type Task,
  type TaskInput,
  categories,
  goalCategories,
} from "@/features/productivity/types";
import { dateKey, isHabitScheduledOn } from "@/features/productivity/dates";
import { useAuth } from "@/hooks/use-auth";
import { useTranslations } from "@/i18n";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { ProductivityContext } from "./productivity-context";

const GUEST_STORAGE_KEY = "nextversion:guest:productivity:v1";
// The former unscoped key has no owner ID, so it remains untouched and is never imported into an account or guest scope.
const validCategories = new Set<string>(categories);
const validGoalCategories = new Set<string>(goalCategories);
const validPriorities = new Set(["Low", "Medium", "High"]);

function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function isWeekdayList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every(
      (day: unknown) =>
        typeof day === "number" &&
        Number.isInteger(day) &&
        day >= 0 &&
        day <= 6,
    )
  );
}

function isGoalMilestone(value: unknown): value is GoalMilestone {
  if (!value || typeof value !== "object") return false;
  const milestone = value as Record<string, unknown>;
  return (
    typeof milestone.id === "string" &&
    typeof milestone.title === "string" &&
    typeof milestone.completed === "boolean"
  );
}

function isProductivityData(value: unknown): value is ProductivityData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.habits) &&
    candidate.habits.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.description === "string" &&
        validCategories.has(item.category) &&
        isDateKey(item.createdAt) &&
        Array.isArray(item.completions) &&
        item.completions.every(isDateKey) &&
        (item.frequency === undefined ||
          item.frequency === "daily" ||
          item.frequency === "selected") &&
        (item.frequency === "selected"
          ? isWeekdayList(item.weekdays) && item.weekdays.length > 0
          : item.weekdays === undefined || isWeekdayList(item.weekdays)) &&
        (item.color === undefined ||
          (typeof item.color === "string" &&
            /^#[0-9a-f]{6}$/i.test(item.color))) &&
        (item.icon === undefined || typeof item.icon === "string"),
    ) &&
    Array.isArray(candidate.tasks) &&
    candidate.tasks.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.description === "string" &&
        isDateKey(item.dueDate) &&
        (item.reminderTime === undefined ||
          (typeof item.reminderTime === "string" &&
            /^([01]\d|2[0-3]):[0-5]\d$/.test(item.reminderTime))) &&
        validPriorities.has(item.priority) &&
        validCategories.has(item.category) &&
        (item.completedAt === undefined || isDateKey(item.completedAt)),
    ) &&
    Array.isArray(candidate.goals) &&
    candidate.goals.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.description === "string" &&
        validGoalCategories.has(item.category) &&
        (item.startDate === undefined || isDateKey(item.startDate)) &&
        isDateKey(item.targetDate) &&
        typeof item.progress === "number" &&
        Number.isFinite(item.progress) &&
        item.progress >= 0 &&
        item.progress <= 100 &&
        (item.targetValue === undefined ||
          (typeof item.targetValue === "number" &&
            Number.isFinite(item.targetValue) &&
            item.targetValue > 0)) &&
        (item.currentValue === undefined ||
          (typeof item.currentValue === "number" &&
            Number.isFinite(item.currentValue) &&
            item.currentValue >= 0)) &&
        (item.milestones === undefined ||
          (Array.isArray(item.milestones) &&
            item.milestones.every(isGoalMilestone))) &&
        isDateKey(item.createdAt),
    )
  );
}

function createId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function loadData(storageKey: string): {
  data: ProductivityData;
  error: "invalid" | "load" | null;
} {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return { data: emptyProductivityData, error: null };
    const parsed: unknown = JSON.parse(stored);
    if (!isProductivityData(parsed)) {
      return {
        data: emptyProductivityData,
        error: "invalid",
      };
    }
    return { data: parsed, error: null };
  } catch (error) {
    console.error("Could not load NextVersion data from localStorage.", error);
    return {
      data: emptyProductivityData,
      error: "load",
    };
  }
}

export function ProductivityProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const t = useTranslations("auth");

  if (status === "loading") {
    return (
      <div
        role="status"
        className="flex min-h-dvh items-center justify-center px-4 text-sm text-violet-900"
      >
        {t("checkingSession")}
      </div>
    );
  }

  if (status === "authenticated") {
    const userId = user?.userId.trim();
    if (!userId) {
      return (
        <div
          role="alert"
          className="flex min-h-dvh items-center justify-center px-4 text-sm text-violet-900"
        >
          {t("sessionUnavailable")}
        </div>
      );
    }

    const storageKey = `nextversion:user:${encodeURIComponent(userId)}:productivity:v1`;
    return (
      <ScopedProductivityProvider key={storageKey} storageKey={storageKey}>
        {children}
      </ScopedProductivityProvider>
    );
  }

  return (
    <ScopedProductivityProvider
      key={GUEST_STORAGE_KEY}
      storageKey={GUEST_STORAGE_KEY}
    >
      {children}
    </ScopedProductivityProvider>
  );
}

function ScopedProductivityProvider({
  children,
  storageKey,
}: {
  children: ReactNode;
  storageKey: string;
}) {
  const [loaded] = useState(() => loadData(storageKey));
  const [data, setData] = useState(loaded.data);
  const dataRef = useRef(loaded.data);
  const [storageError, setStorageError] = useState<
    "invalid" | "load" | "save" | null
  >(loaded.error);

  const commit = useCallback(
    (update: (current: ProductivityData) => ProductivityData) => {
      const next = update(dataRef.current);
      dataRef.current = next;
      setData(next);
      if (loaded.error) return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
        setStorageError(null);
      } catch (error) {
        console.error(
          "Could not save NextVersion data to localStorage.",
          error,
        );
        setStorageError("save");
      }
    },
    [loaded.error, storageKey],
  );

  const addHabit = useCallback(
    (input: HabitInput) => {
      const habit: Habit = {
        ...input,
        id: createId(),
        createdAt: dateKey(new Date()),
        completions: [],
      };
      commit((current) => ({
        ...current,
        habits: [...current.habits, habit],
      }));
    },
    [commit],
  );

  const updateHabit = useCallback(
    (id: string, input: HabitInput) => {
      commit((current) => ({
        ...current,
        habits: current.habits.map((habit) =>
          habit.id === id ? { ...habit, ...input } : habit,
        ),
      }));
    },
    [commit],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      commit((current) => ({
        ...current,
        habits: current.habits.filter((habit) => habit.id !== id),
      }));
    },
    [commit],
  );

  const toggleHabitCompletion = useCallback(
    (id: string, day = dateKey(new Date())) => {
      if (!isDateKey(day) || day > dateKey(new Date())) return;
      const date = new Date(`${day}T12:00:00`);
      commit((current) => ({
        ...current,
        habits: current.habits.map((habit) => {
          if (
            habit.id !== id ||
            day < habit.createdAt ||
            !isHabitScheduledOn(habit, date)
          ) {
            return habit;
          }
          return {
            ...habit,
            completions: habit.completions.includes(day)
              ? habit.completions.filter((completion) => completion !== day)
              : [...habit.completions, day].sort(),
          };
        }),
      }));
    },
    [commit],
  );

  const addTask = useCallback(
    (input: TaskInput) => {
      const task: Task = { ...input, id: createId() };
      commit((current) => ({
        ...current,
        tasks: [...current.tasks, task],
      }));
    },
    [commit],
  );

  const updateTask = useCallback(
    (id: string, input: TaskInput) => {
      commit((current) => ({
        ...current,
        tasks: current.tasks.map((task) =>
          task.id === id ? { ...task, ...input } : task,
        ),
      }));
    },
    [commit],
  );

  const deleteTask = useCallback(
    (id: string) => {
      commit((current) => ({
        ...current,
        tasks: current.tasks.filter((task) => task.id !== id),
      }));
    },
    [commit],
  );

  const toggleTaskCompletion = useCallback(
    (id: string) => {
      commit((current) => ({
        ...current,
        tasks: current.tasks.map((task) =>
          task.id === id
            ? {
                ...task,
                completedAt: task.completedAt ? undefined : dateKey(new Date()),
              }
            : task,
        ),
      }));
    },
    [commit],
  );

  const addGoal = useCallback(
    (input: GoalInput) => {
      const goal: Goal = {
        ...input,
        id: createId(),
        createdAt: dateKey(new Date()),
      };
      commit((current) => ({
        ...current,
        goals: [...current.goals, goal],
      }));
    },
    [commit],
  );

  const updateGoal = useCallback(
    (id: string, input: GoalInput) => {
      commit((current) => ({
        ...current,
        goals: current.goals.map((goal) =>
          goal.id === id ? { ...goal, ...input } : goal,
        ),
      }));
    },
    [commit],
  );

  const deleteGoal = useCallback(
    (id: string) => {
      commit((current) => ({
        ...current,
        goals: current.goals.filter((goal) => goal.id !== id),
      }));
    },
    [commit],
  );

  const value = useMemo(
    () => ({
      data,
      storageError,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskCompletion,
      addGoal,
      updateGoal,
      deleteGoal,
    }),
    [
      data,
      storageError,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskCompletion,
      addGoal,
      updateGoal,
      deleteGoal,
    ],
  );

  return (
    <ProductivityContext.Provider value={value}>
      {children}
    </ProductivityContext.Provider>
  );
}
