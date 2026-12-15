import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../components/auth/AuthCard";
import Alert from "../components/ui/Alert";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import {
  BUSINESS_TYPE_OPTIONS,
  validateRegister,
} from "../utils/validators";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    businessName: "",
    businessType: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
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
    const nextErrors = validateRegister(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        businessName: form.businessName.trim(),
        businessType: form.businessType,
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        acceptedTerms: form.acceptedTerms,
      });
      navigate("/login", { state: { registered: true } });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Register your business"
      subtitle="Set up your Bizora account to manage sales, stock, and finances"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Alert>{serverError}</Alert>

        <Input
          id="name"
          name="name"
          label="Full name"
          placeholder="e.g. Aarav Sharma"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
        />

        <Input
          id="businessName"
          name="businessName"
          label="Business / store name"
          placeholder="e.g. Kathmandu Traders & Mart"
          autoComplete="organization"
          value={form.businessName}
          onChange={handleChange}
          error={errors.businessName}
        />

        <Select
          id="businessType"
          name="businessType"
          label="Business type"
          placeholder="Select your business category"
          options={BUSINESS_TYPE_OPTIONS}
          value={form.businessType}
          onChange={handleChange}
          error={errors.businessType}
        />

        <Input
          id="email"
          name="email"
          type="email"
          label="Email address"
          placeholder="owner@yourbusiness.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />

        <Input
          id="phone"
          name="phone"
          type="tel"
          label="Phone number"
          placeholder="e.g. 9801234567"
          autoComplete="tel"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
        />

        <PasswordInput
          id="password"
          name="password"
          label="Password"
          placeholder="8+ chars with letters and numbers"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <p className="-mt-2.5 text-xs text-slate-500">
          Must be 8–72 characters and include at least one letter and one number.
        </p>

        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              id="acceptedTerms"
              name="acceptedTerms"
              checked={form.acceptedTerms}
              onChange={handleChange}
              aria-invalid={errors.acceptedTerms ? "true" : "false"}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
            />
            <span>
              I agree to the{" "}
              <Link
                to="/terms"
                className="font-semibold text-brand-700 hover:underline"
              >
                Terms and Conditions
              </Link>
              .
            </span>
          </label>
          {errors.acceptedTerms && (
            <p className="text-sm text-red-600">{errors.acceptedTerms}</p>
          )}
        </div>

        <Button type="submit" className="mt-1 w-full" disabled={submitting}>
          {submitting ? "Creating account..." : "Create business account"}
        </Button>
      </form>
    </AuthCard>
  );
}
