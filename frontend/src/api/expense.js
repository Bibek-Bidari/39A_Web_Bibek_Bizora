import { api } from "./client";

export function getExpenses({
  search = "",
  category = "",
  paymentMethod = "",
  fromDate = "",
  toDate = "",
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (category.trim()) params.set("category", category.trim());
  if (paymentMethod.trim()) params.set("paymentMethod", paymentMethod.trim());
  if (fromDate.trim()) params.set("fromDate", fromDate.trim());
  if (toDate.trim()) params.set("toDate", toDate.trim());
  const query = params.toString();
  return api(query ? `/expenses?${query}` : "/expenses");
}

export function getExpenseById(id) {
  return api(`/expenses/${id}`);
}

export function createExpense(data) {
  return api("/expenses", { method: "POST", body: data });
}

export function updateExpense(id, data) {
  return api(`/expenses/${id}`, { method: "PUT", body: data });
}

export function deleteExpense(id) {
  return api(`/expenses/${id}`, { method: "DELETE" });
}
