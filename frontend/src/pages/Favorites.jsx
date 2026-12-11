import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Search } from "lucide-react";
import { api } from "../api";
import AppShell from "../components/AppShell";
import SitterCard from "../components/SitterCard";
import { EmptyState, SkeletonCard } from "../components/ui";

export default function Favorites() {
  const [sitters, setSitters] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api("/favorites/")
      .then((d) => setSitters(d.results ?? d))
      .catch(() => setSitters([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleFavChange(sitterId, favorited) {
    if (!favorited) {
      setSitters((prev) => prev.filter((s) => s.id !== sitterId));
    }
  }

  return (
    <AppShell
      title="Saved Sitters"
      subtitle="Bookmark trusted caregivers for quick repeat bookings."
    >
      {loading && (
        <div className="sitter-grid">
          {[1, 2].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {!loading && sitters.length === 0 && (
        <EmptyState
          icon={Heart}
          title="No saved sitters yet"
          description="Tap the heart icon on any sitter profile while browsing to build your family's shortlist."
          action={
            <Link to="/sitters" className="btn btn-primary btn-sm">
              <Search size={15} />
              <span>Browse sitters</span>
            </Link>
          }
        />
      )}

      {!loading && sitters.length > 0 && (
        <div className="sitter-grid">
          {sitters.map((s) => (
            <SitterCard key={s.id} sitter={s} onFavoriteChange={handleFavChange} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
