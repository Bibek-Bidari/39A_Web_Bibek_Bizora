import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import { getProducts } from "../api/product";
import { getCustomers } from "../api/customer";
import { createInvoice } from "../api/invoice";

const PAYMENT_MODES = ["Cash", "Fonepay", "Card", "Khata / Due"];

export default function SalesPOS() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [khataCustomers, setKhataCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [entryQty, setEntryQty] = useState(1);
  const [entryPrice, setEntryPrice] = useState("");

  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customUnit, setCustomUnit] = useState("pcs");

  const [cart, setCart] = useState([]);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  const [discount, setDiscount] = useState("0");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getProducts()
      .then((data) => setProducts(data.products || []))
      .catch((err) => setError(err.message));
    getCustomers({ status: "active" })
      .then((data) => setKhataCustomers(data.customers || []))
      .catch(() => {});
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [products, search]);

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === String(selectedProductId)),
    [products, selectedProductId],
  );

  function handleSelectProduct(product) {
    setSelectedProductId(String(product.id));
    setSearch(`${product.name} (${product.sku})`);
    setEntryPrice(String(product.selling_price));
    setEntryQty(1);
    setCustomMode(false);
    setError("");
  }

  function handleAddToCart(e) {
    e.preventDefault();
    setError("");

    const qty = Number(entryQty);
    if (!Number.isInteger(qty) || qty < 1) {
      setError("Quantity must be at least 1");
      return;
    }

    if (customMode) {
      if (!customName.trim()) {
        setError("Enter custom item name");
        return;
      }
      const price = Number(entryPrice);
      if (!Number.isFinite(price) || price < 0) {
        setError("Enter a valid unit price");
        return;
      }
      setCart((prev) => [
        ...prev,
        {
          key: `custom-${Date.now()}`,
          productId: null,
          productName: customName.trim(),
          sku: "CUSTOM",
          unit: customUnit,
          stockQty: null,
          qty,
          unitPrice: price,
        },
      ]);
      setCustomName("");
      setEntryPrice("");
      setEntryQty(1);
      return;
    }

    if (!selectedProduct) {
      setError("Select a product from inventory first");
      return;
    }

    const price = Number(
      entryPrice === "" ? selectedProduct.selling_price : entryPrice,
    );
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid unit price");
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === selectedProduct.id);
      if (existing) {
        const nextQty = existing.qty + qty;
        if (nextQty > selectedProduct.stock_qty) {
          setError(
            `Only ${selectedProduct.stock_qty} ${selectedProduct.unit} available for ${selectedProduct.name}`,
          );
          return prev;
        }
        return prev.map((i) =>
          i.productId === selectedProduct.id ? { ...i, qty: nextQty } : i,
        );
      }

      if (qty > selectedProduct.stock_qty) {
        setError(
          `Only ${selectedProduct.stock_qty} ${selectedProduct.unit} available for ${selectedProduct.name}`,
        );
        return prev;
      }

      return [
        ...prev,
        {
          key: `prod-${selectedProduct.id}`,
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          sku: selectedProduct.sku,
          unit: selectedProduct.unit,
          stockQty: selectedProduct.stock_qty,
          qty,
          unitPrice: price,
        },
      ];
    });

    setSelectedProductId("");
    setSearch("");
    setEntryPrice("");
    setEntryQty(1);
  }

  function updateItemQty(key, delta) {
    setError("");
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = item.qty + delta;
          if (nextQty < 1) return null;
          if (item.stockQty !== null && nextQty > item.stockQty) {
            setError(
              `Only ${item.stockQty} ${item.unit} in stock for ${item.productName}`,
            );
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter(Boolean),
    );
  }

  const isVat = user?.tax_mode === "vat";
  const grossTotal = cart.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const parsedDiscount = Math.min(Math.max(Number(discount || 0), 0), grossTotal);
  const taxableAmount = Math.max(0, grossTotal - parsedDiscount);
  const vatAmount = isVat ? Number((taxableAmount * 0.13).toFixed(2)) : 0;
  const grandTotal = Number((taxableAmount + vatAmount).toFixed(2));
  const totalUnits = cart.reduce((sum, i) => sum + i.qty, 0);
  const paidNum =
    amountPaid === ""
      ? paymentMode === "Khata / Due"
        ? 0
        : grandTotal
      : Number(amountPaid);
  const changeReturn =
    paidNum > grandTotal ? Number((paidNum - grandTotal).toFixed(2)) : 0;

  async function handleSubmitInvoice(status = "Completed") {
    if (submitting) return;
    setError("");

    if (cart.length === 0) {
      setError("Add at least one item before generating an invoice");
      return;
    }

    setSubmitting(true);
    try {
      const data = await createInvoice({
        customerName: customerName.trim() || "Walk-in Customer",
        customerPhone: customerPhone.trim() || undefined,
        customerAddress: customerAddress.trim() || undefined,
        paymentMode,
        status,
        discount: parsedDiscount,
        amountPaid: status === "Held" ? 0 : paidNum,
        items: cart.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          unit: item.unit,
          qty: item.qty,
          unitPrice: item.unitPrice,
        })),
      });
      navigate(`/invoices/${data.invoice.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Sales Management &amp; POS
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Register #01 (Main Counter) &middot; {user?.branch_name || "Main Branch"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/invoices")}
            className="text-sm"
          >
            View Invoices
          </Button>
        </div>
      </div>

      <Alert>{error}</Alert>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <form
            onSubmit={handleAddToCart}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  1
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Fast Product Entry &amp; Quantity
                </h2>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomMode((prev) => !prev);
                    setSelectedProductId("");
                    setError("");
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    customMode
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {customMode ? "Catalog Search" : "+ Custom / Open Item"}
                </button>
                <button
                  type="button"
                  disabled={submitting || cart.length === 0}
                  onClick={() => handleSubmitInvoice("Held")}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Hold Bill
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end">
              <div className="relative sm:col-span-5">
                <label className="text-xs font-semibold text-slate-600">
                  {customMode
                    ? "Custom Item Name *"
                    : "Search Product / SKU *"}
                </label>
                {customMode ? (
                  <input
                    type="text"
                    placeholder="e.g. Service Fee / Custom Item"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                  />
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="Type item name or SKU..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setSelectedProductId("");
                      }}
                      className="mt-1 min-h-11 w-full rounded-lg border border-brand-500 px-3 text-sm outline-none focus:ring-2 focus:ring-brand-100"
                    />
                    {!selectedProduct && filteredProducts.length > 0 && (
                      <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                        {filteredProducts.map((product) => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => handleSelectProduct(product)}
                            className="flex w-full items-center justify-between border-b border-slate-100 px-3.5 py-2.5 text-left text-xs hover:bg-slate-50 last:border-b-0"
                          >
                            <div>
                              <p className="font-semibold text-slate-900">
                                {product.name}
                              </p>
                              <p className="text-slate-500">
                                {product.sku} &middot; Stock: {product.stock_qty}{" "}
                                {product.unit}
                              </p>
                            </div>
                            <span className="font-bold text-brand-700">
                              Rs. {Number(product.selling_price).toLocaleString()}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  value={entryQty}
                  onChange={(e) => setEntryQty(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="text-xs font-semibold text-slate-600">
                  Unit Price (NPR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                />
              </div>

              {customMode && (
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                  />
                </div>
              )}

              <div className={customMode ? "sm:col-span-12" : "sm:col-span-2"}>
                <Button type="submit" className="w-full text-sm">
                  + Add
                </Button>
              </div>
            </div>

            {selectedProduct && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2 text-xs">
                <span className="font-semibold text-slate-800">
                  {selectedProduct.name}{" "}
                  <span className="font-mono text-slate-500">
                    ({selectedProduct.sku})
                  </span>
                </span>
                <span className="font-semibold text-emerald-700">
                  Available Stock: {selectedProduct.stock_qty}{" "}
                  {selectedProduct.unit}
                </span>
              </div>
            )}
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                  2
                </span>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Invoice Items List ({cart.length})
                </h2>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="font-semibold text-slate-700">
                  Total Units: {totalUnits}
                </span>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="font-semibold text-red-600 hover:underline"
                  >
                    Clear All Lines
                  </button>
                )}
              </div>
            </div>

            {cart.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Search and add products above to build a bill.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Item / Description</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Unit Price</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3 text-right">Taxable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cart.map((item, idx) => (
                      <tr key={item.key}>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {item.productName}
                          </p>
                          <p className="font-mono text-xs text-slate-500">
                            {item.sku}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {item.stockQty !== null ? (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                                item.stockQty <= 5
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {item.stockQty} {item.unit}
                            </span>
                          ) : (
                            <span className="text-slate-400">Custom</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          Rs. {Number(item.unitPrice).toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.key, -1)}
                              className="px-2.5 py-1 text-sm font-bold text-slate-600 hover:bg-slate-100"
                            >
                              -
                            </button>
                            <span className="px-2.5 text-xs font-bold text-slate-900">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.key, 1)}
                              className="px-2.5 py-1 text-sm font-bold text-slate-600 hover:bg-slate-100"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                          Rs.{" "}
                          {(item.qty * item.unitPrice).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5 xl:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Customer Details
              </p>
              <button
                type="button"
                onClick={() => setEditingCustomer((prev) => !prev)}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                {editingCustomer ? "Done" : "Change"}
              </button>
            </div>

            {editingCustomer ? (
              <div className="mt-3 space-y-2.5">
                <input
                  type="text"
                  list="khata-customer-list"
                  placeholder="Customer name"
                  value={customerName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setCustomerName(nextName);
                    const matched = khataCustomers.find(
                      (c) =>
                        c.name.toLowerCase() === nextName.trim().toLowerCase(),
                    );
                    if (matched) {
                      setCustomerPhone(matched.phone || "");
                      setCustomerAddress(matched.address || "");
                    }
                  }}
                  className="min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                />
                <datalist id="khata-customer-list">
                  {khataCustomers.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
                <input
                  type="tel"
                  placeholder="Phone (optional)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                />
                <input
                  type="text"
                  placeholder="Address (optional)"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600"
                />
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-sm font-bold text-slate-900">
                  {customerName || "Walk-in Customer"}
                </p>
                <p className="text-xs text-slate-500">
                  {customerPhone || "Unregistered"} &middot; {paymentMode}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Bill Summary
            </p>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">
                  Gross Total ({cart.length} items, {totalUnits} qty)
                </dt>
                <dd className="font-semibold text-slate-900">
                  NPR {grossTotal.toFixed(2)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-emerald-700">Discount (NPR)</dt>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-28 rounded-md border border-slate-300 px-2 py-1 text-right text-sm font-semibold text-emerald-700 outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <dt className="text-slate-600">Taxable Amount</dt>
                <dd className="font-semibold text-slate-900">
                  NPR {taxableAmount.toFixed(2)}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-600">
                  {isVat ? "13% Nepal IRD VAT" : "VAT (PAN Non-VAT)"}
                </dt>
                <dd className="font-semibold text-slate-900">
                  NPR {vatAmount.toFixed(2)}
                </dd>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <dt className="text-xs font-bold uppercase text-slate-900">
                  Grand Total Payable
                </dt>
                <dd className="text-2xl font-extrabold text-brand-700">
                  NPR {grandTotal.toFixed(2)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div>
                <label className="text-[11px] font-semibold uppercase text-slate-500">
                  Customer Paid
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={grandTotal.toFixed(2)}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="mt-1 min-h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-bold text-slate-900 outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Change Return
                </p>
                <p className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-sm font-bold text-emerald-700">
                  NPR {changeReturn.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Select Payment Mode
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">
                {PAYMENT_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      paymentMode === mode
                        ? "border-brand-600 bg-brand-50 text-brand-700"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={() => handleSubmitInvoice("Completed")}
                className="w-full text-sm"
              >
                {submitting
                  ? "Generating Invoice..."
                  : "Pay & Print Official Invoice"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={submitting || cart.length === 0}
                onClick={() => handleSubmitInvoice("Held")}
                className="w-full text-sm"
              >
                Save as Held Bill
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
