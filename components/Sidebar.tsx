"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  Upload,
  History,
  MessageSquare,
  TrendingDown,
  UserPlus,
  LogOut,
  Copy,
  Phone,
  UserX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import ThemeToggle from "@/components/ThemeToggle";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/groups", label: "WA Groups", icon: MessageSquare },
  { href: "/add-queue", label: "Add Queue", icon: UserPlus },
  { href: "/transfers", label: "Transfers", icon: ArrowLeftRight },
  { href: "/duplicates", label: "Duplicates", icon: Copy },
  { href: "/low-worth", label: "Low Worth", icon: TrendingDown },
  { href: "/number-changed", label: "Number Changed", icon: Phone },
  { href: "/closed-accounts", label: "Closed Accounts", icon: UserX },
  { href: "/history", label: "History", icon: History },
  { href: "/upload", label: "Upload Data", icon: Upload },
];

export default function Sidebar() {
  const path = usePathname();

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <aside className="flex flex-col w-64 h-screen bg-bg-surface border-r border-border-subtle shrink-0 fixed left-0 top-0 z-20">
      {/* Logo */}
      <div className="flex items-center gap-3 h-16 px-5 border-b border-border-subtle">
        <div className="w-8 h-8 rounded-md bg-accent flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-sm leading-none">S</span>
        </div>
        <div>
          <span className="text-text-primary font-semibold text-base tracking-tight">
            Stockifyy
          </span>
          <span className="block text-text-muted text-xs">Management</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-5 px-3">
        <div className="mb-2">
          <span className="px-3 text-xs font-medium text-text-muted uppercase tracking-wider">
            Menu
          </span>
        </div>
        <ul className="mt-2 space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = path === href || (href !== "/" && path.startsWith(href));
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center gap-3 h-10 px-3 rounded-md text-sm transition-colors duration-80",
                    active
                      ? "bg-bg-overlay text-text-primary"
                      : "text-text-secondary hover:text-text-primary hover:bg-bg-raised"
                  )}
                >
                  <Icon
                    size={18}
                    strokeWidth={1.5}
                    className={cn(
                      "shrink-0",
                      active ? "text-accent" : "text-text-muted"
                    )}
                  />
                  <span>{label}</span>
                  {active && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-border-subtle p-3 space-y-1">
        <div className="flex items-center justify-between px-3 py-1">
          <span className="text-sm text-text-muted">Theme</span>
          <ThemeToggle />
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 w-full h-10 px-3 rounded-md text-sm text-text-secondary hover:text-danger hover:bg-bg-raised transition-colors duration-80"
        >
          <LogOut size={18} strokeWidth={1.5} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
