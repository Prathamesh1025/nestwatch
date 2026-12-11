import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  HeartHandshake,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { api } from "../api";
import Navbar from "../components/Navbar";
import SitterCard from "../components/SitterCard";
import { SkeletonCard } from "../components/ui";

export default function Home() {
  const [city, setCity] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [stats, setStats] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api("/stats/").then(setStats).catch(() => { });
    api("/sitters/?sort=rating")
      .then((d) => setFeatured((d.results ?? d).slice(0, 4)))
      .catch(() => { })
      .finally(() => setLoadingFeatured(false));
  }, []);

  function onSearch(e) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (city.trim()) q.set("city", city.trim());
    if (maxRate) q.set("max_rate", maxRate);
    navigate(`/sitters?${q.toString()}`);
  }

  return (
    <div className="pub-page">
      <Navbar />

      <section className="hero-section">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <Sparkles size={14} />
              <span>Trusted neighborhood childcare</span>
            </div>
            <h1>
              Calm, verified childcare — <span className="text-accent">booked in minutes.</span>
            </h1>
            <p className="hero-lead">
              Compare vetted local babysitters, inspect real-time schedule availability, coordinate
              bedtime routines in-app, and track every visit from one modern family workspace.
            </p>

            <form onSubmit={onSearch} className="hero-search-bar">
              <div className="search-field">
                <Search size={17} className="muted" />
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Enter city (e.g. Solapur, Pune)"
                  aria-label="City"
                />
              </div>
              <div className="search-divider" />
              <div className="search-field rate-field">
                <span className="muted text-sm">Max ₹</span>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={maxRate}
                  onChange={(e) => setMaxRate(e.target.value)}
                  placeholder="400 / hr"
                  aria-label="Maximum hourly rate"
                />
              </div>
              <button type="submit" className="btn btn-primary">
                <span>Find sitters</span>
                <ArrowRight size={16} />
              </button>
            </form>

            <div className="quick-city-row">
              <span className="muted text-xs">Popular cities:</span>
              {["Solapur", "Pune", "Bengaluru"].map((c) => (
                <button
                  key={c}
                  type="button"
                  className="chip-btn"
                  onClick={() => navigate(`/sitters?city=${encodeURIComponent(c)}`)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="hero-preview-card card">
            <div className="preview-head">
              <span className="badge badge-accepted">
                <span className="badge-dot" />
                Live Availability Guard
              </span>
              <span className="muted text-xs">Instant calculation</span>
            </div>
            <div className="preview-metric-grid">
              <div className="preview-kpi">
                <span className="muted text-xs">Active Sitters</span>
                <strong>{stats ? stats.active_sitters : "5+"}</strong>
              </div>
              <div className="preview-kpi">
                <span className="muted text-xs">Verified Profiles</span>
                <strong>{stats ? stats.verified_sitters : "4+"}</strong>
              </div>
              <div className="preview-kpi">
                <span className="muted text-xs">Care Hours</span>
                <strong>{stats ? `${stats.total_care_hours}h` : "25h+"}</strong>
              </div>
              <div className="preview-kpi">
                <span className="muted text-xs">Avg Rating</span>
                <strong className="stars-inline">
                  <Star size={16} className="star-fill" />
                  {stats ? stats.average_rating : "4.9"}
                </strong>
              </div>
            </div>
            <div className="preview-checklist">
              <div>
                <ShieldCheck size={16} className="text-accent" />
                <span>Overlap protection prevents double-booked sitters</span>
              </div>
              <div>
                <Clock size={16} className="text-accent" />
                <span>Transparent hourly breakdown before you request</span>
              </div>
              <div>
                <MessageSquareText size={16} className="text-accent" />
                <span>Private contact details unlock only on acceptance</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap section-block">
        <div className="section-head">
          <div>
            <h2>Top-rated sitters near you</h2>
            <p className="muted">Experienced caregivers ready for evening, weekend, or after-school care.</p>
          </div>
          <Link to="/sitters" className="btn btn-ghost btn-sm">
            <span>View all sitters</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="sitter-grid">
          {loadingFeatured && [1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
          {!loadingFeatured &&
            featured.map((s) => <SitterCard key={s.id} sitter={s} />)}
        </div>
      </section>

      <section id="how-it-works" className="surface-band">
        <div className="wrap section-block">
          <div className="section-head-center">
            <h2>Built for stress-free family scheduling</h2>
            <p className="muted">Three thoughtful steps from discovery to peaceful bedtime.</p>
          </div>

          <div className="three-col">
            <div className="card feature-card">
              <div className="feature-icon">
                <Search size={20} />
              </div>
              <h3>1. Filter with precision</h3>
              <p className="muted">
                Search by city, hourly budget, certifications like Pediatric CPR, age-group focus, and
                verified background status.
              </p>
            </div>
            <div className="card feature-card">
              <div className="feature-icon">
                <CalendarCheck size={20} />
              </div>
              <h3>2. Book conflict-free</h3>
              <p className="muted">
                Auto-attach your saved child allergies & bedtime routines, inspect already-booked slots,
                and see exact visit costs upfront.
              </p>
            </div>
            <div className="card feature-card">
              <div className="feature-icon">
                <HeartHandshake size={20} />
              </div>
              <h3>3. Coordinate & review</h3>
              <p className="muted">
                Message your sitter inside the booking drawer, track visit completion, print receipts,
                and leave verified parent feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="trust" className="wrap section-block">
        <div className="cta-banner card">
          <div>
            <h2>Caregiving with clarity and accountability</h2>
            <p className="muted">
              Whether you’re a parent planning a night out or a certified sitter growing recurring
              families, Nestwatch gives you a real workspace.
            </p>
          </div>
          <div className="row-gap">
            <Link to="/register?role=parent" className="btn btn-primary">
              Join as a Parent
            </Link>
            <Link to="/register?role=sitter" className="btn btn-ghost">
              Apply as a Sitter
            </Link>
          </div>
        </div>
      </section>

      <footer className="pub-footer">
        <div className="wrap row-between">
          <span className="brand-sm">Nestwatch · Family Care Platform</span>
          <span className="muted text-sm">Built for trustworthy local childcare.</span>
        </div>
      </footer>
    </div>
  );
}
