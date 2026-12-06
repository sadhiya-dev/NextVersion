import { Link, Outlet } from "react-router";
import { useTranslations } from "@/i18n";
import AuthVisualPanel from "./auth-visual-panel";

export default function AuthLayout() {
  const t = useTranslations("auth");

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#fcfbff] text-[#11152f] lg:h-dvh lg:min-h-0 lg:flex-row lg:overflow-hidden">
      <AuthVisualPanel />
      <main className="relative z-10 -mt-5 flex min-h-[62svh] flex-1 flex-col rounded-t-[28px] bg-[#fbf8ff] px-6 pt-3 pb-10 shadow-[0_-8px_28px_rgba(58,38,95,0.08)] sm:pt-5 lg:order-first lg:mt-0 lg:h-dvh lg:min-h-0 lg:flex-none lg:basis-[40.5%] lg:overflow-y-auto lg:rounded-none lg:px-10 lg:pt-5 lg:pb-8 lg:shadow-none xl:px-[52px]">
        <Link
          to="/"
          className="relative z-10 mx-auto mt-0 mb-1 flex w-fit shrink-0 flex-col items-center sm:mb-3 lg:mb-4 lg:inline-flex"
        >
          <img
            src="/images/logo/nextversion-logo.png"
            alt="NextVersion"
            className="w-[172px] lg:w-[280px]"
          />
          <span className="mt-0.5 text-[10px] leading-none font-semibold tracking-[0.18em] text-violet-700 sm:mt-1 lg:hidden">
            {t("journeyTagline")}
          </span>
        </Link>
        <div className="relative z-10 mx-auto flex w-full max-w-[450px] flex-1 flex-col justify-center py-1 sm:py-2 lg:py-0">
          <Outlet />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[78px] overflow-hidden"
        >
          <svg
            className="h-full w-full"
            viewBox="0 0 600 90"
            preserveAspectRatio="none"
            focusable="false"
          >
            <path
              d="M0 56C82 24 126 78 205 57s109-42 189-11 125 43 206 10V90H0Z"
              fill="#f2e7ff"
            />
            <path
              d="M0 72c78-30 135-7 196 6s109-45 185-31 139 40 219 9V90H0Z"
              fill="#e9d8ff"
              fillOpacity=".75"
            />
          </svg>
        </div>
      </main>
    </div>
  );
}
