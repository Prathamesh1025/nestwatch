import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const initialRole = params.get("role") === "sitter" ? "sitter" : "parent";
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    phone: "",
    role: initialRole,
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const me = await register(form);
      toast.success("Your Nestwatch account is ready!", "Welcome");
      navigate(me.role === "sitter" ? "/profile" : "/sitters");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
            <span>Join Nestwatch</span>
          </span>
          <h2>
            {form.role === "sitter"
              ? "Build your caregiving practice with families nearby."
              : "Find dependable care for your family tonight."}
          </h2>
          <p>
            {form.role === "sitter"
              ? "Set your own hourly rate, publish your weekly availability, showcase certifications, and track earnings."
              : "Save favorite sitters, store child care routines safely, and manage every booking with full transparency."}
          </p>
        </div>
      </div>

      <div className="auth-main">
        <div className="auth-card auth-card-wide">
          <div className="auth-card-head">
            <h1>Create your account</h1>
            <p className="muted">Choose your account type to get started in under a minute.</p>
          </div>

          <form onSubmit={submit} className="stack">
            <div className="seg-picker">
              <button
                type="button"
                className={`seg-opt ${form.role === "parent" ? "on" : ""}`}
                onClick={() => setForm({ ...form, role: "parent" })}
              >
                <strong>I need a sitter</strong>
                <span>Parent / Guardian</span>
              </button>
              <button
                type="button"
                className={`seg-opt ${form.role === "sitter" ? "on" : ""}`}
                onClick={() => setForm({ ...form, role: "sitter" })}
              >
                <strong>I’m a sitter</strong>
                <span>Caregiver / Nanny</span>
              </button>
            </div>

            <div className="two-inputs">
              <label className="field">
                <span>First name</span>
                <input required value={form.first_name} onChange={set("first_name")} placeholder="e.g. Aarav" />
              </label>
              <label className="field">
                <span>Last name</span>
                <input required value={form.last_name} onChange={set("last_name")} placeholder="e.g. Kulkarni" />
              </label>
            </div>

            <div className="two-inputs">
              <label className="field">
                <span>Username</span>
                <input required value={form.username} onChange={set("username")} placeholder="aarav_k" />
              </label>
              <label className="field">
                <span>Phone number</span>
                <input value={form.phone} onChange={set("phone")} placeholder="+91 98..." />
              </label>
            </div>

            <label className="field">
              <span>Email address</span>
              <input type="email" required value={form.email} onChange={set("email")} placeholder="you@example.com" />
            </label>

            <label className="field">
              <span>Password (minimum 8 characters)</span>
              <div className="input-pass">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  minLength={8}
                  value={form.password}
                  onChange={set("password")}
                  placeholder="Choose a strong password"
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
              <UserPlus size={16} />
              <span>{loading ? "Creating account..." : "Create account"}</span>
            </button>
          </form>

          <p className="muted text-sm auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
