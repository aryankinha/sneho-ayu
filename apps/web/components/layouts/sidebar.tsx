"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  Home,
  TrendingUp,
  Syringe,
  CheckSquare,
  AlertTriangle,
  BookOpen,
  User as UserIcon,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { BabySwitcher } from "@/components/baby-switcher";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/dashboard", label: "Home", Icon: Home },
  { href: "/growth", label: "Growth", Icon: TrendingUp },
  { href: "/immunization", label: "Vaccines", Icon: Syringe },
  { href: "/checklist", label: "Checklist", Icon: CheckSquare },
  { href: "/danger-signs", label: "Danger signs", Icon: AlertTriangle },
  { href: "/learn", label: "Learn", Icon: BookOpen },
  { href: "/profile", label: "Profile", Icon: UserIcon },
];

export function Sidebar() {
  const pathname = usePathname();
  const { logout, parent } = useAuth();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface lg:fixed lg:inset-y-0 lg:left-0 lg:flex">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Heart className="h-4 w-4" fill="currentColor" />
        </div>
        <span className="text-base font-semibold">SnehoAyu</span>
      </div>

      <div className="px-4 pb-4">
        <BabySwitcher />
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
                active
                  ? "bg-primary-50 text-primary-600"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-4">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary-100 text-xs font-semibold text-secondary-600">
            {parent?.name?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{parent?.name ?? "—"}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {parent?.relation?.toLowerCase()}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground"
          onClick={() => logout()}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </aside>
  );
}
