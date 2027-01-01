import { useCallback, useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ExpenseForm from "../components/accounting/ExpenseForm";
import JournalEntryForm from "../components/accounting/JournalEntryForm";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { useToast } from "../hooks/useToast";
import {
  EXPENSE_CATEGORY_OPTIONS,
  EXPENSE_PAYMENT_METHOD_OPTIONS,
} from "../utils/validators";
import {
  createExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from "../api/expense";
import {
  createManualJournal,
  deleteManualJournal,
  getLedger,
  syncLedger,
} from "../api/accounting";

const SOURCE_LABELS = {
  sale: "Sale Invoice",
  purchase: "Purchase Bill",
  expense: "Expense",
  khata_payment: "Customer Khata",
  manual: "Manual Journal",
};

export default function Accounting() {
  const { user, isOwner } = useAuth();
  const toast = useToast();
  const canViewAccounting = isOwner || user?.role === "accountant";
  const canManageExpenses = isOwner || user?.role === "accountant";

  const [activeTab, setActiveTab] = useState("expenses");
  const [expenses, setExpenses] = useState([]);
  const [expenseSummary, setExpenseSummary] = useState(null);
  const [entries, setEntries] = useState([]);
  const [ledgerSummary, setLedgerSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sourceType, setSourceType] = useState("");

  const [editingExpense, setEditingExpense] = useState(null);
  const [showJournalForm, setShowJournalForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const debouncedSearch = useDebounce(search);

  const loadWorkspace = useCallback(async () => {
    const expReq = getExpenses({
      search: debouncedSearch.trim(),
      category,
      paymentMethod,
      fromDate,
      toDate,
    });

    if (!canViewAccounting) {
      const expData = await expReq;
      setExpenses(expData.expenses || []);
      setExpenseSummary(expData.summary || null);
      setError("");
      return;
    }

    const [expData, ledgerData] = await Promise.all([
      expReq,
      getLedger({
        sourceType,
        search: debouncedSearch.trim(),
        fromDate,
        toDate,
      }),
    ]);

    setExpenses(expData.expenses || []);
    setExpenseSummary(expData.summary || null);
    setEntries(ledgerData.entries || []);
    setLedgerSummary(ledgerData.summary || null);
    setError("");
  }, [
    canViewAccounting,
    debouncedSearch,
    category,
    paymentMethod,
    fromDate,
    toDate,
    sourceType,
  ]);

  useEffect(() => {
    let ignore = false;
    const expReq = getExpenses({
      search: debouncedSearch.trim(),
      category,
      paymentMethod,
      fromDate,
      toDate,
    });

    const promise = canViewAccounting
      ? Promise.all([
          expReq,
          getLedger({
            sourceType,
            search: debouncedSearch.trim(),
            fromDate,
            toDate,
          }),
        ])
      : expReq;

    promise
      .then((res) => {
        if (ignore) return;
        if (canViewAccounting) {
          const [expData, ledgerData] = res;
          setExpenses(expData.expenses || []);
          setExpenseSummary(expData.summary || null);
          setEntries(ledgerData.entries || []);
          setLedgerSummary(ledgerData.summary || null);
        } else {
          setExpenses(res.expenses || []);
          setExpenseSummary(res.summary || null);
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
  }, [
    canViewAccounting,
    debouncedSearch,
    category,
    paymentMethod,
    fromDate,
    toDate,
    sourceType,
  ]);

  async function handleCreateExpense(payload) {
    await createExpense(payload);
    await loadWorkspace();
    setEditingExpense(null);
    toast("Expense recorded and posted to ledger.");
  }

  async function handleUpdateExpense(payload) {
    await updateExpense(editingExpense.id, payload);
    await loadWorkspace();
    setEditingExpense(null);
    toast("Expense updated and ledger synced.");
  }

  async function handleDeleteExpense(expense) {
    setError("");
    setBusyId(expense.id);
    try {
      await deleteExpense(expense.id);
      await loadWorkspace();
      setConfirmDeleteId(null);
      toast(`Deleted ${expense.expense_number}.`);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateManualJournal(payload) {
    await createManualJournal(payload);
    await loadWorkspace();
    setShowJournalForm(false);
    setActiveTab("ledger");
    toast("Manual journal entry posted.");
  }

  async function handleDeleteJournal(entryId) {
    setError("");
    setBusyId(`journal-${entryId}`);
    try {
      await deleteManualJournal(entryId);
      await loadWorkspace();
      toast("Manual journal entry removed.");
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSyncLedger() {
    if (syncing) return;
    setError("");
    setSyncing(true);
    try {
      const data = await syncLedger();
      await loadWorkspace();
      toast(data.message);
    } catch (err) {
      setError(err.message);
      toast(err.message, "error");
    } finally {
      setSyncing(false);
    }
  }

  const isEditingExisting = Boolean(editingExpense && editingExpense.id);
  const trialBalance = ledgerSummary?.trial_balance || [];
  const totalTrialDebit = trialBalance.reduce(
    (sum, r) => sum + Number(r.total_debit || 0),
    0,
  );
  const totalTrialCredit = trialBalance.reduce(
    (sum, r) => sum + Number(r.total_credit || 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Expense &amp; Accounting
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track operating expenses, double-entry journal postings, and live trial balances.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {canViewAccounting && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={syncing}
                onClick={handleSyncLedger}
                className="text-sm"
              >
                {syncing ? "Syncing..." : "Sync Ledger"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingExpense(null);
                  setShowJournalForm((prev) => !prev);
                }}
                className="text-sm"
              >
                + Manual Journal
              </Button>
            </>
          )}
          {canManageExpenses && (
            <Button
              type="button"
              onClick={() => {
                setShowJournalForm(false);
                setError("");
                setEditingExpense({});
              }}
              className="text-sm"
            >
              + Record Expense
            </Button>
          )}
        </div>
      </div>

      {expenseSummary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Expenses
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              Rs. {Number(expenseSummary.total_expenses).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              This Month
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              Rs. {Number(expenseSummary.this_month_expenses).toLocaleString()}
            </p>
          </Card>
          {canViewAccounting && ledgerSummary ? (
            <>
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Ledger Revenue
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  Rs. {Number(ledgerSummary.ledger_revenue).toLocaleString()}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Net Operating Result
                </p>
                <p
                  className={`mt-1 text-2xl font-bold ${
                    ledgerSummary.net_operating_result >= 0
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  Rs.{" "}
                  {Number(ledgerSummary.net_operating_result).toLocaleString()}
                </p>
              </Card>
            </>
          ) : (
            <>
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Cash Outflow
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  Rs. {Number(expenseSummary.cash_expenses).toLocaleString()}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recorded Entries
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {expenseSummary.total_count}
                </p>
              </Card>
            </>
          )}
        </div>
      )}

      <Alert>{error}</Alert>

      {editingExpense && canManageExpenses && (
        <ExpenseForm
          key={editingExpense.id ?? "new"}
          initial={isEditingExisting ? editingExpense : null}
          title={isEditingExisting ? "Edit Expense Entry" : "Record New Expense"}
          submitLabel={isEditingExisting ? "Save changes" : "Record expense"}
          onSubmit={isEditingExisting ? handleUpdateExpense : handleCreateExpense}
          onCancel={() => setEditingExpense(null)}
        />
      )}

      {showJournalForm && canViewAccounting && (
        <JournalEntryForm
          onSubmit={handleCreateManualJournal}
          onCancel={() => setShowJournalForm(false)}
        />
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("expenses")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "expenses"
              ? "bg-brand-600 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Expenses ({expenses.length})
        </button>
        {canViewAccounting && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab("ledger")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === "ledger"
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              Journal Ledger ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("trial-balance")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === "trial-balance"
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              Trial Balance ({trialBalance.length})
            </button>
          </>
        )}
      </div>

      {activeTab === "expenses" && (
        <Card className="overflow-hidden p-0">
          <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="search"
              placeholder="Search expense, payee, ref..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="">All categories</option>
              {EXPENSE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="">All payment methods</option>
              {EXPENSE_PAYMENT_METHOD_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            />
          </div>

          {expenseSummary?.by_category?.length > 0 && (
            <div className="flex flex-wrap gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-600">
              {expenseSummary.by_category.map((cat) => (
                <span key={cat.category}>
                  <strong className="text-slate-900">{cat.category}:</strong>{" "}
                  Rs. {Number(cat.total).toLocaleString()} ({cat.count})
                </span>
              ))}
            </div>
          )}

          {loading ? (
            <p className="p-6 text-sm text-slate-600">Loading expenses...</p>
          ) : expenses.length === 0 ? (
            <p className="p-6 text-sm text-slate-600">
              No expense entries match the current filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Voucher</th>
                    <th className="px-4 py-3">Title &amp; Payee</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Amount</th>
                    {canManageExpenses && (
                      <th className="px-5 py-3 text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-mono text-xs font-bold text-slate-900">
                        {exp.expense_number}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-900">
                          {exp.title}
                        </p>
                        {(exp.vendor_name || exp.reference_no) && (
                          <p className="text-xs text-slate-500">
                            {exp.vendor_name || "Vendor unspecified"}
                            {exp.reference_no ? ` · Ref ${exp.reference_no}` : ""}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {exp.category}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {exp.payment_method}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {exp.expense_date}
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900">
                        Rs. {Number(exp.amount).toLocaleString()}
                      </td>
                      {canManageExpenses && (
                        <td className="px-5 py-4 text-right">
                          {confirmDeleteId === exp.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyId === exp.id}
                                onClick={() => handleDeleteExpense(exp)}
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
                                onClick={() => setEditingExpense(exp)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Edit
                              </button>
                              {isOwner && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(exp.id)}
                                  className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === "ledger" && canViewAccounting && (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="search"
                placeholder="Search journal no. or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
              />
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
              >
                <option value="">All transaction sources</option>
                {Object.entries(SOURCE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
              />
            </div>
          </Card>

          {entries.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-600">
                No journal entries recorded yet. Create a sale, purchase, expense,
                or click Sync Ledger above to post existing records.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <Card key={entry.id} className="space-y-3 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        <span className="font-mono text-brand-700">
                          {entry.entry_number}
                        </span>{" "}
                        &mdash; {entry.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {entry.entry_date} &middot;{" "}
                        {SOURCE_LABELS[entry.source_type] || entry.source_type}
                        {entry.created_by_name
                          ? ` · Posted by ${entry.created_by_name}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <span className="text-slate-700">
                        Total: Rs. {Number(entry.total_debit).toLocaleString()}
                      </span>
                      {isOwner && entry.source_type === "manual" && (
                        <button
                          type="button"
                          disabled={busyId === `journal-${entry.id}`}
                          onClick={() => handleDeleteJournal(entry.id)}
                          className="rounded border border-red-200 px-2.5 py-1 text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Code</th>
                          <th className="px-3 py-2">Account</th>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2 text-right">Debit</th>
                          <th className="px-3 py-2 text-right">Credit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(entry.lines || []).map((line) => (
                          <tr key={line.id}>
                            <td className="px-3 py-2 font-mono text-slate-600">
                              {line.account_code}
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-900">
                              {line.account_name}
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {line.account_type}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-900">
                              {line.debit > 0
                                ? `Rs. ${Number(line.debit).toLocaleString()}`
                                : "-"}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-900">
                              {line.credit > 0
                                ? `Rs. ${Number(line.credit).toLocaleString()}`
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "trial-balance" && canViewAccounting && (
        <Card className="overflow-hidden p-0">
          {trialBalance.length === 0 ? (
            <p className="p-6 text-sm text-slate-600">
              No posted ledger accounts available yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Code</th>
                    <th className="px-4 py-3">Account Name</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Total Debit</th>
                    <th className="px-4 py-3 text-right">Total Credit</th>
                    <th className="px-5 py-3 text-right">Net Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trialBalance.map((row) => (
                    <tr
                      key={`${row.account_code}-${row.account_name}`}
                      className="hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                        {row.account_code}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {row.account_name}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {row.account_type}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-800">
                        Rs. {Number(row.total_debit).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-800">
                        Rs. {Number(row.total_credit).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                        Rs. {Math.abs(Number(row.net_balance)).toLocaleString()}{" "}
                        <span className="text-xs font-medium text-slate-500">
                          {row.net_balance >= 0 ? "Dr" : "Cr"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50 font-bold text-slate-900">
                  <tr>
                    <td colSpan="3" className="px-5 py-3.5 text-right">
                      Totals
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      Rs. {totalTrialDebit.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      Rs. {totalTrialCredit.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right text-emerald-700">
                      {Math.abs(totalTrialDebit - totalTrialCredit) < 0.02
                        ? "Balanced"
                        : "Check Diff"}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
