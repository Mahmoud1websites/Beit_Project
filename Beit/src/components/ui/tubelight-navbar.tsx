"use client";

import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavItem {
  name: string;
  url: string;
  icon: LucideIcon;
  badge?: string;
}

interface NavBarProps {
  items: NavItem[];
  className?: string;
}

export function NavBar({ items, className }: NavBarProps) {
  const location = useLocation();

  return (
    <nav
      aria-label="Primary navigation"
      className={cn(
        "fixed bottom-3 sm:bottom-auto sm:top-4 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)]",
        className
      )}
    >
      <div className="flex items-center gap-1 rounded-full border border-[#eadcc8]/20 bg-[#0d192e]/82 p-1 shadow-[0_14px_38px_rgba(6,10,22,0.45)] backdrop-blur-xl">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.url === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.url);

          return (
            <Link
              key={item.name}
              to={item.url}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 md:px-5 text-sm font-semibold transition-colors outline-none select-none",
                "focus-visible:ring-2 focus-visible:ring-[#7fb3b8]",
                isActive
                  ? "text-[#eadcc8]"
                  : "text-[#e8e7ee]/75 hover:text-white"
              )}
            >
              <Icon className="size-4 shrink-0 md:hidden" strokeWidth={2.2} aria-hidden="true" />
              <span className="hidden md:inline whitespace-nowrap">{item.name}</span>
              <span className="md:hidden text-xs whitespace-nowrap">{item.name}</span>

              {item.badge && (
                <span className="inline-flex items-center justify-center rounded-full bg-[#c6601f] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {item.badge}
                </span>
              )}

              {isActive && (
                <motion.div
                  layoutId="lamp"
                  className="absolute inset-0 -z-10 rounded-full bg-[#2e6f73]/55 border border-[#7fb3b8]/35"
                  initial={false}
                  transition={{
                    type: "spring",
                    stiffness: 320,
                    damping: 30,
                  }}
                >
                  <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-1 w-8 rounded-t-full bg-[#eadcc8]">
                    <div className="absolute -top-2 -left-2 h-5 w-12 rounded-full bg-[#eadcc8]/30 blur-md" />
                    <div className="absolute -top-1 h-4 w-8 rounded-full bg-[#7fb3b8]/30 blur-md" />
                  </div>
                </motion.div>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
