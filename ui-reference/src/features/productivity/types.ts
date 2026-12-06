export const categories = [
  "Health",
  "Fitness",
  "Career",
  "Learning",
  "Lifestyle",
  "Personal Growth",
  "Other",
] as const;

export type Category = (typeof categories)[number];
export const goalCategories = [
  "Health",
  "Career",
  "Learning",
  "Finance",
  "Fitness",
  "Lifestyle",
  "Personal Growth",
  "Other",
] as const;
export type GoalCategory = (typeof goalCategories)[number];
export type Priority = "Low" | "Medium" | "High";

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: Category;
  createdAt: string;
  completions: string[];
  frequency?: "daily" | "selected";
  weekdays?: number[];
  color?: string;
  icon?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  reminderTime?: string;
  priority: Priority;
  category: Category;
  completedAt?: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  startDate?: string;
  targetDate: string;
  progress: number;
  targetValue?: number;
  currentValue?: number;
  milestones?: GoalMilestone[];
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
