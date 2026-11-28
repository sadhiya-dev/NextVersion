import { SidebarHeader } from "@/components/ui/sidebar";
import { cn } from "@/utils";
import { Link } from "react-router";

interface AppSidebarHeaderProps {
  showContent: boolean;
}

export default function AppSidebarHeader({
  showContent,
}: AppSidebarHeaderProps) {
  return (
    <SidebarHeader className="px-3 pt-5 pb-6">
      <Link
        to="/"
        className={cn(
          "flex items-center",
          !showContent ? "justify-center" : "justify-start",
        )}
      >
        {showContent ? (
          <img
            className="h-auto w-36"
            src="/images/logo/nextversion-logo.png"
            alt="NextVersion — Better Habits, Greater You."
          />
        ) : (
          <span className="flex size-9 items-center justify-center overflow-hidden rounded-lg bg-white">
            <img
              src="/images/logo/nextversion-logo.png"
              alt="NextVersion"
              className="h-9 w-auto max-w-none object-cover object-left"
            />
          </span>
        )}
      </Link>
    </SidebarHeader>
  );
}
