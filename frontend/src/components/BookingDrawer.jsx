import { useEffect, useState } from "react";
import { Calendar, Clock, MapPin, Phone, Printer, Send, Users } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import { Avatar, Drawer, StatusBadge } from "./ui";

export default function BookingDrawer({ booking, onClose, onStatusClick, onReviewClick, onMessageSent }) {
  const { user } = useAuth();
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const isSitter = user?.role === "sitter";

  useEffect(() => {
    if (!booking) return;
    setLoadingMsgs(true);
    api(`/bookings/${booking.id}/messages/`)
      .then(setMessages)
      .catch(() => setMessages([]))
      .finally(() => setLoadingMsgs(false));
  }, [booking]);

  if (!booking) return null;

  const counterpartName = isSitter ? booking.parent_name : booking.sitter_name;
  const counterpartPhone = isSitter ? booking.parent_phone : booking.sitter_phone;

  async function sendMessage(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      const created = await api(`/bookings/${booking.id}/messages/`, {
        method: "POST",
        body: { body: draft.trim() },
      });
      setMessages((prev) => [...prev, created]);
      setDraft("");
      if (onMessageSent) onMessageSent();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <Drawer
      open={!!booking}
      onClose={onClose}
      title={`Booking #${booking.id}`}
      subtitle={`With ${counterpartName}`}
    >
      <div className="drawer-section">
        <div className="row-between">
          <div className="row-gap">
            <Avatar name={counterpartName} size="md" />
            <div>
              <strong>{counterpartName}</strong>
              <div className="muted text-xs">
                {isSitter ? "Parent" : `Sitter · ${booking.sitter_city || "Local"}`}
              </div>
            </div>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <Calendar size={15} />
            <div>
              <span className="muted text-xs">Date</span>
              <strong>{booking.date}</strong>
            </div>
          </div>
          <div className="detail-item">
            <Clock size={15} />
            <div>
              <span className="muted text-xs">Time ({Number(booking.hours).toFixed(1)} hrs)</span>
              <strong>
                {booking.start_time.slice(0, 5)} – {booking.end_time.slice(0, 5)}
              </strong>
            </div>
          </div>
          <div className="detail-item">
            <Users size={15} />
            <div>
              <span className="muted text-xs">Children</span>
              <strong>
                {booking.children_count} child{booking.children_count > 1 ? "ren" : ""}
              </strong>
            </div>
          </div>
          <div className="detail-item">
            <span className="currency-badge">₹</span>
            <div>
              <span className="muted text-xs">Total Amount</span>
              <strong>₹{Number(booking.total_cost).toLocaleString("en-IN")}</strong>
            </div>
          </div>
        </div>

        {booking.address && (
          <div className="info-box">
            <MapPin size={15} />
            <span>{booking.address}</span>
          </div>
        )}

        {counterpartPhone && (
          <div className="info-box info-box-success">
            <Phone size={15} />
            <span>
              Direct contact unlocked: <strong>{counterpartPhone}</strong>
            </span>
          </div>
        )}

        {booking.notes && (
          <div className="notes-box">
            <span className="muted text-xs">Care & Routine Notes</span>
            <p>{booking.notes}</p>
          </div>
        )}

        {booking.status_reason && (
          <div className="notes-box notes-warn">
            <span className="muted text-xs">Status Note</span>
            <p>{booking.status_reason}</p>
          </div>
        )}

        <div className="drawer-actions">
          {isSitter && booking.status === "pending" && (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onStatusClick(booking, "accepted")}
              >
                Accept Request
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onStatusClick(booking, "declined")}
              >
                Decline
              </button>
            </>
          )}
          {isSitter && booking.status === "accepted" && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onStatusClick(booking, "completed")}
            >
              Mark Completed
            </button>
          )}
          {!isSitter && ["pending", "accepted"].includes(booking.status) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onStatusClick(booking, "cancelled")}
            >
              Cancel Booking
            </button>
          )}
          {!isSitter && booking.status === "completed" && !booking.review && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onReviewClick(booking)}
            >
              Leave Review
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print Summary</span>
          </button>
        </div>
      </div>

      <div className="drawer-section">
        <h4>Coordination Messages</h4>
        <div className="chat-thread">
          {loadingMsgs && <p className="muted text-sm">Loading messages...</p>}
          {!loadingMsgs && messages.length === 0 && (
            <p className="muted text-sm">
              No messages yet. Share arrival instructions, bedtime notes, or questions below.
            </p>
          )}
          {messages.map((m) => {
            const mine = m.sender === user?.id;
            return (
              <div key={m.id} className={`chat-bubble ${mine ? "mine" : "theirs"}`}>
                <div className="chat-meta">
                  <strong>{mine ? "You" : m.sender_name}</strong>
                  <span>
                    {new Date(m.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p>{m.body}</p>
              </div>
            );
          })}
        </div>

        <form onSubmit={sendMessage} className="chat-form">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${counterpartName}...`}
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={sending || !draft.trim()}>
            <Send size={15} />
          </button>
        </form>
      </div>
    </Drawer>
  );
}
