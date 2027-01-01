import { useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { forgotPassword } from "../api/auth";
import { useToast } from "../hooks/useToast";
import { validateForgot } from "../utils/validators";

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");

    const nextErrors = validateForgot({ email });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const data = await forgotPassword(email.trim());
      toast(data.message || "Reset link sent if account exists.");
      setSent(true);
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
            Enter your registered email address and we will send you a password
            reset link.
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

          {sent ? (
            <div className="mt-4 space-y-4">
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Check your email
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                If an account matches{" "}
                <span className="font-semibold text-slate-900">{email.trim()}</span>,
                we sent a password reset link that stays active for 30 minutes.
              </p>
              <p className="text-sm text-slate-600">
                Didn&apos;t receive an email? Check your spam folder or try
                another address.
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSent(false)}
                >
                  Try another email
                </Button>
                <Button as={Link} to="/login">
                  Return to Login
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
                Forgot your password?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Enter your email and we will send you a reset link.
              </p>

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-6 flex flex-col gap-4"
              >
                <Alert>{serverError}</Alert>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  label="Email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors({});
                  }}
                  error={errors.email}
                />
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Sending..." : "Send reset link"}
                </Button>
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
