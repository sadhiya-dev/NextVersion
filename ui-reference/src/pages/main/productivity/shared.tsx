import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/utils";
import {
  categories,
  goalCategories,
  type Category,
  type GoalCategory,
  type Priority,
} from "@/features/productivity/types";
import { useTranslations } from "@/i18n";
import { PlusIcon } from "@/icons";
import type { FormEvent, ReactNode } from "react";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>
      {action && (
        <Button
          onClick={action.onClick}
          className="w-full bg-violet-600 hover:bg-violet-700 sm:w-auto dark:bg-violet-600 dark:hover:bg-violet-700"
        >
          <PlusIcon />
          {action.label}
        </Button>
      )}
    </div>
  );
}

const categoryColors: Record<GoalCategory, string> = {
  Health:
    "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20",
  Fitness:
    "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-500/20",
  Career:
    "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
  Learning:
    "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20",
  Finance:
    "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/20",
  Lifestyle:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  "Personal Growth":
    "bg-pink-50 text-pink-700 ring-pink-200 dark:bg-pink-500/10 dark:text-pink-300 dark:ring-pink-500/20",
  Other:
    "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-500/20",
};

export function CategoryBadge({ category }: { category: GoalCategory }) {
  const t = useTranslations("nextversion.categories");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        categoryColors[category],
      )}
    >
      {t(category.toLowerCase().replace(" ", ""))}
    </span>
  );
}

export function SummaryCard({
  label,
  value,
  caption,
  icon,
  tone = "violet",
}: {
  label: string;
  value: string | number;
  caption?: string;
  icon: React.ReactNode;
  tone?: "violet" | "blue" | "green" | "amber";
}) {
  const tones = {
    violet:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    green:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    amber:
      "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  };
  return (
    <Card className="gap-2 p-3.5 shadow-theme-xs sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">
            {value}
          </p>
        </div>
        <span className={cn("rounded-xl p-2", tones[tone])}>{icon}</span>
      </div>
      {caption && (
        <p className="text-xs text-gray-500 dark:text-gray-400">{caption}</p>
      )}
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-12 text-center dark:border-gray-700 dark:bg-white/3">
      <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500 dark:text-gray-400">
        {description}
      </p>
      {action && (
        <Button
          onClick={action.onClick}
          className="mt-5 bg-violet-600 hover:bg-violet-700 dark:bg-violet-600 dark:hover:bg-violet-700"
        >
          <PlusIcon />
          {action.label}
        </Button>
      )}
    </div>
  );
}

export function ProgressLine({ value }: { value: number }) {
  const clampedValue = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clampedValue}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-[width]"
        style={{ width: `${clampedValue}%` }}
      />
    </div>
  );
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  onSubmit,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  const t = useTranslations("nextversion.common");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <form onSubmit={onSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">{children}</div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              className="bg-violet-600 hover:bg-violet-700 dark:bg-violet-600 dark:hover:bg-violet-700"
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TextField({
  label,
  value,
  onChange,
  required = false,
  type = "text",
  maxLength = 100,
  min,
  max,
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: number | "any";
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        maxLength={maxLength}
        min={min}
        max={max}
        step={step}
        className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        maxLength={500}
        className="w-full resize-y rounded-[10px] border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

export function CategorySelect({
  value,
  onChange,
}: {
  value: Category;
  onChange: (value: Category) => void;
}) {
  const t = useTranslations("nextversion");
  return (
    <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
      {t("common.category")}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as Category)}
        className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        {categories.map((category) => (
          <option key={category} value={category}>
            {t(`categories.${category.toLowerCase().replace(" ", "")}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function GoalCategorySelect({
  value,
  onChange,
}: {
  value: GoalCategory;
  onChange: (value: GoalCategory) => void;
}) {
  const t = useTranslations("nextversion");
  return (
    <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
      {t("common.category")}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as GoalCategory)}
        className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        {goalCategories.map((category) => (
          <option key={category} value={category}>
            {t(`categories.${category.toLowerCase().replace(" ", "")}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PrioritySelect({
  value,
  onChange,
}: {
  value: Priority;
  onChange: (value: Priority) => void;
}) {
  const t = useTranslations("nextversion");
  return (
    <label className="block space-y-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
      {t("common.priority")}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as Priority)}
        className="h-11 w-full rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-violet-400 focus:ring-3 focus:ring-violet-500/15 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        {(["Low", "Medium", "High"] as const).map((priority) => (
          <option key={priority} value={priority}>
            {t(`common.${priority.toLowerCase()}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
