import assert from "node:assert/strict";
import pool from "../config/db.js";
import { removeUpload } from "../utils/files.js";

const BASE_URL = process.env.API_BASE_URL || "http://localhost:8000/api";
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+X2kAAAAASUVORK5CYII=",
  "base64",
);
const TINY_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n",
  "utf8",
);

function buildForm(fields, file) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) {
      form.append(key, String(value));
    }
  }
  if (file) {
    form.append(
      file.field,
      new Blob([file.buffer], { type: file.mime }),
      file.name,
    );
  }
  return form;
}

async function request(path, { method = "GET", body, cookie = "" } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = {};
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  const rawSetCookie = response.headers.get("set-cookie");
  const nextCookie = rawSetCookie ? rawSetCookie.split(";")[0] : "";

  return { status: response.status, data, cookie: nextCookie, headers: response.headers };
}

async function run() {
  const stamp = Date.now();
  const ownerEmail = `s5owner+${stamp}@bizora.test`;
  const accountantEmail = `s5acc+${stamp}@bizora.test`;
  const staffEmail = `s5staff+${stamp}@bizora.test`;
  const pass1 = "Pass@1234";
  const pass2 = "Pass@5678";
  let businessId = null;

  try {
    console.log("1. Verifying health and server readiness...");
    const health = await request("/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.status, "OK");

    console.log("2. Registering owner without avatar (optional for admin)...");
    const regRes = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Sprint5 Owner",
        businessName: `Bizora S5 ${stamp}`,
        businessType: "Retail Shop",
        email: ownerEmail,
        phone: "9801110001",
        password: pass1,
        acceptedTerms: true,
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.user.avatar_path, null);
    businessId = regRes.data.user.business_id;

    console.log("3. Testing forgot-password & reset-password flow...");
    const forgotRes = await request("/auth/forgot-password", {
      method: "POST",
      body: { identifier: ownerEmail },
    });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.data.resetCode);

    const resetRes = await request("/auth/reset-password", {
      method: "POST",
      body: {
        identifier: ownerEmail,
        code: forgotRes.data.resetCode,
        newPassword: pass2,
        confirmPassword: pass2,
      },
    });
    assert.equal(resetRes.status, 200);

    const ownerLogin = await request("/auth/login", {
      method: "POST",
      body: { identifier: ownerEmail, password: pass2 },
    });
    assert.equal(ownerLogin.status, 200);
    const ownerCookie = ownerLogin.cookie;
    assert.ok(ownerCookie);

    console.log("4. Verifying optional admin avatar upload and removal...");
    const ownerUpload = await request("/profile/avatar", {
      method: "PUT",
      cookie: ownerCookie,
      body: buildForm(
        {},
        { field: "avatar", buffer: TINY_PNG, mime: "image/png", name: "owner.png" },
      ),
    });
    assert.equal(ownerUpload.status, 200);
    assert.ok(ownerUpload.data.user.avatar_path.startsWith("avatars/"));

    const staticAvatarRes = await fetch(
      `http://localhost:8000/uploads/${ownerUpload.data.user.avatar_path}`,
    );
    assert.equal(staticAvatarRes.status, 200);

    const ownerRemoveAvatar = await request("/profile/avatar", {
      method: "DELETE",
      cookie: ownerCookie,
    });
    assert.equal(ownerRemoveAvatar.status, 200);
    assert.equal(ownerRemoveAvatar.data.user.avatar_path, null);

    console.log("5. Testing mandatory user avatar and magic-byte validation...");
    const missingAvatar = await request("/team", {
      method: "POST",
      cookie: ownerCookie,
      body: {
        name: "No Avatar Staff",
        email: staffEmail,
        phone: "9801110002",
        password: pass1,
        role: "staff",
      },
    });
    assert.equal(missingAvatar.status, 400);

    const spoofedAvatar = await request("/team", {
      method: "POST",
      cookie: ownerCookie,
      body: buildForm(
        {
          name: "Spoof Staff",
          email: staffEmail,
          phone: "9801110002",
          password: pass1,
          role: "staff",
        },
        {
          field: "avatar",
          buffer: Buffer.from("NOT_A_REAL_PNG"),
          mime: "image/png",
          name: "fake.png",
        },
      ),
    });
    assert.equal(spoofedAvatar.status, 400);

    const addStaff = await request("/team", {
      method: "POST",
      cookie: ownerCookie,
      body: buildForm(
        {
          name: "Real Staff",
          email: staffEmail,
          phone: "9801110002",
          password: pass1,
          role: "staff",
        },
        { field: "avatar", buffer: TINY_PNG, mime: "image/png", name: "staff.png" },
      ),
    });
    assert.equal(addStaff.status, 201);
    assert.ok(addStaff.data.member.avatar_path.startsWith("avatars/"));

    const addAcc = await request("/team", {
      method: "POST",
      cookie: ownerCookie,
      body: buildForm(
        {
          name: "Real Accountant",
          email: accountantEmail,
          phone: "9801110003",
          password: pass1,
          role: "accountant",
        },
        { field: "avatar", buffer: TINY_PNG, mime: "image/png", name: "acc.png" },
      ),
    });
    assert.equal(addAcc.status, 201);

    const staffLogin = await request("/auth/login", {
      method: "POST",
      body: { identifier: staffEmail, password: pass1 },
    });
    assert.equal(staffLogin.status, 200);
    const staffCookie = staffLogin.cookie;

    const accLogin = await request("/auth/login", {
      method: "POST",
      body: { identifier: accountantEmail, password: pass1 },
    });
    assert.equal(accLogin.status, 200);
    const accCookie = accLogin.cookie;

    console.log("6. Verifying user profile update, password change, and blocked avatar deletion...");
    const profileGet = await request("/profile", { cookie: staffCookie });
    assert.equal(profileGet.status, 200);
    assert.ok(profileGet.data.user.avatar_path);

    const profileUpd = await request("/profile", {
      method: "PUT",
      cookie: staffCookie,
      body: {
        name: "Real Staff Updated",
        phone: "9801110002",
        designation: "Senior Billing Clerk",
      },
    });
    assert.equal(profileUpd.status, 200);
    assert.equal(profileUpd.data.user.designation, "Senior Billing Clerk");

    const staffDelAvatar = await request("/profile/avatar", {
      method: "DELETE",
      cookie: staffCookie,
    });
    assert.equal(staffDelAvatar.status, 400);

    const pwChange = await request("/profile/password", {
      method: "PATCH",
      cookie: staffCookie,
      body: { currentPassword: pass1, newPassword: pass2 },
    });
    assert.equal(pwChange.status, 200);

    console.log("7. Verifying Product image upload & Inventory stock adjustment + RBAC...");
    const createProd = await request("/products", {
      method: "POST",
      cookie: ownerCookie,
      body: buildForm(
        {
          sku: `S5-${stamp}`,
          name: "Mustard Oil 1L",
          category: "Groceries",
          unit: "bottle",
          costPrice: 280,
          sellingPrice: 320,
          stockQty: 10,
          reorderLevel: 3,
        },
        { field: "image", buffer: TINY_PNG, mime: "image/png", name: "oil.png" },
      ),
    });
    assert.equal(createProd.status, 201);
    assert.ok(createProd.data.product.image_path.startsWith("products/"));
    const productId = createProd.data.product.id;

    const staffStockBlocked = await request(`/products/${productId}/stock`, {
      method: "PATCH",
      cookie: staffCookie,
      body: { stockQty: 99, reorderLevel: 2 },
    });
    assert.equal(staffStockBlocked.status, 403);

    const accStockAdj = await request(`/products/${productId}/stock`, {
      method: "PATCH",
      cookie: accCookie,
      body: { stockQty: 15, reorderLevel: 4 },
    });
    assert.equal(accStockAdj.status, 200);
    assert.equal(Number(accStockAdj.data.product.stock_qty), 15);

    console.log("8. Verifying Sales/POS Invoices CRUD & transactional stock deduction...");
    const completedInv = await request("/invoices", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customerName: "Sita Store",
        customerPhone: "9841000099",
        paymentMode: "Cash",
        status: "Completed",
        discount: 40,
        amountPaid: 500,
        items: [
          {
            productId,
            productName: "Mustard Oil 1L",
            sku: `S5-${stamp}`,
            unit: "bottle",
            qty: 3,
            unitPrice: 320,
          },
        ],
      },
    });
    assert.equal(completedInv.status, 201);
    const invoiceId = completedInv.data.invoice.id;
    assert.equal(completedInv.data.invoice.payment_status, "Partial");
    assert.equal(Number(completedInv.data.invoice.grand_total), 920);
    assert.equal(Number(completedInv.data.invoice.amount_paid), 500);

    const prodAfterSale = await request(`/products/${productId}`, { cookie: ownerCookie });
    assert.equal(Number(prodAfterSale.data.product.stock_qty), 12);

    const heldInv = await request("/invoices", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customerName: "Hold Customer",
        paymentMode: "Khata / Due",
        status: "Held",
        discount: 0,
        amountPaid: 0,
        items: [
          {
            productId,
            productName: "Mustard Oil 1L",
            sku: `S5-${stamp}`,
            unit: "bottle",
            qty: 1,
            unitPrice: 320,
          },
        ],
      },
    });
    assert.equal(heldInv.status, 201);
    const heldId = heldInv.data.invoice.id;

    const invDetail = await request(`/invoices/${invoiceId}`, { cookie: staffCookie });
    assert.equal(invDetail.status, 200);
    assert.equal(invDetail.data.invoice.items.length, 1);

    const payUpdate = await request(`/invoices/${invoiceId}/payment`, {
      method: "PATCH",
      cookie: staffCookie,
      body: { paymentStatus: "Paid" },
    });
    assert.equal(payUpdate.status, 200);
    assert.equal(payUpdate.data.invoice.payment_status, "Paid");

    const modReq = await request(`/invoices/${invoiceId}/modification-request`, {
      method: "POST",
      cookie: staffCookie,
      body: { note: "Customer asked for VAT bill copy" },
    });
    assert.equal(modReq.status, 200);

    const reprintRes = await request(`/invoices/${invoiceId}/reprint`, {
      method: "PATCH",
      cookie: staffCookie,
    });
    assert.equal(reprintRes.status, 200);
    assert.equal(reprintRes.data.invoice.reprint_count, 1);

    const staffDelCompleted = await request(`/invoices/${invoiceId}`, {
      method: "DELETE",
      cookie: staffCookie,
    });
    assert.equal(staffDelCompleted.status, 403);

    const staffDelHeld = await request(`/invoices/${heldId}`, {
      method: "DELETE",
      cookie: staffCookie,
    });
    assert.equal(staffDelHeld.status, 200);

    console.log("9. Verifying Purchases CRUD & PDF supplier bill upload/download...");
    const createPurch = await request("/purchases", {
      method: "POST",
      cookie: accCookie,
      body: buildForm(
        {
          billNumber: `PB-${stamp}`,
          supplierName: "Everest Wholesalers",
          itemCount: 8,
          totalAmount: 16000,
          paidAmount: 6000,
          paymentStatus: "Partial",
          purchaseDate: "2026-04-01",
        },
        {
          field: "billFile",
          buffer: TINY_PDF,
          mime: "application/pdf",
          name: "supplier-bill.pdf",
        },
      ),
    });
    assert.equal(createPurch.status, 201);
    assert.equal(createPurch.data.purchase.has_bill, true);
    const purchaseId = createPurch.data.purchase.id;

    const unauthBill = await request(`/purchases/${purchaseId}/bill`);
    assert.equal(unauthBill.status, 401);

    const dlBill = await request(`/purchases/${purchaseId}/bill`, { cookie: ownerCookie });
    assert.equal(dlBill.status, 200);
    assert.ok(String(dlBill.data).startsWith("%PDF-1.4"));

    const updPurch = await request(`/purchases/${purchaseId}`, {
      method: "PUT",
      cookie: ownerCookie,
      body: {
        billNumber: `PB-${stamp}`,
        supplierName: "Everest Wholesalers",
        itemCount: 8,
        totalAmount: 16000,
        paidAmount: 16000,
        paymentStatus: "Paid",
        purchaseDate: "2026-04-01",
      },
    });
    assert.equal(updPurch.status, 200);
    assert.equal(updPurch.data.purchase.payment_status, "Paid");

    const delBill = await request(`/purchases/${purchaseId}/bill`, {
      method: "DELETE",
      cookie: ownerCookie,
    });
    assert.equal(delBill.status, 200);
    assert.equal(delBill.data.purchase.has_bill, false);

    const delPurch = await request(`/purchases/${purchaseId}`, {
      method: "DELETE",
      cookie: ownerCookie,
    });
    assert.equal(delPurch.status, 200);

    console.log("10. Verifying business overview Sprint 5 summaries and owner cleanup...");
    const overview = await request("/business/overview", { cookie: ownerCookie });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.invoiceSummary);
    assert.ok(overview.data.purchaseSummary);

    const ownerDelInv = await request(`/invoices/${invoiceId}`, {
      method: "DELETE",
      cookie: ownerCookie,
    });
    assert.equal(ownerDelInv.status, 200);

    const ownerDelProd = await request(`/products/${productId}`, {
      method: "DELETE",
      cookie: ownerCookie,
    });
    assert.equal(ownerDelProd.status, 200);

    console.log("ALL SPRINT 5 E2E CHECKS PASSED.");
  } finally {
    if (businessId) {
      const [userFiles, prodFiles, purchFiles] = await Promise.all([
        pool.query("SELECT avatar_path FROM users WHERE business_id = $1 AND avatar_path IS NOT NULL", [businessId]),
        pool.query("SELECT image_path FROM products WHERE business_id = $1 AND image_path IS NOT NULL", [businessId]),
        pool.query("SELECT bill_path FROM purchases WHERE business_id = $1 AND bill_path IS NOT NULL", [businessId]),
      ]);
      for (const row of userFiles.rows) await removeUpload(row.avatar_path);
      for (const row of prodFiles.rows) await removeUpload(row.image_path);
      for (const row of purchFiles.rows) await removeUpload(row.bill_path);
      await pool.query("DELETE FROM businesses WHERE id = $1", [businessId]);
    }
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Sprint 5 E2E verification failed:", err);
  process.exit(1);
});
