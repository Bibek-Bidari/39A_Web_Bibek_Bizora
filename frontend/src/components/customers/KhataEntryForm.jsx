import { useState } from "react";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import {
  KHATA_PAYMENT_METHOD_OPTIONS,
  validateKhataEntry,
} from "../../utils/validators";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function KhataEntryForm({ customer, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    entryType: "payment",
    amount: customer?.current_balance > 0 ? String(customer.current_balance) : "",
    paymentMethod: "Cash",
    referenceNo: "",
    entryDate: todayIso(),
    notes: "",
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

    const nextErrors = validateKhataEntry(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        entryType: form.entryType,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        referenceNo: form.referenceNo.trim(),
        entryDate: form.entryDate.trim(),
        notes: form.notes.trim(),
      });
      setForm((prev) => ({
        ...prev,
        amount: "",
        referenceNo: "",
        notes: "",
      }));
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
    >
      <p className="text-sm font-bold text-slate-900">
        Record Khata Transaction for {customer?.name}
      </p>

      <div className="mt-3 space-y-3">
        <Alert>{serverError}</Alert>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            id="khata-entry-type"
            name="entryType"
            label="Entry Type *"
            options={["payment", "credit"]}
            value={form.entryType}
            onChange={handleChange}
          />
          <Input
            id="khata-amount"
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
            id="khata-payment-method"
            name="paymentMethod"
            label="Method *"
            options={KHATA_PAYMENT_METHOD_OPTIONS}
            value={form.paymentMethod}
            onChange={handleChange}
          />
          <Input
            id="khata-entry-date"
            name="entryDate"
            type="date"
            label="Date *"
            value={form.entryDate}
            onChange={handleChange}
            error={errors.entryDate}
          />
          <Input
            id="khata-reference"
            name="referenceNo"
            label="Reference No."
            placeholder="e.g. TXN-109"
            value={form.referenceNo}
            onChange={handleChange}
          />
        </div>

        <Input
          id="khata-notes"
          name="notes"
          label="Notes (Optional)"
          placeholder="Receipt remarks or credit description"
          value={form.notes}
          onChange={handleChange}
        />

        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          <Button type="submit" disabled={submitting} className="text-sm">
            {submitting
              ? "Recording..."
              : form.entryType === "payment"
                ? "Record Payment Collection"
                : "Add Khata Credit"}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="text-sm"
            >
              Close
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
