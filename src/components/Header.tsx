import { useCallback, useEffect, useId, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import airplaneLogoUrl from "../../airplane.svg?url";
import { useAuth } from "../context/AuthContext";
import { isPilotDashboardEnabled } from "../lib/features";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `header__link${isActive ? " header__link--active" : ""}`;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { user, loading: authLoading, signOut } = useAuth();
  const navId = useId();
  const location = useLocation();
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => menuToggleRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    closeMenu();
  }, [location.pathname, closeMenu]);

  useEffect(() => {
    if (!menuOpen) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const previousOverflow = document.body.style.overflow;
    const applyScrollLock = () => {
      document.body.style.overflow = mq.matches ? "hidden" : previousOverflow;
      if (!mq.matches) setMenuOpen(false);
    };
    applyScrollLock();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
        return;
      }

      if (e.key !== "Tab") return;
      const navFocusable = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
      const focusable = menuToggleRef.current
        ? [menuToggleRef.current, ...navFocusable]
        : navFocusable;
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", applyScrollLock);
    const focusTimeout = window.setTimeout(() => {
      menuRef.current?.querySelector<HTMLElement>("a")?.focus();
    }, 50);
    return () => {
      window.clearTimeout(focusTimeout);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", applyScrollLock);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen, closeMenu]);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await signOut();
      closeMenu();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="site-header">
      <div className="container header__inner">
        <NavLink
          to="/"
          className="header__brand"
          end
          onClick={() => closeMenu()}
        >
          <img
            src={airplaneLogoUrl}
            alt=""
            className="header__brand-mark"
            width={40}
            height={40}
            aria-hidden="true"
            decoding="async"
          />
          <span className="header__brand-text">Flogaus Aviation</span>
        </NavLink>
        <button
          ref={menuToggleRef}
          type="button"
          className={`header__menu-toggle${menuOpen ? " header__menu-toggle--open" : ""}`}
          aria-expanded={menuOpen}
          aria-controls={navId}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => {
            if (menuOpen) {
              closeMenu(true);
            } else {
              setMenuOpen(true);
            }
          }}
        >
          <span className="header__menu-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
        {menuOpen ? (
          <div
            className="header__nav-backdrop"
            role="presentation"
            aria-hidden="true"
            onClick={() => closeMenu(true)}
          />
        ) : null}
        <nav
          ref={menuRef}
          id={navId}
          className={`header__nav${menuOpen ? " header__nav--open" : ""}`}
          aria-label="Primary"
        >
          <ul className="header__list">
            <li>
              <NavLink to="/" className={navLinkClass} end>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/about" className={navLinkClass}>
                About
              </NavLink>
            </li>
            <li>
              <NavLink to="/flight-instruction-n57" className={navLinkClass}>
                Flight instruction
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className={navLinkClass}>
                Contact
              </NavLink>
            </li>
            {isPilotDashboardEnabled && !authLoading && user ? (
              <>
                <li>
                  <NavLink to="/dashboard" className={navLinkClass}>
                    Dashboard
                  </NavLink>
                </li>
                <li>
                  <button
                    className="header__link header__link--button"
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={isSigningOut}
                  >
                    {isSigningOut ? "Signing out…" : "Sign out"}
                  </button>
                </li>
              </>
            ) : isPilotDashboardEnabled && !authLoading ? (
              <li>
                <NavLink to="/login" className={navLinkClass}>
                  Sign in
                </NavLink>
              </li>
            ) : null}
            <li>
              <NavLink
                to="/booking"
                className={({ isActive }) =>
                  `${navLinkClass({ isActive })} header__cta`.trim()
                }
              >
                Book
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
