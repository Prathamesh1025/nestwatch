import { Link, useNavigate } from "react-router-dom";
import { Clock, Heart, MapPin, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import { Avatar, Stars } from "./ui";

export { Stars };

export default function SitterCard({ sitter, onFavoriteChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const certs = (sitter.certifications || "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 3);

  async function toggleFav(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Sign in as a parent to save sitters.", "Sign in required");
      navigate("/login");
      return;
    }
    if (user.role !== "parent") {
      toast.info("Only parent accounts can bookmark sitters.");
      return;
    }
    try {
      const res = await api(`/sitters/${sitter.id}/toggle-favorite/`, { method: "POST" });
      toast.success(
        res.favorited ? `${sitter.name} saved to favorites.` : `${sitter.name} removed from saved.`
      );
      if (onFavoriteChange) onFavoriteChange(sitter.id, res.favorited);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <Link to={`/sitters/${sitter.id}`} className="card sitter-card">
      <div className="sitter-card-top">
        <div className="sitter-card-identity">
          <Avatar name={sitter.name} size="lg" verified={sitter.verified} />
          <div>
            <div className="sitter-name-row">
              <h3>{sitter.name}</h3>
              {sitter.verified && (
                <span className="verified-chip" title="Identity & background verified">
                  <ShieldCheck size={13} />
                  Verified
                </span>
              )}
            </div>
            {sitter.headline && <p className="sitter-headline">{sitter.headline}</p>}
            <div className="sitter-meta-row">
              <span>
                <MapPin size={13} />
                {sitter.city || "Location flexible"}
              </span>
              <span>· {sitter.experience_years} yrs exp</span>
              <span>
                · <Clock size={13} /> ~{sitter.response_time_mins || 30}m reply
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`fav-btn ${sitter.is_favorited ? "active" : ""}`}
          onClick={toggleFav}
          aria-label={sitter.is_favorited ? "Remove from saved sitters" : "Save sitter"}
          title={sitter.is_favorited ? "Saved" : "Save sitter"}
        >
          <Heart size={18} fill={sitter.is_favorited ? "currentColor" : "none"} />
        </button>
      </div>

      <p className="sitter-bio-snippet">
        {sitter.bio || "Caring and dependable babysitter ready to support your family."}
      </p>

      {certs.length > 0 && (
        <div className="tag-row">
          {certs.map((c) => (
            <span key={c} className="tag-chip">
              {c}
            </span>
          ))}
        </div>
      )}

      <div className="sitter-card-foot">
        <div className="sitter-rating-col">
          <Stars value={sitter.avg_rating} count={sitter.review_count} />
          {sitter.completed_jobs > 0 && (
            <span className="muted text-xs"> · {sitter.completed_jobs} completed visits</span>
          )}
        </div>
        <div className="rate-badge">
          <strong>₹{Math.round(sitter.hourly_rate)}</strong>
          <span>/hr</span>
        </div>
      </div>
    </Link>
  );
}
