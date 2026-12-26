import assert from "node:assert/strict";
import pool from "../config/db.js";
import { removeUpload } from "../utils/files.js";

const BASE_URL = process.env.API_TEST_URL || "http://localhost:8000/api";
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+X2kAAAAASUVORK5CYII=",
  "base64",
);

function buildAvatarFormData(fields) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    form.append(key, String(value));
  }
  form.append("avatar", new Blob([TINY_PNG], { type: "image/png" }), "avatar.png");
  return form;
}

function extractCookie(response) {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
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

  const data = await response.json().catch(() => null);
  return { status: response.status, data, cookie: extractCookie(response) };
}

async function run() {
  const stamp = Date.now();
  const ownerEmail = `owner_${stamp}@bizora-test.local`;
  const accountantEmail = `accountant_${stamp}@bizora-test.local`;
  const staffEmail = `staff_${stamp}@bizora-test.local`;
  const password = "Password123";
  let businessId = null;

  try {
    console.log("1. Checking API health & unauthenticated protection...");
    const health = await request("/health");
    assert.equal(health.status, 200);
    assert.equal(health.data?.status, "OK");

    const unauthProducts = await request("/products");
    assert.equal(unauthProducts.status, 401);
    const unauthTeam = await request("/team");
    assert.equal(unauthTeam.status, 401);

    console.log("2. Testing registration & login validation...");
    const weakReg = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Test Owner",
        businessName: "Sprint4 Test Mart",
        businessType: "Retail Shop",
        email: ownerEmail,
        phone: "9800000001",
        password: "onlyletters",
        acceptedTerms: true,
      },
    });
    assert.equal(weakReg.status, 400);

    const regRes = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Test Owner",
        businessName: "Sprint4 Test Mart",
        businessType: "Retail Shop",
        email: ownerEmail,
        phone: "9800000001",
        password,
        acceptedTerms: true,
      },
    });
    assert.equal(regRes.status, 201);
    businessId = regRes.data.user.business_id;

    const dupReg = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Test Owner",
        businessName: "Sprint4 Test Mart",
        businessType: "Retail Shop",
        email: ownerEmail,
        phone: "9800000001",
        password,
        acceptedTerms: true,
      },
    });
    assert.equal(dupReg.status, 409);

    const badLogin = await request("/auth/login", {
      method: "POST",
      body: { email: ownerEmail, password: "WrongPassword1" },
    });
    assert.equal(badLogin.status, 401);

    const ownerLogin = await request("/auth/login", {
      method: "POST",
      body: { email: ownerEmail, password },
    });
    assert.equal(ownerLogin.status, 200);
    const ownerCookie = ownerLogin.cookie;
    assert.ok(ownerCookie.startsWith("token="));

    const meRes = await request("/auth/me", { cookie: ownerCookie });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.role, "owner");

    console.log("3. Testing owner-only Team RBAC & member creation...");
    const addAcc = await request("/team", {
      method: "POST",
      cookie: ownerCookie,
      body: buildAvatarFormData({
        name: "Test Accountant",
        email: accountantEmail,
        phone: "9800000002",
        password,
        role: "accountant",
      }),
    });
    assert.equal(addAcc.status, 201);

    const addStaff = await request("/team", {
      method: "POST",
      cookie: ownerCookie,
      body: buildAvatarFormData({
        name: "Test Staff",
        email: staffEmail,
        phone: "9800000003",
        password,
        role: "staff",
      }),
    });
    assert.equal(addStaff.status, 201);

    const teamList = await request("/team", { cookie: ownerCookie });
    assert.equal(teamList.status, 200);
    assert.equal(teamList.data.members.length, 3);

    const patchRole = await request(
      `/team/${addStaff.data.member.id}/role`,
      {
        method: "PATCH",
        cookie: ownerCookie,
        body: { role: "accountant" },
      },
    );
    assert.equal(patchRole.status, 200);
    assert.equal(patchRole.data.member.role, "accountant");

    await request(`/team/${addStaff.data.member.id}/role`, {
      method: "PATCH",
      cookie: ownerCookie,
      body: { role: "staff" },
    });

    console.log("4. Testing Products CRUD as owner...");
    const invalidProd = await request("/products", {
      method: "POST",
      cookie: ownerCookie,
      body: {
        sku: "X",
        name: "Bad",
        category: "Groceries",
        unit: "pcs",
        sellingPrice: -5,
        stockQty: 1,
      },
    });
    assert.equal(invalidProd.status, 400);

    const createProd = await request("/products", {
      method: "POST",
      cookie: ownerCookie,
      body: {
        sku: `TST-${stamp}`,
        name: "Organic Green Tea",
        category: "Beverages",
        unit: "pack",
        costPrice: 120,
        sellingPrice: 180,
        stockQty: 15,
        reorderLevel: 5,
      },
    });
    assert.equal(createProd.status, 201);
    const productId = createProd.data.product.id;

    const dupSku = await request("/products", {
      method: "POST",
      cookie: ownerCookie,
      body: {
        sku: `tst-${stamp}`,
        name: "Duplicate SKU",
        category: "Beverages",
        unit: "pack",
        costPrice: 10,
        sellingPrice: 20,
        stockQty: 1,
        reorderLevel: 1,
      },
    });
    assert.equal(dupSku.status, 409);

    const readList = await request(
      `/products?search=Green&category=Beverages`,
      { cookie: ownerCookie },
    );
    assert.equal(readList.status, 200);
    assert.equal(readList.data.products.length, 1);

    const updateProd = await request(`/products/${productId}`, {
      method: "PUT",
      cookie: ownerCookie,
      body: {
        sku: `TST-${stamp}`,
        name: "Organic Green Tea Premium",
        category: "Beverages",
        unit: "pack",
        costPrice: 130,
        sellingPrice: 210,
        stockQty: 25,
        reorderLevel: 5,
      },
    });
    assert.equal(updateProd.status, 200);
    assert.equal(updateProd.data.product.name, "Organic Green Tea Premium");
    assert.equal(updateProd.data.product.stock_qty, 25);

    console.log("5. Testing RBAC restrictions for accountant...");
    const accLogin = await request("/auth/login", {
      method: "POST",
      body: { email: accountantEmail, password },
    });
    assert.equal(accLogin.status, 200);
    const accCookie = accLogin.cookie;

    assert.equal((await request("/products", { cookie: accCookie })).status, 200);
    const accCreate = await request("/products", {
      method: "POST",
      cookie: accCookie,
      body: {
        sku: `ACC-${stamp}`,
        name: "Accountant Item",
        category: "Stationery",
        unit: "pcs",
        costPrice: 20,
        sellingPrice: 35,
        stockQty: 10,
        reorderLevel: 2,
      },
    });
    assert.equal(accCreate.status, 201);
    assert.equal(
      (await request(`/products/${productId}`, { method: "DELETE", cookie: accCookie })).status,
      403,
    );
    assert.equal((await request("/team", { cookie: accCookie })).status, 403);

    console.log("6. Testing RBAC restrictions for staff...");
    const staffLogin = await request("/auth/login", {
      method: "POST",
      body: { email: staffEmail, password },
    });
    assert.equal(staffLogin.status, 200);
    const staffCookie = staffLogin.cookie;

    assert.equal((await request("/products", { cookie: staffCookie })).status, 200);
    assert.equal(
      (
        await request("/products", {
          method: "POST",
          cookie: staffCookie,
          body: {
            sku: `STF-${stamp}`,
            name: "Blocked Item",
            category: "Other",
            unit: "pcs",
            sellingPrice: 10,
            stockQty: 1,
          },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await request(`/products/${productId}`, {
          method: "PUT",
          cookie: staffCookie,
          body: {
            sku: `TST-${stamp}`,
            name: "Blocked Edit",
            category: "Beverages",
            unit: "pack",
            sellingPrice: 200,
            stockQty: 5,
          },
        })
      ).status,
      403,
    );
    assert.equal(
      (await request(`/products/${productId}`, { method: "DELETE", cookie: staffCookie })).status,
      403,
    );
    assert.equal((await request("/team", { cookie: staffCookie })).status, 403);

    console.log("7. Testing Delete as owner and verifying persistence...");
    const delRes = await request(`/products/${productId}`, {
      method: "DELETE",
      cookie: ownerCookie,
    });
    assert.equal(delRes.status, 200);

    const afterDel = await request(`/products/${productId}`, {
      cookie: ownerCookie,
    });
    assert.equal(afterDel.status, 404);

    console.log("ALL SPRINT 4 E2E CHECKS PASSED.");
  } finally {
    if (businessId) {
      const files = await pool.query(
        "SELECT avatar_path FROM users WHERE business_id = $1 AND avatar_path IS NOT NULL",
        [businessId],
      );
      for (const row of files.rows) {
        await removeUpload(row.avatar_path);
      }
      await pool.query("DELETE FROM businesses WHERE id = $1", [businessId]);
    }
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Sprint 4 E2E verification failed:", err);
  process.exit(1);
});
