import { useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import {
  PRODUCT_CATEGORY_OPTIONS,
  PRODUCT_UNIT_OPTIONS,
  validateProduct,
} from "../../utils/validators";

export default function ProductForm({
  initial,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    sku: initial?.sku ?? "",
    name: initial?.name ?? "",
    category: initial?.category ?? "",
    unit: initial?.unit ?? "pcs",
    costPrice: initial?.cost_price ?? "",
    sellingPrice: initial?.selling_price ?? "",
    stockQty: initial?.stock_qty ?? "",
    reorderLevel: initial?.reorder_level ?? "5",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setServerError("");

    const nextErrors = validateProduct(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        sku: form.sku.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category,
        unit: form.unit,
        costPrice: Number(form.costPrice === "" ? 0 : form.costPrice),
        sellingPrice: Number(form.sellingPrice),
        stockQty: Number(form.stockQty),
        reorderLevel: Number(form.reorderLevel === "" ? 5 : form.reorderLevel),
      });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mb-2 border-brand-200 bg-brand-50/30">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-4 flex flex-col gap-4"
      >
        <Alert>{serverError}</Alert>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            id="product-sku"
            name="sku"
            label="SKU Code"
            placeholder="e.g. BZR-201"
            value={form.sku}
            onChange={handleChange}
            error={errors.sku}
          />
          <Input
            id="product-name"
            name="name"
            label="Product Name"
            placeholder="e.g. Sunflower Oil 1L"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            className="sm:col-span-1"
          />
          <Select
            id="product-category"
            name="category"
            label="Category"
            placeholder="Select category"
            options={PRODUCT_CATEGORY_OPTIONS}
            value={form.category}
            onChange={handleChange}
            error={errors.category}
          />
          <Select
            id="product-unit"
            name="unit"
            label="Unit"
            placeholder="Select unit"
            options={PRODUCT_UNIT_OPTIONS}
            value={form.unit}
            onChange={handleChange}
            error={errors.unit}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            id="product-costPrice"
            name="costPrice"
            type="number"
            min="0"
            step="0.01"
            label="Cost Price (Rs.)"
            placeholder="0.00"
            value={form.costPrice}
            onChange={handleChange}
            error={errors.costPrice}
          />
          <Input
            id="product-sellingPrice"
            name="sellingPrice"
            type="number"
            min="0"
            step="0.01"
            label="Selling Price (Rs.)"
            placeholder="0.00"
            value={form.sellingPrice}
            onChange={handleChange}
            error={errors.sellingPrice}
          />
          <Input
            id="product-stockQty"
            name="stockQty"
            type="number"
            min="0"
            step="1"
            label="Stock Quantity"
            placeholder="0"
            value={form.stockQty}
            onChange={handleChange}
            error={errors.stockQty}
          />
          <Input
            id="product-reorderLevel"
            name="reorderLevel"
            type="number"
            min="0"
            step="1"
            label="Reorder Level"
            placeholder="5"
            value={form.reorderLevel}
            onChange={handleChange}
            error={errors.reorderLevel}
          />
        </div>

        <div className="flex flex-col gap-3 pt-1 sm:flex-row">
          <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
            {submitting ? "Saving..." : submitLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
