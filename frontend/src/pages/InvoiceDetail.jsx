import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useAuth } from "../hooks/useAuth";
import {
  getInvoiceById,
  reprintInvoice,
  requestInvoiceModification,
  updateInvoicePayment,
} from "../api/invoice";

export default function InvoiceDetail() {
  const { id } = useParams();
  const { user, isOwner } = useAuth();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [printMode, setPrintMode] = useState("a4");
  const [showModForm, setShowModForm] = useState(false);
  const [modNote, setModNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getInvoiceById(id)
      .then((data) => setInvoice(data.invoice))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleReprint() {
    setError("");
    setBusy(true);
    try {
      const data = await reprintInvoice(id);
      setInvoice(data.invoice);
      window.print();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkPaid() {
    if (!invoice) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const data = await updateInvoicePayment(invoice.id, {
        paymentStatus: "Paid",
        amountPaid: invoice.grand_total,
        status: "Completed",
      });
      setInvoice(data.invoice);
      setNotice("Payment recorded and invoice marked Paid.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestMod(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (modNote.trim().length < 3) {
      setError("Please describe the correction needed");
      return;
    }

    setBusy(true);
    try {
      const data = await requestInvoiceModification(invoice.id, modNote.trim());
      setInvoice(data.invoice);
      setShowModForm(false);
      setModNote("");
      setNotice("Modification request submitted for review.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-600">Loading invoice...</p>;
  }

  if (!invoice) {
    return (
      <div className="space-y-4">
        <Alert>{error || "Invoice not found"}</Alert>
        <Button as={Link} to="/invoices" variant="outline">
          &larr; Back to Invoices
        </Button>
      </div>
    );
  }

  const canMarkPaid =
    invoice.payment_status !== "Paid" &&
    (isOwner || user?.role === "accountant" || invoice.created_by === user?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Button as={Link} to="/invoices" variant="outline" className="min-h-9 px-3 text-xs">
            &larr; Back to Invoices
          </Button>
          <span className="font-mono text-lg font-bold text-slate-900">
            {invoice.invoice_number}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              invoice.payment_status === "Paid"
                ? "bg-emerald-50 text-emerald-700"
                : invoice.payment_status === "Partial"
                  ? "bg-amber-50 text-amber-700"
                  : "bg-red-50 text-red-700"
            }`}
          >
            {invoice.payment_status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPrintMode("a4")}
              className={`rounded-md px-3 py-1 ${
                printMode === "a4"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600"
              }`}
            >
              A4 Invoice
            </button>
            <button
              type="button"
              onClick={() => setPrintMode("thermal")}
              className={`rounded-md px-3 py-1 ${
                printMode === "thermal"
                  ? "bg-brand-600 text-white"
                  : "text-slate-600"
              }`}
            >
              Thermal 80mm
            </button>
          </div>
          <Button
            variant="outline"
            disabled={busy}
            onClick={handleReprint}
            className="min-h-9 px-3 text-xs"
          >
            Reprint Invoice
          </Button>
          <Button
            onClick={() => window.print()}
            className="min-h-9 px-4 text-xs"
          >
            Print Invoice
          </Button>
        </div>
      </div>

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      <div className="grid gap-6 lg:grid-cols-12">
        <div
          className={
            printMode === "thermal" ? "lg:col-span-6" : "lg:col-span-8"
          }
        >
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-lg font-extrabold text-white">
                  B
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                    {invoice.tax_mode === "vat"
                      ? "TAX INVOICE · IRD CBMS VERIFIED"
                      : "RETAIL SALES INVOICE"}
                  </p>
                  <h1 className="mt-0.5 text-xl font-extrabold text-slate-900">
                    {invoice.business_name} — {invoice.branch_name || "Main"}
                  </h1>
                  <p className="text-xs text-slate-500">
                    {[invoice.municipality, invoice.district]
                      .filter(Boolean)
                      .join(", ") || "Nepal"}{" "}
                    {invoice.vat_number ? `· PAN: ${invoice.vat_number}` : ""}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="font-mono text-xl font-extrabold text-slate-900">
                  {invoice.invoice_number}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(invoice.created_at).toLocaleDateString()}
                </p>
                <span className="mt-1 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {invoice.reprint_count === 0
                    ? "Original Copy"
                    : `Copy #${invoice.reprint_count}`}
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Customer Details
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {invoice.customer_name}
                </p>
                <p className="text-xs text-slate-600">
                  {[invoice.customer_address, invoice.customer_phone]
                    .filter(Boolean)
                    .join(" · ") || "Walk-in Counter Sale"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Payment Details
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {invoice.payment_mode} &middot; {invoice.payment_status}
                </p>
                <p className="text-xs text-slate-600">
                  Paid: Rs. {Number(invoice.amount_paid).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Product Details</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {item.product_name}
                        </p>
                        {item.sku && (
                          <p className="font-mono text-xs text-slate-500">
                            {item.sku}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {item.qty}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        Rs. {Number(item.unit_price).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        Rs. {Number(item.line_total).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 sm:items-end">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <p className="font-bold uppercase tracking-wider text-brand-700">
                  Immutable Transaction Attribution
                </p>
                <dl className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Created By:</dt>
                    <dd className="font-semibold text-slate-900">
                      {invoice.created_by_name || "Workspace User"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Creator Role:</dt>
                    <dd className="font-semibold capitalize text-slate-900">
                      {invoice.created_by_role || "staff"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Verified By:</dt>
                    <dd className="font-semibold text-emerald-700">
                      {invoice.verified_by_name || "Pending review"}
                    </dd>
                  </div>
                </dl>
              </div>

              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd className="font-medium text-slate-900">
                    Rs. {Number(invoice.gross_total).toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Discount</dt>
                  <dd className="font-medium text-slate-900">
                    Rs. {Number(invoice.discount).toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">13% Nepal IRD VAT</dt>
                  <dd className="font-medium text-slate-900">
                    Rs. {Number(invoice.vat_amount).toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                  <dt>Grand Total</dt>
                  <dd>Rs. {Number(invoice.grand_total).toFixed(2)}</dd>
                </div>
              </dl>
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <h2 className="text-base font-bold text-slate-900">
              Attribution &amp; IRD CBMS
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Created By</dt>
                <dd className="font-semibold text-slate-900">
                  {invoice.created_by_name || "Workspace"}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Creator&apos;s Role</dt>
                <dd className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold capitalize text-amber-800">
                  {invoice.created_by_role || "staff"}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Reprint Count</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {invoice.reprint_count}{" "}
                  {invoice.reprint_count === 0 ? "(Original)" : ""}
                </dd>
              </div>
            </dl>
            {canMarkPaid && (
              <Button
                onClick={handleMarkPaid}
                disabled={busy}
                className="mt-4 w-full text-sm"
              >
                Mark as Paid
              </Button>
            )}
          </Card>

          <Card>
            <h2 className="text-base font-bold text-slate-900">
              Need a Correction?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Submitted invoices cannot be edited directly. Submit a formal
              modification request for Accountant or Admin approval.
            </p>

            {invoice.modification_status === "requested" && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <p className="font-bold">Modification Requested</p>
                <p className="mt-1">{invoice.modification_note}</p>
              </div>
            )}

            {showModForm ? (
              <form onSubmit={handleRequestMod} className="mt-3 space-y-2.5">
                <textarea
                  rows={3}
                  placeholder="Describe what needs correction..."
                  value={modNote}
                  onChange={(e) => setModNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-600"
                />
                <div className="flex gap-2">
                  <Button type="submit" disabled={busy} className="flex-1 text-xs">
                    Submit Request
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowModForm(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowModForm(true)}
                className="mt-4 w-full text-xs"
              >
                Request Modification
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
