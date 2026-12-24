import { useState } from "react";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import Input from "../components/ui/Input";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import AvatarUploader from "../components/profile/AvatarUploader";
import { useAuth } from "../hooks/useAuth";
import { changeMyPassword, updateMyProfile } from "../api/profile";
import {
  validatePasswordChange,
  validateProfileUpdate,
} from "../utils/validators";

export default function Profile() {
  const { user, isOwner, updateUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    designation: user?.designation || "",
    alternatePhone: user?.alternate_phone || "",
  });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwErrors, setPwErrors] = useState({});
  const [pwNotice, setPwNotice] = useState("");
  const [pwError, setPwError] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  async function handleSaveDetails(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    const nextErrors = validateProfileUpdate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const data = await updateMyProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        designation: form.designation.trim(),
        alternatePhone: form.alternatePhone.trim(),
      });
      updateUser(data.user);
      setNotice("Profile details updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePassword(e) {
    e.preventDefault();
    setPwNotice("");
    setPwError("");
    const nextErrors = validatePasswordChange(pwForm);
    setPwErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingPw(true);
    try {
      await changeMyPassword(pwForm);
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwNotice("Password updated successfully.");
    } catch (err) {
      setPwError(err.message);
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Settings &amp; Profile
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
          Your Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isOwner
            ? "Owner (Admin) account: profile picture is optional."
            : `${user?.role} user account: profile picture is mandatory.`}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="text-lg font-bold text-slate-900">Profile Picture</h2>
          <p className="mt-1 text-xs text-slate-500">
            JPG, PNG or WebP, up to 2 MB.
          </p>
          <div className="mt-4">
            <AvatarUploader />
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Account Details</h2>
          <form
            onSubmit={handleSaveDetails}
            noValidate
            className="mt-4 space-y-4"
          >
            <Alert type="success">{notice}</Alert>
            <Alert>{error}</Alert>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="profile-name"
                label="Full Name *"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                error={errors.name}
              />
              <Input
                id="profile-email"
                label="Email Address"
                value={user?.email || ""}
                disabled
              />
              <Input
                id="profile-phone"
                label="Mobile / Phone *"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                error={errors.phone}
              />
              <Input
                id="profile-designation"
                label="Designation"
                value={form.designation}
                onChange={(e) =>
                  setForm((p) => ({ ...p, designation: e.target.value }))
                }
              />
              <Input
                id="profile-alt-phone"
                label="Alternate Phone (Optional)"
                value={form.alternatePhone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, alternatePhone: e.target.value }))
                }
              />
              <Input
                id="profile-role"
                label="Role"
                value={user?.role || ""}
                disabled
                className="capitalize"
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save details"}
            </Button>
          </form>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
        <form
          onSubmit={handleSavePassword}
          noValidate
          className="mt-4 space-y-4"
        >
          <Alert type="success">{pwNotice}</Alert>
          <Alert>{pwError}</Alert>
          <div className="grid gap-4 sm:grid-cols-3">
            <PasswordInput
              id="pw-current"
              label="Current Password *"
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
              }
              error={pwErrors.currentPassword}
            />
            <PasswordInput
              id="pw-new"
              label="New Password *"
              value={pwForm.newPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, newPassword: e.target.value }))
              }
              error={pwErrors.newPassword}
            />
            <PasswordInput
              id="pw-confirm"
              label="Confirm Password *"
              value={pwForm.confirmPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              error={pwErrors.confirmPassword}
            />
          </div>
          <Button type="submit" variant="outline" disabled={savingPw}>
            {savingPw ? "Updating..." : "Update password"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
