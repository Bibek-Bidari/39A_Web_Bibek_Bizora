import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PasswordInput from "../components/ui/PasswordInput";
import { resetPassword } from "../api/auth";
import { useToast } from "../hooks/useToast";
import { validateReset } from "../utils/validators";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");

    const nextErrors = validateReset(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await resetPassword(token, form.password, form.confirmPassword);
      toast("Password updated. Please log in.");
      navigate("/login", { state: { passwordReset: true } });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] bg-white lg:grid-cols-12">
      <aside className="flex flex-col justify-between border-b border-slate-200 bg-linear-to-b from-slate-50 via-brand-50/40 to-slate-50 px-6 py-10 sm:px-10 lg:col-span-5 lg:border-r lg:border-b-0 lg:px-12 lg:py-14">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Account Recovery
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            One Platform.
            <span className="mt-1 block text-brand-600">Every Business.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
            Set a strong new password to protect your Bizora business workspace.
          </p>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500">
          Bizora &middot; Kathmandu, Nepal
        </div>
      </aside>

      <section className="flex flex-col justify-between px-6 py-10 sm:px-10 lg:col-span-7 lg:px-16 lg:py-14">
        <div className="mx-auto my-auto w-full max-w-md">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-600"
          >
            &larr; Back to Login
          </Link>

          {!token ? (
            <div className="mt-4 space-y-4">
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Link not complete
              </h2>
              <p className="text-sm text-slate-600">
                This page requires the reset link sent to your email address.
              </p>
              <Button as={Link} to="/forgot-password">
                Ask for a new link
              </Button>
            </div>
          ) : (
            <>
              <h2 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
                Choose a new password
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Use at least 8 characters including letters and numbers.
              </p>

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-6 flex flex-col gap-4"
              >
                <Alert>{serverError}</Alert>
                <PasswordInput
                  id="password"
                  name="password"
                  label="New password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  error={errors.password}
                />
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  label="Confirm new password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                />
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Saving..." : "Update password"}
                </Button>
                <p className="text-center text-sm text-slate-600">
                  Link expired?{" "}
                  <Link
                    to="/forgot-password"
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Request a new link
                  </Link>
                </p>
              </form>
            </>
          )}
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          &copy; 2026 BIZORA Technologies Pvt. Ltd. All rights reserved.
        </p>
      </section>
    </div>
  );
}
