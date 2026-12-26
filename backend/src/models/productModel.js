import pool from "../config/db.js";

/**
 * Creates the products table and unique per-business SKU index if missing.
 */
export async function createProductsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      sku VARCHAR(60) NOT NULL,
      name VARCHAR(120) NOT NULL,
      category VARCHAR(60) NOT NULL,
      unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
      cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
      selling_price NUMERIC(12, 2) NOT NULL CHECK (selling_price >= 0),
      stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
      reorder_level INTEGER NOT NULL DEFAULT 5 CHECK (reorder_level >= 0),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    ALTER TABLE products
      ADD COLUMN IF NOT EXISTS image_path TEXT
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS products_business_sku_unique
    ON products (business_id, LOWER(sku))
  `);
}

const PRODUCT_SELECT = `
  p.id,
  p.business_id,
  p.branch_id,
  p.sku,
  p.name,
  p.category,
  p.unit,
  p.cost_price::float8 AS cost_price,
  p.selling_price::float8 AS selling_price,
  p.stock_qty,
  p.reorder_level,
  p.image_path,
  p.created_by,
  p.created_at,
  p.updated_at,
  br.name AS branch_name
`;

export async function findAllProducts({ businessId, search, category } = {}) {
  const conditions = ["p.business_id = $1"];
  const values = [businessId];

  if (typeof category === "string" && category.trim()) {
    values.push(category.trim().toLowerCase());
    conditions.push(`LOWER(p.category) = $${values.length}`);
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(p.name) LIKE $${values.length} OR LOWER(p.sku) LIKE $${values.length})`,
    );
  }

  const result = await pool.query(
    `SELECT ${PRODUCT_SELECT}
     FROM products p
     LEFT JOIN branches br ON br.id = p.branch_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY p.id DESC`,
    values,
  );
  return result.rows;
}

export async function findProductById(id, businessId) {
  const result = await pool.query(
    `SELECT ${PRODUCT_SELECT}
     FROM products p
     LEFT JOIN branches br ON br.id = p.branch_id
     WHERE p.id = $1 AND p.business_id = $2`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function createProduct({
  businessId,
  branchId,
  sku,
  name,
  category,
  unit,
  costPrice,
  sellingPrice,
  stockQty,
  reorderLevel,
  imagePath,
  createdBy,
}) {
  const result = await pool.query(
    `INSERT INTO products (
       business_id, branch_id, sku, name, category, unit,
       cost_price, selling_price, stock_qty, reorder_level, image_path, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id`,
    [
      businessId,
      branchId ?? null,
      sku,
      name,
      category,
      unit,
      costPrice,
      sellingPrice,
      stockQty,
      reorderLevel,
      imagePath ?? null,
      createdBy ?? null,
    ],
  );
  return findProductById(result.rows[0].id, businessId);
}

export async function updateProduct(
  id,
  businessId,
  {
    sku,
    name,
    category,
    unit,
    costPrice,
    sellingPrice,
    stockQty,
    reorderLevel,
    imagePath,
  },
) {
  const result = await pool.query(
    `UPDATE products
     SET sku = $1,
         name = $2,
         category = $3,
         unit = $4,
         cost_price = $5,
         selling_price = $6,
         stock_qty = $7,
         reorder_level = $8,
         image_path = COALESCE($9, image_path),
         updated_at = NOW()
     WHERE id = $10 AND business_id = $11
     RETURNING id`,
    [
      sku,
      name,
      category,
      unit,
      costPrice,
      sellingPrice,
      stockQty,
      reorderLevel,
      imagePath ?? null,
      id,
      businessId,
    ],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findProductById(result.rows[0].id, businessId);
}

export async function adjustProductStock(id, businessId, { stockQty, reorderLevel }) {
  const result = await pool.query(
    `UPDATE products
     SET stock_qty = $1,
         reorder_level = COALESCE($2, reorder_level),
         updated_at = NOW()
     WHERE id = $3 AND business_id = $4
     RETURNING id`,
    [stockQty, reorderLevel ?? null, id, businessId],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findProductById(result.rows[0].id, businessId);
}

export async function deleteProduct(id, businessId) {
  const result = await pool.query(
    `DELETE FROM products
     WHERE id = $1 AND business_id = $2
     RETURNING id, sku, name, category, image_path`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function getProductSummary(businessId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS total_products,
       COUNT(*) FILTER (WHERE stock_qty > 0 AND stock_qty <= reorder_level)::int AS low_stock_count,
       COUNT(*) FILTER (WHERE stock_qty = 0)::int AS out_of_stock_count,
       COALESCE(SUM(stock_qty), 0)::int AS total_units,
       COALESCE(SUM(stock_qty * cost_price), 0)::float8 AS inventory_value
     FROM products
     WHERE business_id = $1`,
    [businessId],
  );
  return result.rows[0];
}
