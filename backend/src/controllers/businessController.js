import { AppError } from "../utils/appError.js";
import { findBusinessOverviewByUserId } from "../models/businessModel.js";
import { getProductSummary } from "../models/productModel.js";
import { getInvoiceSummary } from "../models/invoiceModel.js";
import { getPurchaseSummary } from "../models/purchaseModel.js";
import { getSupplierSummary } from "../models/supplierModel.js";
import { getCustomerSummary } from "../models/customerModel.js";
import { getExpenseSummary } from "../models/expenseModel.js";

const PLATFORM_MODULES = [
  {
    key: "inventory",
    title: "Multi-Branch Inventory",
    description:
      "Batch-level stock tracking, FEFO priority, and inter-branch transfers.",
    status: "Ready",
  },
  {
    key: "purchases",
    title: "Purchases & Suppliers",
    description:
      "Manage supplier orders, goods received, and payable balances.",
    status: "Ready",
  },
  {
    key: "customers",
    title: "Customers & Credit Khata",
    description:
      "Track customer credit limits, receivables ageing, and due reminders.",
    status: "Ready",
  },
  {
    key: "accounting",
    title: "Expenses & Double-Entry Accounting",
    description:
      "Automated journal entries from sales, purchases, expenses, and payments.",
    status: "Ready",
  },
  {
    key: "reports",
    title: "Reports & Demand Forecasting",
    description:
      "Profit and loss, balance sheet, VAT summaries, and smart reorder alerts.",
    status: "Ready",
  },
];

export async function getOverview(req, res) {
  const overview = await findBusinessOverviewByUserId(req.userId);
  if (!overview) {
    throw new AppError("Business profile not found", 404);
  }

  const businessId = overview.business.business_id;
  const [
    productSummary,
    invoiceSummary,
    purchaseSummary,
    supplierSummary,
    customerSummary,
    expenseSummary,
  ] = await Promise.all([
    getProductSummary(businessId),
    getInvoiceSummary(businessId),
    getPurchaseSummary(businessId),
    getSupplierSummary(businessId),
    getCustomerSummary(businessId),
    getExpenseSummary(businessId),
  ]);

  res.json({
    ...overview,
    productSummary,
    invoiceSummary,
    purchaseSummary,
    supplierSummary,
    customerSummary,
    expenseSummary,
    modules: PLATFORM_MODULES,
  });
}
