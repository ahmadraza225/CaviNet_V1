import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../auth/context";
import { DISCLAIMER, NAV_ITEMS, ROLE_LABELS } from "../navigation";
import { DemoBanner } from "./DemoBanner";
import { NotificationBell } from "./NotificationBell";

const NAV_ICONS: Record<string, string> = {
  Dashboard: "⌂",
  Patients: "♙",
  "Upload CT": "＋",
  "Audit log": "▤",
  Users: "♧",
  Model: "◈",
};

export function Layout() {
  const { user, signOut } = useAuth();
  const items = user ? NAV_ITEMS.filter((item) => item.roles.includes(user.role)) : [];
  const showNav = user && !user.must_change_password;

  return (
    <div className="app-shell">
      {showNav && (
        <aside className="app-sidebar">
          <NavLink to="/" className="brand-lockup" aria-label="CaviNet home">
            <span className="brand-mark">C</span>
            <span>
              <strong>CaviNet</strong>
              <small>CLINICAL INTELLIGENCE</small>
            </span>
          </NavLink>

          <div className="sidebar-caption">WORKSPACE</div>
          <nav aria-label="Main navigation" className="sidebar-nav">
            {items.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              >
                <span className="sidebar-icon" aria-hidden="true">
                  {NAV_ICONS[item.label] ?? "•"}
                </span>
                <span>{item.label}</span>
                {item.label === "Dashboard" && <span className="nav-active-dot" />}
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-help-mark">i</div>
            <div>
              <strong>Clinical support</strong>
              <small>AI-assisted CT review</small>
            </div>
          </div>
        </aside>
      )}

      <div className="app-main-column">
        <header className="app-topbar">
          <div className="topbar-context">
            <span className="topbar-kicker">CAVINET / WORKSPACE</span>
            <span className="topbar-title">Tuberculosis Imaging Review</span>
          </div>
          {user && (
            <div className="topbar-actions">
              {showNav && user.role === "doctor" && <NotificationBell />}
              <div className="user-chip">
                <span className="user-avatar">
                  {user.full_name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="user-meta">
                  <strong>{user.full_name}</strong>
                  <small>{ROLE_LABELS[user.role]}</small>
                </span>
              </div>
              {showNav && (
                <NavLink to="/change-password" className="topbar-link">
                  Account
                </NavLink>
              )}
              <button type="button" onClick={() => void signOut()} className="signout-button">
                Sign out
              </button>
            </div>
          )}
        </header>

        {showNav && <DemoBanner />}
        <main className="app-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <p>{DISCLAIMER}</p>
          <p>CaviNet research prototype · Air University Islamabad · FYP 2025–2027</p>
        </footer>
      </div>
    </div>
  );
}
