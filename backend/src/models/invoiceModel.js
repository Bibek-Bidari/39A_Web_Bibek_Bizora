import pool from "../config/db.js";
import { AppError } from "../utils/appError.js";

export async function createInvoiceTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS invoices (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      invoice_number VARCHAR(40) NOT NULL,
      customer_name VARCHAR(120) NOT NULL DEFAULT 'Walk-in Customer',
      customer_phone VARCHAR(30),
      customer_address VARCHAR(200),
      payment_mode VARCHAR(30) NOT NULL DEFAULT 'Cash'
        CHECK (payment_mode IN ('Cash', 'Fonepay', 'Card', 'Khata / Due')),
      payment_status VARCHAR(20) NOT NULL DEFAULT 'Paid'
        CHECK (payment_status IN ('Paid', 'Partial', 'Unpaid')),
      status VARCHAR(20) NOT NULL DEFAULT 'Completed'
        CHECK (status IN ('Completed', 'Held', 'Cancelled')),
      gross_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
      taxable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
      vat_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
      grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0,
      change_return NUMERIC(12, 2) NOT NULL DEFAULT 0,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      reprint_count INTEGER NOT NULL DEFAULT 0,
      modification_note TEXT,
      modification_status VARCHAR(20) NOT NULL DEFAULT 'none'
        CHECK (modification_status IN ('none', 'requested', 'approved')),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS invoices_business_number_unique
    ON invoices (business_id, LOWER(invoice_number))
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS invoice_items (
      id SERIAL PRIMARY KEY,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name VARCHAR(120) NOT NULL,
      sku VARCHAR(60),
      unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
      qty INTEGER NOT NULL CHECK (qty >= 1),
      unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
      line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0)
    )
  `);
}

const INVOICE_SELECT = `
  i.id,
  i.business_id,
  i.branch_id,
  i.invoice_number,
  i.customer_name,
  i.customer_phone,
  i.customer_address,
  i.payment_mode,
  i.payment_status,
  i.status,
  i.gross_total::float8 AS gross_total,
  i.discount::float8 AS discount,
  i.taxable_amount::float8 AS taxable_amount,
  i.vat_amount::float8 AS vat_amount,
  i.grand_total::float8 AS grand_total,
  i.amount_paid::float8 AS amount_paid,
  i.change_return::float8 AS change_return,
  i.created_by,
  i.verified_by,
  i.reprint_count,
  i.modification_note,
  i.modification_status,
  i.created_at,
  i.updated_at,
  creator.name AS created_by_name,
  creator.role AS created_by_role,
  verifier.name AS verified_by_name,
  b.name AS business_name,
  b.vat_number,
  b.tax_mode,
  b.municipality,
  b.district,
  br.name AS branch_name,
  COALESCE(
    (SELECT SUM(ii.qty)::int FROM invoice_items ii WHERE ii.invoice_id = i.id),
    0
  ) AS total_items
`;

export async function findAllInvoices({
  businessId,
  search,
  paymentStatus,
  status,
} = {}) {
  const conditions = ["i.business_id = $1"];
  const values = [businessId];

  if (typeof paymentStatus === "string" && paymentStatus.trim()) {
    values.push(paymentStatus.trim().toLowerCase());
    conditions.push(`LOWER(i.payment_status) = $${values.length}`);
  }

  if (typeof status === "string" && status.trim()) {
    values.push(status.trim().toLowerCase());
    conditions.push(`LOWER(i.status) = $${values.length}`);
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(i.invoice_number) LIKE $${values.length} OR LOWER(i.customer_name) LIKE $${values.length})`,
    );
  }

  const result = await pool.query(
    `SELECT ${INVOICE_SELECT}
     FROM invoices i
     LEFT JOIN users creator ON creator.id = i.created_by
     LEFT JOIN users verifier ON verifier.id = i.verified_by
     LEFT JOIN businesses b ON b.id = i.business_id
     LEFT JOIN branches br ON br.id = i.branch_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY i.id DESC`,
    values,
  );
  return result.rows;
}

export async function findInvoiceById(id, businessId) {
  const invoiceResult = await pool.query(
    `SELECT ${INVOICE_SELECT}
     FROM invoices i
     LEFT JOIN users creator ON creator.id = i.created_by
     LEFT JOIN users verifier ON verifier.id = i.verified_by
     LEFT JOIN businesses b ON b.id = i.business_id
     LEFT JOIN branches br ON br.id = i.branch_id
     WHERE i.id = $1 AND i.business_id = $2`,
    [id, businessId],
  );
  const invoice = invoiceResult.rows[0];
  if (!invoice) {
    return null;
  }

  const itemsResult = await pool.query(
    `SELECT id, product_id, product_name, sku, unit, qty,
            unit_price::float8 AS unit_price,
            line_total::float8 AS line_total
     FROM invoice_items
     WHERE invoice_id = $1
     ORDER BY id`,
    [invoice.id],
  );

  return {
    ...invoice,
    items: itemsResult.rows,
  };
}

