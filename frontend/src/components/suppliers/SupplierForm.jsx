import { useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import { validateSupplier } from "../../utils/validators";

export default function SupplierForm({
  initial,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    contactPerson: initial?.contact_person ?? "",
    phone: initial?.phone ?? "",
    email: initial?.email ?? "",
    address: initial?.address ?? "",
    vatPanNumber: initial?.vat_pan_number ?? "",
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

    const nextErrors = validateSupplier(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        vatPanNumber: form.vatPanNumber.trim(),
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
            id="supplier-name"
            name="name"
            label="Supplier Name *"
            placeholder="e.g. Himalayan Traders Pvt. Ltd."
            value={form.name}
            onChange={handleChange}
            error={errors.name}
          />
          <Input
            id="supplier-contact"
            name="contactPerson"
            label="Contact Person"
            placeholder="e.g. Ramesh Adhikari"
            value={form.contactPerson}
            onChange={handleChange}
          />
          <Input
            id="supplier-phone"
            name="phone"
            label="Phone Number *"
            placeholder="e.g. 9801122334"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
          />
          <Input
            id="supplier-email"
            name="email"
            type="email"
            label="Email"
            placeholder="vendor@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />
          <Input
            id="supplier-vat"
            name="vatPanNumber"
            label="PAN / VAT Number"
            placeholder="9-digit PAN/VAT"
            value={form.vatPanNumber}
            onChange={handleChange}
            error={errors.vatPanNumber}
          />
          <Input
            id="supplier-balance"
            name="openingBalance"
            type="number"
            min="0"
            step="0.01"
            label="Opening Payable (Rs.)"
            value={form.openingBalance}
            onChange={handleChange}
            error={errors.openingBalance}
          />
          <Input
            id="supplier-address"
            name="address"
            label="Address"
            placeholder="e.g. New Road, Kathmandu"
            value={form.address}
            onChange={handleChange}
          />
          <Input
            id="supplier-notes"
            name="notes"
            label="Notes (Optional)"
            placeholder="Payment terms or delivery notes"
            value={form.notes}
            onChange={handleChange}
          />
        </div>

        <label className="inline-flex w-fit items-center gap-2.5 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            name="isActive"
            checked={form.isActive}
            onChange={handleChange}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Active supplier account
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
