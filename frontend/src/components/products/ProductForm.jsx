import { useEffect, useState } from "react";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import { uploadUrl } from "../../utils/urls";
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
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    initial?.image_path ? uploadUrl(initial.image_path) : "",
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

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

    const payload = new FormData();
    payload.append("sku", form.sku.trim().toUpperCase());
    payload.append("name", form.name.trim());
    payload.append("category", form.category);
    payload.append("unit", form.unit);
    payload.append("costPrice", String(form.costPrice === "" ? 0 : form.costPrice));
    payload.append("sellingPrice", String(form.sellingPrice));
    payload.append("stockQty", String(form.stockQty));
    payload.append(
      "reorderLevel",
      String(form.reorderLevel === "" ? 5 : form.reorderLevel),
    );
    if (imageFile) {
      payload.append("image", imageFile);
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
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

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Product preview"
                className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                Img
              </span>
            )}
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Product Photo (Optional)
              </p>
              <p className="text-xs text-slate-500">
                JPG, PNG, or WebP up to 5 MB.
              </p>
            </div>
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-700"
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
