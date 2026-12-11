import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CheckCircle2, ExternalLink, Save, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "../api";
import { useToast } from "../ToastContext";
import AppShell from "../components/AppShell";
import { SkeletonCard } from "../components/ui";

const DAYS = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
];

export default function SitterProfileEdit() {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [tab, setTab] = useState("basics");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/sitters/me/")
      .then(setForm)
      .catch((e) => toast.error(e.message));
  }, [toast]);

  const completeness = useMemo(() => {
    if (!form) return 0;
    const checks = [
      !!form.headline?.trim(),
      !!form.city?.trim(),
      Number(form.hourly_rate) > 0,
      !!form.bio?.trim() && form.bio.length > 30,
      !!form.certifications?.trim(),
      !!form.languages?.trim(),
      !!form.age_groups?.trim(),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [form]);

  if (!form) {
    return (
      <AppShell title="Sitter Studio" subtitle="Manage your public caregiver profile & rates">
        <SkeletonCard />
      </AppShell>
    );
  }

  const set = (k) => (e) =>
    setForm((prev) => ({
      ...prev,
      [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  function toggleDay(dayKey) {
    setForm((prev) => {
      const sched = { ...(prev.availability_schedule || {}) };
      if (sched[dayKey]?.length) {
        sched[dayKey] = [];
      } else {
        sched[dayKey] = ["17:00-22:00"];
      }
      return { ...prev, availability_schedule: sched };
    });
  }

  function updateDayWindow(dayKey, value) {
    setForm((prev) => ({
      ...prev,
      availability_schedule: {
        ...(prev.availability_schedule || {}),
        [dayKey]: value.trim() ? [value.trim()] : [],
      },
    }));
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        headline: form.headline,
        bio: form.bio,
        city: form.city,
        hourly_rate: form.hourly_rate,
        experience_years: Number(form.experience_years),
        certifications: form.certifications,
        languages: form.languages,
        age_groups: form.age_groups,
        max_children: Number(form.max_children),
        available: form.available,
        availability_schedule: form.availability_schedule,
      };
      const updated = await api("/sitters/me/", { method: "PATCH", body: payload });
      setForm(updated);
      toast.success("Your Sitter Studio profile has been saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Sitter Studio"
      subtitle="Craft your caregiver profile, specialties, and weekly availability."
      actions={
        <Link to={`/sitters/${form.id}`} className="btn btn-ghost btn-sm">
          <ExternalLink size={15} />
          <span>Preview Public Profile</span>
        </Link>
      }
    >
      <div className="card completeness-card">
        <div className="row-between">
          <div className="row-gap">
            <Sparkles size={18} className="text-accent" />
            <div>
              <strong>Profile Completeness: {completeness}%</strong>
              <p className="muted text-xs" style={{ margin: 0 }}>
                {form.verified
                  ? "Verified badge active — families see your verified trust shield."
                  : "Complete all fields to stand out in parent search results."}
              </p>
            </div>
          </div>
          {form.verified && (
            <span className="verified-chip">
              <ShieldCheck size={14} /> Verified
            </span>
          )}
        </div>
        <div className="bar-track lg">
          <div className="bar-fill" style={{ width: `${completeness}%` }} />
        </div>
      </div>

      <form onSubmit={save} className="card studio-card">
        <div className="studio-tabs">
          <button
            type="button"
            className={`tab-pill ${tab === "basics" ? "active" : ""}`}
            onClick={() => setTab("basics")}
          >
            Profile & Pricing
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === "specialties" ? "active" : ""}`}
            onClick={() => setTab("specialties")}
          >
            Specialties & Bio
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === "schedule" ? "active" : ""}`}
            onClick={() => setTab("schedule")}
          >
            <Calendar size={14} />
            <span>Weekly Schedule</span>
          </button>
        </div>

        {tab === "basics" && (
          <div className="stack">
            <label className="field">
              <span>Professional headline</span>
              <input
                value={form.headline || ""}
                onChange={set("headline")}
                placeholder="e.g. Pediatric CPR & Early Childhood Specialist"
              />
            </label>

            <div className="two-inputs">
              <label className="field">
                <span>City</span>
                <input required value={form.city || ""} onChange={set("city")} placeholder="e.g. Solapur" />
              </label>
              <label className="field">
                <span>Hourly rate (₹)</span>
                <input
                  type="number"
                  min="50"
                  step="10"
                  required
                  value={form.hourly_rate}
                  onChange={set("hourly_rate")}
                />
              </label>
            </div>

            <div className="two-inputs">
              <label className="field">
                <span>Years of experience</span>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={form.experience_years}
                  onChange={set("experience_years")}
                />
              </label>
              <label className="field">
                <span>Max children per visit</span>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={form.max_children || 3}
                  onChange={set("max_children")}
                />
              </label>
            </div>

            <label className="switch-row">
              <input type="checkbox" checked={!!form.available} onChange={set("available")} />
              <div>
                <strong>Visible in parent search results</strong>
                <span className="muted text-xs">
                  Turn off temporarily whenever you are taking a break from accepting new bookings.
                </span>
              </div>
            </label>
          </div>
        )}

        {tab === "specialties" && (
          <div className="stack">
            <label className="field">
              <span>Certifications (comma separated)</span>
              <input
                value={form.certifications || ""}
                onChange={set("certifications")}
                placeholder="Pediatric CPR, First Aid, Early Childhood Education"
              />
            </label>

            <div className="two-inputs">
              <label className="field">
                <span>Age groups you care for</span>
                <input
                  value={form.age_groups || ""}
                  onChange={set("age_groups")}
                  placeholder="Infants, Toddlers, Preschool, School-age"
                />
              </label>
              <label className="field">
                <span>Languages spoken</span>
                <input
                  value={form.languages || ""}
                  onChange={set("languages")}
                  placeholder="English, Hindi, Marathi"
                />
              </label>
            </div>

            <label className="field">
              <span>About you & caregiving approach</span>
              <textarea
                rows={5}
                value={form.bio || ""}
                onChange={set("bio")}
                placeholder="Share your background, favorite activities with kids, and safety training..."
              />
            </label>
          </div>
        )}

        {tab === "schedule" && (
          <div className="stack">
            <p className="muted text-sm" style={{ margin: 0 }}>
              Toggle the days you generally accept visits and customize your preferred hours.
            </p>
            <div className="schedule-editor">
              {DAYS.map(([key, label]) => {
                const slots = form.availability_schedule?.[key] || [];
                const active = slots.length > 0;
                return (
                  <div key={key} className={`schedule-row ${active ? "on" : ""}`}>
                    <label className="check-inline">
                      <input type="checkbox" checked={active} onChange={() => toggleDay(key)} />
                      <strong>{label}</strong>
                    </label>
                    {active ? (
                      <input
                        value={slots[0] || ""}
                        onChange={(e) => updateDayWindow(key, e.target.value)}
                        placeholder="17:00-22:00"
                      />
                    ) : (
                      <span className="muted text-sm">Unavailable</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="studio-footer">
          <span className="muted text-xs row-gap">
            <CheckCircle2 size={14} className="text-accent" />
            Changes reflect immediately on your public profile.
          </span>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            <span>{saving ? "Saving..." : "Save changes"}</span>
          </button>
        </div>
      </form>
    </AppShell>
  );
}