export async function createInvoice({
  businessId,
  branchId,
  customerName,
  customerPhone,
  customerAddress,
  paymentMode,
  status = "Completed",
  discount = 0,
  amountPaid = 0,
  items,
  createdBy,
  verifiedBy,
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const seqRes = await client.query(
      `SELECT COUNT(*)::int AS count FROM invoices WHERE business_id = $1`,
      [businessId],
    );
    const nextNum = 1001 + (seqRes.rows[0]?.count ?? 0);
    const invoiceNumber = `#SAL-${nextNum}`;

    const bizRes = await client.query(
      `SELECT tax_mode FROM businesses WHERE id = $1`,
      [businessId],
    );
    const isVatBusiness = bizRes.rows[0]?.tax_mode === "vat";

    let grossTotal = 0;
    const preparedItems = items.map((item) => {
      const qty = Number(item.qty);
      const unitPrice = Number(item.unitPrice);
      const lineTotal = Number((qty * unitPrice).toFixed(2));
      grossTotal += lineTotal;
      return {
        productId: item.productId ? Number(item.productId) : null,
        productName: item.productName.trim(),
        sku: item.sku?.trim() || null,
        unit: item.unit?.trim() || "pcs",
        qty,
        unitPrice,
        lineTotal,
      };
    });

    const cleanDiscount = Math.min(Number(discount || 0), grossTotal);
    const taxableAmount = Number((grossTotal - cleanDiscount).toFixed(2));
    const vatAmount = isVatBusiness
      ? Number((taxableAmount * 0.13).toFixed(2))
      : 0;
    const grandTotal = Number((taxableAmount + vatAmount).toFixed(2));
    const paid = Number(amountPaid || 0);
    const changeReturn =
      paid > grandTotal ? Number((paid - grandTotal).toFixed(2)) : 0;

    let paymentStatus = "Unpaid";
    if (paymentMode === "Khata / Due" && paid === 0) {
      paymentStatus = "Unpaid";
    } else if (paid >= grandTotal) {
      paymentStatus = "Paid";
    } else if (paid > 0) {
      paymentStatus = "Partial";
    }

    if (status === "Completed") {
      for (const item of preparedItems) {
        if (!item.productId) continue;
        const stockUpdate = await client.query(
          `UPDATE products
           SET stock_qty = stock_qty - $1, updated_at = NOW()
           WHERE id = $2 AND business_id = $3 AND stock_qty >= $1
           RETURNING id`,
          [item.qty, item.productId, businessId],
        );
        if (stockUpdate.rowCount === 0) {
          throw new AppError(
            `Insufficient stock for ${item.productName}`,
            400,
          );
        }
      }
    }

    const invResult = await client.query(
      `INSERT INTO invoices (
         business_id, branch_id, invoice_number, customer_name, customer_phone,
         customer_address, payment_mode, payment_status, status, gross_total,
         discount, taxable_amount, vat_amount, grand_total, amount_paid,
         change_return, created_by, verified_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
       RETURNING id`,
      [
        businessId,
        branchId ?? null,
        invoiceNumber,
        customerName,
        customerPhone || null,
        customerAddress || null,
        paymentMode,
        paymentStatus,
        status,
        grossTotal,
        cleanDiscount,
        taxableAmount,
        vatAmount,
        grandTotal,
        paid,
        changeReturn,
        createdBy ?? null,
        verifiedBy ?? null,
      ],
    );
    const invoiceId = invResult.rows[0].id;

    for (const item of preparedItems) {
      await client.query(
        `INSERT INTO invoice_items (
           invoice_id, product_id, product_name, sku, unit, qty, unit_price, line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          invoiceId,
          item.productId,
          item.productName,
          item.sku,
          item.unit,
          item.qty,
          item.unitPrice,
          item.lineTotal,
        ],
      );
    }

    await client.query("COMMIT");
    return findInvoiceById(invoiceId, businessId);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function updateInvoicePayment(
  id,
  businessId,
  { paymentStatus, amountPaid, status, verifiedBy },
) {
  const result = await pool.query(
    `UPDATE invoices
     SET payment_status = COALESCE($1, payment_status),
         amount_paid = COALESCE($2, amount_paid),
         status = COALESCE($3, status),
         verified_by = COALESCE($4, verified_by),
         updated_at = NOW()
     WHERE id = $5 AND business_id = $6
     RETURNING id`,
    [
      paymentStatus ?? null,
      amountPaid ?? null,
      status ?? null,
      verifiedBy ?? null,
      id,
      businessId,
    ],
  );
  if (result.rowCount === 0) return null;
  return findInvoiceById(id, businessId);
}

export async function requestInvoiceModification(id, businessId, note) {
  const result = await pool.query(
    `UPDATE invoices
     SET modification_note = $1,
         modification_status = 'requested',
         updated_at = NOW()
     WHERE id = $2 AND business_id = $3
     RETURNING id`,
    [note, id, businessId],
  );
  if (result.rowCount === 0) return null;
  return findInvoiceById(id, businessId);
}

export async function incrementInvoiceReprint(id, businessId) {
  const result = await pool.query(
    `UPDATE invoices
     SET reprint_count = reprint_count + 1, updated_at = NOW()
     WHERE id = $1 AND business_id = $2
     RETURNING id`,
    [id, businessId],
  );
  if (result.rowCount === 0) return null;
  return findInvoiceById(id, businessId);
}

export async function deleteInvoice(id, businessId) {
  const result = await pool.query(
    `DELETE FROM invoices
     WHERE id = $1 AND business_id = $2
     RETURNING id, invoice_number`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function getInvoiceSummary(businessId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS total_invoices,
       COALESCE(SUM(grand_total) FILTER (WHERE status = 'Completed'), 0)::float8 AS total_sales,
       COUNT(*) FILTER (WHERE modification_status = 'requested')::int AS pending_modifications
     FROM invoices
     WHERE business_id = $1`,
    [businessId],
  );
  return result.rows[0];
}
