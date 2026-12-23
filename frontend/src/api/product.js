import { api } from "./client";

export function getProducts({ search = "", category = "" } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (category.trim()) params.set("category", category.trim());
  const query = params.toString();
  return api(query ? `/products?${query}` : "/products");
}

export function createProduct(data) {
  return api("/products", { method: "POST", body: data });
}

export function updateProduct(id, data) {
  return api(`/products/${id}`, { method: "PUT", body: data });
}

export function adjustProductStock(id, data) {
  return api(`/products/${id}/stock`, { method: "PATCH", body: data });
}

export function deleteProduct(id) {
  return api(`/products/${id}`, { method: "DELETE" });
}
