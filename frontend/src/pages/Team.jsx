import { useEffect, useMemo, useState } from "react";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import PasswordInput from "../components/ui/PasswordInput";
import { uploadUrl } from "../utils/urls";
import {
  createTeamMember,
  deleteTeamMember,
  getTeamMembers,
  updateTeamMember,
  updateTeamMemberStatus,
} from "../api/team";
import {
  TEAM_ROLE_OPTIONS,
  validateTeamMember,
  validateTeamMemberUpdate,
} from "../utils/validators";

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "staff",
};

const ROLE_SCOPE = {
  owner: "Full System, Users, Inventory, Audit",
  accountant: "Ledgers, Purchases, Product Create & Edit",
  staff: "POS Lookup, Read-only Inventory",
};

const ROLE_BADGE_STYLES = {
  owner: "bg-brand-50 text-brand-700",
  accountant: "bg-emerald-50 text-emerald-700",
  staff: "bg-amber-50 text-amber-700",
};

export default function Team() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  useEffect(() => {
    getTeamMembers()
      .then((data) => setMembers(data.members))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const owners = members.filter((m) => m.role === "owner").length;
    const accountants = members.filter((m) => m.role === "accountant").length;
    const staff = members.filter((m) => m.role === "staff").length;
    return { total: members.length, owners, accountants, staff };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return members.filter((member) => {
      if (roleFilter !== "all" && member.role !== roleFilter) return false;
      if (!query) return true;
      return (
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query)
      );
    });
  }, [members, roleFilter, search]);

  function resetAvatarPicker() {
    if (avatarPreview && avatarPreview.startsWith("blob:")) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(null);
    setAvatarPreview("");
  }

  function openCreateForm(defaultRole = "staff") {
    resetAvatarPicker();
    setEditingMember(null);
    setForm({ ...INITIAL_FORM, role: defaultRole });
    setFormErrors({});
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEditForm(member) {
    resetAvatarPicker();
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone,
      password: "",
      role: member.role,
    });
    if (member.avatar_path) {
      setAvatarPreview(uploadUrl(member.avatar_path));
    }
    setFormErrors({});
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function handleAvatarChange(e) {
    const chosen = e.target.files?.[0];
    if (avatarPreview && avatarPreview.startsWith("blob:")) {
      URL.revokeObjectURL(avatarPreview);
    }
    if (!chosen) {
      setAvatarFile(null);
      setAvatarPreview("");
      return;
    }
    setAvatarFile(chosen);
    setAvatarPreview(URL.createObjectURL(chosen));
    if (formErrors.avatar) {
      setFormErrors((prev) => ({ ...prev, avatar: "" }));
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleSubmitForm(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setNotice("");

    const nextErrors = editingMember
      ? validateTeamMemberUpdate(form)
      : validateTeamMember(form);

    if (!editingMember && !avatarFile) {
      nextErrors.avatar =
        "Profile picture is mandatory for user accounts (accountant and staff)";
    } else if (editingMember && !avatarFile && !editingMember.avatar_path) {
      nextErrors.avatar = "Please upload a profile picture for this user";
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = new FormData();
    payload.append("name", form.name.trim());
    payload.append("phone", form.phone.trim());
    payload.append("role", form.role);
    if (!editingMember) {
      payload.append("email", form.email.trim());
      payload.append("password", form.password);
    }
    if (avatarFile) {
      payload.append("avatar", avatarFile);
    }

    setSubmitting(true);
    try {
      if (editingMember) {
        const data = await updateTeamMember(editingMember.id, payload);
        setMembers((prev) =>
          prev.map((m) => (m.id === data.member.id ? data.member : m)),
        );
        setNotice(`Updated ${data.member.name} (${data.member.role}).`);
      } else {
        const data = await createTeamMember(payload);
        setMembers((prev) => [...prev, data.member]);
        setNotice(`Added ${data.member.name} as ${data.member.role}.`);
      }
      setShowForm(false);
      setEditingMember(null);
      setForm(INITIAL_FORM);
      resetAvatarPicker();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(member) {
    setError("");
    setNotice("");
    setBusyId(member.id);
    try {
      const nextActive = member.is_active === false;
      const data = await updateTeamMemberStatus(member.id, nextActive);
      setMembers((prev) =>
        prev.map((m) => (m.id === data.member.id ? data.member : m)),
      );
      setNotice(
        `${data.member.name} is now ${data.member.is_active ? "Active" : "Inactive"}.`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(member) {
    setError("");
    setNotice("");
    setBusyId(member.id);
    try {
      await deleteTeamMember(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setConfirmDeleteId(null);
      setNotice(`Removed ${member.name} from workspace.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            User &amp; Role Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Owner-only access: create accountants and sales staff, assign roles,
            and activate, deactivate, or delete accounts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => openCreateForm("accountant")}
            className="text-sm"
          >
            + Add Accountant
          </Button>
          <Button
            variant="outline"
            onClick={() => openCreateForm("staff")}
            className="text-sm"
          >
            + Add Sales Staff
          </Button>
          <Button onClick={() => openCreateForm("staff")} className="text-sm">
            + Add User
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            All Users
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {counts.total}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Owners / Admins
          </p>
          <p className="mt-2 text-2xl font-bold text-brand-700">
            {counts.owners}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Accountants
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {counts.accountants}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Sales &amp; Stock Staff
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {counts.staff}
          </p>
        </Card>
      </div>

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      {showForm && (
        <Card className="border-brand-200 bg-brand-50/30">
          <h2 className="text-lg font-bold text-slate-900">
            {editingMember
              ? `Edit User: ${editingMember.name}`
              : "Create Team Member Account"}
          </h2>
          <form
            onSubmit={handleSubmitForm}
            noValidate
            className="mt-4 flex flex-col gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="team-name"
                name="name"
                label="Full name"
                placeholder="e.g. Priya Adhikari"
                value={form.name}
                onChange={handleChange}
                error={formErrors.name}
              />
              <Input
                id="team-email"
                name="email"
                type="email"
                label="Email address"
                placeholder="staff@yourbusiness.com"
                value={form.email}
                onChange={handleChange}
                disabled={Boolean(editingMember)}
                error={formErrors.email}
              />
              <Input
                id="team-phone"
                name="phone"
                type="tel"
                label="Phone number"
                placeholder="e.g. 9801234567"
                value={form.phone}
                onChange={handleChange}
                error={formErrors.phone}
              />
              <Select
                id="team-role"
                name="role"
                label="Assigned Role"
                options={TEAM_ROLE_OPTIONS}
                value={form.role}
                onChange={handleChange}
                error={formErrors.role}
              />
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="User avatar preview"
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-brand-600"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                    {(form.name || "U")[0]?.toUpperCase()}
                  </span>
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    User Profile Picture <span className="text-red-500">*</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Mandatory for accountant and staff accounts (JPG, PNG, WebP up to 2 MB).
                  </p>
                  {formErrors.avatar && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {formErrors.avatar}
                    </p>
                  )}
                </div>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-700"
              />
            </div>

            {!editingMember && (
              <PasswordInput
                id="team-password"
                name="password"
                label="Initial password"
                placeholder="8+ chars with letters and numbers"
                value={form.password}
                onChange={handleChange}
                error={formErrors.password}
              />
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? "Saving..."
                  : editingMember
                    ? "Save changes"
                    : "Create team member"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingMember(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "all", label: `All Users (${counts.total})` },
              { key: "owner", label: `Owners (${counts.owners})` },
              {
                key: "accountant",
                label: `Accountants (${counts.accountants})`,
              },
              { key: "staff", label: `Sales & Stock Staff (${counts.staff})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  roleFilter === tab.key
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            placeholder="Search staff by name, role, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600 sm:max-w-xs"
          />
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading team members...</p>
        ) : filteredMembers.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No matching team accounts found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Assigned Role</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Permissions Scope</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => {
                  const isActive = member.is_active !== false;
                  const isOwnerRow = member.role === "owner";
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar user={member} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {member.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {member.email} &middot; {member.phone}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            ROLE_BADGE_STYLES[member.role] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {member.role}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-700">
                        {member.branch_name || "Main Branch"}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">
                        {ROLE_SCOPE[member.role] || "Workspace Access"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isOwnerRow ? (
                          <span className="text-xs font-medium text-slate-400">
                            Primary Owner
                          </span>
                        ) : confirmDeleteId === member.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === member.id}
                              onClick={() => handleDelete(member)}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditForm(member)}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busyId === member.id}
                              onClick={() => handleToggleStatus(member)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                                isActive
                                  ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                            >
                              {isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(member.id)}
                              className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
