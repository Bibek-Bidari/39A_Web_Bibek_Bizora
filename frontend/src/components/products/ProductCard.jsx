import { useState } from "react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { uploadUrl } from "../../utils/urls";

export default function ProductCard({
  product,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isLowStock = product.stock_qty <= product.reorder_level;

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDelete(product);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
            {product.sku}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isLowStock
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {isLowStock ? "Low stock" : "In stock"}
          </span>
        </div>

        {product.image_path && (
          <img
            src={uploadUrl(product.image_path)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="mt-3 h-36 w-full rounded-xl border border-slate-200 object-cover"
          />
        )}

        <h3 className="mt-3 text-lg font-bold text-slate-900">{product.name}</h3>
        <p className="text-xs font-medium text-brand-700">
          {product.category}
          {product.branch_name ? ` · ${product.branch_name}` : ""}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Selling Price</dt>
            <dd className="font-semibold text-slate-900">
              Rs. {Number(product.selling_price).toFixed(2)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Cost Price</dt>
            <dd className="font-medium text-slate-700">
              Rs. {Number(product.cost_price).toFixed(2)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Available Stock</dt>
            <dd className="font-semibold text-slate-900">
              {product.stock_qty} {product.unit}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Reorder At</dt>
            <dd className="font-medium text-slate-700">
              {product.reorder_level} {product.unit}
            </dd>
          </div>
        </dl>
      </div>

      {(canEdit || canDelete) && (
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          {confirming ? (
            <>
              <Button
                variant="danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Deleting..." : "Yes, delete"}
              </Button>
              <Button
                variant="outline"
                disabled={deleting}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
            </>
          ) : (
            <>
              {canEdit && (
                <Button variant="outline" onClick={() => onEdit(product)}>
                  Edit
                </Button>
              )}
              {canDelete && (
                <Button variant="ghost" onClick={() => setConfirming(true)}>
                  Delete
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </Card>
  );
}
