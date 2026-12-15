import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import { validateLogin } from "../utils/validators";

export default function Login() {
  const { login } = useAuth();
  const location = useLocation();

  const [form, setForm] = useState({
    identifier: "",
    password: "",
    rememberMe: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, type, value, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");
    setInfoMessage("");
    const nextErrors = validateLogin(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({
        identifier: form.identifier.trim(),
        password: form.password,
      });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] bg-white lg:grid-cols-12">
      <aside className="flex flex-col justify-between border-b border-slate-200 bg-linear-to-b from-slate-50 via-brand-50/40 to-slate-50 px-6 py-10 sm:px-10 lg:col-span-5 lg:border-r lg:border-b-0 lg:px-12 lg:py-14">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
              Real-time Khata &amp; Invoicing
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
              Multi-Store Inventory
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Nepali Tax &amp; VAT Ready
            </span>
          </div>

          <h1 className="mt-8 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            One Platform.
            <span className="mt-1 block text-brand-600">Every Business.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
            Manage your sales, inventory, customers and accounts from one place.
            Designed specifically for Nepali merchants, traders, and registered
            enterprises.
          </p>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-5 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <svg
              className="h-3.5 w-3.5 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Secured
          </span>
        </div>
      </aside>

      <section className="flex flex-col justify-between px-6 py-10 sm:px-10 lg:col-span-7 lg:px-16 lg:py-14">
        <div className="mx-auto my-auto w-full max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome back
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Sign in to continue to your business ledger and operations
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 flex flex-col gap-4"
          >
            {location.state?.registered && (
              <Alert type="success">
                Business account created successfully. You can log in now.
              </Alert>
            )}
            {infoMessage && <Alert type="success">{infoMessage}</Alert>}
            <Alert>{serverError}</Alert>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="identifier"
                className="text-sm font-medium text-slate-700"
              >
                Email or Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  placeholder="Enter email or mobile number (e.g. 9801234567)"
                  autoComplete="username"
                  value={form.identifier}
                  onChange={handleChange}
                  aria-invalid={errors.identifier ? "true" : "false"}
                  className={`min-h-11 w-full rounded-lg border bg-white pr-3 pl-9 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 sm:text-base ${
                    errors.identifier ? "border-red-500" : "border-slate-300"
                  }`}
                />
              </div>
              <p className="text-xs text-slate-500">
                Works with registered 10-digit Nepali mobile numbers (+977).
              </p>
              {errors.identifier && (
                <p className="text-sm text-red-600">{errors.identifier}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="password"
                className="text-sm font-medium text-slate-700"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="7.5" cy="15.5" r="5.5" />
                    <path d="m21 2-9.6 9.6" />
                    <path d="m15.5 7.5 3 3L22 7l-3-3" />
                  </svg>
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={errors.password ? "true" : "false"}
                  className={`min-h-11 w-full rounded-lg border bg-white pr-11 pl-9 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 sm:text-base ${
                    errors.password ? "border-red-500" : "border-slate-300"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-600">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={form.rememberMe}
                  onChange={handleChange}
                  className="h-4 w-4 rounded accent-brand-600"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setInfoMessage(
                    "Contact your business owner or Bizora support (+977-1-4261890) to reset your password.",
                  )
                }
                className="font-medium text-brand-600 hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <Button type="submit" className="mt-1 w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Login →"}
            </Button>

            <div className="relative my-2 flex items-center justify-center">
              <span className="h-px w-full bg-slate-200" />
              <span className="bg-white px-3 text-xs font-medium text-slate-400">
                OR
              </span>
              <span className="h-px w-full bg-slate-200" />
            </div>

            <p className="text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-brand-600 hover:underline"
              >
                Create Business Account
              </Link>
            </p>

            <p className="mt-2 border-t border-slate-100 pt-4 text-center text-xs font-medium text-emerald-700">
              Approved billing compliance under IRD Section 51 (VAT Act 2052)
            </p>
          </form>
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          &copy; 2026 BIZORA Technologies Pvt. Ltd. All rights reserved.
          Registered under Office of the Company Registrar, Nepal.
        </p>
      </section>
    </div>
  );
}
