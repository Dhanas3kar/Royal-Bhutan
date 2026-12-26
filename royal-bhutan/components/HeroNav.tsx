"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarCheck, History } from "lucide-react";

const HERO_NAV_ITEMS = [
  { href: "/", label: "Today", icon: CalendarCheck },
  { href: "/history", label: "History", icon: History },
  { href: "/charts", label: "Charts", icon: BarChart3 },
];

export function HeroNav() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label="Main navigation"
      className="rb-panel rounded-xl p-1.5 mb-6 sm:mb-7 print:hidden max-w-md mx-auto"
    >
      <div className="grid grid-cols-3 gap-1.5">
        {HERO_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors select-none ${
                active
                  ? "bg-[#0b1f4d]/[0.92] text-white shadow-sm"
                  : "bg-[#fffaf0]/[0.68] text-rb-navy hover:bg-[#fffaf0]/[0.88]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
