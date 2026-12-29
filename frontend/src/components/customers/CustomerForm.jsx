import { useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import { validateCustomer } from "../../utils/validators";

export default function CustomerForm({
  initial,
  defaultKhataLimit = 50000,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    phone: initial?.phone ?? "",
    email: initial?.email ?? "",
    address: initial?.address ?? "",
    creditLimit:
      initial?.credit_limit !== undefined
        ? String(initial.credit_limit)
        : String(defaultKhataLimit),
    openingBalance:
      initial?.opening_balance !== undefined
        ? String(initial.opening_balance)
        : "0",
    notes: initial?.notes ?? "",
    isActive: initial?.is_active ?? true,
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

    const nextErrors = validateCustomer(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        creditLimit:
          form.creditLimit === "" ? defaultKhataLimit : Number(form.creditLimit),
        openingBalance:
          form.openingBalance === "" ? 0 : Number(form.openingBalance),
        notes: form.notes.trim(),
        isActive: form.isActive,
      });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-brand-200 bg-brand-50/30">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-4 flex flex-col gap-4"
      >
        <Alert>{serverError}</Alert>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            id="customer-name"
            name="name"
            label="Customer Name *"
            placeholder="e.g. Sita Kirana Store"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
          />
          <Input
            id="customer-phone"
            name="phone"
            label="Phone Number *"
            placeholder="e.g. 9801122334"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
          />
          <Input
            id="customer-email"
            name="email"
            type="email"
            label="Email (Optional)"
            placeholder="customer@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />
          <Input
            id="customer-address"
            name="address"
            label="Address"
            placeholder="e.g. Patan Dhoka, Lalitpur"
            value={form.address}
            onChange={handleChange}
          />
          <Input
            id="customer-credit-limit"
            name="creditLimit"
            type="number"
            min="0"
            step="0.01"
            label="Credit Limit (Rs.) *"
            value={form.creditLimit}
            onChange={handleChange}
            error={errors.creditLimit}
          />
          <Input
            id="customer-opening-balance"
            name="openingBalance"
            type="number"
            min="0"
            step="0.01"
            label="Opening Receivable (Rs.)"
            value={form.openingBalance}
            onChange={handleChange}
            error={errors.openingBalance}
          />
          <div className="sm:col-span-2">
            <Input
              id="customer-notes"
              name="notes"
              label="Notes (Optional)"
              placeholder="Billing cycle, guarantor, or payment notes"
              value={form.notes}
              onChange={handleChange}
            />
          </div>
        </div>

        <label className="inline-flex w-fit items-center gap-2.5 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            name="isActive"
            checked={form.isActive}
            onChange={handleChange}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Active khata account
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : submitLabel}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
