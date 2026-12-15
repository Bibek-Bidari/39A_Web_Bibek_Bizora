import { useEffect, useState } from "react";
import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import PasswordInput from "../components/ui/PasswordInput";
import {
  createTeamMember,
  getTeamMembers,
  updateTeamMemberRole,
} from "../api/team";
import { TEAM_ROLE_OPTIONS, validateTeamMember } from "../utils/validators";

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "staff",
};

export default function Team() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    getTeamMembers()
      .then((data) => setMembers(data.members))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setNotice("");

    const nextErrors = validateTeamMember(form);
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const data = await createTeamMember({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
      });
      setMembers((prev) => [...prev, data.member]);
      setForm(INITIAL_FORM);
      setShowForm(false);
      setNotice(`Added ${data.member.name} as ${data.member.role}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(member, nextRole) {
    if (member.role === nextRole) return;
    setError("");
    setNotice("");
    setUpdatingId(member.id);
    try {
      const data = await updateTeamMemberRole(member.id, nextRole);
      setMembers((prev) =>
        prev.map((m) => (m.id === data.member.id ? data.member : m)),
      );
      setNotice(`Updated ${member.name}'s role to ${data.member.role}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Owner Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Team &amp; Role Access
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage accountant and staff accounts for your business workspace.
          </p>
        </div>

        <Button
          className="w-full sm:w-auto"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError("");
            setNotice("");
          }}
        >
          {showForm ? "Close form" : "Add team member"}
        </Button>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <Alert type="success">{notice}</Alert>
        <Alert>{error}</Alert>

        {showForm && (
          <Card className="border-brand-200 bg-brand-50/30">
            <h2 className="text-lg font-bold text-slate-900">
              Create Staff or Accountant Account
            </h2>
            <form
              onSubmit={handleAddMember}
              noValidate
              className="mt-4 flex flex-col gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="team-name"
                  name="name"
                  label="Full name"
                  placeholder="e.g. Sita Gurung"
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
                  label="Role"
                  options={TEAM_ROLE_OPTIONS}
                  value={form.role}
                  onChange={handleChange}
                  error={formErrors.role}
                />
              </div>

              <PasswordInput
                id="team-password"
                name="password"
                label="Initial password"
                placeholder="8+ chars with letters and numbers"
                value={form.password}
                onChange={handleChange}
                error={formErrors.password}
              />

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Creating member..." : "Create team member"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
            Owner
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Full access to inventory CRUD, deleting records, business profile,
            and managing team roles.
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Accountant
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Can view, add, and update inventory products. Cannot delete items or
            manage team accounts.
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Staff
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Read-only access to the dashboard and product catalog. Cannot
            create, edit, or delete records.
          </p>
        </Card>
      </div>

      <div className="mt-6">
        {loading ? (
          <p className="text-slate-600">Loading team members...</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => (
              <Card key={member.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {member.name}
                    </h3>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-brand-700">
                      {member.role}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{member.email}</p>
                  <p className="text-xs text-slate-500">
                    {member.phone} · {member.branch_name || "Main Branch"}
                  </p>
                </div>

                {member.role !== "owner" && (
                  <div className="border-t border-slate-100 pt-3">
                    <label
                      htmlFor={`role-${member.id}`}
                      className="block text-xs font-medium text-slate-600"
                    >
                      Change role
                    </label>
                    <select
                      id={`role-${member.id}`}
                      value={member.role}
                      disabled={updatingId === member.id}
                      onChange={(e) => handleRoleChange(member, e.target.value)}
                      className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm capitalize text-slate-900 outline-none focus:border-brand-600"
                    >
                      {TEAM_ROLE_OPTIONS.map((roleOpt) => (
                        <option key={roleOpt} value={roleOpt}>
                          {roleOpt}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
