import pool from "../config/db.js";

const STARTER_PRODUCTS = [
  {
    sku: "BZR-101",
    name: "Basmati Rice 5kg",
    category: "Groceries",
    unit: "pack",
    costPrice: 680,
    sellingPrice: 780,
    stockQty: 24,
    reorderLevel: 8,
  },
  {
    sku: "BZR-102",
    name: "Paracetamol 500mg Strip",
    category: "Medicine",
    unit: "pack",
    costPrice: 18,
    sellingPrice: 25,
    stockQty: 4,
    reorderLevel: 10,
  },
  {
    sku: "BZR-103",
    name: "Thermal Receipt Roll 80mm",
    category: "Stationery",
    unit: "pcs",
    costPrice: 85,
    sellingPrice: 120,
    stockQty: 40,
    reorderLevel: 10,
  },
];

/**
 * Seeds starter products for the first business if the products table is empty.
 */
export async function seedSampleProducts() {
  const countResult = await pool.query(
    "SELECT COUNT(*)::int AS count FROM products",
  );
  if (countResult.rows[0].count > 0) {
    return;
  }

  const businessResult = await pool.query(
    `SELECT b.id AS business_id, br.id AS branch_id
     FROM businesses b
     LEFT JOIN branches br ON br.business_id = b.id
     ORDER BY b.id, br.id
     LIMIT 1`,
  );

  const first = businessResult.rows[0];
  if (!first) {
    return;
  }

  for (const item of STARTER_PRODUCTS) {
    await pool.query(
      `INSERT INTO products (
         business_id, branch_id, sku, name, category, unit,
         cost_price, selling_price, stock_qty, reorder_level
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT DO NOTHING`,
      [
        first.business_id,
        first.branch_id ?? null,
        item.sku,
        item.name,
        item.category,
        item.unit,
        item.costPrice,
        item.sellingPrice,
        item.stockQty,
        item.reorderLevel,
      ],
    );
  }
}
