import { api } from "./client";

export function getInvoices({
  search = "",
  paymentStatus = "",
  status = "",
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (paymentStatus.trim()) params.set("paymentStatus", paymentStatus.trim());
  if (status.trim()) params.set("status", status.trim());
  const query = params.toString();
  return api(query ? `/invoices?${query}` : "/invoices");
}

export function getInvoiceById(id) {
  return api(`/invoices/${id}`);
}

export function createInvoice(data) {
  return api("/invoices", { method: "POST", body: data });
}

export function updateInvoicePayment(id, data) {
  return api(`/invoices/${id}/payment`, { method: "PATCH", body: data });
}

export function requestInvoiceModification(id, note) {
  return api(`/invoices/${id}/modification-request`, {
    method: "POST",
    body: { note },
  });
}

export function reprintInvoice(id) {
  return api(`/invoices/${id}/reprint`, { method: "PATCH" });
}

export function deleteInvoice(id) {
  return api(`/invoices/${id}`, { method: "DELETE" });
}
