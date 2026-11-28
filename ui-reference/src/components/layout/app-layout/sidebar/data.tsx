import {
  BarChartIcon,
  CheckCircleIcon,
  LayoutGridIcon,
  TargetIcon,
  TaskIcon,
} from "@/icons";
import type { NavItem } from "./types";

export const navItems: NavItem[] = [
  {
    icon: <LayoutGridIcon className="size-6" />,
    key: "dashboard",
    path: "/",
  },
  {
    icon: <CheckCircleIcon className="size-6" />,
    key: "habits",
    path: "/habits",
  },
  {
    icon: <TaskIcon className="size-6" />,
    key: "tasks",
    path: "/tasks",
  },
  {
    icon: <TargetIcon className="size-6" />,
    key: "goals",
    path: "/goals",
  },
  {
    icon: <BarChartIcon className="size-6" />,
    key: "analytics",
    path: "/analytics",
  },
];

export const othersItems: NavItem[] = [];
export const supportItems: NavItem[] = [];
