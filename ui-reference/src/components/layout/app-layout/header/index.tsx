import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { MenuTwoIcon, XIcon } from "@/icons";
import { useTranslations } from "@/i18n";
import { Link } from "react-router";

export default function AppHeader() {
  const t = useTranslations("header");
  const { openMobile, toggleSidebar } = useSidebar();

  return (
    <header className="sticky top-0 z-50 flex w-full shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 xl:hidden dark:border-gray-800 dark:bg-gray-900">
      <Button
        variant="outline"
        size="icon"
        onClick={toggleSidebar}
        aria-label={t("toggleSidebar")}
      >
        {openMobile ? (
          <XIcon className="size-5" />
        ) : (
          <MenuTwoIcon className="size-5 rtl:-scale-x-100" />
        )}
      </Button>
      <Link to="/" className="flex min-w-0 items-center">
        <img
          className="h-8 w-auto max-w-36 object-contain object-left"
          src="/images/logo/nextversion-logo.png"
          alt="NextVersion - Better Habits, Greater You."
        />
      </Link>
    </header>
  );
}
