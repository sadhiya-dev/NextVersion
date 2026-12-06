import AppHeader from "@/components/layout/app-layout/header";
import AppSidebar from "@/components/layout/app-layout/sidebar";
import { ScrollToTop } from "@/components/shared/scroll-to-top";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ProductivityProvider } from "@/contexts/productivity-provider";
import { useProductivity } from "@/hooks/use-productivity";
import { useAuth } from "@/hooks/use-auth";
import { useTranslations } from "@/i18n";
import React from "react";
import { Outlet, useLocation } from "react-router";

function AppContent({ children }: { children?: React.ReactNode }) {
  const { storageError } = useProductivity();
  const t = useTranslations("nextversion.storage");
  const authT = useTranslations("auth");
  const { sessionUnavailable } = useAuth();
  const { pathname } = useLocation();

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset
        className={
          pathname === "/habits" ? "min-w-0 overflow-x-clip" : undefined
        }
      >
        <AppHeader />
        {sessionUnavailable && (
          <div
            role="status"
            className="mx-4 mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 md:mx-6 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            {authT("sessionUnavailable")}
          </div>
        )}
        {storageError && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 md:mx-6 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            {t(storageError)}
          </div>
        )}
        <div className="mx-auto w-full max-w-(--breakpoint-2xl) p-4 md:p-5">
          {children ?? <Outlet />}
        </div>
      </SidebarInset>
      <ScrollToTop />
    </SidebarProvider>
  );
}

export default function AppLayout({
  children,
}: {
  children?: React.ReactNode;
}) {
  return (
    <ProductivityProvider>
      <AppContent>{children}</AppContent>
    </ProductivityProvider>
  );
}
