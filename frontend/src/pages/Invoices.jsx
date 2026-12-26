import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useDebounce } from "../hooks/useDebounce";
import { useAuth } from "../hooks/useAuth";
import {
  INVOICE_PAYMENT_OPTIONS,
  INVOICE_STATUS_OPTIONS,
} from "../utils/validators";
import {
  deleteInvoice,
  getInvoices,
  updateInvoicePayment,
} from "../api/invoice";

const PAYMENT_STYLES = {
  Paid: "bg-emerald-50 text-emerald-700",
  Partial: "bg-amber-50 text-amber-700",
  Unpaid: "bg-red-50 text-red-700",
};

const STATUS_STYLES = {
  Completed: "bg-brand-50 text-brand-700",
  Held: "bg-slate-100 text-slate-700",
  Cancelled: "bg-red-50 text-red-700",
};

export default function Invoices() {
  const { user, isOwner } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [status, setStatus] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const debouncedSearch = useDebounce(search);

  const loadInvoices = useCallback(async () => {
    const data = await getInvoices({
      search: debouncedSearch.trim(),
      paymentStatus,
      status,
    });
    setInvoices(data.invoices || []);
    setError("");
  }, [debouncedSearch, paymentStatus, status]);

  useEffect(() => {
    let ignore = false;
    getInvoices({ search: debouncedSearch.trim(), paymentStatus, status })
      .then((data) => {
        if (ignore) return;
        setInvoices(data.invoices || []);
        setError("");
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, paymentStatus, status]);

  async function handleMarkPaid(invoice) {
    setError("");
    setNotice("");
    setBusyId(invoice.id);
    try {
      await updateInvoicePayment(invoice.id, {
        paymentStatus: "Paid",
        amountPaid: invoice.grand_total,
        status: "Completed",
      });
      await loadInvoices();
      setNotice(`Marked ${invoice.invoice_number} as Paid.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(invoice) {
    setError("");
    setNotice("");
    setBusyId(invoice.id);
    try {
      await deleteInvoice(invoice.id);
      await loadInvoices();
      setConfirmDeleteId(null);
      setNotice(`Deleted ${invoice.invoice_number}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Invoices
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage sales invoices, payments, and returns.
          </p>
        </div>

        <Button as={Link} to="/sales" className="w-full sm:w-auto text-sm">
          + New Sale
        </Button>
      </div>

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            placeholder="Search invoice or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600 sm:max-w-md"
          />

          <div className="flex flex-wrap gap-2">
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="">All payments</option>
              {INVOICE_PAYMENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="">All invoices</option>
              {INVOICE_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading invoices...</p>
        ) : invoices.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No invoices found. Click &quot;+ New Sale&quot; to record a sale.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Invoice No.</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => {
                  const canDeleteRow =
                    isOwner ||
                    (inv.created_by === user?.id && inv.status === "Held");
                  const canMarkPaid =
                    inv.payment_status !== "Paid" &&
                    (isOwner ||
                      user?.role === "accountant" ||
                      inv.created_by === user?.id);

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-mono text-xs font-bold text-slate-900">
                        {inv.invoice_number}
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-900">
                        {inv.customer_name}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {inv.total_items}
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900">
                        Rs. {Number(inv.grand_total).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            PAYMENT_STYLES[inv.payment_status] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {inv.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_STYLES[inv.status] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {new Date(inv.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {confirmDeleteId === inv.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={() => handleDelete(inv)}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/invoices/${inv.id}`}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              View
                            </Link>
                            {canMarkPaid && (
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={() => handleMarkPaid(inv)}
                                className="rounded-md border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                              >
                                Mark Paid
                              </button>
                            )}
                            {canDeleteRow && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(inv.id)}
                                className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
