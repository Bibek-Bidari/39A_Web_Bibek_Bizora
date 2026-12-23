import { api } from "./client";

const API_URL = import.meta.env.VITE_API_URL;

export function purchaseBillUrl(id) {
  return `${API_URL}/purchases/${id}/bill`;
}

export function getPurchases({ search = "", paymentStatus = "" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (paymentStatus.trim()) params.set("paymentStatus", paymentStatus.trim());
  const query = params.toString();
  return api(query ? `/purchases?${query}` : "/purchases");
}

export function createPurchase(data) {
  return api("/purchases", { method: "POST", body: data });
}

export function updatePurchase(id, data) {
  return api(`/purchases/${id}`, { method: "PUT", body: data });
}

export function removePurchaseBill(id) {
  return api(`/purchases/${id}/bill`, { method: "DELETE" });
}

export function deletePurchase(id) {
  return api(`/purchases/${id}`, { method: "DELETE" });
}
