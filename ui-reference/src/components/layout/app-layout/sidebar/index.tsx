import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useTranslations } from "@/i18n";
import { LogOutIcon } from "@/icons";
import { getApiErrorMessage } from "@/services/auth-api";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { navItems, othersItems, supportItems } from "./data";
import AppSidebarHeader from "./sidebar-header";
import SidebarNavGroup from "./sidebar-nav-group";
import type { MenuType, NavItem } from "./types";

const menuSections: { type: MenuType; labelKey: string; items: NavItem[] }[] = [
  { type: "main", labelKey: "groups.menu", items: navItems },
  { type: "support", labelKey: "groups.support", items: supportItems },
  { type: "others", labelKey: "groups.others", items: othersItems },
];

const findMatchingSubmenu = (path: string) => {
  for (const section of menuSections) {
    for (let index = 0; index < section.items.length; index++) {
      const nav = section.items[index];
      if (
        nav.subItems?.some(
          (subItem) =>
            subItem.path === path ||
            (subItem.path === "/ai-settings" &&
              path.startsWith("/ai-settings")),
        )
      ) {
        return { type: section.type, index };
      }
    }
  }
  return null;
};

export default function AppSidebar() {
  const { open, isMobile, isHovered } = useSidebar();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { status, user, signOut } = useAuth();
  const authT = useTranslations("auth");
  const userT = useTranslations("userDropdown");
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const showContent = open || isHovered || isMobile;

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: MenuType;
    index: number;
  } | null>(() => findMatchingSubmenu(pathname));

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpenSubmenu(findMatchingSubmenu(pathname));
  }

  const handleSubmenuToggle = (index: number, menuType: MenuType) => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  const handleSignOut = async () => {
    if (isLoggingOut) return;

    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await signOut();
      await navigate("/signin", { replace: true });
    } catch (error) {
      setLogoutError(getApiErrorMessage(error, authT("logoutFailed")));
    } finally {
      setIsLoggingOut(false);
    }
  };

  const activeSections = menuSections.filter(
    (section) => section.items.length > 0,
  );

  return (
    <Sidebar
      side="left"
      collapsible="icon"
      innerClassName="text-violet-950"
      innerStyle={{
        backgroundColor: "#d9c5ff",
        backgroundImage:
          'linear-gradient(to bottom, #f3edff 0%, #e8dcff 54%, #d9c5ff 72%, rgba(217, 197, 255, 0.92) 80%, rgba(217, 197, 255, 0.28) 100%), url("/images/NextVersion-Sidebar-Mountain.png")',
        backgroundPosition: "center bottom",
        backgroundRepeat: "no-repeat",
        backgroundSize: "100% 100%, auto 28%",
      }}
    >
      <AppSidebarHeader showContent={showContent} />

      <SidebarContent className="overflow-y-auto px-3 duration-300 ease-linear">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            {activeSections.map((section) => (
              <SidebarNavGroup
                key={section.type}
                labelKey={section.labelKey}
                menuType={section.type}
                items={section.items}
                openSubmenu={openSubmenu}
                showContent={showContent}
                pathname={pathname}
                onToggleSubmenu={handleSubmenuToggle}
              />
            ))}
          </div>
        </nav>
      </SidebarContent>
      {status === "authenticated" && user && (
        <SidebarFooter className="mt-auto border-t border-violet-300/60 px-3 pt-3 pb-4">
          <SidebarMenuButton
            size="lg"
            onClick={handleSignOut}
            disabled={isLoggingOut}
            aria-label={isLoggingOut ? authT("signingOut") : userT("signOut")}
            tooltip={logoutError ?? userT("signOut")}
            className="text-red-700 hover:bg-red-100/80 hover:text-red-800 focus-visible:ring-red-500/40"
          >
            <LogOutIcon aria-hidden="true" />
            {showContent && (
              <span>
                {isLoggingOut ? authT("signingOut") : userT("signOut")}
              </span>
            )}
          </SidebarMenuButton>
          {logoutError && showContent && (
            <p
              role="alert"
              className="px-2 pt-1 text-xs leading-5 text-red-700"
            >
              {logoutError}
            </p>
          )}
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
