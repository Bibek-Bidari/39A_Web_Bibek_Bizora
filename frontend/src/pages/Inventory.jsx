import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useDebounce } from "../hooks/useDebounce";
import { useAuth } from "../hooks/useAuth";
import { adjustProductStock, getProducts } from "../api/product";

function getStockStatus(product) {
  if (product.stock_qty === 0) return "Out of stock";
  if (product.stock_qty <= product.reorder_level) return "Low stock";
  return "Healthy";
}

export default function Inventory() {
  const { canEditProducts } = useAuth();
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [adjustingId, setAdjustingId] = useState(null);
  const [adjustStockQty, setAdjustStockQty] = useState("");
  const [adjustReorder, setAdjustReorder] = useState("");
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    let ignore = false;
    getProducts({ search: debouncedSearch.trim() })
      .then((data) => {
        if (ignore) return;
        setProducts(data.products || []);
        setSummary(data.summary);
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
  }, [debouncedSearch]);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      const status = getStockStatus(p);
      if (levelFilter === "low") return status === "Low stock";
      if (levelFilter === "out") return status === "Out of stock";
      if (levelFilter === "healthy") return status === "Healthy";
      return true;
    });
  }, [products, levelFilter]);

  function openAdjust(product) {
    setAdjustingId(product.id);
    setAdjustStockQty(String(product.stock_qty));
    setAdjustReorder(String(product.reorder_level));
    setError("");
    setNotice("");
  }

  async function handleSaveAdjust(product) {
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await adjustProductStock(product.id, {
        stockQty: Number(adjustStockQty),
        reorderLevel: Number(adjustReorder),
      });
      const refreshed = await getProducts({ search: debouncedSearch.trim() });
      setProducts(refreshed.products || []);
      setSummary(refreshed.summary);
      setAdjustingId(null);
      setNotice(`Updated stock for ${product.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track branch stock levels, low-stock alerts, and stock adjustments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              setLevelFilter((prev) => (prev === "low" ? "all" : "low"))
            }
            className="text-sm"
          >
            {levelFilter === "low" ? "Show All Stock" : "Reorder Low Stock"}
          </Button>
          <Button as={Link} to="/products" className="text-sm">
            Product Catalog
          </Button>
        </div>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Stock Value
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              Rs. {Number(summary.inventory_value).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Units in Stock
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {Number(summary.total_units).toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Low Stock Alerts
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-600">
              {summary.low_stock_count}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Out of Stock
            </p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              {summary.out_of_stock_count ?? 0}
            </p>
          </Card>
        </div>
      )}

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            placeholder="Search stock by SKU or item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600 sm:max-w-md"
          />

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
          >
            <option value="all">All stock levels</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
            <option value="healthy">Healthy</option>
          </select>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-600">Loading inventory...</p>
        ) : visibleProducts.length === 0 ? (
          <p className="p-6 text-sm text-slate-600">
            No matching inventory items found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">On Hand</th>
                  <th className="px-4 py-3">Reorder Level</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleProducts.map((product) => {
                  const status = getStockStatus(product);
                  const isAdjusting = adjustingId === product.id;

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {product.name}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-600">
                        {product.sku}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">
                        {product.branch_name || "Main Branch"}
                      </td>
                      <td className="px-4 py-4">
                        {isAdjusting ? (
                          <input
                            type="number"
                            min="0"
                            value={adjustStockQty}
                            onChange={(e) => setAdjustStockQty(e.target.value)}
                            className="w-24 rounded-md border border-brand-500 px-2 py-1 text-sm font-bold text-slate-900 outline-none"
                          />
                        ) : (
                          <span
                            className={`font-bold ${
                              status === "Healthy"
                                ? "text-slate-900"
                                : "text-red-600"
                            }`}
                          >
                            {product.stock_qty} {product.unit}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {isAdjusting ? (
                          <input
                            type="number"
                            min="0"
                            value={adjustReorder}
                            onChange={(e) => setAdjustReorder(e.target.value)}
                            className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900 outline-none"
                          />
                        ) : (
                          `${product.reorder_level} ${product.unit}`
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            status === "Out of stock"
                              ? "bg-red-50 text-red-700"
                              : status === "Low stock"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {canEditProducts ? (
                          isAdjusting ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSaveAdjust(product)}
                                className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setAdjustingId(null)}
                                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openAdjust(product)}
                              className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Adjust
                            </button>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">
                            Read-only
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
