import {
  emptyProductivityData,
  type Goal,
  type GoalInput,
  type Habit,
  type HabitInput,
  type ProductivityData,
  type Task,
  type TaskInput,
  categories,
} from "@/features/productivity/types";
import { dateKey } from "@/features/productivity/dates";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { ProductivityContext } from "./productivity-context";

const STORAGE_KEY = "nextversion.productivity.v1";
const validCategories = new Set<string>(categories);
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
        item.completions.every(isDateKey),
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
        validCategories.has(item.category) &&
        isDateKey(item.targetDate) &&
        typeof item.progress === "number" &&
        Number.isFinite(item.progress) &&
        item.progress >= 0 &&
        item.progress <= 100 &&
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

function loadData(): {
  data: ProductivityData;
  error: "invalid" | "load" | null;
} {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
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
  const [loaded] = useState(loadData);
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
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setStorageError(null);
      } catch (error) {
        console.error(
          "Could not save NextVersion data to localStorage.",
          error,
        );
        setStorageError("save");
      }
    },
    [loaded.error],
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
      commit((current) => ({
        ...current,
        habits: current.habits.map((habit) => ({
          ...habit,
          completions:
            habit.id !== id
              ? habit.completions
              : habit.completions.includes(day)
                ? habit.completions.filter((completion) => completion !== day)
                : [...habit.completions, day].sort(),
        })),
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
