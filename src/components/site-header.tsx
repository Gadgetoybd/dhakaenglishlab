"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { HeaderLinkItem } from "@/lib/site-navigation";

type SiteHeaderProps = {
  logoHref: string;
  links: HeaderLinkItem[];
  isDark: boolean;
  onToggleTheme: () => void;
  onSearch?: (query: string) => void;
  onStudentLogout?: () => void | Promise<void>;
};

function NavItem({
  href,
  children,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} onClick={onClick}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  );
}

function LogoItem({ href }: { href: string }) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className="logo" aria-label="Dhaka English Lab home">
        <Image
          src="/logo.png"
          alt="Dhaka English Lab logo"
          className="logo-mark"
          width={92}
          height={92}
          priority
        />
      </Link>
    );
  }

  return (
    <a href={href} className="logo" aria-label="Dhaka English Lab home">
      <Image
        src="/logo.png"
        alt="Dhaka English Lab logo"
        className="logo-mark"
        width={92}
        height={92}
        priority
      />
    </a>
  );
}

export default function SiteHeader({
  logoHref,
  links,
  isDark,
  onToggleTheme,
  onSearch,
  onStudentLogout,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="header" id="top">
      <nav className="navbar container">
        <LogoItem href={logoHref} />
        <button
          className="menu-toggle"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((p) => !p)}
        >
          <span />
          <span />
          <span />
        </button>

        <div className={`nav-panel ${menuOpen ? "open" : ""}`}>
          <ul className="nav-links">
            {links.map((item) => (
              <li key={item.label}>
                {item.isLogout ? (
                  <button
                    type="button"
                    className="nav-link-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      void onStudentLogout?.();
                    }}
                  >
                    {item.label}
                  </button>
                ) : (
                  <NavItem href={item.href} onClick={() => setMenuOpen(false)}>
                    {item.label}
                  </NavItem>
                )}
              </li>
            ))}
          </ul>
          <div className="nav-actions">
            <input
              type="search"
              className="search-input"
              placeholder="Search lessons..."
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                if (!onSearch) return;
                onSearch((e.target as HTMLInputElement).value);
              }}
            />
            <button className="theme-toggle" aria-label="Toggle dark mode" onClick={onToggleTheme}>
              <span className="theme-icon">{isDark ? "☀️" : "🌙"}</span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
