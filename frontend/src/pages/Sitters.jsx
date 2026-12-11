import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, Heart, RotateCcw, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import Navbar from "../components/Navbar";
import SitterCard from "../components/SitterCard";
import { EmptyState, SkeletonCard } from "../components/ui";

const AGE_OPTIONS = ["", "Infants", "Toddlers", "Preschool", "School-age"];

export default function Sitters() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  const [q, setQ] = useState(params.get("q") || "");
  const [city, setCity] = useState(params.get("city") || "");
  const [maxRate, setMaxRate] = useState(params.get("max_rate") || "");
  const [minRating, setMinRating] = useState(params.get("min_rating") || "");
  const [minExp, setMinExp] = useState(params.get("min_exp") || "");
  const [ageGroup, setAgeGroup] = useState(params.get("age_group") || "");
  const [verifiedOnly, setVerifiedOnly] = useState(params.get("verified") === "true");
  const [favoritesOnly, setFavoritesOnly] = useState(params.get("favorites_only") === "true");
  const [sort, setSort] = useState(params.get("sort") || "rating");

  const [sitters, setSitters] = useState([]);
  const [state, setState] = useState("loading");
  const [filtersOpen, setFiltersOpen] = useState(true);

  const loadSitters = useCallback(() => {
    setState("loading");
    api(`/sitters/?${params.toString()}`)
      .then((d) => {
        setSitters(d.results ?? d);
        setState("done");
      })
      .catch(() => setState("error"));
  }, [params]);

  useEffect(() => {
    loadSitters();
  }, [loadSitters]);

  function applyFilters(overrides = {}) {
    const nextState = {
      q,
      city,
      max_rate: maxRate,
      min_rating: minRating,
      min_exp: minExp,
      age_group: ageGroup,
      verified: verifiedOnly ? "true" : "",
      favorites_only: favoritesOnly ? "true" : "",
      sort,
      ...overrides,
    };
    const nextParams = new URLSearchParams();
    Object.entries(nextState).forEach(([k, v]) => {
      if (v) nextParams.set(k, v);
    });
    setParams(nextParams);
  }

  function resetAll() {
    setQ("");
    setCity("");
    setMaxRate("");
    setMinRating("");
    setMinExp("");
    setAgeGroup("");
    setVerifiedOnly(false);
    setFavoritesOnly(false);
    setSort("rating");
    setParams({});
  }

  const activeFilterCount = useMemo(() => {
    return [q, city, maxRate, minRating, minExp, ageGroup, verifiedOnly, favoritesOnly].filter(Boolean)
      .length;
  }, [q, city, maxRate, minRating, minExp, ageGroup, verifiedOnly, favoritesOnly]);

  function handleFavChange(sitterId, favorited) {
    setSitters((prev) =>
      prev.map((s) => (s.id === sitterId ? { ...s, is_favorited: favorited } : s))
    );
  }

  return (
    <div className="pub-page">
      <Navbar />

      <div className="wrap marketplace-wrap">
        <div className="marketplace-head">
          <div>
            <h1>Find a trusted babysitter</h1>
            <p className="muted">
              {state === "done"
                ? `${sitters.length} available caregiver${sitters.length === 1 ? "" : "s"} matching your criteria`
                : "Searching verified profiles across your area..."}
            </p>
          </div>
          <div className="row-gap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <SlidersHorizontal size={15} />
              <span>{filtersOpen ? "Hide filters" : "Show filters"}</span>
              {activeFilterCount > 0 && <span className="count-pill">{activeFilterCount}</span>}
            </button>

            <select
              className="sort-select"
              value={sort}
              aria-label="Sort sitters"
              onChange={(e) => {
                setSort(e.target.value);
                applyFilters({ sort: e.target.value });
              }}
            >
              <option value="rating">Sort: Highest rated</option>
              <option value="rate_asc">Sort: Rate low to high</option>
              <option value="rate_desc">Sort: Rate high to low</option>
              <option value="experience">Sort: Most experienced</option>
              <option value="reviews">Sort: Most reviewed</option>
            </select>
          </div>
        </div>

        {filtersOpen && (
          <form
            className="card filter-panel"
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters();
            }}
          >
            <div className="filter-grid">
              <label className="field">
                <span>Search name, skill or certification</span>
                <div className="input-icon">
                  <Search size={16} />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="e.g. CPR, Montessori, Ananya"
                  />
                </div>
              </label>

              <label className="field">
                <span>City</span>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Solapur, Pune, Bengaluru"
                />
              </label>

              <label className="field">
                <span>Max hourly rate (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="20"
                  value={maxRate}
                  onChange={(e) => setMaxRate(e.target.value)}
                  placeholder="e.g. 350"
                />
              </label>

              <label className="field">
                <span>Age group specialty</span>
                <select value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)}>
                  <option value="">Any age group</option>
                  {AGE_OPTIONS.filter(Boolean).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Minimum rating</span>
                <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
                  <option value="">Any rating</option>
                  <option value="4.5">4.5★ & above</option>
                  <option value="4.0">4.0★ & above</option>
                  <option value="3.5">3.5★ & above</option>
                </select>
              </label>

              <label className="field">
                <span>Min experience</span>
                <select value={minExp} onChange={(e) => setMinExp(e.target.value)}>
                  <option value="">Any experience</option>
                  <option value="1">1+ years</option>
                  <option value="3">3+ years</option>
                  <option value="5">5+ years</option>
                </select>
              </label>
            </div>

            <div className="filter-footer">
              <div className="toggle-chips">
                <button
                  type="button"
                  className={`toggle-chip ${verifiedOnly ? "on" : ""}`}
                  onClick={() => {
                    const next = !verifiedOnly;
                    setVerifiedOnly(next);
                    applyFilters({ verified: next ? "true" : "" });
                  }}
                >
                  <ShieldCheck size={15} />
                  <span>Verified only</span>
                </button>

                {user?.role === "parent" && (
                  <button
                    type="button"
                    className={`toggle-chip ${favoritesOnly ? "on" : ""}`}
                    onClick={() => {
                      const next = !favoritesOnly;
                      setFavoritesOnly(next);
                      applyFilters({ favorites_only: next ? "true" : "" });
                    }}
                  >
                    <Heart size={15} />
                    <span>Saved sitters</span>
                  </button>
                )}
              </div>

              <div className="row-gap">
                {activeFilterCount > 0 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </button>
                )}
                <button type="submit" className="btn btn-primary btn-sm">
                  <Filter size={14} />
                  <span>Apply filters</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {state === "loading" && (
          <div className="sitter-grid">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {state === "error" && (
          <EmptyState
            icon={Search}
            title="Unable to load sitters"
            description="Please verify the backend API server is running and try again."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={loadSitters}>
                Retry
              </button>
            }
          />
        )}

        {state === "done" && sitters.length === 0 && (
          <EmptyState
            icon={Search}
            title="No sitters match these filters"
            description="Try expanding your city, raising your maximum hourly rate, or resetting filters."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={resetAll}>
                Clear all filters
              </button>
            }
          />
        )}

        {state === "done" && sitters.length > 0 && (
          <div className="sitter-grid">
            {sitters.map((s) => (
              <SitterCard key={s.id} sitter={s} onFavoriteChange={handleFavChange} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
