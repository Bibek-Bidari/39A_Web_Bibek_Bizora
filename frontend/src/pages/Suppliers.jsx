import { useCallback, useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import SupplierForm from "../components/suppliers/SupplierForm";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { useToast } from "../hooks/useToast";
import {
  createSupplier,
  deleteSupplier,
  getSupplierById,
  getSuppliers,
  toggleSupplierStatus,
  updateSupplier,
} from "../api/supplier";

export default function Suppliers() {
  const { user, isOwner } = useAuth();
  const toast = useToast();
  const [suppliers, setSuppliers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const debouncedSearch = useDebounce(search);
  const canManage = isOwner || user?.role === "accountant";

  const loadSuppliers = useCallback(async () => {
    const data = await getSuppliers({
      search: debouncedSearch.trim(),
      status,
    });
    setSuppliers(data.suppliers || []);
    setSummary(data.summary);
    setError("");
  }, [debouncedSearch, status]);

  useEffect(() => {
    let ignore = false;
    getSuppliers({ search: debouncedSearch.trim(), status })
      .then((data) => {
        if (ignore) return;
        setSuppliers(data.suppliers || []);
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
  }, [debouncedSearch, status]);

  async function handleCreate(payload) {
    await createSupplier(payload);
    await loadSuppliers();
    setEditing(null);
    toast("Supplier added successfully.");
  }

  async function handleUpdate(payload) {
    await updateSupplier(editing.id, payload);
    await loadSuppliers();
    setEditing(null);
    toast("Supplier updated successfully.");
  }

  async function handleViewDetails(supplier) {
    setError("");
    setDetailLoading(true);
    try {
      const data = await getSupplierById(supplier.id);
      setSelectedDetail({
        supplier: data.supplier,
        purchases: data.purchases || [],
      });
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleToggleStatus(supplier) {
    setError("");
    setBusyId(supplier.id);
    try {
      const data = await toggleSupplierStatus(supplier.id, !supplier.is_active);
      await loadSuppliers();
      if (selectedDetail?.supplier?.id === supplier.id) {
        setSelectedDetail((prev) =>
          prev ? { ...prev, supplier: data.supplier } : prev,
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

  async function handleDelete(supplier) {
    setError("");
    setBusyId(supplier.id);
    try {
      await deleteSupplier(supplier.id);
      await loadSuppliers();
      if (selectedDetail?.supplier?.id === supplier.id) {
        setSelectedDetail(null);
      }
      setConfirmDeleteId(null);
      toast(`Removed ${supplier.name}.`);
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
            Supplier Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Maintain vendor contacts, PAN/VAT details, and outstanding payable balances.
          </p>
        </div>

        {canManage && (
          <Button
            onClick={() => {
              setError("");
              setEditing({});
            }}
            className="w-full sm:w-auto text-sm"
          >
            + Add Supplier
          </Button>
        )}
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Suppliers
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.total_count}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Vendors
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {summary.active_count}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Opening Balances
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              Rs. {Number(summary.total_opening_balance).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Payables
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              Rs. {Number(summary.total_payable).toLocaleString()}
            </p>
          </Card>
        </div>
      )}

      <Alert>{error}</Alert>

      {editing && canManage && (
        <SupplierForm
          key={editing.id ?? "new"}
          initial={isEditingExisting ? editing : null}
          title={isEditingExisting ? "Edit Supplier" : "Add New Supplier"}
          submitLabel={isEditingExisting ? "Save changes" : "Add supplier"}
          onSubmit={isEditingExisting ? handleUpdate : handleCreate}
          onCancel={() => setEditing(null)}
        />
      )}

      {(detailLoading || selectedDetail) && (
        <Card className="border-slate-200 bg-white">
          {detailLoading ? (
            <p className="text-sm text-slate-600">Loading supplier ledger...</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedDetail.supplier.name}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {selectedDetail.supplier.contact_person || "Primary vendor"} &middot;{" "}
                    {selectedDetail.supplier.phone}
                    {selectedDetail.supplier.email
                      ? ` · ${selectedDetail.supplier.email}`
                      : ""}
                  </p>
                  {selectedDetail.supplier.notes && (
                    <p className="mt-2 text-xs text-slate-500">
                      Notes: {selectedDetail.supplier.notes}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="text-xs"
                  onClick={() => setSelectedDetail(null)}
                >
                  Close Details
                </Button>
              </div>

              {selectedDetail.purchases.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No purchase bills recorded under this supplier name yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Bill No.</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Total</th>
                        <th className="px-4 py-2.5">Paid</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedDetail.purchases.map((bill) => (
                        <tr key={bill.id}>
                          <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                            #{bill.bill_number}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {bill.purchase_date}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            Rs. {Number(bill.total_amount).toLocaleString()}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">
                            Rs. {Number(bill.paid_amount).toLocaleString()}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">
                            {bill.payment_status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            placeholder="Search supplier, contact person, phone, or PAN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600 sm:max-w-md"
          />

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

        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading suppliers...</p>
        ) : suppliers.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No suppliers found. Add your first vendor to track bills and payables.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Supplier</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">PAN / VAT</th>
                  <th className="px-4 py-3">Purchase Bills</th>
                  <th className="px-4 py-3">Total Payable</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      {s.address && (
                        <p className="text-xs text-slate-500">{s.address}</p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-800">{s.phone}</p>
                      <p className="text-xs text-slate-500">
                        {s.contact_person || s.email || "No secondary contact"}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-600">
                      {s.vat_pan_number || "N/A"}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {s.purchase_count}{" "}
                      <span className="text-xs text-slate-400">
                        (Rs. {Number(s.total_billed).toLocaleString()})
                      </span>
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-900">
                      Rs. {Number(s.total_payable).toLocaleString()}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`text-xs font-semibold ${
                          s.is_active ? "text-emerald-700" : "text-slate-500"
                        }`}
                      >
                        {s.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {confirmDeleteId === s.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleDelete(s)}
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
                            onClick={() => handleViewDetails(s)}
                            className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                          >
                            Bills
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === s.id}
                                onClick={() => handleToggleStatus(s)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                {s.is_active ? "Deactivate" : "Activate"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditing(s)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Edit
                              </button>
                            </>
                          )}
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(s.id)}
                              className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
