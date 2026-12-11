import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Baby, Edit3, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import AppShell from "../components/AppShell";
import { ConfirmDialog, EmptyState, Modal } from "../components/ui";

const EMPTY_CHILD = { name: "", age_years: 4, allergies: "", special_notes: "" };

export default function FamilyProfiles() {
  const { user } = useAuth();
  const toast = useToast();

  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_CHILD);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api("/children/")
      .then((d) => setChildren(d.results ?? d))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_CHILD);
    setModalOpen(true);
  }

  function openEdit(child) {
    setEditing(child);
    setForm({
      name: child.name,
      age_years: child.age_years,
      allergies: child.allergies || "",
      special_notes: child.special_notes || "",
    });
    setModalOpen(true);
  }

  async function saveChild(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, age_years: Number(form.age_years) };
      if (editing) {
        await api(`/children/${editing.id}/`, { method: "PATCH", body: payload });
        toast.success(`Updated ${form.name}'s care profile.`);
      } else {
        await api("/children/", { method: "POST", body: payload });
        toast.success(`Added ${form.name} to your family profiles.`);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeChild() {
    if (!deleteTarget) return;
    try {
      await api(`/children/${deleteTarget.id}/`, { method: "DELETE" });
      toast.success(`Removed ${deleteTarget.name}.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <AppShell
      title="Family & Children Profiles"
      subtitle="Save allergies, ages, and bedtime routines to auto-fill future bookings."
      actions={
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={15} />
          <span>Add child</span>
        </button>
      }
    >
      <div className="card emergency-banner">
        <div className="row-gap">
          <span className="stat-icon">
            <ShieldAlert size={18} />
          </span>
          <div>
            <strong>Emergency Contact on File</strong>
            <p className="muted text-sm" style={{ margin: 0 }}>
              {user?.emergency_contact_name
                ? `${user.emergency_contact_name} · ${user.emergency_contact_phone || "No phone set"}`
                : "No emergency contact configured yet. Add one in Account Settings for sitter peace of mind."}
            </p>
          </div>
        </div>
        <Link to="/settings" className="btn btn-ghost btn-sm">
          Update contact
        </Link>
      </div>

      {!loading && children.length === 0 ? (
        <EmptyState
          icon={Baby}
          title="No child profiles yet"
          description="Add your children's ages, allergies, and bedtime notes so you can autofill booking requests in one click."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={15} />
              <span>Add your first child</span>
            </button>
          }
        />
      ) : (
        <div className="children-grid">
          {children.map((c) => (
            <article key={c.id} className="card child-card">
              <div className="row-between">
                <div className="row-gap">
                  <div className="child-badge">
                    <Baby size={18} />
                  </div>
                  <div>
                    <h3>{c.name}</h3>
                    <span className="muted text-sm">
                      {c.age_years} year{c.age_years === 1 ? "" : "s"} old
                    </span>
                  </div>
                </div>
                <div className="row-gap">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => openEdit(c)}
                    aria-label={`Edit ${c.name}`}
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => setDeleteTarget(c)}
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="child-details">
                <div className="allergy-row">
                  <AlertCircle size={14} />
                  <span>
                    <strong>Allergies:</strong> {c.allergies || "None reported"}
                  </span>
                </div>
                {c.special_notes && <p className="muted text-sm">{c.special_notes}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add Child Profile"}
        subtitle="Details are only shared in booking notes when you choose to autofill."
      >
        <form onSubmit={saveChild} className="stack">
          <div className="two-inputs">
            <label className="field">
              <span>Child's first name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aarav"
              />
            </label>
            <label className="field">
              <span>Age (years)</span>
              <input
                type="number"
                min="0"
                max="17"
                required
                value={form.age_years}
                onChange={(e) => setForm({ ...form, age_years: e.target.value })}
              />
            </label>
          </div>

          <label className="field">
            <span>Allergies or dietary restrictions</span>
            <input
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              placeholder="e.g. Peanuts, lactose intolerant, or None"
            />
          </label>

          <label className="field">
            <span>Bedtime routine & helpful notes</span>
            <textarea
              rows={3}
              value={form.special_notes}
              onChange={(e) => setForm({ ...form, special_notes: e.target.value })}
              placeholder="Favorite books, nap schedule, comfort items..."
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Add child"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={removeChild}
        title="Remove child profile?"
        message={`Are you sure you want to remove ${deleteTarget?.name} from your family profiles?`}
        confirmLabel="Remove"
      />
    </AppShell>
  );
}
