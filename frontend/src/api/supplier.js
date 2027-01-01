import { api } from "./client";

export function getSuppliers({ search = "", status = "" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status.trim()) params.set("status", status.trim());
  const query = params.toString();
  return api(query ? `/suppliers?${query}` : "/suppliers");
}

export function getSupplierById(id) {
  return api(`/suppliers/${id}`);
}

export function createSupplier(data) {
  return api("/suppliers", { method: "POST", body: data });
}

export function updateSupplier(id, data) {
  return api(`/suppliers/${id}`, { method: "PUT", body: data });
}

export function toggleSupplierStatus(id, isActive) {
  return api(`/suppliers/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

export function deleteSupplier(id) {
  return api(`/suppliers/${id}`, { method: "DELETE" });
}
