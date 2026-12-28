import { useCallback, useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PurchaseForm from "../components/purchases/PurchaseForm";
import { useDebounce } from "../hooks/useDebounce";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { PURCHASE_PAYMENT_OPTIONS } from "../utils/validators";
import {
  createPurchase,
  deletePurchase,
  getPurchases,
  purchaseBillUrl,
  removePurchaseBill,
  updatePurchase,
} from "../api/purchase";

export default function Purchases() {
  const { user, isOwner } = useAuth();
  const toast = useToast();
  const [purchases, setPurchases] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const debouncedSearch = useDebounce(search);

  const loadPurchases = useCallback(async () => {
    const data = await getPurchases({
      search: debouncedSearch.trim(),
      paymentStatus,
    });
    setPurchases(data.purchases || []);
    setSummary(data.summary);
    setError("");
  }, [debouncedSearch, paymentStatus]);

  useEffect(() => {
    let ignore = false;
    getPurchases({ search: debouncedSearch.trim(), paymentStatus })
      .then((data) => {
        if (ignore) return;
        setPurchases(data.purchases || []);
        setSummary(data.summary);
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
  }, [debouncedSearch, paymentStatus]);

  async function handleCreate(formData) {
    await createPurchase(formData);
    await loadPurchases();
    setEditing(null);
    setNotice("Purchase bill recorded.");
    toast("Purchase bill recorded.");
  }

  async function handleUpdate(formData) {
    await updatePurchase(editing.id, formData);
    await loadPurchases();
    setEditing(null);
    setNotice("Purchase bill updated.");
    toast("Purchase bill updated.");
  }

  async function handleRemoveBill(purchase) {
    setError("");
    setNotice("");
    setBusyId(purchase.id);
    try {
      await removePurchaseBill(purchase.id);
      await loadPurchases();
      const message = `Removed uploaded bill from ${purchase.bill_number}.`;
      setNotice(message);
      toast(message);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(purchase) {
    setError("");
    setNotice("");
    setBusyId(purchase.id);
    try {
      await deletePurchase(purchase.id);
      await loadPurchases();
      setConfirmDeleteId(null);
      const message = `Deleted ${purchase.bill_number}.`;
      setNotice(message);
      toast(message);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  const isEditingExisting = Boolean(editing && editing.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Purchases
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage supplier purchase bills, stock receipts, and VAT input credits.
          </p>
        </div>

        <Button
          onClick={() => {
            setNotice("");
            setError("");
            setEditing({});
          }}
          className="w-full sm:w-auto text-sm"
        >
          + New Purchase
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Purchases
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              Rs. {Number(summary.total_purchases).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Paid Bills
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              Rs. {Number(summary.paid_bills).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Payables
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              Rs. {Number(summary.pending_payables).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              VAT Input Credit
            </p>
            <p className="mt-1 text-2xl font-bold text-brand-700">
              Rs. {Number(summary.vat_input_credit).toLocaleString()}
            </p>
          </Card>
        </div>
      )}

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      {editing && (
        <PurchaseForm
          key={editing.id ?? "new"}
          initial={isEditingExisting ? editing : null}
          title={
            isEditingExisting ? "Edit Purchase Bill" : "Record New Purchase Bill"
          }
          submitLabel={isEditingExisting ? "Save changes" : "Record purchase"}
          onSubmit={isEditingExisting ? handleUpdate : handleCreate}
          onCancel={() => setEditing(null)}
        />
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            placeholder="Search purchase bill or supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600 sm:max-w-md"
          />

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
          >
            <option value="">All status</option>
            {PURCHASE_PAYMENT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading purchases...</p>
        ) : purchases.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No purchase bills recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Bill No.</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Supplier Bill</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.map((p) => {
                  const canEditRow =
                    isOwner ||
                    user?.role === "accountant" ||
                    p.created_by === user?.id;
                  const canDeleteRow =
                    isOwner ||
                    (p.created_by === user?.id && p.payment_status === "Unpaid");

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-mono text-xs font-bold text-slate-900">
                        #{p.bill_number}
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-900">
                        {p.supplier_name}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {p.item_count}
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900">
                        Rs. {Number(p.total_amount).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`text-xs font-semibold ${
                            p.payment_status === "Paid"
                              ? "text-emerald-700"
                              : p.payment_status === "Partial"
                                ? "text-amber-700"
                                : "text-red-700"
                          }`}
                        >
                          {p.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {p.purchase_date}
                      </td>
                      <td className="px-4 py-4 text-xs">
                        {p.has_bill ? (
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={purchaseBillUrl(p.id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 font-semibold text-brand-700 hover:bg-brand-100"
                            >
                              Open Bill
                            </a>
                            {canEditRow && (
                              <button
                                type="button"
                                disabled={busyId === p.id}
                                onClick={() => handleRemoveBill(p)}
                                className="text-slate-400 hover:text-red-600"
                                title="Remove uploaded bill"
                              >
                                &times;
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => handleDelete(p)}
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
                            {canEditRow && (
                              <button
                                type="button"
                                onClick={() => setEditing(p)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Edit
                              </button>
                            )}
                            {canDeleteRow && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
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
