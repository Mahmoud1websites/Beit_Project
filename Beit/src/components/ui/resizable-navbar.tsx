"use client";

import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "framer-motion";
import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface NavItemEntry {
  name: string;
  link: string;
  isActive?: boolean;
}

interface NavItemsProps {
  items: NavItemEntry[];
  className?: string;
  onItemClick?: () => void;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose?: () => void;
}

export const Navbar = ({ children, className }: NavbarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState<boolean>(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 60);
  });

  return (
    <motion.div
      ref={ref}
      className={cn("fixed inset-x-0 top-3 z-50 w-full px-3 sm:px-6", className)}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{ visible?: boolean }>,
              { visible }
            )
          : child
      )}
    </motion.div>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(14px)" : "blur(10px)",
        boxShadow: visible
          ? "0 14px 36px rgba(10, 15, 20, 0.14), 0 0 0 1px rgba(217, 204, 182, 0.9)"
          : "0 6px 22px rgba(10, 15, 20, 0.08), 0 0 0 1px rgba(217, 204, 182, 0.78)",
        width: visible ? "58%" : "100%",
        y: visible ? 8 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 220,
        damping: 36,
      }}
      style={{
        minWidth: "740px",
      }}
      className={cn(
        "relative z-[60] mx-auto hidden w-full max-w-7xl flex-row items-center justify-between self-start rounded-full bg-[#ffffff]/92 px-4 py-2 text-[#0a0f14] lg:flex",
        visible && "bg-[#ffffff]/96",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <motion.div
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "pointer-events-none absolute inset-0 hidden flex-1 flex-row items-center justify-center gap-1 text-sm font-medium lg:flex",
        className
      )}
    >
      {items.map((item, idx) => {
        const highlighted = hovered === idx || (hovered === null && item.isActive);
        const isRoute = item.link.startsWith("/");

        const content = (
          <>
            {highlighted && (
              <motion.div
                layoutId="hovered"
                className="absolute inset-0 h-full w-full rounded-full bg-[#ede4d4]"
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
              />
            )}
            <span className="relative z-20 whitespace-nowrap">{item.name}</span>
          </>
        );

        const itemClass = cn(
          "pointer-events-auto relative rounded-full px-4 py-1.5 no-underline transition-colors duration-200",
          item.isActive
            ? "font-semibold text-[#0f3d3e]"
            : "text-[#4a5f63] hover:text-[#0f3d3e]"
        );

        return isRoute ? (
          <Link
            key={`link-${item.link}-${idx}`}
            to={item.link}
            onMouseEnter={() => setHovered(idx)}
            onClick={onItemClick}
            aria-current={item.isActive ? "page" : undefined}
            className={itemClass}
          >
            {content}
          </Link>
        ) : (
          <a
            key={`link-${item.link}-${idx}`}
            href={item.link}
            onMouseEnter={() => setHovered(idx)}
            onClick={onItemClick}
            className={itemClass}
          >
            {content}
          </a>
        );
      })}
    </motion.div>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(14px)" : "blur(10px)",
        boxShadow: visible
          ? "0 14px 36px rgba(10, 15, 20, 0.14), 0 0 0 1px rgba(217, 204, 182, 0.9)"
          : "0 6px 22px rgba(10, 15, 20, 0.08), 0 0 0 1px rgba(217, 204, 182, 0.78)",
        width: visible ? "94%" : "100%",
        borderRadius: visible ? "1.25rem" : "9999px",
        y: visible ? 8 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 220,
        damping: 36,
      }}
      className={cn(
        "relative z-50 mx-auto flex w-full flex-col items-center justify-between bg-[#ffffff]/94 px-3.5 py-2 text-[#0a0f14] lg:hidden",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({
  children,
  className,
}: MobileNavHeaderProps) => {
  return (
    <div
      className={cn(
        "flex w-full flex-row items-center justify-between gap-2",
        className
      )}
    >
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
  onClose,
}: MobileNavMenuProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose?.();
          }}
          className={cn(
            "absolute inset-x-0 top-[calc(100%+0.55rem)] z-50 flex w-full flex-col items-stretch justify-start gap-3 rounded-2xl border border-[#d9ccb6] bg-[#ffffff] p-5 text-[#0a0f14] shadow-[0_18px_48px_rgba(10,15,20,0.16)]",
            className
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isOpen}
      aria-label={isOpen ? "Close menu" : "Open menu"}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-[#0f3d3e] transition hover:bg-[#ede4d4]"
    >
      {isOpen ? (
        <X className="size-5" aria-hidden="true" />
      ) : (
        <Menu className="size-5" aria-hidden="true" />
      )}
    </button>
  );
};

export const NavbarLogo = ({
  to = "/",
  label = "BEIT",
  ariaLabel = "Beit home page",
  onClick,
}: {
  to?: string;
  label?: string;
  ariaLabel?: string;
  onClick?: () => void;
}) => {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-label={ariaLabel}
      className="relative z-20 flex items-center px-2 py-1 font-serif text-xl font-semibold tracking-[0.14em] text-[#0f3d3e] no-underline transition-opacity hover:opacity-80"
    >
      {label}
    </Link>
  );
};

export const NavbarButton = ({
  href,
  to,
  as,
  children,
  className,
  variant = "primary",
  ...props
}: {
  href?: string;
  to?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "dark" | "gradient";
} & (
  | React.ComponentPropsWithoutRef<"a">
  | React.ComponentPropsWithoutRef<"button">
)) => {
  const Tag: React.ElementType = as ?? (to ? Link : href ? "a" : "button");

  const baseStyles =
    "relative z-20 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold no-underline cursor-pointer transition duration-200 hover:-translate-y-0.5 whitespace-nowrap";

  const variantStyles = {
    primary:
      "bg-[#0f3d3e] text-[#f4eee3] shadow-xs hover:bg-[#2e6f73] hover:text-white",
    secondary:
      "bg-transparent text-[#0f3d3e] hover:bg-[#ede4d4]",
    dark:
      "bg-[#0a0f14] text-[#f4eee3] shadow-xs hover:bg-[#0f3d3e]",
    gradient:
      "bg-gradient-to-b from-[#2e6f73] to-[#0f3d3e] text-[#ffffff] shadow-xs hover:opacity-95",
  };

  return (
    <Tag
      {...(to ? { to } : href ? { href } : {})}
      className={cn(baseStyles, variantStyles[variant], className)}
      {...props}
    >
      {children}
    </Tag>
  );
};
