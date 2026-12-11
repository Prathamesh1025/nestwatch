import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, ShieldCheck, X } from "lucide-react";
import { useAuth } from "../AuthContext";
import { Avatar } from "./ui";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const close = () => setMobileOpen(false);

  return (
    <header className="pub-nav">
      <div className="wrap pub-nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark">
            <ShieldCheck size={18} />
          </span>
          <span>Nestwatch</span>
        </Link>

        <nav className="pub-links hide-mobile" aria-label="Primary">
          <NavLink to="/sitters">Find a sitter</NavLink>
          <a href="/#how-it-works">How it works</a>
          <a href="/#trust">Safety & trust</a>
        </nav>

        <div className="pub-actions hide-mobile">
          {user ? (
            <>
              <Link to="/dashboard" className="btn btn-ghost btn-sm">
                <Avatar name={user.full_name || user.username} size="xs" />
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                className="btn btn-link btn-sm"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="icon-btn show-mobile"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="pub-mobile-menu show-mobile">
          <NavLink to="/sitters" onClick={close}>
            Find a sitter
          </NavLink>
          <a href="/#how-it-works" onClick={close}>
            How it works
          </a>
          <a href="/#trust" onClick={close}>
            Safety & trust
          </a>
          <hr className="divider" />
          {user ? (
            <>
              <Link to="/dashboard" className="btn btn-primary" onClick={close}>
                Go to Dashboard
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  logout();
                  close();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost" onClick={close}>
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary" onClick={close}>
                Create account
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
