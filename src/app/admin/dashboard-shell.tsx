"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

const navigation = [
  { label: "Vue d’ensemble", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Produits", href: "/admin/dashboard/products", icon: Package },
  { label: "Catégories", href: "/admin/dashboard/categories", icon: Tags },
  { label: "Commandes", href: "/admin/dashboard/orders", icon: ShoppingCart },
  { label: "Stock", href: "/admin/dashboard/inventory", icon: Warehouse },
  { label: "Paramètres", href: "/admin/dashboard/settings", icon: Settings },
];

export default function DashboardShell({ children }: { children: ReactNode }) {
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
          collapsed ? "md:w-[76px]" : "md:w-[260px]"
        }`}
      >
        <div className="flex w-full flex-col p-3">
          <div className="flex min-h-14 items-center justify-between gap-3 px-2">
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
                <p className="admin-muted text-xs">Administration de la boutique</p>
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
            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                title={`Passer au thème ${theme === "dark" ? "clair" : "sombre"}`}
                aria-label={`Passer au thème ${theme === "dark" ? "clair" : "sombre"}`}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-orange-500"
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((value) => !value)}
                title={collapsed ? "Développer le menu" : "Réduire le menu"}
                aria-label={collapsed ? "Développer le menu" : "Réduire le menu"}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-orange-500"
              >
                {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
              </button>
            </div>
          </div>

          <nav
            aria-label="Navigation d’administration"
            className="flex flex-row gap-2 overflow-x-auto py-2 md:flex-1 md:flex-col md:space-y-2 md:overflow-y-auto"
          >
            {!collapsed && (
              <p className="admin-muted mb-1 hidden px-3 pt-2 text-[10px] font-bold uppercase tracking-[.2em] md:block">
                Espace de travail
              </p>
            )}
            {navigation.map((item) => {
              const Icon = item.icon;
              const selected = active(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={selected ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition sm:gap-3 sm:text-sm md:w-full md:px-3 md:py-3 ${
                    selected
                      ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  } ${collapsed ? "md:justify-center" : ""}`}
                >
                  <Icon size={20} />
                  <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 border-t border-[var(--border)] pt-2 md:mt-auto md:block md:pt-4">
            <Link
              href="/"
              target="_blank"
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-[var(--surface-hover)] ${
                collapsed ? "md:justify-center" : "md:mb-2"
              }`}
            >
              <Store size={16} />
              <span className={collapsed ? "md:hidden" : ""}>Voir la boutique</span>
            </Link>
            <form action={logout}>
              <button
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500 ${
                  collapsed ? "md:justify-center" : "md:w-full"
                }`}
              >
                <LogOut size={16} />
                <span className={collapsed ? "md:hidden" : ""}>Déconnexion</span>
              </button>
            </form>
            {!collapsed && (
              <div className="ml-auto hidden rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] p-3 md:mt-3 md:block">
                <p className="text-xs font-bold">ABS SPORT</p>
                <p className="mt-1 text-xs text-green-500">● Système opérationnel</p>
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
