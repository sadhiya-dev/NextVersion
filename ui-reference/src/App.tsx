import AppLayout from "@/components/layout/app-layout";
import AnalyticsPage from "@/pages/main/productivity/analytics";
import ProductivityDashboard from "@/pages/main/productivity/dashboard";
import GoalsPage from "@/pages/main/productivity/goals";
import HabitsPage from "@/pages/main/productivity/habits";
import TasksPage from "@/pages/main/productivity/tasks";
import { AuthLayout, SignInPage, SignUpPage } from "@/pages/others/auth";
import { Navigate, Route, Routes } from "react-router";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<ProductivityDashboard />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
