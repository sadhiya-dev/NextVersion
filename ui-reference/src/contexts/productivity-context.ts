import type {
  GoalInput,
  HabitInput,
  ProductivityData,
  TaskInput,
} from "@/features/productivity/types";
import { createContext } from "react";

export interface ProductivityContextValue {
  data: ProductivityData;
  storageError: "invalid" | "load" | "save" | null;
  addHabit: (input: HabitInput) => void;
  updateHabit: (id: string, input: HabitInput) => void;
  deleteHabit: (id: string) => void;
  toggleHabitCompletion: (id: string, day?: string) => void;
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, input: TaskInput) => void;
  deleteTask: (id: string) => void;
  toggleTaskCompletion: (id: string) => void;
  addGoal: (input: GoalInput) => void;
  updateGoal: (id: string, input: GoalInput) => void;
  deleteGoal: (id: string) => void;
}

export const ProductivityContext =
  createContext<ProductivityContextValue | null>(null);
