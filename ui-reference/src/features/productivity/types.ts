export const categories = [
  "Health",
  "Career",
  "Learning",
  "Lifestyle",
  "Other",
] as const;

export type Category = (typeof categories)[number];
export type Priority = "Low" | "Medium" | "High";

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: Category;
  createdAt: string;
  completions: string[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  priority: Priority;
  category: Category;
  completedAt?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: Category;
  targetDate: string;
  progress: number;
  createdAt: string;
}

export interface ProductivityData {
  habits: Habit[];
  tasks: Task[];
  goals: Goal[];
}

export type HabitInput = Omit<Habit, "id" | "createdAt" | "completions">;
export type TaskInput = Omit<Task, "id" | "completedAt">;
export type GoalInput = Omit<Goal, "id" | "createdAt">;

export const emptyProductivityData: ProductivityData = {
  habits: [],
  tasks: [],
  goals: [],
};
