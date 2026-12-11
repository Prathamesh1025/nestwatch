import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Baby,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import Navbar from "../components/Navbar";
import { Avatar, SkeletonCard, Stars } from "../components/ui";

const DAYS = [
  ["mon", "Mon"],
  ["tue", "Tue"],
  ["wed", "Wed"],
  ["thu", "Thu"],
  ["fri", "Fri"],
  ["sat", "Sat"],
  ["sun", "Sun"],
];

function computeHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff / 60 : 0;
}

export default function SitterDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [sitter, setSitter] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [children, setChildren] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const tomorrow = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const [form, setForm] = useState({
    date: tomorrow,
    start_time: "18:00",
    end_time: "21:30",
    children_count: 1,
    address: "",
    notes: "",
  });

  useEffect(() => {
    setLoading(true);
    Promise.all([api(`/sitters/${id}/`), api(`/sitters/${id}/reviews/`).catch(() => [])])
      .then(([sData, rData]) => {
        setSitter(sData);
        setReviews(rData);
      })
      .catch(() => setError("Sitter profile could not be found."))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (user?.role === "parent") {
      setForm((prev) => ({ ...prev, address: prev.address || user.address || "" }));
      api("/children/").then(setChildren).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!form.date) return;
    api(`/sitters/${id}/booked-slots/?date=${form.date}`)
      .then(setBookedSlots)
      .catch(() => setBookedSlots([]));
  }, [id, form.date]);

  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const hours = computeHours(form.start_time, form.end_time);
  const estimatedCost = sitter ? hours * Number(sitter.hourly_rate) : 0;

  const hasOverlap = bookedSlots.some(
    (slot) => form.start_time < slot.end_time && form.end_time > slot.start_time
  );

  const ratingBreakdown = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      if (counts[r.rating] !== undefined) counts[r.rating] += 1;
    });
    return counts;
  }, [reviews]);

  async function toggleFavorite() {
    if (!user) {
      toast.info("Sign in as a parent to bookmark sitters.");
      navigate("/login");
      return;
    }
    try {
      const res = await api(`/sitters/${id}/toggle-favorite/`, { method: "POST" });
      setSitter((prev) => ({ ...prev, is_favorited: res.favorited }));
      toast.success(res.favorited ? "Saved to your sitters." : "Removed from saved sitters.");
    } catch (err) {
      toast.error(err.message);
    }
  }

  function autofillFromChildren() {
    if (!children.length) return;
    const summary = children
      .map((c) => {
        const parts = [`${c.name} (${c.age_years}y)`];
        if (c.allergies && c.allergies.toLowerCase() !== "none") parts.push(`Allergies: ${c.allergies}`);
        if (c.special_notes) parts.push(c.special_notes);
        return parts.join(" — ");
      })
      .join("\n");
    setForm((prev) => ({
      ...prev,
      children_count: Math.min(children.length, sitter?.max_children || 8),
      notes: summary,
    }));
    toast.info("Populated children count & care notes from Family Profiles.");
  }

  async function book(e) {
    e.preventDefault();
    setError("");
    if (hours < 1) {
      setError("Booking must be at least 1 hour long.");
      return;
    }
    setSubmitting(true);
    try {
      await api("/bookings/", {
        method: "POST",
        body: {
          ...form,
          children_count: Number(form.children_count),
          sitter: Number(id),
        },
      });
      toast.success(`Booking request sent to ${sitter.name}!`, "Request sent");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="pub-page">
        <Navbar />
        <div className="wrap" style={{ paddingTop: "2rem" }}>
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (!sitter) {
    return (
      <div className="pub-page">
        <Navbar />
        <div className="wrap" style={{ paddingTop: "2rem" }}>
          <p className="error">{error || "Sitter not found."}</p>
          <Link to="/sitters" className="btn btn-ghost btn-sm">
            Back to sitters
          </Link>
        </div>
      </div>
    );
  }

  const certs = (sitter.certifications || "").split(",").map((s) => s.trim()).filter(Boolean);
  const langs = (sitter.languages || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ages = (sitter.age_groups || "").split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="pub-page">
      <Navbar />

      <div className="wrap detail-page-wrap">
        <Link to="/sitters" className="back-link">
          <ArrowLeft size={16} />
          <span>All sitters</span>
        </Link>

        <div className="detail-layout">
          <div className="detail-main">
            <section className="card profile-hero-card">
              <div className="row-between align-start">
                <div className="profile-hero-left">
                  <Avatar name={sitter.name} size="xl" verified={sitter.verified} />
                  <div>
                    <div className="sitter-name-row">
                      <h1>{sitter.name}</h1>
                      {sitter.verified && (
                        <span className="verified-chip">
                          <ShieldCheck size={14} />
                          Verified
                        </span>
                      )}
                    </div>
                    {sitter.headline && <p className="sitter-headline lg">{sitter.headline}</p>}
                    <div className="sitter-meta-row" style={{ marginTop: "0.5rem" }}>
                      <span>
                        <MapPin size={14} />
                        {sitter.city || "Location flexible"}
                      </span>
                      <span>· {sitter.experience_years} yrs experience</span>
                      <span>
                        · <Clock size={14} /> Replies in ~{sitter.response_time_mins || 30}m
                      </span>
                      <span>
                        · <Users size={14} /> Up to {sitter.max_children || 3} children
                      </span>
                    </div>
                    <div style={{ marginTop: "0.65rem" }}>
                      <Stars value={sitter.avg_rating} count={sitter.review_count} />
                      {sitter.completed_jobs > 0 && (
                        <span className="muted text-sm">
                          {" "}
                          · {sitter.completed_jobs} completed booking{sitter.completed_jobs === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {user?.role !== "sitter" && (
                  <button
                    type="button"
                    className={`btn btn-ghost btn-sm ${sitter.is_favorited ? "fav-active" : ""}`}
                    onClick={toggleFavorite}
                  >
                    <Heart size={16} fill={sitter.is_favorited ? "currentColor" : "none"} />
                    <span>{sitter.is_favorited ? "Saved" : "Save"}</span>
                  </button>
                )}
              </div>

              <hr className="divider" />

              <div>
                <h3>About {sitter.name.split(" ")[0]}</h3>
                <p className="bio-text">{sitter.bio || "This sitter has not added a bio yet."}</p>
              </div>

              <div className="attributes-grid">
                <div>
                  <span className="muted text-xs label-cap">
                    <ShieldCheck size={13} /> Certifications
                  </span>
                  <div className="tag-row">
                    {certs.length ? (
                      certs.map((c) => (
                        <span key={c} className="tag-chip">
                          {c}
                        </span>
                      ))
                    ) : (
                      <span className="muted text-sm">Not listed</span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="muted text-xs label-cap">
                    <Baby size={13} /> Age specialties
                  </span>
                  <div className="tag-row">
                    {ages.length ? (
                      ages.map((a) => (
                        <span key={a} className="tag-chip tag-soft">
                          {a}
                        </span>
                      ))
                    ) : (
                      <span className="muted text-sm">All ages</span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="muted text-xs label-cap">
                    <Globe size={13} /> Languages
                  </span>
                  <div className="tag-row">
                    {langs.length ? (
                      langs.map((l) => (
                        <span key={l} className="tag-chip">
                          {l}
                        </span>
                      ))
                    ) : (
                      <span className="muted text-sm">English</span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="row-between" style={{ marginBottom: "0.75rem" }}>
                <h3>Typical Weekly Availability</h3>
                <span className="muted text-xs">Local time (IST)</span>
              </div>
              <div className="week-grid">
                {DAYS.map(([key, label]) => {
                  const slots = sitter.availability_schedule?.[key] || [];
                  return (
                    <div key={key} className={`day-tile ${slots.length ? "open" : "off"}`}>
                      <strong>{label}</strong>
                      <span>{slots.length ? slots.join(", ") : "Off"}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card">
              <div className="row-between" style={{ marginBottom: "1rem" }}>
                <div>
                  <h3>Parent Reviews</h3>
                  <p className="muted text-sm">Verified feedback from completed bookings</p>
                </div>
                {sitter.avg_rating && (
                  <div className="rating-summary-pill">
                    <Star size={18} className="star-fill" />
                    <strong>{sitter.avg_rating}</strong>
                    <span className="muted text-sm">/ 5 ({reviews.length})</span>
                  </div>
                )}
              </div>

              {reviews.length > 0 && (
                <div className="rating-bars">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingBreakdown[star];
                    const pct = reviews.length ? (count / reviews.length) * 100 : 0;
                    return (
                      <div key={star} className="rating-bar-row">
                        <span className="text-xs">{star}★</span>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="muted text-xs">{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {reviews.length === 0 ? (
                <p className="muted">No reviews yet. Be the first parent to book and review!</p>
              ) : (
                <div className="reviews-list">
                  {reviews.map((r) => (
                    <article key={r.id} className="review-item">
                      <div className="row-between">
                        <div className="row-gap">
                          <Avatar name={r.parent_name} size="sm" />
                          <div>
                            <strong>{r.parent_name}</strong>
                            <div className="muted text-xs">
                              {new Date(r.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <span className="stars-inline">
                          {"★".repeat(r.rating)}
                          <span className="muted">{"★".repeat(5 - r.rating)}</span>
                        </span>
                      </div>
                      {r.comment && <p className="review-comment">{r.comment}</p>}
                      {r.tags && (
                        <div className="tag-row" style={{ marginTop: "0.45rem" }}>
                          {r.tags
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean)
                            .map((t) => (
                              <span key={t} className="tag-chip tag-soft">
                                {t}
                              </span>
                            ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="booking-sidebar">
            <div className="card booking-studio">
              <div className="booking-studio-head">
                <div>
                  <span className="muted text-xs">Hourly rate</span>
                  <div className="rate-badge big">
                    <strong>₹{Math.round(sitter.hourly_rate)}</strong>
                    <span>/hr</span>
                  </div>
                </div>
                <span className="badge badge-accepted">
                  <span className="badge-dot" />
                  Accepting requests
                </span>
              </div>

              {!user && (
                <div className="auth-prompt-box">
                  <p>Sign in with a Parent account to request this sitter and view exact slot pricing.</p>
                  <div className="row-gap">
                    <Link to="/login" className="btn btn-primary btn-sm">
                      Sign in to book
                    </Link>
                    <Link to="/register?role=parent" className="btn btn-ghost btn-sm">
                      Create account
                    </Link>
                  </div>
                </div>
              )}

              {user?.role === "sitter" && (
                <div className="auth-prompt-box">
                  <p className="muted">
                    You’re signed in with a Sitter account. Switch to a Parent account to send booking
                    requests.
                  </p>
                </div>
              )}

              {user?.role === "parent" && (
                <form onSubmit={book} className="stack">
                  {children.length > 0 && (
                    <button
                      type="button"
                      className="autofill-banner"
                      onClick={autofillFromChildren}
                    >
                      <Sparkles size={15} />
                      <span>
                        Auto-fill {children.length} saved child profile
                        {children.length > 1 ? "s" : ""} & allergies
                      </span>
                    </button>
                  )}

                  <label className="field">
                    <span>
                      <Calendar size={14} /> Date
                    </span>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().slice(0, 10)}
                      value={form.date}
                      onChange={set("date")}
                    />
                  </label>

                  {bookedSlots.length > 0 && (
                    <div className="slots-notice">
                      <span className="text-xs">
                        <strong>Already booked on {form.date}:</strong>{" "}
                        {bookedSlots.map((s) => `${s.start_time}–${s.end_time}`).join(", ")}
                      </span>
                    </div>
                  )}

                  <div className="two-inputs">
                    <label className="field">
                      <span>From</span>
                      <input type="time" required value={form.start_time} onChange={set("start_time")} />
                    </label>
                    <label className="field">
                      <span>Until</span>
                      <input type="time" required value={form.end_time} onChange={set("end_time")} />
                    </label>
                  </div>

                  {hasOverlap && (
                    <div className="inline-warn">
                      <AlertTriangle size={15} />
                      <span>Selected times overlap an existing booking on this date.</span>
                    </div>
                  )}

                  <label className="field">
                    <span>Number of children (max {sitter.max_children || 3})</span>
                    <input
                      type="number"
                      min="1"
                      max={sitter.max_children || 3}
                      value={form.children_count}
                      onChange={set("children_count")}
                    />
                  </label>

                  <label className="field">
                    <span>Care location / address</span>
                    <input
                      value={form.address}
                      onChange={set("address")}
                      placeholder="Apartment / neighborhood"
                    />
                  </label>

                  <label className="field">
                    <span>Care notes (allergies, bedtime, meals)</span>
                    <textarea
                      rows={3}
                      value={form.notes}
                      onChange={set("notes")}
                      placeholder="e.g. No peanuts. Bedtime story at 8:30 PM."
                    />
                  </label>

                  <div className="cost-summary">
                    <div className="row-between text-sm">
                      <span className="muted">
                        ₹{Math.round(sitter.hourly_rate)} × {hours > 0 ? hours.toFixed(1) : "0.0"} hrs
                      </span>
                      <strong>
                        ₹{estimatedCost > 0 ? Math.round(estimatedCost).toLocaleString("en-IN") : 0}
                      </strong>
                    </div>
                    <div className="row-between cost-total">
                      <span>Estimated total</span>
                      <strong>
                        ₹{estimatedCost > 0 ? Math.round(estimatedCost).toLocaleString("en-IN") : 0}
                      </strong>
                    </div>
                  </div>

                  {error && <p className="error text-sm">{error}</p>}

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting || hasOverlap || hours < 1}
                  >
                    <CheckCircle2 size={16} />
                    <span>{submitting ? "Sending request..." : "Request booking"}</span>
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
