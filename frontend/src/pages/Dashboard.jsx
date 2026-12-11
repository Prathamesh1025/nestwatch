import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  LayoutGrid,
  List,
  MessageSquare,
  Search,
  Star,
  TrendingUp,
} from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import AppShell from "../components/AppShell";
import BookingDrawer from "../components/BookingDrawer";
import { MonthlyTrendChart, StatusDonutChart } from "../components/Charts";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Modal,
  SkeletonStat,
  StatusBadge,
} from "../components/ui";

const FEEDBACK_TAGS = ["Punctual", "Caring", "Great with kids", "Communicative", "Creative", "Calm"];

function ReviewModal({ booking, onClose, onDone }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [selectedTags, setSelectedTags] = useState(["Punctual", "Caring"]);
  const [submitting, setSubmitting] = useState(false);

  if (!booking) return null;

  function toggleTag(t) {
    setSelectedTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api(`/bookings/${booking.id}/review/`, {
        method: "POST",
        body: { rating, comment, tags: selectedTags.join(", ") },
      });
      toast.success("Thank you! Your review has been published.");
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={!!booking}
      onClose={onClose}
      title={`Review ${booking.sitter_name}`}
      subtitle={`Visit on ${booking.date} (${booking.start_time.slice(0, 5)}–${booking.end_time.slice(0, 5)})`}
    >
      <form onSubmit={submit} className="stack">
        <div className="field">
          <span>Your rating</span>
          <div className="star-picker">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={`star-btn ${n <= rating ? "on" : ""}`}
                onClick={() => setRating(n)}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
              >
                <Star size={24} fill={n <= rating ? "currentColor" : "none"} />
              </button>
            ))}
            <span className="muted text-sm">{rating} / 5</span>
          </div>
        </div>

        <div className="field">
          <span>Highlights</span>
          <div className="tag-row">
            {FEEDBACK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`toggle-chip sm ${selectedTags.includes(tag) ? "on" : ""}`}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span>Share details for other parents</span>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How did the kids get along? Was bedtime smooth?"
          />
        </label>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Publishing..." : "Publish review"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const isSitter = user?.role === "sitter";

  const [analytics, setAnalytics] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("table");

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [aData, bData] = await Promise.all([
        api("/dashboard/analytics/"),
        api("/bookings/"),
      ]);
      setAnalytics(aData);
      const list = bData.results ?? bData;
      setBookings(list);
      setSelectedBooking((prev) =>
        prev ? list.find((item) => item.id === prev.id) || null : null
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function executeStatusChange(booking, nextStatus, reason = "") {
    setActionLoading(true);
    try {
      await api(`/bookings/${booking.id}/set-status/`, {
        method: "POST",
        body: { status: nextStatus, reason },
      });
      toast.success(`Booking #${booking.id} marked as ${nextStatus}.`);
      setConfirmAction(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  function requestStatusChange(booking, nextStatus) {
    if (["cancelled", "declined"].includes(nextStatus)) {
      setConfirmAction({ booking, nextStatus });
    } else {
      executeStatusChange(booking, nextStatus);
    }
  }

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusTab !== "all" && b.status !== statusTab) return false;
      if (searchQuery.trim()) {
        const needle = searchQuery.toLowerCase();
        const hay = `${b.sitter_name} ${b.parent_name} ${b.date} ${b.notes || ""} ${b.address || ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [bookings, statusTab, searchQuery]);

  function exportCsv() {
    const headers = ["ID", "Counterpart", "Date", "Start", "End", "Hours", "Children", "Status", "Total (INR)"];
    const rows = filteredBookings.map((b) => [
      b.id,
      `"${isSitter ? b.parent_name : b.sitter_name}"`,
      b.date,
      b.start_time.slice(0, 5),
      b.end_time.slice(0, 5),
      b.hours,
      b.children_count,
      b.status,
      b.total_cost,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nestwatch-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.info("Exported bookings CSV.");
  }

  const kpis = analytics?.kpis;
  const breakdown = analytics?.status_breakdown || {};

  const tabs = [
    { key: "all", label: "All", count: bookings.length },
    { key: "pending", label: "Pending", count: breakdown.pending || 0 },
    { key: "accepted", label: "Accepted", count: breakdown.accepted || 0 },
    { key: "completed", label: "Completed", count: breakdown.completed || 0 },
    { key: "cancelled", label: "Cancelled", count: breakdown.cancelled || 0 },
  ];

  return (
    <AppShell
      title={`Welcome back, ${user?.first_name || user?.username}`}
      subtitle={
        isSitter
          ? "Track incoming family requests, upcoming visits, and monthly earnings."
          : "Monitor your family care schedule, sitter requests, and spending insights."
      }
      pendingCount={kpis?.pending_count || 0}
      actions={
        <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!bookings.length}>
          <Download size={15} />
          <span>Export CSV</span>
        </button>
      }
    >
      <div className="kpi-grid">
        {loading ? (
          [1, 2, 3, 4].map((i) => <SkeletonStat key={i} />)
        ) : (
          <>
            <div className="card stat-card">
              <div className="stat-head">
                <span className="muted text-sm">Total Bookings</span>
                <span className="stat-icon">
                  <CalendarCheck size={17} />
                </span>
              </div>
              <strong className="stat-value">{kpis?.total_bookings ?? 0}</strong>
              <span className="stat-sub text-xs muted">
                {kpis?.upcoming_count ?? 0} upcoming scheduled
              </span>
            </div>

            <div className="card stat-card">
              <div className="stat-head">
                <span className="muted text-sm">{isSitter ? "Total Earnings" : "Total Care Spend"}</span>
                <span className="stat-icon">
                  <IndianRupee size={17} />
                </span>
              </div>
              <strong className="stat-value">
                ₹{Math.round(kpis?.total_amount ?? 0).toLocaleString("en-IN")}
              </strong>
              <span className="stat-sub text-xs muted">
                Across {kpis?.completed_count ?? 0} completed & accepted visits
              </span>
            </div>

            <div className="card stat-card">
              <div className="stat-head">
                <span className="muted text-sm">Care Hours</span>
                <span className="stat-icon">
                  <Clock size={17} />
                </span>
              </div>
              <strong className="stat-value">{kpis?.total_hours ?? 0} hrs</strong>
              <span className="stat-sub text-xs muted">
                {isSitter
                  ? `${kpis?.acceptance_rate ?? 100}% request acceptance`
                  : `${kpis?.favorites_count ?? 0} saved sitters`}
              </span>
            </div>

            <div className="card stat-card">
              <div className="stat-head">
                <span className="muted text-sm">{isSitter ? "Average Rating" : "Pending Requests"}</span>
                <span className="stat-icon">
                  {isSitter ? <Star size={17} /> : <TrendingUp size={17} />}
                </span>
              </div>
              <strong className="stat-value">
                {isSitter ? (kpis?.avg_rating ? `${kpis.avg_rating} ★` : "New") : kpis?.pending_count ?? 0}
              </strong>
              <span className="stat-sub text-xs muted">
                {isSitter
                  ? `${kpis?.pending_count ?? 0} awaiting your response`
                  : "Awaiting sitter confirmation"}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="analytics-grid">
        <section className="card">
          <div className="card-head-row">
            <div>
              <h3>{isSitter ? "Monthly Earnings Trend" : "Monthly Childcare Spend"}</h3>
              <p className="muted text-xs">Last 6 months of accepted & completed care</p>
            </div>
          </div>
          <MonthlyTrendChart data={analytics?.monthly_trend || []} role={user?.role} />
        </section>

        <section className="card">
          <div className="card-head-row">
            <div>
              <h3>Booking Breakdown</h3>
              <p className="muted text-xs">Distribution across lifecycle states</p>
            </div>
          </div>
          <StatusDonutChart breakdown={breakdown} />
        </section>
      </div>

      <section className="card bookings-panel">
        <div className="bookings-toolbar">
          <div className="tab-pills" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={statusTab === t.key}
                className={`tab-pill ${statusTab === t.key ? "active" : ""}`}
                onClick={() => setStatusTab(t.key)}
              >
                <span>{t.label}</span>
                <span className="tab-count">{t.count}</span>
              </button>
            ))}
          </div>

          <div className="row-gap">
            <div className="input-icon compact">
              <Search size={15} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, date, notes..."
              />
            </div>

            <div className="view-switch">
              <button
                type="button"
                className={viewMode === "table" ? "active" : ""}
                onClick={() => setViewMode("table")}
                aria-label="Table view"
                title="Table view"
              >
                <List size={16} />
              </button>
              <button
                type="button"
                className={viewMode === "cards" ? "active" : ""}
                onClick={() => setViewMode("cards")}
                aria-label="Card view"
                title="Card view"
              >
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>
        </div>

        {!loading && filteredBookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title={bookings.length === 0 ? "No bookings yet" : "No bookings match this filter"}
            description={
              bookings.length === 0
                ? isSitter
                  ? "Complete your Sitter Studio profile and publish your weekly schedule so local parents can find you."
                  : "Browse verified sitters near you and request your first evening or weekend visit."
                : "Try selecting another status tab or clearing your search query."
            }
            action={
              bookings.length === 0 && (
                <Link to={isSitter ? "/profile" : "/sitters"} className="btn btn-primary btn-sm">
                  {isSitter ? "Open Sitter Studio" : "Find a sitter"}
                </Link>
              )
            }
          />
        ) : viewMode === "table" ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{isSitter ? "Parent" : "Sitter"}</th>
                  <th>Date & Time</th>
                  <th>Children</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => {
                  const name = isSitter ? b.parent_name : b.sitter_name;
                  return (
                    <tr key={b.id} className="table-row-click" onClick={() => setSelectedBooking(b)}>
                      <td>
                        <div className="row-gap">
                          <Avatar name={name} size="sm" />
                          <div>
                            <strong>{name}</strong>
                            <div className="muted text-xs">
                              {b.message_count > 0 ? (
                                <span className="inline-msg-count">
                                  <MessageSquare size={11} /> {b.message_count} msg
                                </span>
                              ) : (
                                `#${b.id}`
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{b.date}</strong>
                        <div className="muted text-xs">
                          {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)} ({Number(b.hours).toFixed(1)}h)
                        </div>
                      </td>
                      <td>
                        {b.children_count} child{b.children_count > 1 ? "ren" : ""}
                      </td>
                      <td>
                        <strong>₹{Math.round(b.total_cost).toLocaleString("en-IN")}</strong>
                      </td>
                      <td>
                        <StatusBadge status={b.status} />
                      </td>
                      <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                        <div className="table-actions">
                          {isSitter && b.status === "pending" && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-xs"
                                onClick={() => requestStatusChange(b, "accepted")}
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => requestStatusChange(b, "declined")}
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {isSitter && b.status === "accepted" && (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => requestStatusChange(b, "completed")}
                            >
                              Complete
                            </button>
                          )}
                          {!isSitter && ["pending", "accepted"].includes(b.status) && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => requestStatusChange(b, "cancelled")}
                            >
                              Cancel
                            </button>
                          )}
                          {!isSitter && b.status === "completed" && !b.review && (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => setReviewBooking(b)}
                            >
                              Review
                            </button>
                          )}
                          {b.review && (
                            <span className="stars-inline text-xs">
                              <Star size={13} className="star-fill" /> {b.review.rating}
                            </span>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => setSelectedBooking(b)}
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="booking-card-grid">
            {filteredBookings.map((b) => {
              const name = isSitter ? b.parent_name : b.sitter_name;
              return (
                <article key={b.id} className="card booking-item-card">
                  <div className="row-between">
                    <div className="row-gap">
                      <Avatar name={name} size="sm" />
                      <div>
                        <strong>{name}</strong>
                        <div className="muted text-xs">
                          {b.date} · {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  {b.notes && <p className="muted text-sm booking-note-clamp">{b.notes}</p>}
                  <div className="row-between" style={{ marginTop: "auto", paddingTop: "0.5rem" }}>
                    <strong>₹{Math.round(b.total_cost).toLocaleString("en-IN")}</strong>
                    <div className="row-gap">
                      {!isSitter && b.status === "completed" && !b.review && (
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => setReviewBooking(b)}
                        >
                          Review
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => setSelectedBooking(b)}
                      >
                        <MessageSquare size={13} />
                        <span>Open ({b.message_count || 0})</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <BookingDrawer
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onStatusClick={requestStatusChange}
        onReviewClick={(b) => setReviewBooking(b)}
        onMessageSent={loadAll}
      />

      <ReviewModal
        booking={reviewBooking}
        onClose={() => setReviewBooking(null)}
        onDone={loadAll}
      />

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        loading={actionLoading}
        title={
          confirmAction?.nextStatus === "declined" ? "Decline booking request?" : "Cancel this booking?"
        }
        message={`Are you sure you want to mark booking #${confirmAction?.booking.id} as ${confirmAction?.nextStatus}?`}
        confirmLabel={confirmAction?.nextStatus === "declined" ? "Decline request" : "Cancel booking"}
        requireReason
        reasonLabel="Reason for the other party (optional)"
        reasonPlaceholder="e.g. Schedule changed unexpectedly"
        onConfirm={(reason) =>
          executeStatusChange(confirmAction.booking, confirmAction.nextStatus, reason)
        }
      />
    </AppShell>
  );
}
