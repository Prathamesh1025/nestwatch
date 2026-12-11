import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Baby,
  CalendarDays,
  Compass,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import { useAuth } from "../AuthContext";
import { Avatar } from "./ui";

export default function AppShell({ title, subtitle, actions, pendingCount = 0, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isSitter = user?.role === "sitter";

  const navItems = [
    { to: "/dashboard", label: "Overview & Bookings", icon: LayoutDashboard, badge: pendingCount },
    ...(!isSitter
      ? [
          { to: "/sitters", label: "Browse Sitters", icon: Compass },
          { to: "/favorites", label: "Saved Sitters", icon: Heart },
          { to: "/family", label: "Family & Children", icon: Baby },
        ]
      : [
          { to: "/profile", label: "Sitter Studio", icon: UserCog },
          { to: "/sitters", label: "Marketplace", icon: Compass },
        ]),
    { to: "/settings", label: "Account Settings", icon: Settings },
  ];

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={closeSidebar} />}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-top">
          <Link to="/" className="brand" onClick={closeSidebar}>
            <span className="brand-mark">
              <ShieldCheck size={18} />
            </span>
            <span>Nestwatch</span>
          </Link>
          <button
            type="button"
            className="icon-btn show-tablet"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-role-pill">
          <span className="role-dot" />
          <span>{isSitter ? "Sitter Workspace" : "Parent Workspace"}</span>
        </div>

        <nav className="sidebar-nav" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={closeSidebar}
                className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar name={user?.full_name || user?.username} size="sm" />
            <div className="sidebar-user-meta">
              <strong>{user?.full_name || user?.username}</strong>
              <span className="muted text-xs">{user?.email || `@${user?.username}`}</span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-logout"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-header">
          <div className="workspace-header-left">
            <button
              type="button"
              className="icon-btn show-tablet"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="workspace-title">{title}</h1>
              {subtitle && <p className="muted text-sm workspace-sub">{subtitle}</p>}
            </div>
          </div>

          <div className="workspace-header-right">
            {actions}
            {!isSitter && (
              <Link to="/sitters" className="btn btn-primary btn-sm hide-mobile">
                <CalendarDays size={15} />
                <span>Book a sitter</span>
              </Link>
            )}
          </div>
        </header>

        <div className="workspace-content">{children}</div>
      </div>
    </div>
  );
}
