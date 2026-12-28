import { useEffect, useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import { getSuppliers } from "../../api/supplier";
import {
  PURCHASE_PAYMENT_OPTIONS,
  validatePurchase,
} from "../../utils/validators";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function PurchaseForm({
  initial,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    billNumber: initial?.bill_number ?? "",
    supplierName: initial?.supplier_name ?? "",
    itemCount: initial?.item_count ?? "1",
    totalAmount: initial?.total_amount ?? "",
    paidAmount: initial?.paid_amount ?? "0",
    paymentStatus: initial?.payment_status ?? "Unpaid",
    purchaseDate: initial?.purchase_date ?? todayIso(),
    notes: initial?.notes ?? "",
  });
  const [billFile, setBillFile] = useState(null);
  const [supplierOptions, setSupplierOptions] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;
    getSuppliers({ status: "active" })
      .then((data) => {
        if (!ignore) setSupplierOptions(data.suppliers || []);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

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

    const nextErrors = validatePurchase(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = new FormData();
    payload.append("billNumber", form.billNumber.trim().toUpperCase());
    payload.append("supplierName", form.supplierName.trim());
    payload.append("itemCount", String(form.itemCount));
    payload.append("totalAmount", String(form.totalAmount));
    payload.append("paidAmount", String(form.paidAmount === "" ? 0 : form.paidAmount));
    payload.append("paymentStatus", form.paymentStatus);
    payload.append("purchaseDate", form.purchaseDate);
    if (form.notes.trim()) payload.append("notes", form.notes.trim());
    if (billFile) payload.append("billFile", billFile);

    setSubmitting(true);
    try {
      await onSubmit(payload);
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
            id="purchase-billNumber"
            name="billNumber"
            label="Bill No. *"
            placeholder="e.g. PUR-413"
            value={form.billNumber}
            onChange={handleChange}
            error={errors.billNumber}
          />
          <div className="flex flex-col">
            <Input
              id="purchase-supplier"
              name="supplierName"
              list="active-supplier-list"
              label="Supplier Name *"
              placeholder="e.g. Tech Distributors"
              value={form.supplierName}
              onChange={handleChange}
              error={errors.supplierName}
            />
            <datalist id="active-supplier-list">
              {supplierOptions.map((supplier) => (
                <option key={supplier.id} value={supplier.name} />
              ))}
            </datalist>
          </div>
          <Input
            id="purchase-items"
            name="itemCount"
            type="number"
            min="1"
            label="Total Items *"
            value={form.itemCount}
            onChange={handleChange}
            error={errors.itemCount}
          />
          <Input
            id="purchase-date"
            name="purchaseDate"
            type="date"
            label="Purchase Date *"
            value={form.purchaseDate}
            onChange={handleChange}
          />
          <Input
            id="purchase-total"
            name="totalAmount"
            type="number"
            min="1"
            step="0.01"
            label="Total Amount (Rs.) *"
            placeholder="0.00"
            value={form.totalAmount}
            onChange={handleChange}
            error={errors.totalAmount}
          />
          <Input
            id="purchase-paid"
            name="paidAmount"
            type="number"
            min="0"
            step="0.01"
            label="Paid Amount (Rs.)"
            value={form.paidAmount}
            onChange={handleChange}
            error={errors.paidAmount}
          />
          <Select
            id="purchase-status"
            name="paymentStatus"
            label="Payment Status *"
            options={PURCHASE_PAYMENT_OPTIONS}
            value={form.paymentStatus}
            onChange={handleChange}
          />
          <Input
            id="purchase-notes"
            name="notes"
            label="Notes (Optional)"
            placeholder="VAT bill notes..."
            value={form.notes}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Supplier Bill / VAT Document Upload (Optional)
            </p>
            <p className="text-xs text-slate-500">
              {billFile
                ? `Selected: ${billFile.name}`
                : initial?.bill_name
                  ? `Current file: ${initial.bill_name}`
                  : "Upload JPG, PNG, WebP, or PDF up to 5 MB"}
            </p>
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setBillFile(e.target.files?.[0] || null)}
            className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-700"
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
