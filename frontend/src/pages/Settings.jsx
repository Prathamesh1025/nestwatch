import { useState } from "react";
import { KeyRound, Save, UserCheck } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import AppShell from "../components/AppShell";

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address || "",
    emergency_contact_name: user?.emergency_contact_name || "",
    emergency_contact_phone: user?.emergency_contact_phone || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingPass, setSavingPass] = useState(false);

  async function saveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profile);
      toast.success("Account details updated.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) {
      toast.error("New passwords do not match.");
      return;
    }
    setSavingPass(true);
    try {
      await api("/auth/change-password/", {
        method: "POST",
        body: {
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        },
      });
      setPasswords({ current_password: "", new_password: "", confirm_password: "" });
      toast.success("Password updated successfully.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <AppShell
      title="Account & Security"
      subtitle="Manage your personal contact details, emergency info, and password."
    >
      <div className="settings-grid">
        <form onSubmit={saveProfile} className="card stack">
          <div className="row-gap">
            <UserCheck size={18} className="text-accent" />
            <h3>Personal & Emergency Details</h3>
          </div>

          <div className="two-inputs">
            <label className="field">
              <span>First name</span>
              <input
                required
                value={profile.first_name}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Last name</span>
              <input
                required
                value={profile.last_name}
                onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
              />
            </label>
          </div>

          <div className="two-inputs">
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                required
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Phone</span>
              <input
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </label>
          </div>

          <label className="field">
            <span>Default home / care address</span>
            <input
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              placeholder="Street, apartment, city"
            />
          </label>

          <div className="two-inputs">
            <label className="field">
              <span>Emergency contact name</span>
              <input
                value={profile.emergency_contact_name}
                onChange={(e) => setProfile({ ...profile, emergency_contact_name: e.target.value })}
                placeholder="Spouse or family member"
              />
            </label>
            <label className="field">
              <span>Emergency contact phone</span>
              <input
                value={profile.emergency_contact_phone}
                onChange={(e) => setProfile({ ...profile, emergency_contact_phone: e.target.value })}
                placeholder="+91 98..."
              />
            </label>
          </div>

          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            <Save size={15} />
            <span>{savingProfile ? "Saving..." : "Save profile"}</span>
          </button>
        </form>

        <form onSubmit={changePassword} className="card stack" style={{ alignSelf: "start" }}>
          <div className="row-gap">
            <KeyRound size={18} className="text-accent" />
            <h3>Update Password</h3>
          </div>

          <label className="field">
            <span>Current password</span>
            <input
              type="password"
              required
              value={passwords.current_password}
              onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
            />
          </label>

          <label className="field">
            <span>New password (8+ characters)</span>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.new_password}
              onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Confirm new password</span>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.confirm_password}
              onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
            />
          </label>

          <button type="submit" className="btn btn-ghost" disabled={savingPass}>
            {savingPass ? "Updating..." : "Change password"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
