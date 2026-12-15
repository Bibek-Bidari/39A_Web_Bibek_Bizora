import { useCallback, useEffect, useState } from "react";
import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import ProductCard from "../components/products/ProductCard";
import ProductForm from "../components/products/ProductForm";
import { useDebounce } from "../hooks/useDebounce";
import { useAuth } from "../hooks/useAuth";
import { PRODUCT_CATEGORY_OPTIONS } from "../utils/validators";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../api/product";

const ROLE_ACCESS_NOTE = {
  owner: "Owner access: you can create, edit, and delete inventory items.",
  accountant:
    "Accountant access: you can create and update items (deletion is restricted to owners).",
  staff: "Staff access: read-only inventory lookup.",
};

export default function Products() {
  const { user, canEditProducts, canDeleteProducts } = useAuth();
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState(null);

  const debouncedSearch = useDebounce(search);

  const loadProducts = useCallback(async () => {
    const data = await getProducts({
      search: debouncedSearch.trim(),
      category,
    });
    setProducts(data.products);
    setSummary(data.summary);
    setError("");
  }, [debouncedSearch, category]);

  useEffect(() => {
    let ignore = false;
    getProducts({ search: debouncedSearch.trim(), category })
      .then((data) => {
        if (ignore) return;
        setProducts(data.products);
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
  }, [debouncedSearch, category]);

  function openForm(product = {}) {
    setNotice("");
    setError("");
    setEditing(product);
  }

  async function handleCreate(data) {
    await createProduct(data);
    await loadProducts();
    setEditing(null);
    setNotice("Product added to inventory.");
  }

  async function handleUpdate(data) {
    await updateProduct(editing.id, data);
    await loadProducts();
    setEditing(null);
    setNotice("Product updated successfully.");
  }

  async function handleDelete(product) {
    setNotice("");
    setError("");
    try {
      await deleteProduct(product.id);
      await loadProducts();
      setNotice(`Deleted "${product.name}" from inventory.`);
    } catch (err) {
      setError(err.message);
    }
  }

  const isEditingExisting = Boolean(editing && editing.id);

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Inventory Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Products &amp; Stock
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {ROLE_ACCESS_NOTE[user?.role] || "Manage your business catalog."}
          </p>
        </div>

        {canEditProducts && (
          <Button className="w-full sm:w-auto" onClick={() => openForm()}>
            Add product
          </Button>
        )}
      </div>

      {summary && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Products
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.total_products}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Stock Units
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.total_units}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Low Stock Alerts
            </p>
            <p
              className={`mt-1 text-2xl font-bold ${
                summary.low_stock_count > 0 ? "text-amber-600" : "text-emerald-600"
              }`}
            >
              {summary.low_stock_count}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Inventory Cost Value
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              Rs. {Number(summary.inventory_value).toLocaleString()}
            </p>
          </Card>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-4">
        <Alert type="success">{notice}</Alert>
        <Alert>{error}</Alert>

        {canEditProducts && editing && (
          <ProductForm
            key={editing.id ?? "new"}
            initial={isEditingExisting ? editing : null}
            title={isEditingExisting ? "Edit product" : "Add a new product"}
            submitLabel={isEditingExisting ? "Save changes" : "Add product"}
            onSubmit={isEditingExisting ? handleUpdate : handleCreate}
            onCancel={() => setEditing(null)}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              id="product-search"
              type="search"
              label="Search products"
              placeholder="Search by product name or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            id="product-filter-category"
            label="Filter by category"
            placeholder="All categories"
            options={PRODUCT_CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-6">
        {loading && <p className="text-slate-600">Loading inventory...</p>}

        {!loading && products.length === 0 && (
          <Card className="py-10 text-center">
            <p className="text-base font-semibold text-slate-800">
              No matching products found
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {search || category
                ? "Try clearing your search or category filter."
                : canEditProducts
                  ? "Click 'Add product' above to record your first inventory item."
                  : "Ask your business owner or accountant to add products."}
            </p>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              canEdit={canEditProducts}
              canDelete={canDeleteProducts}
              onEdit={openForm}
              onDelete={handleDelete}
            />
          ))}
        </div>
      </div>
    </Container>
  );
}
