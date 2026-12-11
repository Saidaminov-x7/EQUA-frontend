import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from '../ui/Button';
import type { ComponentType, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { BarChart3, BookOpenText, CalendarDays, Clock3, FolderKanban, Gauge, Lightbulb, ListTodo, LogOut, Repeat2, Target, Timer, Library, PanelLeftClose, PanelLeftOpen, Settings, X } from "lucide-react";
import { getSidebarWidthPreference } from "./sidebarPreferences";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../hooks/useAuth";
import { logoutApi } from "../../lib/authApi";
import { useAuthStore } from "../../store/authStore";

type NavIcon = ComponentType<{ size?: number; strokeWidth?: number }>;
type NavItem = { to: string; labelKey: string; icon: NavIcon };
type NavSection = { titleKey: string; items: NavItem[] };

let rememberedNavigationScroll = 0;

const sections: NavSection[] = [
  { titleKey: "sidebar.section.main", items: [
    { to: "/", labelKey: "sidebar.overview", icon: Gauge },
    { to: "/projects", labelKey: "sidebar.projects", icon: FolderKanban },
  ] },
  { titleKey: "sidebar.section.tools", items: [
    { to: "/time-tracker", labelKey: "sidebar.timeTracker", icon: Timer },
    { to: "/analytics", labelKey: "sidebar.analytics", icon: BarChart3 },
  ] },
  { titleKey: "sidebar.section.personal", items: [
    { to: "/calendar", labelKey: "sidebar.calendar", icon: CalendarDays },
    { to: "/schedule", labelKey: "sidebar.schedule", icon: Clock3 },
    { to: "/goals", labelKey: "sidebar.goals", icon: Target },
    { to: "/tasks", labelKey: "sidebar.tasks", icon: ListTodo },
    { to: "/habits", labelKey: "sidebar.habits", icon: Repeat2 },
    { to: "/ideas", labelKey: "sidebar.ideas", icon: Lightbulb },
    { to: "/learning", labelKey: "sidebar.learning", icon: BookOpenText },
    { to: "/knowledge", labelKey: "sidebar.knowledge", icon: Library },
    { to: "/settings/general", labelKey: "sidebar.settings", icon: Settings },
  ] },
];

function readCollapsedPreference() {
  try {
    return localStorage.getItem("equa-sidebar-collapsed") === "true";
  } catch {
    return false;
  }
}

function readSidebarWidth() {
  try {
    return getSidebarWidthPreference(localStorage.getItem("equa-sidebar-width"));
  } catch {
    return 256;
  }
}

export default function Sidebar({ onCloseMobile }: { onCloseMobile?: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const devicesLabel = i18n.language.startsWith("uz") ? "Qurilmalar" : i18n.language.startsWith("en") ? "Devices" : "Устройства";
  const monitoringLabel = i18n.language.startsWith("uz") ? "EQUA monitoringi" : i18n.language.startsWith("en") ? "EQUA Monitoring" : "Мониторинг EQUA";
  const [collapsed, setCollapsed] = useState(readCollapsedPreference);
  const [width, setWidth] = useState(readSidebarWidth);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const compact = collapsed && isDesktop;
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    try {
      const storedScroll = Number(sessionStorage.getItem("equa-admin-sidebar-scroll"));
      nav.scrollTop = Number.isFinite(storedScroll) ? storedScroll : rememberedNavigationScroll;
    } catch {
      nav.scrollTop = rememberedNavigationScroll;
    }
    const rememberScroll = () => {
      rememberedNavigationScroll = nav.scrollTop;
      try {
        sessionStorage.setItem("equa-admin-sidebar-scroll", String(nav.scrollTop));
      } catch {
        // Keep the current scroll position in memory when browser storage is unavailable.
      }
    };
    nav.addEventListener("scroll", rememberScroll, { passive: true });
    return () => {
      rememberScroll();
      nav.removeEventListener("scroll", rememberScroll);
    };
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      try {
        localStorage.setItem("equa-sidebar-collapsed", String(next));
      } catch {
        // Sidebar remains usable for this session when browser storage is unavailable.
      }
      return next;
    });
  };

  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDesktop || compact) return;
    event.preventDefault();
    document.documentElement.classList.add("admin-sidebar-resizing");
    let nextWidth = width;
    const move = (pointerEvent: PointerEvent) => {
        const pageRect = document.querySelector(".equa-admin-shell")?.getBoundingClientRect();
        nextWidth = Math.min(480, Math.max(256, pointerEvent.clientX - (pageRect?.left ?? 0)));
      setWidth(nextWidth);
    };
    const finish = () => {
      setWidth(nextWidth);
      try {
        localStorage.setItem("equa-sidebar-width", String(nextWidth));
      } catch {
        // Width remains adjustable for the current session.
      }
      document.documentElement.classList.remove("admin-sidebar-resizing");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  };

  const resizeWithKeyboard = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 24 : 10;
    const nextWidth = event.key === "Home"
      ? 256
      : event.key === "End"
        ? 480
        : Math.min(480, Math.max(256, width + (event.key === "ArrowRight" ? step : -step)));
    setWidth(nextWidth);
    try {
      localStorage.setItem("equa-sidebar-width", String(nextWidth));
    } catch {
      // Width remains adjustable for the current session.
    }
  };

  const logout = async () => {
    try {
      await logoutApi();
    } finally {
      useAuthStore.getState().logout();
      navigate("/login");
    }
  };

  return (
    <aside
      style={{ "--admin-sidebar-width": compact ? "64px" : `min(${width}px, max(256px, 28vw), 480px)` } as CSSProperties}
      className={`sidebar-bg safe-top safe-bottom admin-sidebar relative flex h-dvh w-screen max-w-full shrink-0 flex-col overflow-hidden text-app transition-[width] duration-200 lg:w-[var(--admin-sidebar-width)] lg:border-r lg:sidebar-border ${compact ? "is-collapsed" : ""}`}
      aria-label={t("header.mobileNavigation")}
    >
      <div className="admin-sidebar-brand sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-app bg-surface px-5">
        <Button variant="ghost"
          type="button"
          onClick={() => {
            if (compact) {
              toggleCollapsed();
              return;
            }
            navigate("/");
            onCloseMobile?.();
          }}
          className={`flex items-center text-left px-0 ${compact ? "admin-sidebar-compact-toggle group relative lg:flex lg:size-11 lg:items-center lg:justify-start" : ""}`}
          aria-label={compact ? t("common.expand") : t("sidebar.dashboard")}
          title={compact ? t("common.expand") : undefined}
          aria-pressed={compact ? collapsed : undefined}
          data-action-id={compact ? "admin.sidebar.toggle-collapse" : undefined}
        >
          <span className={`admin-mobile-brand flex items-center gap-2 ${compact ? "admin-sidebar-compact-mark" : ""}`}>
            <span className="admin-sidebar-logo-frame" aria-hidden="true">
              <img src="/brand/equa-symbol.svg" width={64} height={64} alt="" fetchPriority="high" className="admin-sidebar-logo" />
            </span>
            <span className="admin-sidebar-wordmark text-lg font-semibold text-app">Equa</span>
          </span>
          {compact && <PanelLeftOpen className="admin-sidebar-compact-expand absolute inset-0 m-auto opacity-0 transition-opacity" size={17} aria-hidden="true" />}
        </Button>

        <Button size="icon" variant="ghost"
          type="button"
          onClick={toggleCollapsed}
          data-action-id="admin.sidebar.toggle-collapse"
          aria-pressed={collapsed}
          title={t(compact ? "common.expand" : "common.collapse")}
          aria-label={t(compact ? "common.expand" : "common.collapse")}
          className={`admin-sidebar-collapse hidden size-11 items-center justify-center border border-app bg-surface text-muted transition-colors hover:bg-app hover:text-app ${compact ? "lg:hidden" : "lg:flex"}`}
        >
          {compact ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </Button>

        {onCloseMobile && (
          <Button size="icon" variant="ghost"
            type="button"
            onClick={onCloseMobile}
            aria-label={t("common.close")}
            data-action-id="admin.sidebar.close-mobile-navigation"
            className="flex size-11 items-center justify-center border border-app bg-surface text-app transition-colors hover:bg-app lg:hidden"
          >
            <X size={19} />
          </Button>
        )}
      </div>
      <nav ref={navRef} className="admin-sidebar-nav min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5" aria-label={t("header.mobileNavigation")}>
        {sections.map(({ titleKey, items }) => (
          <section key={titleKey} aria-label={t(titleKey)}>
            <h2 className="admin-sidebar-section-title">
              {t(titleKey)}
            </h2>
            <div className="admin-sidebar-items space-y-1">
              {items.filter(({ to }) => (to !== "/monitoring" || user?.adminRole === "ADMIN" || user?.adminRole === "SUPER_ADMIN") && (to !== "/settings/admin-security" || user?.adminRole === "SUPER_ADMIN")).map(({ to, labelKey, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  onClick={onCloseMobile}
                  title={compact ? t(labelKey) : undefined}
                  className={({ isActive }) => `admin-drawer-link flex min-h-11 items-center gap-3 px-3 py-2 text-sm transition-colors ${isActive ? "is-active" : ""}`}
                >
                  <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                  <span className="admin-sidebar-label truncate">{labelKey === "sidebar.settings" ? (i18n.language.startsWith("uz") ? "Sozlamalar" : i18n.language.startsWith("en") ? "Settings" : "Настройки") : labelKey === "sidebar.devices" ? devicesLabel : labelKey === "sidebar.monitoring" ? monitoringLabel : t(labelKey)}</span>
                </NavLink>
              ))}
            </div>
          </section>
        ))}
      </nav>

      <div data-admin-drawer-footer="" className={`admin-sidebar-account flex shrink-0 items-center border-t border-app px-4 py-3 ${compact ? "lg:justify-center lg:px-0 lg:py-2" : ""}`}>
        <Button variant="ghost" type="button" onClick={logout} className={`admin-logout flex min-h-11 w-full items-center justify-start gap-3 text-muted transition-colors hover:bg-white/5 hover:text-white ${compact ? "lg:w-11 lg:justify-center lg:px-0" : ""}`} aria-label={t("sidebar.logout")} title={t("sidebar.logout")}>
          <LogOut size={17} /><span className={compact ? "lg:hidden" : ""}>{t("sidebar.logout")}</span>
        </Button>
      </div>
      {!compact && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t("sidebar.resize", "Изменить ширину меню")}
          aria-valuemin={256}
          aria-valuemax={480}
          aria-valuenow={width}
          tabIndex={0}
          onPointerDown={startResize}
          onKeyDown={resizeWithKeyboard}
          data-action-id="admin.sidebar.resize"
          className="admin-sidebar-resizer absolute inset-y-0 right-0 z-10 hidden w-3 cursor-col-resize border-r border-transparent hover:border-primary-500/30 focus-visible:border-primary-500/40 lg:block"
        />
      )}
    </aside>
  );
}
