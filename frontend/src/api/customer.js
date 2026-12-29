import { api } from "./client";

export function getCustomers({ search = "", status = "", dueOnly = false } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status.trim()) params.set("status", status.trim());
  if (dueOnly) params.set("dueOnly", "true");
  const query = params.toString();
  return api(query ? `/customers?${query}` : "/customers");
}

export function getCustomerById(id) {
  return api(`/customers/${id}`);
}

export function createCustomer(data) {
  return api("/customers", { method: "POST", body: data });
}

export function updateCustomer(id, data) {
  return api(`/customers/${id}`, { method: "PUT", body: data });
}

export function toggleCustomerStatus(id, isActive) {
  return api(`/customers/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

export function deleteCustomer(id) {
  return api(`/customers/${id}`, { method: "DELETE" });
}

export function addKhataEntry(customerId, data) {
  return api(`/customers/${customerId}/entries`, {
    method: "POST",
    body: data,
  });
}

export function deleteKhataEntry(customerId, entryId) {
  return api(`/customers/${customerId}/entries/${entryId}`, {
    method: "DELETE",
  });
}
