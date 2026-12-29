import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import CustomerForm from "../components/customers/CustomerForm";
import KhataEntryForm from "../components/customers/KhataEntryForm";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { useToast } from "../hooks/useToast";
import {
  addKhataEntry,
  createCustomer,
  deleteCustomer,
  deleteKhataEntry,
  getCustomerById,
  getCustomers,
  toggleCustomerStatus,
  updateCustomer,
} from "../api/customer";

export default function Customers() {
  const { user, isOwner } = useAuth();
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [defaultKhataLimit, setDefaultKhataLimit] = useState(50000);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedLedger, setSelectedLedger] = useState(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const debouncedSearch = useDebounce(search);
  const canEditProfile = isOwner || user?.role === "accountant";

  const loadCustomers = useCallback(async () => {
    const data = await getCustomers({
      search: debouncedSearch.trim(),
      status,
      dueOnly,
    });
    setCustomers(data.customers || []);
    setSummary(data.summary);
    if (data.defaultKhataLimit !== undefined) {
      setDefaultKhataLimit(data.defaultKhataLimit);
    }
    setError("");
  }, [debouncedSearch, status, dueOnly]);

  useEffect(() => {
    let ignore = false;
    getCustomers({ search: debouncedSearch.trim(), status, dueOnly })
      .then((data) => {
        if (ignore) return;
        setCustomers(data.customers || []);
        setSummary(data.summary);
        if (data.defaultKhataLimit !== undefined) {
          setDefaultKhataLimit(data.defaultKhataLimit);
        }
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
  }, [debouncedSearch, status, dueOnly]);

  async function openLedger(customerId) {
    setError("");
    setLedgerLoading(true);
    try {
      const data = await getCustomerById(customerId);
      setSelectedLedger({
        customer: data.customer,
        entries: data.entries || [],
        invoices: data.invoices || [],
      });
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setLedgerLoading(false);
    }
  }

  async function handleCreate(payload) {
    await createCustomer(payload);
    await loadCustomers();
    setEditing(null);
    toast("Customer profile added to Khata.");
  }

  async function handleUpdate(payload) {
    const data = await updateCustomer(editing.id, payload);
    await loadCustomers();
    if (selectedLedger?.customer?.id === editing.id) {
      setSelectedLedger((prev) =>
        prev ? { ...prev, customer: data.customer } : prev,
      );
    }
    setEditing(null);
    toast("Customer profile updated.");
  }

  async function handleToggleStatus(customer) {
    setError("");
    setBusyId(customer.id);
    try {
      const data = await toggleCustomerStatus(customer.id, !customer.is_active);
      await loadCustomers();
      if (selectedLedger?.customer?.id === customer.id) {
        setSelectedLedger((prev) =>
          prev ? { ...prev, customer: data.customer } : prev,
        );
      }
      toast(data.message);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(customer) {
    setError("");
    setBusyId(customer.id);
    try {
      await deleteCustomer(customer.id);
      await loadCustomers();
      if (selectedLedger?.customer?.id === customer.id) {
        setSelectedLedger(null);
      }
      setConfirmDeleteId(null);
      toast(`Deleted ${customer.name}.`);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddKhataEntry(payload) {
    const customerId = selectedLedger.customer.id;
    const data = await addKhataEntry(customerId, payload);
    await Promise.all([loadCustomers(), openLedger(customerId)]);
    toast(data.message);
  }

  async function handleDeleteEntry(entryId) {
    const customerId = selectedLedger.customer.id;
    setError("");
    try {
      await deleteKhataEntry(customerId, entryId);
      await Promise.all([loadCustomers(), openLedger(customerId)]);
      toast("Khata entry deleted.");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    }
  }

  const isEditingExisting = Boolean(editing && editing.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Customer Khata
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track customer credit limits, due receivables, and payment collections.
          </p>
        </div>

        <Button
          onClick={() => {
            setError("");
            setEditing({});
          }}
          className="w-full sm:w-auto text-sm"
        >
          + Add Customer
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Customers
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.total_count}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Receivables
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              Rs. {Number(summary.total_receivable).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Payments Collected
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              Rs. {Number(summary.total_collected).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Over Credit Limit
            </p>
            <p
              className={`mt-1 text-2xl font-bold ${
                summary.over_limit_count > 0 ? "text-red-700" : "text-slate-900"
              }`}
            >
              {summary.over_limit_count}
            </p>
          </Card>
        </div>
      )}

      <Alert>{error}</Alert>

      {editing && (
        <CustomerForm
          key={editing.id ?? "new"}
          initial={isEditingExisting ? editing : null}
          defaultKhataLimit={defaultKhataLimit}
          title={isEditingExisting ? "Edit Customer Profile" : "Add Khata Customer"}
          submitLabel={isEditingExisting ? "Save changes" : "Create customer"}
          onSubmit={isEditingExisting ? handleUpdate : handleCreate}
          onCancel={() => setEditing(null)}
        />
      )}

      {(ledgerLoading || selectedLedger) && (
        <Card className="space-y-5 border-brand-200 bg-white">
          {ledgerLoading ? (
            <p className="text-sm text-slate-600">Loading customer khata...</p>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedLedger.customer.name} &mdash; Khata Ledger
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {selectedLedger.customer.phone}
                    {selectedLedger.customer.address
                      ? ` · ${selectedLedger.customer.address}`
                      : ""}
                  </p>
                  {selectedLedger.customer.notes && (
                    <p className="mt-1 text-xs text-slate-500">
                      Notes: {selectedLedger.customer.notes}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="text-xs"
                  onClick={() => setSelectedLedger(null)}
                >
                  Close Ledger
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Current Due Balance
                  </p>
                  <p
                    className={`mt-1 text-lg font-bold ${
                      selectedLedger.customer.current_balance >
                      selectedLedger.customer.credit_limit
                        ? "text-red-700"
                        : "text-slate-900"
                    }`}
                  >
                    Rs. {Number(selectedLedger.customer.current_balance).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Credit Limit
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    Rs. {Number(selectedLedger.customer.credit_limit).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Unpaid POS Invoices
                  </p>
                  <p className="mt-1 text-lg font-bold text-amber-700">
                    Rs. {Number(selectedLedger.customer.invoice_due).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">
                    Khata Collections
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">
                    Rs. {Number(selectedLedger.customer.total_payments).toLocaleString()}
                  </p>
                </div>
              </div>

              <KhataEntryForm
                key={selectedLedger.customer.id}
                customer={selectedLedger.customer}
                onSubmit={handleAddKhataEntry}
              />

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Khata Ledger Entries ({selectedLedger.entries.length})
                  </h3>
                  {selectedLedger.entries.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No manual credit or payment entries recorded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Type</th>
                            <th className="px-3 py-2">Method</th>
                            <th className="px-3 py-2">Amount</th>
                            {isOwner && <th className="px-3 py-2 text-right">Action</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedLedger.entries.map((entry) => (
                            <tr key={entry.id}>
                              <td className="px-3 py-2 text-slate-600">
                                {entry.entry_date}
                              </td>
                              <td
                                className={`px-3 py-2 font-semibold capitalize ${
                                  entry.entry_type === "payment"
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                                }`}
                              >
                                {entry.entry_type}
                              </td>
                              <td className="px-3 py-2 text-slate-700">
                                {entry.payment_method}
                                {entry.reference_no ? ` (${entry.reference_no})` : ""}
                              </td>
                              <td className="px-3 py-2 font-bold text-slate-900">
                                Rs. {Number(entry.amount).toLocaleString()}
                              </td>
                              {isOwner && (
                                <td className="px-3 py-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteEntry(entry.id)}
                                    className="font-semibold text-red-700 hover:underline"
                                  >
                                    Delete
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Linked POS Invoices ({selectedLedger.invoices.length})
                  </h3>
                  {selectedLedger.invoices.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No POS invoices recorded under this customer name yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Invoice</th>
                            <th className="px-3 py-2">Mode</th>
                            <th className="px-3 py-2">Total</th>
                            <th className="px-3 py-2">Due</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedLedger.invoices.map((inv) => (
                            <tr key={inv.id}>
                              <td className="px-3 py-2 font-mono font-semibold text-brand-700">
                                <Link
                                  to={`/invoices/${inv.id}`}
                                  className="hover:underline"
                                >
                                  #{inv.invoice_number}
                                </Link>
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {inv.payment_mode}
                              </td>
                              <td className="px-3 py-2 text-slate-800">
                                Rs. {Number(inv.grand_total).toLocaleString()}
                              </td>
                              <td
                                className={`px-3 py-2 font-bold ${
                                  inv.due_amount > 0
                                    ? "text-amber-700"
                                    : "text-emerald-700"
                                }`}
                              >
                                Rs. {Number(inv.due_amount).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            placeholder="Search customer name, phone, email, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600 sm:max-w-md"
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={dueOnly}
                onChange={(e) => setDueOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              Due balance only
            </label>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading customers...</p>
        ) : customers.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No customer khata accounts found. Add a customer to track credit limits and receivables.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Credit Limit</th>
                  <th className="px-4 py-3">Invoices Due</th>
                  <th className="px-4 py-3">Net Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => {
                  const overLimit = c.current_balance > c.credit_limit;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{c.name}</p>
                        {c.address && (
                          <p className="text-xs text-slate-500">{c.address}</p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">{c.phone}</p>
                        {c.email && (
                          <p className="text-xs text-slate-500">{c.email}</p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        Rs. {Number(c.credit_limit).toLocaleString()}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        Rs. {Number(c.invoice_due).toLocaleString()}{" "}
                        <span className="text-xs text-slate-400">
                          ({c.invoice_count})
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <p
                          className={`font-bold ${
                            overLimit
                              ? "text-red-700"
                              : c.current_balance > 0
                                ? "text-amber-700"
                                : "text-emerald-700"
                          }`}
                        >
                          Rs. {Number(c.current_balance).toLocaleString()}
                        </p>
                        {overLimit && (
                          <p className="text-[11px] font-medium text-red-600">
                            Over credit limit
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`text-xs font-semibold ${
                            c.is_active ? "text-emerald-700" : "text-slate-500"
                          }`}
                        >
                          {c.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {confirmDeleteId === c.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => handleDelete(c)}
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
                            <button
                              type="button"
                              onClick={() => openLedger(c.id)}
                              className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                            >
                              Khata
                            </button>
                            {canEditProfile && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === c.id}
                                  onClick={() => handleToggleStatus(c)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  {c.is_active ? "Deactivate" : "Activate"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditing(c)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Edit
                                </button>
                              </>
                            )}
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(c.id)}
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
