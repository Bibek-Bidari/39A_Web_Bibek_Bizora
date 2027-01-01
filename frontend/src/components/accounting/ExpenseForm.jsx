import { useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import {
  EXPENSE_CATEGORY_OPTIONS,
  EXPENSE_PAYMENT_METHOD_OPTIONS,
  validateExpense,
} from "../../utils/validators";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function ExpenseForm({
  initial,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    category: initial?.category ?? "Utilities",
    amount: initial?.amount !== undefined ? String(initial.amount) : "",
    paymentMethod: initial?.payment_method ?? "Cash",
    vendorName: initial?.vendor_name ?? "",
    referenceNo: initial?.reference_no ?? "",
    expenseDate: initial?.expense_date ?? todayIso(),
    notes: initial?.notes ?? "",
  });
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

    const nextErrors = validateExpense(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        category: form.category,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        vendorName: form.vendorName.trim(),
        referenceNo: form.referenceNo.trim(),
        expenseDate: form.expenseDate.trim(),
        notes: form.notes.trim(),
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
            id="expense-title"
            name="title"
            label="Expense Title *"
            placeholder="e.g. Monthly Shop Rent"
            value={form.title}
            onChange={handleChange}
            error={errors.title}
          />
          <Select
            id="expense-category"
            name="category"
            label="Category *"
            options={EXPENSE_CATEGORY_OPTIONS}
            value={form.category}
            onChange={handleChange}
            error={errors.category}
          />
          <Input
            id="expense-amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            label="Amount (Rs.) *"
            placeholder="0.00"
            value={form.amount}
            onChange={handleChange}
            error={errors.amount}
          />
          <Select
            id="expense-method"
            name="paymentMethod"
            label="Payment Method *"
            options={EXPENSE_PAYMENT_METHOD_OPTIONS}
            value={form.paymentMethod}
            onChange={handleChange}
            error={errors.paymentMethod}
          />
          <Input
            id="expense-date"
            name="expenseDate"
            type="date"
            label="Expense Date *"
            value={form.expenseDate}
            onChange={handleChange}
            error={errors.expenseDate}
          />
          <Input
            id="expense-vendor"
            name="vendorName"
            label="Payee / Vendor"
            placeholder="e.g. NEA or Landlord"
            value={form.vendorName}
            onChange={handleChange}
          />
          <Input
            id="expense-ref"
            name="referenceNo"
            label="Reference / Voucher No."
            placeholder="e.g. VCH-204"
            value={form.referenceNo}
            onChange={handleChange}
          />
          <Input
            id="expense-notes"
            name="notes"
            label="Notes (Optional)"
            placeholder="Billing period or remarks"
            value={form.notes}
            onChange={handleChange}
          />
        </div>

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
