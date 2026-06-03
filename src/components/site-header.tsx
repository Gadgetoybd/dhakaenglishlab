"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { HomeSearchResult } from "@/lib/home-search";
import type { HeaderLinkItem } from "@/lib/site-navigation";

type SiteHeaderProps = {
  logoHref: string;
  links: HeaderLinkItem[];
  isDark: boolean;
  onToggleTheme: () => void;
  onSearch?: (query: string) => void;
  onStudentLogout?: () => void | Promise<void>;
  /** Home page: show query + results dropdown */
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  searchResults?: HomeSearchResult[];
  onSelectSearchResult?: (result: HomeSearchResult) => void;
  searchResultsEmpty?: boolean;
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
      <Link href={href} prefetch onClick={onClick}>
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
      <Link href={href} className="logo" aria-label="Dhaka English Lab home" prefetch>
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
  searchQuery = "",
  onSearchQueryChange,
  searchResults = [],
  onSelectSearchResult,
  searchResultsEmpty = false,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const searchListId = useId();
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const isHomeSearch = Boolean(onSearchQueryChange);
  const showSearchDropdown =
    isHomeSearch &&
    searchDropdownOpen &&
    searchQuery.trim().length > 0 &&
    (searchResults.length > 0 || searchResultsEmpty);

  useEffect(() => {
    if (!isHomeSearch) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current?.contains(target)) return;
      if ((target as Element).closest?.("#search-results, .home-search-results-section")) return;
      setSearchDropdownOpen(false);
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [isHomeSearch]);

  const submitSearch = () => {
    if (!onSearch) return;
    onSearch(searchQuery);
  };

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
            <div className="site-search" ref={searchWrapRef}>
              <form
                className="site-search-form"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  const input = e.currentTarget.querySelector<HTMLInputElement>('input[type="search"]');
                  const value = input?.value ?? searchQuery;
                  onSearchQueryChange?.(value);
                  if (onSearch) onSearch(value);
                  setSearchDropdownOpen(false);
                  setMenuOpen(false);
                }}
              >
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search lessons, courses, FAQ…"
                  value={onSearchQueryChange ? searchQuery : undefined}
                  aria-label="Search site content"
                  aria-controls={showSearchDropdown ? searchListId : undefined}
                  aria-expanded={showSearchDropdown}
                  aria-autocomplete="list"
                  onChange={(e) => {
                    onSearchQueryChange?.(e.target.value);
                    setSearchDropdownOpen(true);
                  }}
                  onFocus={() => setSearchDropdownOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || onSearchQueryChange) return;
                    e.preventDefault();
                    submitSearch();
                  }}
                />
                <button type="submit" className="site-search-btn" aria-label="Search">
                  Search
                </button>
              </form>
              {showSearchDropdown ? (
                <div className="site-search-dropdown" id={searchListId} role="listbox">
                  {searchResults.length === 0 ? (
                    <p className="site-search-empty">
                  No results. Try <strong>reading</strong>, <strong>mock test</strong>, IELTS, or FAQ.
                </p>
                  ) : (
                    <ul className="site-search-results">
                      {searchResults.map((result) => (
                        <li key={result.id}>
                          <button
                            type="button"
                            className="site-search-result"
                            role="option"
                            onClick={() => {
                              onSelectSearchResult?.(result);
                              setMenuOpen(false);
                            }}
                          >
                            <span className="site-search-result-cat">{result.category}</span>
                            <span className="site-search-result-title">{result.title}</span>
                            <span className="site-search-result-snippet">{result.snippet}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
            <button className="theme-toggle" aria-label="Toggle dark mode" onClick={onToggleTheme}>
              <span className="theme-icon">{isDark ? "☀️" : "🌙"}</span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
