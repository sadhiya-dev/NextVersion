import { cn } from "@/utils";
import { useTranslations } from "@/i18n";

export interface SignUpHeaderProps {
  title?: string;
  description?: string;
  className?: string;
}

export default function SignUpHeader({ className }: SignUpHeaderProps) {
  const t = useTranslations("auth");

  return (
    <div className={cn("mb-3 text-center sm:mb-6", className)}>
      <h1
        id="auth-title"
        className="mb-2 text-[30px] leading-[1.14] font-bold tracking-[-0.035em] text-[#11152f] sm:mb-4 sm:text-[36px]"
      >
        {t("headingPrefix")}{" "}
        <span className="relative inline-block whitespace-nowrap">
          {t("headingEmphasis")}
          <svg
            aria-hidden="true"
            className="absolute -bottom-2 left-0 h-2.5 w-full overflow-visible"
            viewBox="0 0 180 12"
            preserveAspectRatio="none"
          >
            <path
              d="M4 8.5C48 4.5 121 3.5 174 7"
              fill="none"
              stroke="#983cff"
              strokeLinecap="round"
              strokeWidth="5"
            />
          </svg>
          <svg
            aria-hidden="true"
            className="absolute -top-3 -right-5 h-7 w-7 text-[#b54cff]"
            viewBox="0 0 28 28"
            fill="none"
          >
            <path
              d="M11 3 9 10M23 7l-6 5M24 19l-7-1"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="3"
            />
          </svg>
        </span>
      </h1>
      <p className="text-base text-[#484d6a] sm:text-[20px]">
        {t("buildHabits")}
      </p>
    </div>
  );
}
