import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(username, password) {
    setError("");
    setLoading(true);
    try {
      const me = await login(username, password);
      toast.success(`Welcome back, ${me.first_name || me.username}!`);
      navigate("/dashboard");
    } catch (err) {
      setError("Invalid username or password. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    handleLogin(form.username.trim(), form.password);
  }

  return (
    <div className="auth-shell">
      <div className="auth-aside">
        <Link to="/" className="brand brand-light">
          <span className="brand-mark">
            <ShieldCheck size={18} />
          </span>
          <span>Nestwatch</span>
        </Link>

        <div className="auth-aside-copy">
          <span className="hero-eyebrow dark">
            <Sparkles size={14} />
            <span>Family Care Workspace</span>
          </span>
          <h2>Trusted childcare without the back-and-forth.</h2>
          <p>
            Manage upcoming visits, coordinate directly with your sitter, and keep child allergies &
            bedtime routines organized in one place.
          </p>
        </div>

        <div className="auth-demo-box">
          <span className="text-xs" style={{ opacity: 0.85, fontWeight: 600 }}>
            INSTANT DEMO ACCESS
          </span>
          <div className="demo-btns">
            <button
              type="button"
              className="demo-btn"
              disabled={loading}
              onClick={() => handleLogin("rohan_parent", "password123")}
            >
              <UserCheck size={15} />
              <div>
                <strong>Demo Parent</strong>
                <span>Rohan Deshmukh · Solapur</span>
              </div>
            </button>
            <button
              type="button"
              className="demo-btn"
              disabled={loading}
              onClick={() => handleLogin("ananya", "password123")}
            >
              <ShieldCheck size={15} />
              <div>
                <strong>Demo Sitter</strong>
                <span>Ananya Sharma · Verified</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="auth-main">
        <div className="auth-card">
          <div className="auth-card-head">
            <h1>Sign in to Nestwatch</h1>
            <p className="muted">Enter your credentials or use a demo account on the left.</p>
          </div>

          <form onSubmit={submit} className="stack">
            <label className="field">
              <span>Username</span>
              <input
                required
                autoFocus
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="Enter your username"
              />
            </label>

            <label className="field">
              <span>Password</span>
              <div className="input-pass">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && <p className="error text-sm">{error}</p>}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Lock size={15} />
              <span>{loading ? "Signing in..." : "Sign in"}</span>
            </button>
          </form>

          <p className="muted text-sm auth-switch">
            Don’t have an account? <Link to="/register">Create a free account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
