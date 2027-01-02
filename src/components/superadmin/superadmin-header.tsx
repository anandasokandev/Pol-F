"use client";

import {
  Bell,
  Building2,
  Car,
  ChevronDown,
  Home,
  Layers,
  LogOut,
  Search,
  Settings,
  SlidersHorizontal,
  Tag,
  Users,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout, useSession } from "@/features/auth/hooks/use-auth";

export type SuperAdminTab =
  "dashboard" | "organisations" | "centres" | "subscriptions" | "plans" | "reports" | "settings";

const TOP_NAV_ITEMS: {
  id: SuperAdminTab;
  label: string;
  href: string;
  icon: typeof Home;
}[] = [
  { id: "dashboard", label: "Dashboard", href: "/superadmin", icon: Home },
  {
    id: "organisations",
    label: "Organisations",
    href: "/superadmin/organisations",
    icon: Building2,
  },
  { id: "centres", label: "Centres", href: "/superadmin/centres", icon: Car },
  {
    id: "subscriptions",
    label: "Subscriptions",
    href: "/superadmin/subscriptions",
    icon: Layers,
  },
  { id: "plans", label: "Plans", href: "/superadmin/plans", icon: Tag },
  { id: "reports", label: "Reports", href: "/superadmin/reports", icon: SlidersHorizontal },
  { id: "settings", label: "Settings", href: "/superadmin/settings", icon: Settings },
];

export function SuperAdminHeader({ activeTab }: { activeTab: SuperAdminTab }) {
  const { data: user } = useSession();
  const logoutMutation = useLogout();
  const navRef = React.useRef<HTMLElement | null>(null);
  const activeItemRef = React.useRef<HTMLAnchorElement | null>(null);

  React.useEffect(() => {
    const nav = navRef.current;
    const activeEl = activeItemRef.current;
    if (!nav || !activeEl) return;
    const targetLeft = activeEl.offsetLeft - nav.clientWidth / 2 + activeEl.offsetWidth / 2;
    const left = Math.max(0, targetLeft);
    if (typeof nav.scrollTo === "function") {
      nav.scrollTo({ left, behavior: "smooth" });
    } else {
      nav.scrollLeft = left;
    }
  }, [activeTab]);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "SA";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
      <Link href="/superadmin" className="flex shrink-0 items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF9D6]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
            <path
              d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"
              fill="#9AE643"
              stroke="#7CCF35"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="leading-tight">
          <div className="text-lg font-bold tracking-tight text-[#111827]">PUCdesk</div>
          <div className="text-[11px] font-medium text-[#6B7280]">Super Admin</div>
        </div>
      </Link>

      <nav
        ref={navRef}
        aria-label="Super Admin navigation"
        className="relative order-3 flex w-full max-w-full [scrollbar-width:none] items-center gap-1 overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-xs [-ms-overflow-style:none] sm:rounded-full lg:order-2 lg:w-auto [&::-webkit-scrollbar]:hidden"
      >
        {TOP_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <Link
              key={item.id}
              ref={isActive ? activeItemRef : undefined}
              href={item.href}
              className={
                isActive
                  ? "inline-flex shrink-0 items-center gap-2 rounded-full bg-[#104D45] px-4 py-2 text-sm font-medium text-white transition-colors"
                  : "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="order-2 flex shrink-0 items-center gap-2 sm:gap-2.5 lg:order-3">
        <button
          type="button"
          aria-label="Search platform"
          onClick={() => toast.info("Global search coming soon.")}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] transition-colors hover:bg-[#F9FAFB]"
        >
          <Search className="h-4 w-4" />
        </button>

        <button
          type="button"
          aria-label="Notifications"
          onClick={() => toast.info("No new platform alerts.")}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] transition-colors hover:bg-[#F9FAFB]"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#EF4444]" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Super Admin account menu"
              className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1 pr-2.5 pl-1 transition-colors hover:bg-[#F9FAFB]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#104D45] text-xs font-semibold text-white">
                {initials}
              </span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="truncate text-sm font-medium text-[#111827]">
                  {user?.name || "Super Admin"}
                </span>
                <span className="truncate text-xs font-normal text-[#6B7280]">
                  {user?.phone || "Authenticated"}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/superadmin/organisations">
                <Users className="h-4 w-4" /> Organisations
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/superadmin/settings">
                <Settings className="h-4 w-4" /> Platform Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => logoutMutation.mutate()}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
