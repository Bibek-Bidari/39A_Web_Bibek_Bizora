import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PasswordInput from "../components/ui/PasswordInput";
import {
  forgotPasswordRequest,
  resetPasswordWithCode,
} from "../api/auth";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSendCode(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");
    setNotice("");
    if (!identifier.trim()) {
      setServerError("Enter your registered email or mobile number");
      return;
    }

    setSubmitting(true);
    try {
      const data = await forgotPasswordRequest(identifier.trim());
      setNotice(
        data.resetCode
          ? `Verification code generated: ${data.resetCode} (expires in 15 minutes)`
          : data.message,
      );
      setStep(2);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");

    if (!/^\d{6}$/.test(code.trim())) {
      setServerError("Enter the 6-digit verification code");
      return;
    }
    if (newPassword.length < 8) {
      setServerError("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setServerError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordWithCode({
        identifier: identifier.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword,
      });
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
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
              Real-time Khata &amp; Invoicing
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
            Recover access to your BIZORA account securely using your registered
            email address or 10-digit Nepali mobile number.
          </p>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-5 text-xs font-medium text-slate-500">
          256-bit TLS Encrypted &middot; IRD CBMS Ready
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

          <h2 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
            Reset your password
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {step === 1
              ? "Enter your registered email or mobile number and we'll generate a verification code."
              : "Enter the 6-digit verification code and choose a new password."}
          </p>

          <div className="mt-6 space-y-4">
            <Alert type="success">{notice}</Alert>
            <Alert>{serverError}</Alert>
          </div>

          {step === 1 ? (
            <form onSubmit={handleSendCode} noValidate className="mt-5 space-y-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reset-identifier"
                  className="text-sm font-medium text-slate-700"
                >
                  Email or Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="reset-identifier"
                  type="text"
                  placeholder="e.g. aarav@abcbusiness.com.np or 9801234567"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Sending Code..." : "Send Reset Code →"}
              </Button>
            </form>
          ) : (
            <form
              onSubmit={handleResetPassword}
              noValidate
              className="mt-5 space-y-4"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reset-code"
                  className="text-sm font-medium text-slate-700"
                >
                  6-Digit Verification Code <span className="text-red-500">*</span>
                </label>
                <input
                  id="reset-code"
                  type="text"
                  placeholder="6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <PasswordInput
                id="reset-new-password"
                label="New Password *"
                placeholder="Minimum 8 characters with letters & numbers"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <PasswordInput
                id="reset-confirm-password"
                label="Confirm New Password *"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {submitting ? "Resetting..." : "Update Password"}
                </Button>
              </div>
            </form>
          )}
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          &copy; 2026 BIZORA Technologies Pvt. Ltd. All rights reserved.
        </p>
      </section>
    </div>
  );
}
