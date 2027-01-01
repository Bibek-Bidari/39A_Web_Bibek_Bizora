import { useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import {
  ACCOUNT_TYPE_OPTIONS,
  validateJournalEntry,
} from "../../utils/validators";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_LINES = [
  {
    accountCode: "1020",
    accountName: "Bank & Digital Wallet",
    accountType: "Asset",
    debit: "",
    credit: "",
  },
  {
    accountCode: "1010",
    accountName: "Cash in Hand",
    accountType: "Asset",
    debit: "",
    credit: "",
  },
];

export default function JournalEntryForm({ onSubmit, onCancel }) {
  const [description, setDescription] = useState("");
  const [entryDate, setEntryDate] = useState(todayIso());
  const [lines, setLines] = useState(EMPTY_LINES);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const totalDebit = lines.reduce((sum, l) => sum + Number(l.debit || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + Number(l.credit || 0), 0);
  const isBalanced =
    totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.02;

  function updateLine(index, field, value) {
    setLines((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
    if (errors.lines) setErrors((prev) => ({ ...prev, lines: "" }));
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        accountCode: "5100",
        accountName: "Operating Expense",
        accountType: "Expense",
        debit: "",
        credit: "",
      },
    ]);
  }

  function removeLine(index) {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");

    const nextErrors = validateJournalEntry({ description, entryDate, lines });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        description: description.trim(),
        entryDate: entryDate.trim(),
        lines: lines
          .filter((l) => Number(l.debit || 0) > 0 || Number(l.credit || 0) > 0)
          .map((l) => ({
            accountCode: l.accountCode.trim(),
            accountName: l.accountName.trim(),
            accountType: l.accountType,
            debit: Number(l.debit || 0),
            credit: Number(l.credit || 0),
          })),
      });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-brand-200 bg-brand-50/30">
      <h2 className="text-lg font-bold text-slate-900">
        Post Manual Journal Entry
      </h2>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-4 flex flex-col gap-4"
      >
        <Alert>{serverError || errors.lines}</Alert>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              id="journal-description"
              name="description"
              label="Description *"
              placeholder="e.g. Cash deposit into business bank account"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: "" }));
                }
              }}
              error={errors.description}
            />
          </div>
          <Input
            id="journal-date"
            name="entryDate"
            type="date"
            label="Entry Date *"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            error={errors.entryDate}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Account Name</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Debit (Rs.)</th>
                <th className="px-3 py-2.5">Credit (Rs.)</th>
                <th className="px-3 py-2.5 text-right">Row</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((line, index) => (
                <tr key={index}>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={line.accountCode}
                      onChange={(e) =>
                        updateLine(index, "accountCode", e.target.value)
                      }
                      className="min-h-9 w-20 rounded border border-slate-300 px-2 font-mono text-xs outline-none focus:border-brand-600"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={line.accountName}
                      onChange={(e) =>
                        updateLine(index, "accountName", e.target.value)
                      }
                      className="min-h-9 w-full rounded border border-slate-300 px-2 text-xs outline-none focus:border-brand-600"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={line.accountType}
                      onChange={(e) =>
                        updateLine(index, "accountType", e.target.value)
                      }
                      className="min-h-9 rounded border border-slate-300 bg-white px-2 text-xs outline-none focus:border-brand-600"
                    >
                      {ACCOUNT_TYPE_OPTIONS.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={line.debit}
                      onChange={(e) => updateLine(index, "debit", e.target.value)}
                      className="min-h-9 w-28 rounded border border-slate-300 px-2 text-xs outline-none focus:border-brand-600"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={line.credit}
                      onChange={(e) =>
                        updateLine(index, "credit", e.target.value)
                      }
                      className="min-h-9 w-28 rounded border border-slate-300 px-2 text-xs outline-none focus:border-brand-600"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    {lines.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        className="font-semibold text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={addLine}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-50"
            >
              + Add Ledger Line
            </button>
            <span className="text-slate-600">
              Debit: Rs. {totalDebit.toLocaleString()} &middot; Credit: Rs.{" "}
              {totalCredit.toLocaleString()}
            </span>
            <span
              className={isBalanced ? "text-emerald-700" : "text-amber-700"}
            >
              {isBalanced ? "Balanced" : "Unbalanced"}
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Posting..." : "Post Journal Entry"}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
