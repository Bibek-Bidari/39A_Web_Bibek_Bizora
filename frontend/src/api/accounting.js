import { api } from "./client";

export function getLedger({
  sourceType = "",
  search = "",
  fromDate = "",
  toDate = "",
} = {}) {
  const params = new URLSearchParams();
  if (sourceType.trim()) params.set("sourceType", sourceType.trim());
  if (search.trim()) params.set("search", search.trim());
  if (fromDate.trim()) params.set("fromDate", fromDate.trim());
  if (toDate.trim()) params.set("toDate", toDate.trim());
  const query = params.toString();
  return api(query ? `/accounting/ledger?${query}` : "/accounting/ledger");
}

export function getTrialBalance() {
  return api("/accounting/trial-balance");
}

export function createManualJournal(data) {
  return api("/accounting/journal", { method: "POST", body: data });
}

export function deleteManualJournal(id) {
  return api(`/accounting/journal/${id}`, { method: "DELETE" });
}

export function syncLedger() {
  return api("/accounting/sync", { method: "POST" });
}
