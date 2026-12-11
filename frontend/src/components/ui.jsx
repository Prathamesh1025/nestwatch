import { useEffect, useState } from "react";
import { ShieldCheck, Star, X } from "lucide-react";

const AVATAR_TONES = [
  { bg: "#E6F4F0", fg: "#165B4B" },
  { bg: "#FEF3DC", fg: "#9C5B08" },
  { bg: "#EAF0FA", fg: "#1E4B8A" },
  { bg: "#FBEAF0", fg: "#9B2C52" },
  { bg: "#EEF2EA", fg: "#3B5E2B" },
];

export function Avatar({ name = "?", size = "md", verified = false }) {
  const code = (name.charCodeAt(0) || 65) % AVATAR_TONES.length;
  const tone = AVATAR_TONES[code];
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  return (
    <div
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: tone.bg, color: tone.fg }}
      aria-hidden="true"
    >
      <span>{initials || "?"}</span>
      {verified && (
        <span className="avatar-verified" title="Verified sitter">
          <ShieldCheck size={size === "xl" ? 16 : 12} />
        </span>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const labels = {
    pending: "Pending",
    accepted: "Accepted",
    completed: "Completed",
    declined: "Declined",
    cancelled: "Cancelled",
  };
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" />
      {labels[status] || status}
    </span>
  );
}

export function Stars({ value, count, compact = false }) {
  if (!value) {
    return <span className="muted text-sm">New · No reviews yet</span>;
  }
  return (
    <span className="stars-inline">
      <Star size={14} className="star-fill" />
      <strong>{value}</strong>
      {count !== undefined && (
        <span className="muted">
          {compact ? `(${count})` : `(${count} review${count === 1 ? "" : "s"})`}
        </span>
      )}
    </span>
  );
}

export function SkeletonCard() {
  return (
    <div className="card skeleton-card">
      <div className="skeleton sk-circle" />
      <div className="sk-col">
        <div className="skeleton sk-line w-60" />
        <div className="skeleton sk-line w-40" />
        <div className="skeleton sk-line w-80" />
      </div>
    </div>
  );
}

export function SkeletonStat() {
  return (
    <div className="card stat-card">
      <div className="skeleton sk-line w-40" />
      <div className="skeleton sk-title w-50" />
      <div className="skeleton sk-line w-60" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state card">
      {Icon && (
        <div className="empty-icon">
          <Icon size={24} />
        </div>
      )}
      <h3>{title}</h3>
      <p className="muted">{description}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, width = "md" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className={`modal modal-${width}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="muted text-sm">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  confirmTone = "danger",
  requireReason = false,
  reasonLabel = "Reason (optional)",
  reasonPlaceholder = "Share a brief note...",
  loading = false,
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) setReason("");
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title={title} width="sm">
      <p className="muted" style={{ marginTop: 0 }}>{message}</p>
      {requireReason && (
        <label className="field" style={{ marginTop: "0.75rem" }}>
          <span>{reasonLabel}</span>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
          />
        </label>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
          Keep as is
        </button>
        <button
          type="button"
          className={`btn ${confirmTone === "danger" ? "btn-danger" : "btn-primary"}`}
          disabled={loading}
          onClick={() => onConfirm(reason)}
        >
          {loading ? "Processing..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Drawer({ open, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="overlay overlay-drawer" onClick={onClose} role="dialog" aria-modal="true">
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="muted text-sm">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close panel">
            <X size={18} />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}
