"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingCart,
  Store,
  Sun,
  Tags,
  Warehouse,
} from "lucide-react";
import { logout } from "@/app/admin/login/actions";
import LocaleSwitcher from "@/components/LocaleSwitcher";

const navigation = [
  { label: "overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "products", href: "/admin/dashboard/products", icon: Package },
  { label: "categories", href: "/admin/dashboard/categories", icon: Tags },
  { label: "orders", href: "/admin/dashboard/orders", icon: ShoppingCart },
  { label: "inventory", href: "/admin/dashboard/inventory", icon: Warehouse },
  { label: "settings", href: "/admin/dashboard/settings", icon: Settings },
];

export default function DashboardShell({ children }: { children: ReactNode }) {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("abs-admin-theme");
    const initial = saved === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = initial;
    const timer = window.setTimeout(() => setTheme(initial), 0);

    const sync = () =>
      setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    window.addEventListener("abs-theme-change", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("abs-theme-change", sync);
    };
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("abs-admin-theme", next);
    window.dispatchEvent(new Event("abs-theme-change"));
  }

  const active = (href: string) =>
    href === "/admin/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="admin-layout flex min-h-screen flex-col md:flex-row">
      <aside
        className={`admin-sidebar sticky top-0 z-40 flex h-auto w-full shrink-0 border-b transition-[width] duration-300 md:h-screen md:border-b-0 md:border-r ${
          collapsed ? "md:w-[88px]" : "md:w-[260px]"
        }`}
      >
        <div className="flex w-full flex-col p-3">
          <div
            className={`flex min-h-14 items-center justify-between gap-3 px-2 ${
              collapsed ? "md:flex-col md:justify-center md:px-0" : ""
            }`}
          >
            {collapsed ? (
              <Link
                href="/admin/dashboard"
                className="hidden md:mx-auto md:block"
                aria-label="ABS SPORT"
              >
                <Dumbbell className="h-7 w-7 text-orange-500" />
              </Link>
            ) : (
              <Link href="/admin/dashboard">
                <h1 className="text-xl font-black tracking-wide">
                  ABS <span className="text-orange-500">SPORT</span>
                </h1>
                <p className="admin-muted text-xs">{t("storeAdmin")}</p>
              </Link>
            )}
            {collapsed && (
              <Link
                href="/admin/dashboard"
                className="md:hidden"
                aria-label="ABS SPORT"
              >
                <Dumbbell className="h-7 w-7 text-orange-500" />
              </Link>
            )}
            <div className={`flex gap-2 ${collapsed ? "md:flex-col" : ""}`}>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === "dark" ? t("lightTheme") : t("darkTheme")}
                aria-label={theme === "dark" ? t("lightTheme") : t("darkTheme")}
                className={`flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-orange-500 ${
                  collapsed ? "md:hidden" : ""
                }`}
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((value) => !value)}
                title={collapsed ? t("expandMenu") : t("collapseMenu")}
                aria-label={collapsed ? t("expandMenu") : t("collapseMenu")}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-orange-500"
              >
                {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
              </button>
            </div>
          </div>

          <nav
            aria-label={t("navigation")}
            className="flex flex-row gap-2 overflow-x-auto py-2 md:flex-1 md:flex-col md:space-y-2 md:overflow-y-auto"
          >
            {!collapsed && (
              <p className="admin-muted mb-1 hidden px-3 pt-2 text-[10px] font-bold uppercase tracking-[.2em] md:block">
                {t("workspace")}
              </p>
            )}
            {navigation.map((item) => {
              const Icon = item.icon;
              const selected = active(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? t(item.label) : undefined}
                  aria-current={selected ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition sm:gap-3 sm:text-sm md:w-full md:px-3 md:py-3 ${
                    selected
                      ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  } ${collapsed ? "md:justify-center" : ""}`}
                >
                  <Icon size={20} />
                  <span className={collapsed ? "md:hidden" : ""}>{t(item.label)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto border-t border-[var(--border)] pt-2 md:pt-4">
            <div
              className={`flex flex-row items-center gap-2 md:flex-col ${
                collapsed ? "md:items-center" : "md:items-stretch"
              }`}
            >
              <LocaleSwitcher
                compact={collapsed}
                className={collapsed ? "md:items-center" : "md:w-full"}
              />
              <Link
                href="/"
                target="_blank"
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-[var(--surface-hover)] ${
                  collapsed
                    ? "md:h-10 md:w-full md:justify-center md:px-0"
                    : "md:w-full"
                }`}
              >
                <Store size={16} />
                <span className={collapsed ? "md:hidden" : ""}>{t("viewStore")}</span>
              </Link>
              <form action={logout} className={collapsed ? "md:w-full" : ""}>
                <button
                  aria-label={t("logout")}
                  title={collapsed ? t("logout") : undefined}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500 ${
                    collapsed
                      ? "md:h-10 md:w-full md:justify-center md:px-0"
                      : "md:w-full"
                  }`}
                >
                  <LogOut size={16} />
                  <span className={collapsed ? "md:hidden" : ""}>{t("logout")}</span>
                </button>
              </form>
            </div>
            {!collapsed && (
              <div className="hidden rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] p-3 md:mt-3 md:block">
                <p className="text-xs font-bold">ABS SPORT</p>
                <p className="mt-1 text-xs text-green-500">● {t("systemOnline")}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="admin-content min-h-screen min-w-0 flex-1 overflow-x-hidden">
        <div className="mx-auto min-h-screen w-full max-w-[1800px] px-4 py-6 sm:px-7 sm:py-7 lg:px-10">
          {children}
        </div>
      </main>
    </div>
  );
}
